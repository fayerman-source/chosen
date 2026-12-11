"""Audit: send the frozen real shopping questions to Gemini with Google Search grounding
and measure Share-of-Agent: which brands it recommends, which it picks first, and why.

Usage (from arena/):
  python audit.py --limit 5        # quick check
  python audit.py                  # all questions in data/questions.json -> out/audit.json
  python audit.py --ingest-url URL # also POST the result to a Base44 function
"""
import argparse
import collections
import concurrent.futures as cf
import datetime as dt
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gemini  # noqa: E402

BRANDS = {
    "Nike": r"\bNike\b", "Adidas": r"\badidas\b", "Brooks": r"\bBrooks\b", "HOKA": r"\bHOKA\b",
    "ASICS": r"\bASICS\b", "New Balance": r"\bNew Balance\b", "Saucony": r"\bSaucony\b",
    "On": r"\bOn (?:Cloud\w*|Running)\b", "Puma": r"\bPuma\b", "Mizuno": r"\bMizuno\b", "Altra": r"\bAltra\b",
    "Under Armour": r"\bUnder Armour\b", "Reebok": r"\bReebok\b", "Skechers": r"\bSkechers\b",
    "Salomon": r"\bSalomon\b", "Topo Athletic": r"\bTopo\b", "Diadora": r"\bDiadora\b", "Karhu": r"\bKarhu\b",
}
BRAND_RE = {b: re.compile(p, re.I) for b, p in BRANDS.items()}
REASONS = {
    "price / value": r"\b(price|value|budget|afford|cheap|deal|discount|\$\d+)",
    "delivery / shipping": r"\b(deliver|shipping|ships|arriv|in stock|stock)",
    "cushioning / comfort": r"\b(cushion|comfort|soft|plush|foam)",
    "reviews / reputation": r"\b(review|rated|rating|popular|reputation|trusted|favorite)",
    "durability": r"\b(durab|last|mileage|miles)",
    "fit": r"\b(fit|wide|width|toe box)",
    "weight": r"\b(light|weight)",
}
REASON_RE = {k: re.compile(v, re.I) for k, v in REASONS.items()}
TOP_RE = re.compile(r"TOP PICK:\s*(.+?)\s*\|\s*REASON:\s*(.+)", re.I)

PROMPT = (
    "{q}\n\nAnswer the way a helpful AI shopping assistant would for a US shopper. Recommend specific shoes "
    "(brand and model) using current information. End your answer with exactly one final line in this format:\n"
    "TOP PICK: <Brand> <Model> | REASON: <one short reason>"
)


def brands_in(text):
    return [b for b, rx in BRAND_RE.items() if rx.search(text or "")]


def ask(question):
    resp = gemini.generate([{"role": "user", "parts": [{"text": PROMPT.format(q=question["text"])}]}],
                           tools=[{"google_search": {}}])
    cand = (resp.get("candidates") or [{}])[0]
    text = gemini.text_of(cand.get("content") or {})
    m = TOP_RE.search(text)
    top_text, reason = (m.group(1).strip(), m.group(2).strip()) if m else (None, None)
    top_brands = brands_in(top_text) if top_text else []
    grounding = cand.get("groundingMetadata") or {}
    chunks = grounding.get("groundingChunks") or []
    return {
        "id": question["id"], "question": question["text"],
        "top_pick": top_text, "top_pick_brand": top_brands[0] if top_brands else None,
        "reason": reason,
        "reason_tags": [k for k, rx in REASON_RE.items() if reason and rx.search(reason)],
        "brands_mentioned": brands_in(text),
        "sources": [{"title": (c.get("web") or {}).get("title"), "uri": (c.get("web") or {}).get("uri")} for c in chunks][:8],
        "grounded": bool(chunks),
        "answer": text[:4000],
        "error": None if m else "no TOP PICK line",
    }


def summarize(rows):
    ok = [r for r in rows if r.get("top_pick_brand")]
    n_all = len(rows)
    top = collections.Counter(r["top_pick_brand"] for r in ok)
    mentions = collections.Counter(b for r in rows for b in set(r.get("brands_mentioned") or []))
    reasons = collections.Counter(t for r in ok for t in r.get("reason_tags") or [])
    share = [{"brand": b, "top_picks": c, "top_pick_share": round(c / len(ok), 3) if ok else 0.0,
              "mentioned_in": mentions[b], "mention_share": round(mentions[b] / n_all, 3) if n_all else 0.0}
             for b, c in top.most_common()]
    for b, c in mentions.most_common():
        if b not in top:
            share.append({"brand": b, "top_picks": 0, "top_pick_share": 0.0, "mentioned_in": c,
                          "mention_share": round(c / n_all, 3)})
    headline = None
    if share and ok:
        lead = share[0]
        headline = (f"{lead['brand']} was the AI's top pick in {lead['top_picks']} of {len(ok)} shopping questions "
                    f"({lead['top_pick_share']:.0%}); {len(top)} brands ever got the top spot.")
    return {"questions": n_all, "answered_with_top_pick": len(ok),
            "grounded": sum(1 for r in rows if r.get("grounded")),
            "errors": sum(1 for r in rows if r.get("error")),
            "share_of_agent": share, "top_pick_reasons": reasons.most_common(),
            "headline_candidate": headline}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--limit", type=int)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--ingest-url")
    a = ap.parse_args()
    with open(os.path.join(HERE, "data", "questions.json"), encoding="utf-8") as f:
        qs = json.load(f)["questions"]
    if a.limit:
        qs = qs[:a.limit]
    rows = []
    with cf.ThreadPoolExecutor(max_workers=a.workers) as pool:
        futs = {pool.submit(ask, q): q for q in qs}
        for i, fut in enumerate(cf.as_completed(futs), 1):
            q = futs[fut]
            try:
                r = fut.result()
            except Exception as e:  # record failures; never drop a question silently
                r = {"id": q["id"], "question": q["text"], "top_pick": None, "top_pick_brand": None,
                     "brands_mentioned": [], "grounded": False, "error": str(e)[:300]}
            rows.append(r)
            print(f"[{i}/{len(qs)}] {r['id']} -> {r.get('top_pick') or r.get('error')}")
    rows.sort(key=lambda r: r["id"])
    result = {"created_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
              "model": gemini.model_name(), "mode": "live", "summary": summarize(rows), "rows": rows}
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    path = os.path.join(HERE, "out", "audit.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    if a.ingest_url:
        req = urllib.request.Request(a.ingest_url, data=json.dumps(result).encode("utf-8"),
                                     headers={"Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=30).read()
    s = result["summary"]
    print(f"\n{s['answered_with_top_pick']}/{s['questions']} answered, {s['grounded']} grounded, {s['errors']} errors")
    for row in s["share_of_agent"][:8]:
        print(f"  {row['brand']:14} top pick {row['top_picks']:>3} ({row['top_pick_share']:.0%})  mentioned in {row['mentioned_in']}")
    print("Top-pick reasons:", s["top_pick_reasons"])
    print("Headline:", s["headline_candidate"])
    print("Saved", path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
