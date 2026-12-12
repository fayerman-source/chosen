# Counsel

Counsel is the legal check in Chosen. Strategist proposes a fix to a brand's offer or product page, Ledger checks the cost, and Counsel checks the fix is legal to publish before a human approves it.

Owner: Eli.

## Files

| Path | What it is |
|---|---|
| `SKILL.md` | Counsel's instructions, written to load as an Oasis workspace skill. Draft v0. |
| `rules/offer-rules.md` | 12 sourced rules for offers and product pages: "free", was/now pricing, shipping promises, urgency, reviews, "Made in USA". |
| `rules/influencer-rules.md` | 15 rules on endorsements, health claims, "#1" claims and comparisons, each with its source. |
| `tests/test-offers.md` | 16 labelled proposed fixes (10 fail, 6 pass) plus 2 hard cases. Each has the store facts that make it legal or not. |
| `tests/test-ads.md` | 15 labelled test posts (10 fail, 5 pass) plus 2 hard cases. |
| `score.py` | Runs every case in `tests/test-offers.json` through Counsel in a private Oasis test room and scores it. |
| `results/` | Score table and raw replies for each skill version. |
| `PROMPT_LOG.md` | One line per scored skill version. |
| `EVAL.md` | Method, results, analysis of every miss, limits and next steps. |


## How Counsel is scored

Each test case has an expected verdict and expected problems. We run every case through Counsel and count:

- caught: a bad fix that Counsel blocked
- missed: a bad fix that Counsel approved
- false alarm: a clean fix that Counsel blocked

Latest score (skill v2): `results/score-v2.md`. Method, misses and limits: `EVAL.md`.

## Contract with the rest of Chosen

Input: `fix_text`, `store_facts`, `category`. Output: JSON with `verdict` (`approve`, `block` or `needs_info`), `flags`, `missing_facts` and `compliant_rewrite`. See `SKILL.md` for the exact shape.

All brands in the rules and tests are made up. This is research for a hackathon build, not legal advice.
