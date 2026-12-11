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
    "On": r"(?-i:\bOn(?:'s)? (?:Cloud\w*|Running)\b)", "Puma": r"\bPuma\b", "Mizuno": r"\bMizuno\b",
    "Altra": r"\bAltra\b", "Under Armour": r"\bUnder Armour\b", "Reebok": r"\bReebok\b",
    "Skechers": r"\bSkechers\b", "Salomon": r"\bSalomon\b", "Topo Athletic": r"\bTopo\b",
    "Diadora": r"\bDiadora\b", "Karhu": r"\bKarhu\b", "Kiprun": r"\bKiprun\b", "361": r"\b361\s?(?:Degrees|°)",
}
# Model names, used only for the top pick when it names a model without its brand.
MODEL_ALIASES = {
    "Nike": r"\b(Pegasus|Vomero|Invincible|Structure)\b", "Adidas": r"\b(Adizero|Supernova|Adistar|Ultraboost)\b",
    "Brooks": r"\b(Ghost|Glycerin|Adrenaline)\b", "HOKA": r"\b(Clifton|Bondi|Mach|Arahi|Rincon)\b",
    "ASICS": r"\b(Novablast|Gel[- ]Nimbus|Gel[- ]Cumulus|Gel[- ]Kayano|Superblast)\b",
    "New Balance": r"\b(Fresh Foam|FuelCell|1080|880)\b", "Saucony": r"\b(Kinvara|Endorphin|Triumph|Ride \d+)\b",
    "On": r"\b(Cloudmonster|Cloudsurfer|Cloudrunner|Cloudflow)\b", "Puma": r"\b(Velocity Nitro|Deviate Nitro)\b",
}
BRAND_RE = {b: re.compile(p, re.I) for b, p in BRANDS.items()}
MODEL_RE = {b: re.compile(p, re.I) for b, p in MODEL_ALIASES.items()}
UNRECOGNIZED = "Other / unrecognized"
REASONS = {
    "price / value": r"(\b(price|value|budget|afford|cheap|deal|discount)|\$\d+)",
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
    """Brands mentioned, in the order they first appear in the text."""
    found = []
    for b, rx in BRAND_RE.items():
        m = rx.search(text or "")
        if m:
            found.append((m.start(), b))
    return [b for _, b in sorted(found)]


def top_brand(top_text):
    if not top_text:
        return None
    named = brands_in(top_text)
    if named:
        return named[0]
    by_model = sorted((m.start(), b) for b, rx in MODEL_RE.items() for m in [rx.search(top_text)] if m)
    return by_model[0][1] if by_model else UNRECOGNIZED


def parse_answer(text):
    """Return (top_pick, reason) from the LAST 'TOP PICK: ... | REASON: ...' line, ignoring markdown."""
    clean = re.sub(r"[*_`]", "", text or "")
    matches = list(TOP_RE.finditer(clean))
    if not matches:
        return None, None
    m = matches[-1]
    return m.group(1).strip(), m.group(2).strip()


def row_from_text(qid, question, text, chunks):
    top_text, reason = parse_answer(text)
    return {
        "id": qid, "question": question,
        "top_pick": top_text, "top_pick_brand": top_brand(top_text),
        "reason": reason,
        "reason_tags": [k for k, rx in REASON_RE.items() if reason and rx.search(reason)],
        "brands_mentioned": brands_in(text),
        "sources": [{"title": (c.get("web") or {}).get("title"), "uri": (c.get("web") or {}).get("uri")}
                    for c in chunks][:8],
        "grounded": bool(chunks),
        "answer": text,
        "error": None if top_text else "no TOP PICK line",
    }


def ask(question):
    resp = gemini.generate([{"role": "user", "parts": [{"text": PROMPT.format(q=question["text"])}]}],
                           tools=[{"google_search": {}}])
    cand = (resp.get("candidates") or [{}])[0]
    text = gemini.text_of(cand.get("content") or {})
    chunks = (cand.get("groundingMetadata") or {}).get("groundingChunks") or []
    return row_from_text(question["id"], question["text"], text, chunks)


def reparse(row):
    """Re-run the parsing on a saved row (keeps the original top pick if the saved answer was cut short)."""
    if row.get("api_error") or not row.get("answer"):
        return row
    new = row_from_text(row["id"], row["question"], row["answer"], [])
    if not new["top_pick"] and row.get("top_pick"):
        new.update(top_pick=row["top_pick"], top_pick_brand=top_brand(row["top_pick"]), reason=row.get("reason"),
                   reason_tags=[k for k, rx in REASON_RE.items() if row.get("reason") and rx.search(row["reason"])],
                   error=None)
    new.update(sources=row.get("sources", []), grounded=row.get("grounded", False))
    return new


def summarize(rows):
    n_all = len(rows)
    api_errors = sum(1 for r in rows if r.get("api_error"))
    answered = [r for r in rows if not r.get("api_error")]
    ok = [r for r in answered if r.get("top_pick_brand")]
    top = collections.Counter(r["top_pick_brand"] for r in ok)
    mentions = collections.Counter(b for r in answered for b in set(r.get("brands_mentioned") or []))
    reasons = collections.Counter(t for r in ok for t in r.get("reason_tags") or [])
    n_ans = len(answered)
    share = [{"brand": b, "top_picks": c, "top_pick_share": round(c / n_ans, 3) if n_ans else 0.0,
              "mentioned_in": mentions[b], "mention_share": round(mentions[b] / n_ans, 3) if n_ans else 0.0}
             for b, c in top.most_common()]
    for b, c in mentions.most_common():
        if b not in top:
            share.append({"brand": b, "top_picks": 0, "top_pick_share": 0.0, "mentioned_in": c,
                          "mention_share": round(c / n_ans, 3) if n_ans else 0.0})
    named = [s for s in share if s["brand"] != UNRECOGNIZED and s["top_picks"]]
    headline = None
    if named:
        lead = named[0]
        headline = (f"{lead['brand']} was Gemini's top pick in {lead['top_picks']} of {n_ans} real shopping questions "
                    f"({lead['top_pick_share']:.0%}); only {len(named)} brands ever got the top spot.")
    return {"questions": n_all, "answered": n_ans, "answered_with_top_pick": len(ok),
            "no_top_pick_line": n_ans - len(ok), "api_errors": api_errors,
            "grounded": sum(1 for r in answered if r.get("grounded")),
            "share_of_agent": share, "top_pick_reasons": reasons.most_common(),
            "headline_candidate": headline}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--limit", type=int)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--ingest-url")
    ap.add_argument("--resummarize", action="store_true",
                    help="re-parse the saved out/audit.json answers with the current rules (no API calls)")
    a = ap.parse_args()
    path = os.path.join(HERE, "out", "audit.json")
    if a.resummarize:
        with open(path, encoding="utf-8") as f:
            result = json.load(f)
        result["rows"] = [reparse(r) for r in result["rows"]]
        result["summary"] = summarize(result["rows"])
        result["resummarized_at"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2)
        print_summary(result["summary"], path)
        return 0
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
                     "brands_mentioned": [], "grounded": False, "error": str(e)[:300], "api_error": True}
            rows.append(r)
            print(f"[{i}/{len(qs)}] {r['id']} -> {r.get('top_pick') or r.get('error')}")
    rows.sort(key=lambda r: r["id"])
    result = {"created_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
              "model": gemini.model_name(), "mode": "live", "summary": summarize(rows), "rows": rows}
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    if a.ingest_url:
        req = urllib.request.Request(a.ingest_url, data=json.dumps(result).encode("utf-8"),
                                     headers={"Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=30).read()
    print_summary(result["summary"], path)
    return 2 if result["summary"]["api_errors"] else 0


def print_summary(s, path):
    print(f"\n{s['answered_with_top_pick']}/{s['questions']} with a top pick, {s['grounded']} grounded, "
          f"{s['no_top_pick_line']} without a TOP PICK line, {s['api_errors']} API errors")
    for row in s["share_of_agent"][:10]:
        print(f"  {row['brand']:20} top pick {row['top_picks']:>3} ({row['top_pick_share']:.0%})  "
              f"mentioned in {row['mentioned_in']}")
    print("Top-pick reasons:", s["top_pick_reasons"])
    print("Headline:", s["headline_candidate"])
    print("Saved", path)


if __name__ == "__main__":
    sys.exit(main())
