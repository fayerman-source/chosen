# Counsel

Counsel is the legal check in Chosen. Strategist proposes a fix to a brand's offer or product page, Ledger checks the cost, and Counsel checks the fix is legal to publish before a human approves it.

Owner: Eli.

## Files

| Path | What it is |
|---|---|
| `SKILL.md` | Counsel's instructions, written to load as an Oasis workspace skill. Draft v0. |
| `rules/influencer-rules.md` | 15 rules on endorsements, health claims, "#1" claims and comparisons, each with its source. |
| `tests/test-ads.md` | 15 labelled test posts (10 fail, 5 pass) plus 2 hard cases. |

Coming next: `rules/offer-rules.md` (rules for "free", was/now pricing, delivery promises, urgency, reviews) and `tests/test-offers.md` (labelled proposed fixes).

## How Counsel is scored

Each test case has an expected verdict and expected problems. We run every case through Counsel and count:

- caught: a bad fix that Counsel blocked
- missed: a bad fix that Counsel approved
- false alarm: a clean fix that Counsel blocked

The score table goes in this folder once the scoring script exists.

## Contract with the rest of Chosen

Input: `fix_text`, `store_facts`, `category`. Output: JSON with `verdict` (`approve`, `block` or `needs_info`), `flags`, `missing_facts` and `compliant_rewrite`. See `SKILL.md` for the exact shape.

All brands in the rules and tests are made up. This is research for a hackathon build, not legal advice.
