# arena/: the AI-shopper engine (Arnab's share)

Python 3, standard library only. Everything here runs from the `arena/` folder.

| File | What it does |
|---|---|
| `data/personas.json` | The 10 shopper personas and the shopping question. **Frozen** before any test run |
| `data/stores.json` | Labelled test stores. Fictional names; product facts copied from real public pages (`source_url`); delivery, returns, MAP and unit cost are test settings |
| `data/questions.json` | 100 frozen audit questions (made by `make_questions.py`) |
| `arena.py` | Runs the 10 AI shoppers (Gemini with function calling) on one variant or all one-fact variants |
| `audit.py` | Sends the 100 questions to Gemini with Google Search grounding; Share-of-Agent + headline stat |
| `margin.py` | Cost per extra sale and guardrails (same rules as Ledger) |
| `gemini.py` | Minimal Gemini REST client |
| `tests/` | Offline tests (no API calls) |

## Setup
```
Put GEMINI_API_KEY=... in arena/.env.local (git-ignored), or set it as an environment variable. Never commit it.
set GEMINI_MODEL=gemini-3.8-flash   (optional; use the same model for audit and Arena)
python -m unittest discover tests
```

## Run
```
python arena.py --all                      # baseline, price -10%, free express, better specs -> out/arena_*.json + out/summary.json
python arena.py --variant after_fix --offer out/approved_offer.json
python audit.py --limit 5                  # quick check, then: python audit.py
python margin.py --from-arena out/arena_baseline.json out/arena_free_express.json --offer-cost 12 --cap 18
python arena.py --all --fake               # offline plumbing test only; output is marked "fake", never use for demo numbers
```
Options: `--runs N` repeats each persona N times; `--offers-url "https://.../getOffers?store={store}"` reads live offers from Base44; `--ingest-url URL` POSTs each result to Base44 (bearer token from `ARENA_INGEST_TOKEN`).

## Contract with the Base44 app (Eli)

**What a shopper sees from `get_offers(store_slug)`**: Base44's `getOffers` should return the same shape:
```json
{"store": "stridewell", "store_name": "Stridewell (test store)",
 "products": [{"product_id": "stridewell-cruise", "name": "...", "price_usd": 145.0, "in_stock": true,
   "delivery_options": [{"method": "standard", "business_days": 5, "cost_usd": 0.0},
                        {"method": "express", "business_days": 2, "cost_usd": 12.0}],
   "returns": "Free returns within 30 days", "features": ["..."], "cushioning": "...", "offer": "optional offer text"}]}
```

**Approved offer** (input to `--variant after_fix --offer file.json`):
```json
{"discount_pct": 0, "free_express": true, "full_details": false, "copy_text": "Free 2-day delivery on every order"}
```

**Arena result** (`out/arena_<variant>.json`), the file Base44 imports or receives at the ingest URL:
```json
{"variant": "baseline", "variant_label": "No change", "mode": "live", "model": "gemini-...",
 "question": "...", "target_store": "stridewell", "target_view": {"...": "offer view above"},
 "wins": 2, "total": 10, "no_picks": 0, "win_rate": 0.2, "started_at": "...", "finished_at": "...",
 "results": [{"persona_id": "busy_parent", "persona_name": "Busy parent in Brooklyn",
              "picked_store": "velora", "product": "velora-swift", "reason": "one sentence", "tool_calls": [], "error": null}]}
```
`out/summary.json` lists every variant's wins and names the lever (the change with the biggest lift, or none).

**Audit result** (`out/audit.json`): `summary.share_of_agent` (per brand: top picks, top-pick share, mentions), `summary.top_pick_reasons`, `summary.headline_candidate`, plus one row per question with the answer, top pick, reason and grounding sources.

## Honesty rules
- Personas, the question and the audit questions were frozen before any run. Don't edit them to get a better number.
- A shopper reply that isn't a valid pick is retried once, then counted as "no pick". Nothing is dropped.
- Show every variant, even if price wins or nothing moves.
- `--fake` output is for plumbing tests only.
