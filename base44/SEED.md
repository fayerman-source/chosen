# SEED: loading the test stores

`seed.json` (next to this file) is `ref/stores.json` converted to the entity fields in PLAN-PROMPT.md:
- **Store**: 2 rows, stridewell (`is_target: true`) and velora. The shipping fields are flattened (standard_days, express_cost, ...).
- **Product**: 2 rows, keyed by `store_slug` + `product_id`.
- **Offer**: 2 demo drafts for the Fix review screen.
  - "Free 2-day delivery on every order" should be approved.
  - "Was $175, now $130. Today only!" should be blocked under PRICE-1 and URG-1, because the store facts say it was always $145 and there's no deadline.

There are two ways to load it. Use A if the functions are deployed.

## A. seedData function (repeatable; it updates rows instead of duplicating them)
After `seedData` is deployed and the `ARENA_INGEST_TOKEN` secret is set:
```
curl -X POST "https://<your-app-domain>/functions/seedData" \
  -H "Authorization: Bearer $ARENA_INGEST_TOKEN" \
  -H "Content-Type: application/json" \
  --data @research/base44-kit/seed.json
```
It should return `{"ok":true,"Store":{"created":2,...},"Product":{...},"Offer":{...}}`. Running it again only updates the same rows.

## B. AI chat import (no code)
The docs say Base44 can import a JSON file into an entity through the AI chat: "Import this JSON file into my Orders entity." Imports only add rows and never update them.
1. Split seed.json by hand into three files: `stores.json` (the `Store` array), `products.json` and `offers.json`.
2. In the AI chat, attach each file and say: "Import this JSON file into my Store entity. Don't change the schema." Then do the same for Product and Offer.
3. Approve each import in the chat, then check the rows in Dashboard → Data.

Source: https://docs.base44.com/Building-your-app/Managing-your-app-data.md ("Importing data"). **Unverified:** whether the importer keeps `features` (an array) intact. If it flattens it, use A.

## Arena results
The Arena script posts each variant to `ingestArena`:
```
python arena.py --all --ingest-url "https://<your-app-domain>/functions/ingestArena"
```
It needs `ARENA_INGEST_TOKEN` set in the script's environment, with the same value as the Base44 secret. Runs marked `"mode": "fake"` are refused on purpose.
