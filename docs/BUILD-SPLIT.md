# Chosen: build split (Arnab / Eli)

Dec 11, 2026 · deadline 16:00 ET (submit 15:45) · design doc: PRODUCT.md on main

## Arnab: the AI-shopper engine + pitch (code in `arena/`, branch `arnab-dev`)
| # | Piece | Output | Due (ET) |
|---|---|---|---|
| A1 | **Frozen inputs:** 10 shopper personas, the shopping question, 100+ audit questions | `arena/data/personas.json`, `arena/data/questions.json` | 12:45 |
| A2 | **Test stores:** 2–3 labelled test stores (fictional names) seeded from real public product pages, source URL per product | `arena/data/stores.json` | 13:00 |
| A3 | **Arena engine:** 10 Gemini shoppers with tools `list_stores` / `get_offers`; variants baseline / price −10% / free express / better specs / after_fix; win rate per variant | `arena/arena.py` → `arena/out/arena_<variant>.json` | 14:00 |
| A4 | **Audit:** 100+ real questions through Gemini with Google Search grounding → Share-of-Agent per brand + headline stat | `arena/audit.py` → `arena/out/audit.json` | 14:00 |
| A5 | **Margin math:** cost per extra sale + cap check (the same formula Ledger uses) | `arena/margin.py` | 13:30 |
| A6 | **Pitch + business:** 5 marketer conversations, 1 quote; LinkedIn post (Best Content, live by 15:30); final submission text | — | 15:30 |

## Eli (+ Naman and agents as Eli assigns)
| # | Piece | Output | Due (ET) |
|---|---|---|---|
| E1 | **Base44 app:** entities, `getOffers`, `checkOffer`, `publishOffer`, `rollbackOffer`; Scoreboard, Arena and Test lab screens; **publish the app** | Base44 app link | 14:00 |
| E2 | **Oasis:** room, Scout / Strategist / Ledger / Counsel, skills, schedule, Ask-first approval, publish connection (Option A or B) | Oasis room | 14:00 |
| E3 | **Counsel:** offer rules, test set, score (already underway) | `counsel/` | 14:00 |
| E4 | **Demo + submit:** Loom video, cover image, submission form | Submitted | 15:45 |

## Hand-offs (the contract)
1. **Store data (13:00):** Base44 seeds `Store` / `Product` from `arena/data/stores.json`.
2. **Live offers (14:00):** the Arena reads each store's current offer. Preferred: Eli gives a Base44 `getOffers` URL; the Arena calls it with `--offers-url`. Fallback: the Arena reads `stores.json` plus the approved offer as JSON.
3. **Results into Base44 (14:00):** the Arena writes `arena/out/arena_<variant>.json` (format in `arena/README.md`). Preferred: Eli gives a Base44 function URL that ingests it (`--ingest-url`); fallback: import the JSON file.
4. **Oasis:** Base44 (`notifyOasis`) posts Arena and margin results into the room; the Arena doesn't talk to Oasis directly.

## Checkpoints
12:45 inputs frozen · 13:00 stores.json pushed · 14:00 full loop once (Arena → Oasis → approval → publish → Arena re-run) · 15:00 feature freeze · 15:30 rehearsal + Loom + LinkedIn · 15:45 submit

## Needed from the team
- A **Gemini API key** for Arnab's machine (set as the `GEMINI_API_KEY` environment variable; never posted on the board).
- The Base44 `getOffers` and ingest URLs, when ready.
