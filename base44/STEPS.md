# STEPS: click order for Eli (Base44 editor)

1. **New app** → switch the chat to **Plan** mode → paste the block from `PLAN-PROMPT.md` → review the plan → build it.
2. **Dashboard → Secrets → Add Secret** (or **Import .env** to paste them all at once). Add four secrets: `OASIS_API_KEY`, `OASIS_ROOM_ID`, `COUNSEL_AGENT_ID` and `ARENA_INGEST_TOKEN`. For the last one, make up a long random string and give the same value to Arnab for the Arena script. Never paste these into the chat or the board.
3. Get the Oasis values from the Oasis web app: API key from Settings → API; room ID and Counsel's teammate ID from the room and teammate URLs, or ask the lead agent to read them over Oasis MCP.
4. **Add the 7 functions.** In the AI chat, for each file in `functions/`, say: "Create a backend function named `<fileName without .ts>` with exactly this code, do not change it:" and paste the file. Order: `getOffers`, `ingestArena`, `seedData`, `notifyOasis`, `syncOasis`, `publishOffer`, `rollbackOffer`.
5. **Publish** the app so the functions get their URLs: `https://<app-domain>/functions/<name>`.
6. **Seed:** run the curl in `SEED.md` (A), then check Dashboard → Data → Store (2 rows), Product (2 rows), Offer (2 rows).
7. **Test getOffers:** open `https://<app-domain>/functions/getOffers?store=stridewell` in a browser. The JSON should match the arena-README contract.
8. **Arena:** Arnab runs `arena.py --all --ingest-url .../functions/ingestArena` → the Scoreboard and Arena tabs fill in.
9. **Fix review:** pick the "Free 2-day delivery" offer → Ask Counsel → Check for reply → Approve & publish → reload getOffers (express cost is now 0). Then try the "Was $175" offer and check it gets blocked.
10. **If a step fails:** Dashboard → Code → Functions → logs. The common causes are a missing secret (the error names it) or 401 (the token doesn't match).
