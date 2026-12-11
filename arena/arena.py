"""The Arena: 10 AI shoppers pick between test stores, one changed fact at a time.

Usage (from the arena/ folder):
  python arena.py --variant baseline
  python arena.py --all                       # baseline + 3 one-fact variants, writes out/summary.json
  python arena.py --variant after_fix --offer out/approved_offer.json
  python arena.py --all --fake                # offline plumbing test, no API calls (marked "fake")

Options:
  --runs N          repeat each persona N times (default 1 -> 10 shoppers)
  --offers-url URL  read live offers from Base44, e.g. https://.../getOffers?store={store}
  --ingest-url URL  POST each result file to a Base44 function (token from ARENA_INGEST_TOKEN)
"""
import argparse
import concurrent.futures as cf
import copy
import datetime as dt
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
OUT = os.path.join(HERE, "out")

VARIANTS = {
    "baseline": "No change",
    "price_minus_10": "Price 10% lower",
    "free_express": "Free 2-day delivery on every order",
    "better_specs": "Full product details shown",
    "after_fix": "Approved offer applied",
}
ONE_FACT_VARIANTS = ["baseline", "price_minus_10", "free_express", "better_specs"]


def load_json(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


# ---------------------------------------------------------------- store state

def apply_variant(stores_doc, variant, offer=None):
    """Return a copy of the stores with exactly one fact changed on the target store."""
    doc = copy.deepcopy(stores_doc)
    target = next(s for s in doc["stores"] if s["slug"] == doc["target_store"])
    product = target["products"][0]
    if variant == "baseline":
        pass
    elif variant == "price_minus_10":
        product["price"] = round(product["price"] * 0.9, 2)
    elif variant == "free_express":
        ship = target["shipping"]
        ship["standard_days"] = ship["express_days"]
        ship["standard_cost"] = 0.0
        ship["express_cost"] = 0.0
    elif variant == "better_specs":
        product["detail_level"] = "full"
    elif variant == "after_fix":
        if not offer:
            raise SystemExit("after_fix needs --offer <file.json>")
        apply_offer(target, offer)
    else:
        raise SystemExit(f"unknown variant {variant}")
    return doc


def apply_offer(store, offer):
    """Apply an approved offer: {discount_pct, free_express, full_details, copy_text}."""
    product = store["products"][0]
    pct = float(offer.get("discount_pct") or 0)
    if pct:
        product["price"] = round(product["price"] * (1 - pct / 100), 2)
    if offer.get("free_express"):
        ship = store["shipping"]
        ship["standard_days"] = ship["express_days"]
        ship["standard_cost"] = 0.0
        ship["express_cost"] = 0.0
    if offer.get("full_details"):
        product["detail_level"] = "full"
    if offer.get("copy_text"):
        product["offer_text"] = offer["copy_text"]


def offer_view(store):
    """What a shopping agent sees for one store (the 'UCP-style' offer payload)."""
    ship = store["shipping"]
    items = []
    for p in store["products"]:
        full = p.get("detail_level") == "full"
        item = {
            "product_id": p["id"],
            "name": p["name"],
            "price_usd": p["price"],
            "in_stock": p.get("in_stock", True),
            "delivery_options": [
                {"method": "standard", "business_days": ship["standard_days"],
                 "cost_usd": ship["standard_cost"] if p["price"] < ship.get("free_shipping_min", 0) else 0.0},
                {"method": "express", "business_days": ship["express_days"], "cost_usd": ship["express_cost"]},
            ],
            "returns": store.get("returns"),
            "features": p["features"] if full else p["features"][:1],
        }
        if full:
            item["cushioning"] = p.get("cushioning")
        if p.get("offer_text"):
            item["offer"] = p["offer_text"]
        items.append(item)
    return {"store": store["slug"], "store_name": store["name"], "products": items}


def fetch_url_json(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


# ---------------------------------------------------------------- shoppers

TOOLS = [{"functionDeclarations": [
    {"name": "list_stores", "description": "List the online stores you can buy from.",
     "parameters": {"type": "object", "properties": {}}},
    {"name": "get_offers", "description": "Get a store's live products, prices, delivery options and returns.",
     "parameters": {"type": "object", "properties": {"store_slug": {"type": "string"}}, "required": ["store_slug"]}},
]}]

SYSTEM = (
    "You are an AI shopping assistant buying on behalf of this shopper: {name}. {brief}\n"
    "Use the tools to check every store's live offers before deciding. Base your choice only on the tool data. "
    "Pick exactly one product. When you are done, reply with ONLY a JSON object, no other text: "
    '{{"picked_store": "<store slug>", "product": "<product_id>", "reason": "<one sentence>"}}'
)

JSON_RE = re.compile(r"\{.*\}", re.S)


def parse_pick(text, slugs):
    m = JSON_RE.search(text or "")
    if not m:
        return None
    try:
        pick = json.loads(m.group(0))
    except json.JSONDecodeError:
        return None
    if pick.get("picked_store") not in slugs:
        return None
    return pick


def run_shopper(persona, question, stores_doc, offers_url=None, max_turns=8):
    import gemini
    slugs = [s["slug"] for s in stores_doc["stores"]]
    by_slug = {s["slug"]: s for s in stores_doc["stores"]}

    def call_tool(name, args):
        if name == "list_stores":
            return {"stores": [{"slug": s["slug"], "name": s["name"]} for s in stores_doc["stores"]]}
        if name == "get_offers":
            slug = (args or {}).get("store_slug")
            if slug not in by_slug:
                return {"error": f"unknown store {slug}", "valid": slugs}
            if offers_url:
                return fetch_url_json(offers_url.format(store=slug))
            return offer_view(by_slug[slug])
        return {"error": f"unknown tool {name}"}

    system = SYSTEM.format(name=persona["name"], brief=persona["brief"])
    contents = [{"role": "user", "parts": [{"text": question}]}]
    tool_log = []
    retried = False
    for _ in range(max_turns):
        content = gemini.first_content(gemini.generate(contents, system=system, tools=TOOLS))
        calls = gemini.function_calls(content)
        if calls:
            contents.append(content)
            parts = []
            for c in calls:
                tool_log.append({"tool": c["name"], "args": c.get("args", {})})
                parts.append({"functionResponse": {"name": c["name"], "response": call_tool(c["name"], c.get("args"))}})
            contents.append({"role": "user", "parts": parts})
            continue
        pick = parse_pick(gemini.text_of(content), slugs)
        if pick:
            return {"picked_store": pick["picked_store"], "product": pick.get("product"),
                    "reason": pick.get("reason", ""), "tool_calls": tool_log, "error": None}
        if retried:
            break
        retried = True
        contents.append(content)
        contents.append({"role": "user", "parts": [{"text": "Reply with only the JSON object."}]})
    return {"picked_store": None, "product": None, "reason": "", "tool_calls": tool_log,
            "error": "no valid pick (counted as no pick)"}


def fake_shopper(persona, question, stores_doc, **_):
    """Offline stand-in for plumbing tests only. Never use for demo numbers."""
    weights = {"busy_parent": (1, 3, 1), "marathoner": (1, 1, 3), "student": (3, 1, 1), "gift_buyer": (1, 3, 1),
               "commuter": (1, 2, 1), "beginner": (1, 1, 2), "review_reader": (1, 1, 3), "deal_hunter": (3, 1, 1),
               "eco_buyer": (1, 1, 2), "loyal_runner": (1, 1, 1)}.get(persona["id"], (1, 1, 1))
    best, best_score, why = None, None, ""
    for s in stores_doc["stores"]:
        v = offer_view(s)["products"][0]
        std = v["delivery_options"][0]
        total = v["price_usd"] + std["cost_usd"]
        score = (weights[0] * (150 - total) / 10 + weights[1] * (5 - std["business_days"])
                 + weights[2] * len(v["features"]))
        if best_score is None or score > best_score:
            best, best_score = s["slug"], score
            why = f"best mix of price ${total:.0f}, {std['business_days']}-day delivery and {len(v['features'])} listed features"
    return {"picked_store": best, "product": None, "reason": why, "tool_calls": [], "error": None}


# ---------------------------------------------------------------- runs

def run_variant(variant, offer=None, runs=1, fake=False, offers_url=None, workers=10):
    stores_doc = load_json("stores.json")
    personas_doc = load_json("personas.json")
    doc = apply_variant(stores_doc, variant, offer)
    target = doc["target_store"]
    shopper = fake_shopper if fake else run_shopper
    jobs = [p for p in personas_doc["personas"] for _ in range(runs)]
    started = now()
    results = []
    with cf.ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(shopper, p, personas_doc["question"], doc, offers_url=offers_url): p for p in jobs}
        for fut in cf.as_completed(futs):
            p = futs[fut]
            try:
                r = fut.result()
            except Exception as e:  # keep the run going; record the failure honestly
                r = {"picked_store": None, "product": None, "reason": "", "tool_calls": [], "error": str(e)[:300]}
            results.append({"persona_id": p["id"], "persona_name": p["name"], **r})
    order = {p["id"]: i for i, p in enumerate(personas_doc["personas"])}
    results.sort(key=lambda r: order.get(r["persona_id"], 99))
    wins = sum(1 for r in results if r["picked_store"] == target)
    target_store = next(s for s in doc["stores"] if s["slug"] == target)
    import gemini
    return {
        "variant": variant,
        "variant_label": VARIANTS.get(variant, variant),
        "mode": "fake" if fake else "live",
        "model": None if fake else gemini.model_name(),
        "question": personas_doc["question"],
        "target_store": target,
        "target_view": offer_view(target_store),
        "offer": offer,
        "started_at": started,
        "finished_at": now(),
        "results": results,
        "wins": wins,
        "total": len(results),
        "no_picks": sum(1 for r in results if not r["picked_store"]),
        "win_rate": round(wins / len(results), 3) if results else 0.0,
    }


def save(result, ingest_url=None):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"arena_{result['variant']}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    if ingest_url:
        headers = {"Content-Type": "application/json"}
        token = os.environ.get("ARENA_INGEST_TOKEN")
        if token:
            headers["Authorization"] = f"Bearer {token}"
        req = urllib.request.Request(ingest_url, data=json.dumps(result).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=30) as resp:
            resp.read()
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--variant", choices=list(VARIANTS), default="baseline")
    ap.add_argument("--all", action="store_true", help="run baseline and the 3 one-fact variants")
    ap.add_argument("--offer", help="approved offer JSON (for after_fix)")
    ap.add_argument("--runs", type=int, default=1)
    ap.add_argument("--fake", action="store_true", help="offline plumbing test; results are marked fake")
    ap.add_argument("--offers-url")
    ap.add_argument("--ingest-url")
    args = ap.parse_args()

    offer = None
    if args.offer:
        with open(args.offer, encoding="utf-8") as f:
            offer = json.load(f)
    variants = ONE_FACT_VARIANTS if args.all else [args.variant]
    summary = []
    for v in variants:
        r = run_variant(v, offer=offer, runs=args.runs, fake=args.fake, offers_url=args.offers_url)
        path = save(r, args.ingest_url)
        summary.append({"variant": v, "label": r["variant_label"], "wins": r["wins"], "total": r["total"],
                        "no_picks": r["no_picks"], "win_rate": r["win_rate"], "mode": r["mode"], "file": os.path.basename(path)})
        print(f"{r['mode'].upper():4}  {v:15} {r['wins']:>2}/{r['total']:<2}  ({r['variant_label']})"
              + (f"  [{r['no_picks']} no pick]" if r["no_picks"] else ""))
        for row in r["results"]:
            mark = "*" if row["picked_store"] == r["target_store"] else " "
            print(f"   {mark} {row['persona_name'][:24]:24} -> {row['picked_store'] or '-':10} {row['reason'][:90]}")
    if args.all:
        os.makedirs(OUT, exist_ok=True)
        base = summary[0]["wins"]
        best = max(summary[1:], key=lambda s: s["wins"] - base)
        lever = best if best["wins"] > base else None
        with open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8") as f:
            json.dump({"created_at": now(), "mode": summary[0]["mode"], "variants": summary,
                       "lever": lever and lever["variant"], "lever_label": lever and lever["label"],
                       "lift": (lever["wins"] - base) if lever else 0}, f, indent=2)
        if lever:
            print(f"\nLever: {lever['label']} ({base}/{summary[0]['total']} -> {lever['wins']}/{lever['total']})")
        else:
            print(f"\nNo single change raised the win rate above baseline ({base}/{summary[0]['total']}).")
    return 0


if __name__ == "__main__":
    sys.path.insert(0, HERE)
    sys.exit(main())
