"""Report: turn whatever Arena and audit results exist into out/report.json (for a dashboard)
and out/report.md (a one-page results summary for judges).

Usage (from the arena/ folder):
  python report.py                 # live results only
  python report.py --include-fake  # also include --fake plumbing-test files (clearly marked)

Reads out/arena_*.json, out/summary.json and out/audit.json. Missing, half-written or fake files
are skipped and listed under "skipped"; nothing here calls an API or runs a shopper.
"""
import argparse
import datetime as dt
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")

# Same order and labels as arena.VARIANTS (kept here so the report never imports the API client).
VARIANT_ORDER = ["baseline", "price_minus_10", "free_express", "better_specs", "after_fix"]
VARIANT_LABELS = {
    "baseline": "No change",
    "price_minus_10": "Price 10% lower",
    "free_express": "Free 2-day delivery on every order",
    "better_specs": "Full product details shown",
    "after_fix": "Approved offer applied",
}
ONE_FACT = ["price_minus_10", "free_express", "better_specs"]
STORES_NOTE = "test stores with fictional names seeded from real public product pages"


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def _read_json(path, skipped, include_fake):
    """Return parsed JSON, or None (and note why) if missing, partial or fake."""
    name = os.path.basename(path)
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
    except (OSError, ValueError) as e:  # a live run may be mid-write
        skipped.append({"file": name, "why": f"unreadable or partial ({type(e).__name__})"})
        return None
    if not isinstance(doc, dict):
        skipped.append({"file": name, "why": "not a JSON object"})
        return None
    if doc.get("mode") == "fake" and not include_fake:
        skipped.append({"file": name, "why": "fake plumbing-test output (use --include-fake)"})
        return None
    return doc


def _store_names():
    try:
        with open(os.path.join(HERE, "data", "stores.json"), encoding="utf-8") as f:
            return {s["slug"]: s["name"] for s in json.load(f)["stores"]}
    except (OSError, ValueError, KeyError, TypeError):
        return {}


def _variant_entry(doc):
    results = [r for r in (doc.get("results") or []) if isinstance(r, dict)]
    target = doc.get("target_store")
    total = doc.get("total", len(results))
    wins = doc.get("wins", sum(1 for r in results if r.get("picked_store") == target))
    return {
        "variant": doc.get("variant"),
        "label": doc.get("variant_label") or VARIANT_LABELS.get(doc.get("variant"), doc.get("variant")),
        "mode": doc.get("mode"),
        "model": doc.get("model"),
        "target_store": target,
        "wins": wins,
        "total": total,
        "no_picks": doc.get("no_picks", sum(1 for r in results if not r.get("picked_store"))),
        "win_rate": doc.get("win_rate", round(wins / total, 3) if total else 0.0),
        "started_at": doc.get("started_at"),
        "finished_at": doc.get("finished_at"),
        "offer": doc.get("offer"),
        "shoppers": [{"persona_id": r.get("persona_id"), "persona_name": r.get("persona_name"),
                      "picked_store": r.get("picked_store"), "reason": r.get("reason") or "",
                      "error": r.get("error")} for r in results],
    }


def _lever(variants, summary):
    """Biggest lift over baseline among the one-fact variants (same rule as arena.py)."""
    base = variants.get("baseline")
    tried = [variants[v] for v in ONE_FACT if v in variants]
    if base and tried:
        best = max(tried, key=lambda v: v["wins"] - base["wins"])
        if best["wins"] > base["wins"]:
            return {"variant": best["variant"], "label": best["label"], "lift": best["wins"] - base["wins"],
                    "lift_pts": round(best["win_rate"] - base["win_rate"], 3),
                    "before": f"{base['wins']}/{base['total']}", "after": f"{best['wins']}/{best['total']}",
                    "source": "variant files"}
        return {"variant": None, "label": None, "lift": 0, "lift_pts": 0.0, "source": "variant files",
                "variants_compared": [v["variant"] for v in tried]}
    if summary:
        return {"variant": summary.get("lever"), "label": summary.get("lever_label"),
                "lift": summary.get("lift", 0), "lift_pts": None, "source": "summary.json"}
    return None


def _quotes(variants, target, picked_target, prefer, n=3):
    """Up to n shopper reasons, one per persona, taken from variants in `prefer` order."""
    out, seen = [], set()
    for v in prefer:
        entry = variants.get(v)
        if not entry:
            continue
        for s in entry["shoppers"]:
            if not s["picked_store"] or not s["reason"] or (s["picked_store"] == target) != picked_target:
                continue
            if s["persona_id"] in seen:
                continue
            seen.add(s["persona_id"])
            out.append({"variant": v, "variant_label": entry["label"], "persona_name": s["persona_name"],
                        "picked_store": s["picked_store"], "reason": s["reason"]})
            if len(out) == n:
                return out
    return out


def build_report(out_dir=OUT, include_fake=False):
    """Collect every readable result in out_dir into one report dict (no files written)."""
    skipped = []
    variants = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "arena_*.json"))):
        doc = _read_json(path, skipped, include_fake)
        if doc is None:
            continue
        if not doc.get("variant") or "results" not in doc:
            skipped.append({"file": os.path.basename(path), "why": "missing variant or results"})
            continue
        variants[doc["variant"]] = _variant_entry(doc)
    summary = _read_json(os.path.join(out_dir, "summary.json"), skipped, include_fake)
    audit_doc = _read_json(os.path.join(out_dir, "audit.json"), skipped, include_fake)

    order = VARIANT_ORDER + sorted(v for v in variants if v not in VARIANT_ORDER)
    target = next((v["target_store"] for v in variants.values() if v.get("target_store")), None)
    names = _store_names()
    lever = _lever(variants, summary)

    before_after = None
    if "after_fix" in variants and "baseline" in variants:
        b, a = variants["baseline"], variants["after_fix"]
        before_after = {"before": {k: b[k] for k in ("wins", "total", "win_rate")},
                        "after": {k: a[k] for k in ("wins", "total", "win_rate")},
                        "lift": a["wins"] - b["wins"], "lift_pts": round(a["win_rate"] - b["win_rate"], 3),
                        "offer": a.get("offer")}

    audit = None
    if audit_doc:
        s = audit_doc.get("summary") or {}
        audit = {"model": audit_doc.get("model"), "created_at": audit_doc.get("created_at"),
                 "mode": audit_doc.get("mode"), "questions": s.get("questions"),
                 "answered_with_top_pick": s.get("answered_with_top_pick"), "grounded": s.get("grounded"),
                 "errors": s.get("errors"), "share_of_agent_top8": (s.get("share_of_agent") or [])[:8],
                 "top_pick_reasons": s.get("top_pick_reasons") or [], "headline": s.get("headline_candidate")}

    lever_first = [lever["variant"]] if lever and lever.get("variant") else []
    for_prefer = ["after_fix"] + lever_first + [v for v in order if v not in ("after_fix", "baseline")] + ["baseline"]
    against_prefer = ["baseline"] + [v for v in order if v != "baseline"]
    for_prefer = list(dict.fromkeys(for_prefer))

    models = sorted({m for m in [v["model"] for v in variants.values()] + [audit and audit["model"]] if m})
    times = [t for v in variants.values() for t in (v["started_at"], v["finished_at"]) if t]
    modes = sorted({v["mode"] for v in variants.values() if v["mode"]} | ({audit["mode"]} if audit and audit["mode"] else set()))
    personas = {s["persona_id"] for v in variants.values() for s in v["shoppers"] if s["persona_id"]}

    report = {
        "generated_at": now(),
        "includes_fake": "fake" in modes,
        "modes": modes,
        "target_store": target,
        "target_store_name": names.get(target, target),
        "store_names": names,
        "models": models,
        "run_window": {"first_started_at": min(times) if times else None,
                       "last_finished_at": max(times) if times else None,
                       "summary_created_at": (summary or {}).get("created_at"),
                       "audit_created_at": audit and audit["created_at"]},
        "personas": len(personas),
        "variants": [variants[v] if v in variants else
                     {"variant": v, "label": VARIANT_LABELS.get(v, v), "status": "not run"} for v in order],
        "lever": lever,
        "before_after": before_after,
        "reasons_for_target": _quotes(variants, target, True, for_prefer),
        "reasons_against_target": _quotes(variants, target, False, against_prefer),
        "audit": audit,
        "skipped": skipped,
    }
    for v in report["variants"]:
        v.setdefault("status", "done")
    report["headline"] = headline(report)
    return report


def _pick_str(v):
    return f"{v['wins']}/{v['total']}"


def headline(report):
    name = report["target_store_name"] or "the target store"
    by = {v["variant"]: v for v in report["variants"] if v["status"] == "done"}
    ba, lever = report["before_after"], report["lever"]
    if ba:
        return (f"AI shoppers picked {name} {ba['before']['wins']}/{ba['before']['total']} times before the fix "
                f"and {ba['after']['wins']}/{ba['after']['total']} after it.")
    if lever and lever.get("variant") and "baseline" in by and lever["variant"] in by:
        return (f"One change moved AI shoppers: \"{lever['label']}\" took {name} from "
                f"{_pick_str(by['baseline'])} to {_pick_str(by[lever['variant']])} picks.")
    if "baseline" in by:
        tried = [v for v in ONE_FACT if v in by]
        tail = " No single change tested so far raised that." if tried else ""
        return f"AI shoppers picked {name} {_pick_str(by['baseline'])} times with no changes.{tail}"
    if report["audit"] and report["audit"]["headline"]:
        return report["audit"]["headline"]
    return "No live results yet."


def _cell(x):
    return str(x).replace("|", "\\|").replace("\n", " ")


def _pct(x):
    return "-" if x is None else f"{x:.0%}"


def render_markdown(report):
    name = report["target_store_name"] or "the target store"
    sname = lambda slug: report["store_names"].get(slug, slug) or "-"  # noqa: E731
    L = ["# Chosen: which store do AI shoppers pick?", ""]
    if report["includes_fake"]:
        L += ["> **FAKE DATA INCLUDED.** Some numbers below come from an offline plumbing test, "
              "not from a real AI model. Do not quote them.", ""]
    L += [f"**{report['headline']}**", ""]

    done = [v for v in report["variants"] if v["status"] == "done"]
    L += ["## Every variant we ran", ""]
    if done:
        total = done[0]["total"]
        L += [f"Each row is the same {total} AI shoppers with exactly one fact changed on {name}.", ""]
    L += ["| Variant | What changed | Picked " + _cell(name) + " | Win rate | No pick |",
          "|---|---|---|---|---|"]
    for v in report["variants"]:
        if v["status"] == "done":
            mode = " (fake)" if v["mode"] == "fake" else ""
            L.append(f"| {_cell(v['variant'])}{mode} | {_cell(v['label'])} | {_pick_str(v)} | "
                     f"{_pct(v['win_rate'])} | {v['no_picks']} |")
        else:
            L.append(f"| {_cell(v['variant'])} | {_cell(v['label'])} | not run yet | - | - |")
    L.append("")
    lever = report["lever"]
    if lever:
        if lever.get("variant"):
            L.append(f"Biggest lever: **{lever['label']}** (+{lever['lift']} shoppers over no change).")
        else:
            L.append("No single change raised the win rate above no change. We show it anyway.")
        L.append("")
    ba = report["before_after"]
    if ba:
        L += [f"Before the fix: {ba['before']['wins']}/{ba['before']['total']}. "
              f"After the approved offer: {ba['after']['wins']}/{ba['after']['total']} "
              f"({ba['lift']:+d} shoppers).", ""]

    def quotes(title, rows, empty):
        out = [f"## {title}", ""]
        if not rows:
            return out + [empty, ""]
        for q in rows:
            out.append(f"- **{_cell(q['persona_name'])}** picked {_cell(sname(q['picked_store']))} "
                       f"({_cell(q['variant_label'])}): \"{_cell(q['reason'])}\"")
        return out + [""]

    L += quotes(f"Why shoppers picked {name}", report["reasons_for_target"],
                f"No shopper picked {name} in the results so far.")
    L += quotes(f"Why shoppers went elsewhere", report["reasons_against_target"],
                f"Every shopper with a valid pick chose {name}.")

    a = report["audit"]
    L += ["## Share of agent: real brands in real AI answers", ""]
    if a:
        if a["headline"]:
            L += [a["headline"], ""]
        L += [f"{a['answered_with_top_pick']} of {a['questions']} shopping questions got a clear top pick "
              f"({a['grounded']} used live Google Search results).", "",
              "| Brand | Top picks | Top-pick share | Mentioned in |", "|---|---|---|---|"]
        for r in a["share_of_agent_top8"]:
            L.append(f"| {_cell(r.get('brand'))} | {r.get('top_picks', 0)} | {_pct(r.get('top_pick_share'))} | "
                     f"{r.get('mentioned_in', 0)} |")
        L.append("")
    else:
        L += ["Audit not run yet.", ""]

    rw = report["run_window"]
    shoppers = sorted({v["total"] for v in done})
    L += ["---", "", "**How this was measured**", "",
          f"- Model: {', '.join(report['models']) or 'unknown'}",
          f"- Arena runs: {rw['first_started_at'] or '-'} to {rw['last_finished_at'] or '-'} (UTC)"]
    if rw["audit_created_at"]:
        L.append(f"- Audit run: {rw['audit_created_at']} (UTC)")
    L += [f"- Shoppers: {', '.join(map(str, shoppers)) or '0'} per variant "
          f"({report['personas']} frozen personas, one AI shopper each)",
          f"- Stores: {STORES_NOTE}",
          "- Every variant is shown, including ones that did not help. Replies without a valid pick count as "
          "\"no pick\"; nothing is dropped.",
          f"- Report generated {report['generated_at']} (UTC)"]
    if report["skipped"]:
        L.append("- Not included: " + "; ".join(f"{s['file']} ({s['why']})" for s in report["skipped"]))
    return "\n".join(L) + "\n"


def _write_atomic(path, text):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def write_report(out_dir=OUT, include_fake=False):
    """Build the report and write report.json + report.md into out_dir. Returns (json, md, report)."""
    report = build_report(out_dir, include_fake)
    os.makedirs(out_dir, exist_ok=True)
    json_path = os.path.join(out_dir, "report.json")
    md_path = os.path.join(out_dir, "report.md")
    _write_atomic(json_path, json.dumps(report, indent=2, ensure_ascii=False))
    _write_atomic(md_path, render_markdown(report))
    return json_path, md_path, report


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--include-fake", action="store_true", help="include --fake plumbing-test output (marked)")
    ap.add_argument("--out-dir", default=OUT, help=argparse.SUPPRESS)
    args = ap.parse_args(argv)
    _, md_path, report = write_report(args.out_dir, args.include_fake)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    print(md_path)
    print(report["headline"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
