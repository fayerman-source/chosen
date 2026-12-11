"""Margin math and guardrails (the same rules Ledger applies).

cost per extra sale = offer cost per order x wins after / (wins after - wins before)

The offer goes to every buyer, including the ones you would have won anyway,
so the cost is divided by the extra wins only.

Usage:
  python margin.py --offer-cost 21 --before 2 --after 9 --cap 18
  python margin.py --from-arena out/arena_baseline.json out/arena_free_express.json --offer-cost 6 --cap 18
"""
import argparse
import json
import math
import sys


def cost_per_extra_sale(offer_cost_per_order, wins_before, wins_after):
    """Return cost per extra sale, or math.inf when the offer wins no extra sales."""
    if offer_cost_per_order < 0:
        raise ValueError("offer cost per order can't be negative")
    extra = wins_after - wins_before
    if extra <= 0:
        return math.inf
    return offer_cost_per_order * wins_after / extra


def offer_cost_per_order(price, discount_pct=0.0, free_express=False, express_cost=0.0):
    """What the brand gives away on every order under this offer."""
    return round(price * discount_pct / 100 + (express_cost if free_express else 0.0), 2)


def check_offer(*, price, discount_pct, free_express, express_cost, unit_cost, map_price,
                cap, wins_before, wins_after, has_shipping_data=True, in_category=True):
    """Apply the guardrails. Returns a dict with pass/fail, reasons and the numbers."""
    reasons = []
    cost = offer_cost_per_order(price, discount_pct, free_express, express_cost)
    cpes = cost_per_extra_sale(cost, wins_before, wins_after)
    new_price = round(price * (1 - discount_pct / 100), 2)
    margin_after = new_price - unit_cost - (express_cost if free_express else 0.0)
    if not in_category:
        reasons.append("product is outside the category")
    if not has_shipping_data:
        reasons.append("missing shipping data")
    if map_price is not None and new_price < map_price:
        reasons.append(f"price ${new_price:.2f} is below the minimum advertised price ${map_price:.2f}")
    if margin_after <= 0:
        reasons.append(f"sells at a loss (margin ${margin_after:.2f} per order)")
    if math.isinf(cpes):
        reasons.append("no extra sales in the Arena, so the offer can't pay back")
    elif cpes > cap:
        reasons.append(f"cost per extra sale ${cpes:.2f} is over the ${cap:.2f} cap")
    return {
        "passed": not reasons,
        "reasons": reasons,
        "offer_cost_per_order": cost,
        "wins_before": wins_before,
        "wins_after": wins_after,
        "cost_per_extra_sale": None if math.isinf(cpes) else round(cpes, 2),
        "cap": cap,
        "new_price": new_price,
        "margin_per_order_after": round(margin_after, 2),
        "formula": f"{cost:.2f} x {wins_after} / ({wins_after} - {wins_before})",
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offer-cost", type=float, required=True, help="offer cost per order in USD")
    ap.add_argument("--before", type=int)
    ap.add_argument("--after", type=int)
    ap.add_argument("--from-arena", nargs=2, metavar=("BEFORE_JSON", "AFTER_JSON"))
    ap.add_argument("--cap", type=float, default=18.0)
    a = ap.parse_args()
    if a.from_arena:
        runs = []
        for p in a.from_arena:
            with open(p, encoding="utf-8") as f:
                runs.append(json.load(f))
        b, af = runs
        problems = [m for m in (
            "a run is fake" if "fake" in (b.get("mode"), af.get("mode")) else None,
            "different shopper counts" if b.get("total") != af.get("total") else None,
            "different models" if b.get("model") != af.get("model") else None,
            "a run has API errors" if b.get("api_errors") or af.get("api_errors") else None) if m]
        if problems:
            ap.error("these runs can't be compared: " + ", ".join(problems))
        a.before, a.after = b["wins"], af["wins"]
    if a.before is None or a.after is None:
        ap.error("give --before/--after or --from-arena")
    c = cost_per_extra_sale(a.offer_cost, a.before, a.after)
    verdict = "BLOCKED" if math.isinf(c) or c > a.cap else "APPROVED"
    shown = "no extra sales" if math.isinf(c) else f"${c:.2f}"
    print(f"{a.offer_cost:.2f} x {a.after} / ({a.after} - {a.before}) = {shown} per extra sale (cap ${a.cap:.2f}): {verdict}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
