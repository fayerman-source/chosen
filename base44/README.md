# Base44 build kit for Chosen

Dec 11 2026. No secrets are in any of these files.

| File | What it is |
|---|---|
| `STEPS.md` | Click order for Eli (10 lines) |
| `PLAN-PROMPT.md` | One prompt for Base44 Plan mode: 6 entities, 3 screens |
| `functions/*.ts` | 7 backend functions, complete code: getOffers, ingestArena, notifyOasis, syncOasis, publishOffer, rollbackOffer, seedData |
| `SEED.md` + `seed.json` | `ref/stores.json` converted to entity fields, plus 2 demo offers (one that should pass, one that should be blocked) |

## Tested here
- All 7 files pass a syntax check (TypeScript types stripped, then `node --check`).
- `getOffers` was run against a mock SDK with `seed.json`. The output matches the arena-README contract exactly, including a live "free express" offer setting express `cost_usd` to 0 and the `offer` text. An unknown store returns 404.
- **Not tested** against a real Base44 app or a real Oasis room.

## Platform facts, checked in the Base44 docs today
| Fact | Doc |
|---|---|
| Functions run on Deno (TypeScript). The handler takes a `Request` and returns a `Response`. Both `export default` and `Deno.serve()` handlers work. | https://docs.base44.com/developers/backend/resources/backend-functions/overview.md |
| Each deployed function gets an HTTP endpoint at `https://<your-app-domain>/functions/<function-name>`. A direct HTTP call has no user, "so use `asServiceRole` for all operations". | same page, "Via HTTP" |
| The frontend calls functions with `base44.functions.invoke("name", {...})`, which passes the user's auth along. | same page, "Via the SDK" |
| Limits: 5 min run time, 128 MB memory, 10,000 outgoing requests per call; a chain of functions can be at most 7 long. | same page, "Execution limits" |
| Secrets: `import { secrets } from "base44:runtime"`, then `secrets.get("NAME")` inside the handler (it returns `undefined` at module load). Secrets are also exposed to functions as environment variables, so the code falls back to `Deno.env.get`. | same page, "Read secrets"; https://docs.base44.com/api-reference/set-secret.md (listed in https://docs.base44.com/llms.txt) |
| Adding secrets in the UI: Dashboard → Secrets → Add Secret, or Import .env. | https://docs.base44.com/Integrations/managing-app-secrets.md |
| In a function, `createClientFromRequest(req)` gives `base44.asServiceRole.entities.X`, which bypasses entity rules. | https://docs.base44.com/developers/references/sdk/docs/functions/createClientFromRequest.md |
| Entity methods: `get`, `list`, `filter(query, sort, limit)` (the legacy form returns an array; the options form returns `{items, next_cursor}`, and the code handles both), `create`, `bulkCreate`, `update(id, data)`, `upsert(records, {key})` (up to 500 per call). `importEntities(file)` works in the browser only. | https://docs.base44.com/developers/references/sdk/docs/type-aliases/entities.md |
| Entity schemas are JSON Schema with field types `string`, `integer`, `number`, `boolean`, `array`, `object`, plus `enum`. | https://docs.base44.com/developers/backend/resources/entities/entity-schemas.md |
| AI-chat import of CSV/JSON/Excel into an entity; imports add rows and don't update. | https://docs.base44.com/Building-your-app/Managing-your-app-data.md |

## Unverified (decide or test early)
1. **Pasting exact function code through the AI chat** (STEPS line 4). The docs cover functions via the CLI (`base44/functions/<name>/entry.ts` + `base44 functions deploy`) and the Code tab, but I didn't find a click path for "paste this code as a function" in the editor. If the chat rewrites the code, use the Code tab, or the CLI if a local project is set up.
2. **The `base44:runtime` import in an editor-built app.** The code imports it dynamically inside try/catch and falls back to `Deno.env.get`, so it works either way.
3. **`upsert` may be missing from the SDK version the function gets.** `ingestArena` checks for it and falls back to filter + update/create.
4. **The Oasis message list's sender field.** The docs give only `sender_type`, `content` and `sent_at`. `syncOasis` treats any non-human message whose content parses to Counsel's JSON as Counsel's reply. It prefers one carrying `"offer_id"` (notifyOasis asks Counsel to include it) and also checks `sender_id`/`agent_id` when present.
5. **The path to function logs in the editor** (STEPS line 10). The CLI has `base44 logs`; the UI location is a guess.
6. **Public access to `getOffers` and `ingestArena`.** The docs say every function has an HTTP endpoint, but they don't say whether an app set to "private / login required" blocks those calls. Test step 7 of STEPS before the demo.

## Design choices (what I assumed; easy to change)
- **One live offer per store.** `publishOffer` retires the previous live offer (status `rolled_back`, ChangeLog "replaced"). `rollbackOffer` goes back to the baseline, not to an older offer.
- `publishOffer` refuses with a 409 unless Counsel's **latest** check is `approve` and `ledger_result` isn't `fail`. Every refusal is also written to ChangeLog, so the judges see the guardrail working.
- Ledger's cost per extra sale is computed **on the screen** from the ArenaRun rows (baseline vs the offer's `variant`). There's no `checkOffer` function, to keep this minimal.
- `ingestArena` refuses `"mode": "fake"` runs, following the arena honesty rules.
- Offer status flow: `draft → checking (sent to Counsel) → cleared / blocked → live → rolled_back`, plus `rejected`.
