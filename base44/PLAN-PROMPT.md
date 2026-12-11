# PLAN-PROMPT: paste the block below into Base44 "Plan" mode

Paste everything between the two lines. It builds the data model and the three screens. The backend functions come next (STEPS.md, step 4), so don't let the builder write its own versions of them.

---

Build "Chosen", a small dashboard that shows whether AI shopping assistants pick our running-shoe store, and lets a person approve one proposed fix after a legal check. Keep it small: 3 screens, 6 entities. No sign-up flow beyond the built-in login. All store data is labelled test data.

## Entities (create exactly these fields)

**Store**: slug (string, unique, e.g. "stridewell"), name (string), is_test (boolean), is_target (boolean, true for our store), standard_days (number), standard_cost (number), express_days (number), express_cost (number), free_shipping_min (number), returns (string).

**Product**: store_slug (string), product_id (string), name (string), category (string), price (number), map_price (number), unit_cost (number), cushioning (string), features (array of strings), detail_level (enum: basic, full), in_stock (boolean), source_url (string).

**Offer**: store_slug (string), product_id (string), variant (string: which Arena test this fix corresponds to, e.g. "free_express"), discount_pct (number), free_express (boolean), full_details (boolean), copy_text (string, the exact words shoppers will see), store_facts (string, facts Counsel needs), status (enum: draft, checking, cleared, blocked, live, rejected, rolled_back; default draft), cost_per_order (number), cpa_cap (number, default 18), ledger_result (enum: pending, pass, fail), ledger_reason (string), proposed_by (string), approved_by (array of strings), oasis_message_id (string), oasis_sent_at (string), published_at (string).

**ArenaRun** (one row per variant): variant (string, unique), label (string), wins (number), total (number), no_picks (number), win_rate (number, 0 to 1), results (array of objects with persona_id, persona_name, picked_store, product, reason, error), model (string), mode (string), question (string), target_store (string), finished_at (string).

**ComplianceCheck**: offer_id (string), verdict (enum: approve, block, needs_info), rule_ids (array of strings), reasons (array of strings), missing_facts (array of strings), compliant_rewrite (string), oasis_message_id (string), checked_at (string).

**ChangeLog**: offer_id (string), action (string), actor (string), note (string), timestamp (string).

Data access: only logged-in users can read and write all six entities. Backend functions use the service role.

## Screens

Use a top navigation with three tabs: **Scoreboard**, **Arena**, **Fix review**. Light, clean design, large type, plenty of white space, one accent color. Every number shows where it comes from in small grey text underneath.

**1. Scoreboard (home)**
- One huge number: our store's latest win rate as "Chosen by X of N AI shoppers", where X is wins and N is total. "Latest" means the most recent ArenaRun by finished_at; also show which variant it was.
- Next to it, a smaller number: the baseline (the ArenaRun with variant "baseline"), as "Before: Y of N".
- A green or red delta chip (for example "+6").
- One button: **See why**, which opens the Arena tab.
- If there are no ArenaRun rows yet, show "No Arena run yet" with a short line explaining that results arrive from the Arena script.

**2. Arena**
- A variant switcher at the top: one pill per ArenaRun (by label), with the baseline first.
- Under it, a win-rate bar: wins out of total for the selected variant.
- A grid of shopper cards, one per entry in `results` (there may be 10 or 30). Each card shows the persona name, the picked store as a bold tag (green if it's our target store, grey otherwise, "No pick" if empty) and the one-line reason in quotes.
- Small footer: model name and finished_at.

**3. Fix review**
- At the top, a list of Offers that aren't rolled back (newest first). Selecting one opens the review panel below.
- The review panel has three side-by-side cards:
  1. **The fix**: copy_text in large type, plus the changes (discount %, free express yes/no, full details yes/no) and proposed_by.
  2. **Ledger, cost check**: cost_per_order; and cost per extra sale = cost_per_order × wins_after ÷ (wins_after − wins_before), where wins_before is the "baseline" ArenaRun and wins_after is the ArenaRun whose variant equals the offer's variant. Show the formula with the numbers filled in, the cap (cpa_cap), and a PASS (green) or OVER CAP (red) badge. If either ArenaRun is missing, or wins_after ≤ wins_before, show "Not enough data".
  3. **Counsel, legal check**: the latest ComplianceCheck for this offer: a verdict badge (APPROVE green, BLOCK red, NEEDS INFO amber), the rule IDs as chips, each reason as a line, missing_facts if any, and the compliant_rewrite in a highlighted box with a **Use this wording** button. That button updates the offer's copy_text and status to draft, and adds a ChangeLog row.
- The action row under the cards:
  - **Ask Counsel**: calls backend function `notifyOasis` with { offer_id }, then shows "Sent to Counsel".
  - **Check for reply**: calls `syncOasis` with { offer_id }. Show the response's note if nothing was found. While status is "checking", also poll every 5 seconds for up to 60 seconds.
  - **Approve & publish**: the primary button. It calls `publishOffer` with { offer_id }, and is disabled unless the latest ComplianceCheck verdict is "approve" and the Ledger badge isn't OVER CAP. Show the function's error message if it refuses.
  - **Reject**: sets the offer status to "rejected" and adds a ChangeLog row { action: "reject", actor: current user email }.
  - **Undo**: shown only when status is "live". Calls `rollbackOffer` with { offer_id }.
- At the bottom, the **Change log**: a table of ChangeLog rows for this offer, newest first (time, action, actor, note).

Design notes: one obvious action per screen (Scoreboard: See why; Arena: pick a variant; Fix review: Approve & publish). Plain words, no jargon. Everything should be readable without someone explaining it. Mobile-friendly.

Don't create backend functions yet; I will add getOffers, ingestArena, notifyOasis, syncOasis, publishOffer, rollbackOffer and seedData with my own code.

---
