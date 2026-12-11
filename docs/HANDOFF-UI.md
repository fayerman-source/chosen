# Handoff to Eli: Chosen UI + API (branch `arnab-dev`)

Arnab is out of time. Everything below is on branch `arnab-dev` of fayerman-source/chosen.

## What's built
| Piece | Path | State |
|---|---|---|
| Arena engine, audit, margin, Strategist, report | `arena/*.py` | Done, 36 offline tests pass (`python -m unittest discover tests` from `arena/`) |
| Real results (gemini-3.8-flash, 30 picks per variant) | `arena/results/run2_n30/`, `arena/results/audit.json` | Done |
| Local API server for the UI | `arena/server.py` | Done, tested |
| React UI, 4 screens | `ui/` (Vite + React 19 + Tailwind v4 + motion + React Bits) | Builds clean; **not yet checked in a browser** |
| Pitch kit with real numbers | `docs/pitch/` | Done (LinkedIn A/B, submission 267 words, demo script) |

## Real numbers (use these, not the example numbers in older prompts)
- Arena (Stridewell = our test store): baseline **0/30**, 10% off 3/30 ($14.50 per extra sale), free 2-day 3/30 ($12), **full product details 7/30 ($0, optimal)**, 10% off + free 2-day **3/30 at $26.50 → BLOCKED** over the $18 cap, **after fix 9/30**.
- Audit: Brooks top pick in **46/100** real questions; only 9 brands ever top; HOKA mentioned in 37 answers but top pick in 4. Gemini searched live on 33 of 100 (say "with live search available").

## Run it (2 terminals)
```
cd arena
python server.py            # http://127.0.0.1:8787 ; needs GEMINI_API_KEY in arena/.env.local (git-ignored) for live runs
                            # python server.py --fake  -> no Gemini calls (offline demo)
cd ui
npm install
npm run dev                 # http://localhost:5173 ; /api is proxied to :8787
```
`npm run dev` first runs `scripts/sync-data.mjs`, which copies `arena/results/*` into `ui/src/data/` so every screen also works with the server off (saved data).

## Screens (`ui/src/screens/`)
1. **Audit Index** (`AuditIndex.jsx`): 46% hero, Share-of-Agent leaderboard, "what wins the pick" drivers, Export PNG for LinkedIn.
2. **The Arena** (`Arena.jsx`, default tab): scoreboard counter, 10 shopper pods (click one → interview drawer with quote, "stated vs proven", raw tool calls), lever lab (click a lever → pods flip), Oasis sync strip: Send alert → approvals → Publish → **Re-run live Arena (10× Gemini, streamed)**.
3. **Oasis & Guardrails** (`Guardrails.jsx`): Scout alert → blocked $26.50 offer → Full Details proposal → Counsel card → 2-person approval gate (demo buttons) → Publish; guardrail rules + 3 stress tests hitting `/api/stores/validate` (real 422s).
4. **Live Endpoints** (`Endpoints.jsx`): both stores' agent-readable offer JSON with diff highlight after publish, change log, Rollback, Reset demo.

Shared code: `ui/src/lib/derive.js` (all data shaping), `ui/src/lib/api.js` (endpoints + SSE run), `ui/src/lib/demo.jsx` (approval/publish state), `ui/src/components/ui/primitives.jsx`, React Bits in `ui/src/components/bits/`.

## API (`arena/server.py`)
GET `/api/health`, `/api/audit`, `/api/arena/runs`, `/api/stores/<slug>/offers`, `/api/oasis/status`, `/api/changelog` · POST `/api/arena/run` (SSE: start → shopper×10 → done; `{"variant":"live"}` uses the published offer), `/api/stores/validate` (200 APPROVED / 422 REJECTED with code MARGIN_CAP, MAP_FLOOR, MISSING_SHIPPING, LOSS, NO_LIFT), `/api/oasis/alert`, `/api/oasis/approve` `{role: growth|finance}`, `/api/stores/publish` (409 until both approved), `/api/stores/rollback`, `/api/demo/reset`.

## What's left, in order (deadline 15:45)
1. **Smoke-test in a browser** (10 min): start both servers, click through all 4 tabs at 1440×900. Fix anything broken. Known risk: the screens were written in parallel and never rendered.
2. **Demo loop once** (5 min): Arena → "Send optimal fix to Oasis" → Oasis tab → Approve Growth + Finance → Publish → Endpoints tab shows the diff → Arena → "Re-run live Arena". Then "Reset demo".
3. **Connect to Base44 / Oasis** (the rules say both must be core):
   - Base44: either port these screens into the Base44 app (React + Tailwind, same structure; copy `src/` files into the Base44 code editor), or keep this UI and point it at Base44 functions with `VITE_API_BASE=<base44 functions url>` once those functions return the same JSON shapes (see `arena/README.md` contract).
   - Oasis: approvals are currently demo buttons (`mode: "demo"`). To make them real, have `server.py` (or a Base44 function) read pending approvals from Oasis (`GET /organizations/{org_id}/pending-approvals`) and set `/api/oasis/approve` from that; keep the demo buttons as fallback.
4. **Record the Loom** following `docs/pitch/demo-script.md`; submit with `docs/pitch/submission.md`; LinkedIn post from `docs/pitch/linkedin-post.md` (tag Plug and Play, Base44, localhost:nyc, Somya Gupta, Olivia Iarmak).
5. Merge `arnab-dev` into main when you're happy (Arnab only pushes to arnab-dev).

## Don'ts
- Never commit `arena/.env.local` or post the Gemini key.
- Don't claim the test stores are real brands; they're fictional, seeded from real Saucony product pages.
