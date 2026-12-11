"""Strategist: turn Arena results into one proposed offer, checked by the Ledger rules.

Reads out/arena_baseline.json plus each one-fact variant, maps every variant to an offer,
runs margin.check_offer on it (MAP price, loss, cost per extra sale vs cap) and ranks them:
passing offers first, then most extra wins, then lowest cost per extra sale.

Writes out/proposal.json (status "awaiting_human_approval"). Nothing is applied until a
human approves; --approve simulates that click and writes out/approved_offer.json in the
format `python arena.py --variant after_fix --offer out/approved_offer.json` expects.

Usage (from the arena/ folder):
  python strategist.py                 # propose, wait for a human
  python strategist.py --cap 18 --approve
  python strategist.py --include-fake  # also read --fake output (plumbing tests only)
"""
import argparse
import datetime as dt
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import margin  # noqa: E402

DEFAULT_OUT = os.path.join(HERE, "out")
DEFAULT_STORES = os.path.join(HERE, "data", "stores.json")

# One offer per one-fact variant. Plain copy only: no "#1", "best" or "guaranteed" claims.
OFFERS = {
    "price_minus_10": {"discount_pct": 10, "free_express": False, "full_details": False,
                       "copy_text": "10% off the regular price"},
    "free_express": {"discount_pct": 0, "free_express": True, "full_details": False,
                     "copy_text": "Free 2-day delivery on every order"},
    "better_specs": {"discount_pct": 0, "free_express": False, "full_details": True,
                     "copy_text": "Full product details: foam, fit and features listed"},
    "discount_plus_express": {"discount_pct": 10, "free_express": True, "full_details": False,
                              "copy_text": "10% off plus free 2-day delivery"},
}
CANDIDATES = list(OFFERS)


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def target_product(stores_path=DEFAULT_STORES):
    """The numbers the Ledger needs from the target test store."""
    with open(stores_path, encoding="utf-8") as f:
        doc = json.load(f)
    store = next(s for s in doc["stores"] if s["slug"] == doc["target_store"])
    p = store["products"][0]
    return {"store": store["slug"], "price": p["price"], "unit_cost": p["unit_cost"],
            "map_price": p.get("map_price"), "express_cost": store["shipping"]["express_cost"]}


def read_result(out_dir, variant):
    path = os.path.join(out_dir, f"arena_{variant}.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _rank_key(c):
    chk = c["check"]
    cpes = chk["cost_per_extra_sale"]
    return (0 if chk["passed"] else 1, -(c["wins_after"] - c["wins_before"]),
            math.inf if cpes is None else cpes)


def propose(out_dir=DEFAULT_OUT, stores_path=DEFAULT_STORES, cap=18.0, include_fake=False):
    """Build the proposal dict (does not write anything)."""
    base = read_result(out_dir, "baseline")
    if base is None:
        raise SystemExit(f"missing {os.path.join(out_dir, 'arena_baseline.json')}; run the Arena first")
    if base.get("mode") == "fake" and not include_fake:
        raise SystemExit("arena_baseline.json is fake (plumbing test) output; pass --include-fake to use it")
    t = target_product(stores_path)
    candidates, skipped = [], []
    for v in CANDIDATES:
        r = read_result(out_dir, v)
        if r is None:
            skipped.append({"variant": v, "reason": "no result file"})
            continue
        if r.get("mode") == "fake" and not include_fake:
            skipped.append({"variant": v, "reason": "fake mode (plumbing test only)"})
            continue
        if r.get("total") != base.get("total"):
            skipped.append({"variant": v, "reason": f"{r.get('total')} shoppers vs {base.get('total')} in baseline"})
            continue
        offer = dict(OFFERS[v])
        check = margin.check_offer(
            price=t["price"], discount_pct=offer["discount_pct"], free_express=offer["free_express"],
            express_cost=t["express_cost"], unit_cost=t["unit_cost"], map_price=t["map_price"],
            cap=cap, wins_before=base["wins"], wins_after=r["wins"])
        candidates.append({"variant": v, "mode": r.get("mode"), "offer": offer, "wins_before": base["wins"],
                           "wins_after": r["wins"], "total": r.get("total"), "check": check})
    candidates.sort(key=_rank_key)
    best = candidates[0] if candidates and candidates[0]["check"]["passed"] else None
    return {
        "created_at": now(),
        "cap": cap,
        "target_store": t["store"],
        "baseline": {"wins": base["wins"], "total": base.get("total"), "mode": base.get("mode")},
        "candidates": candidates,
        "skipped": skipped,
        "proposed": best,
        "status": "awaiting_human_approval" if best else "nothing_to_approve",
    }


def approved_offer(proposal):
    """The file arena.py --offer reads: {discount_pct, free_express, full_details, copy_text}."""
    o = proposal["proposed"]["offer"]
    return {"discount_pct": o["discount_pct"], "free_express": o["free_express"],
            "full_details": o["full_details"], "copy_text": o["copy_text"]}


def write_json(path, doc):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2)


def run(out_dir=DEFAULT_OUT, stores_path=DEFAULT_STORES, cap=18.0, include_fake=False, approve=False):
    """Propose, write proposal.json and (only with approve) approved_offer.json. Returns the proposal."""
    proposal = propose(out_dir, stores_path, cap, include_fake)
    if approve and proposal["proposed"]:
        proposal["status"] = "approved"
        proposal["approved_at"] = now()
        write_json(os.path.join(out_dir, "approved_offer.json"), approved_offer(proposal))
    write_json(os.path.join(out_dir, "proposal.json"), proposal)
    return proposal


def ledger_table(proposal):
    lines = [f"Ledger check (cap ${proposal['cap']:.2f} per extra sale)",
             f"{'variant':15} {'wins':>8}  {'cost/order':>10}  {'per extra sale':>14}  verdict"]
    for c in proposal["candidates"]:
        chk = c["check"]
        cpes = "no lift" if chk["cost_per_extra_sale"] is None else f"${chk['cost_per_extra_sale']:.2f}"
        verdict = "PASS" if chk["passed"] else "BLOCKED: " + "; ".join(chk["reasons"])
        lines.append(f"{c['variant']:15} {c['wins_before']:>3} -> {c['wins_after']:<2}  "
                     f"${chk['offer_cost_per_order']:>9.2f}  {cpes:>14}  {verdict}")
    for s in proposal["skipped"]:
        lines.append(f"{s['variant']:15} skipped: {s['reason']}")
    p = proposal["proposed"]
    lines.append("")
    lines.append(f"Proposed: {p['variant']} (\"{p['offer']['copy_text']}\")" if p
                 else "Proposed: nothing; no offer passed the guardrails")
    lines.append(f"Status: {proposal['status']}")
    return "\n".join(lines)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cap", type=float, default=18.0, help="max cost per extra sale in USD")
    ap.add_argument("--out-dir", default=DEFAULT_OUT)
    ap.add_argument("--stores", default=DEFAULT_STORES)
    ap.add_argument("--include-fake", action="store_true", help="also read fake (plumbing test) results")
    ap.add_argument("--approve", action="store_true", help="simulate the human approval click")
    a = ap.parse_args(argv)
    proposal = run(a.out_dir, a.stores, a.cap, a.include_fake, a.approve)
    print(ledger_table(proposal))
    if a.approve and proposal["proposed"]:
        print(f"Wrote {os.path.join(a.out_dir, 'approved_offer.json')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
