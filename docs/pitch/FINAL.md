# Top-5 live demo: 2.5-min pitch + Q&A sheet

## Setup (before 17:30)

- Demo laptop signed in to https://pick-chosen-fast.base44.app. Tabs: **Arena**, **Fix review**, **Oasis room** (Chosen: Agency, left sidebar collapsed).
- All 4 offers DRAFT in Fix review. Arena on "Before (no change)".
- Fallback if anything stalls: click the **"After fix is live: full details 9/30"** chip and keep talking. Last resort: play https://youtu.be/zG2OfqkA0M4.
- One person talks, one clicks.

## Pitch (≈2:30)

**[0:00 Hook, Scoreboard]**
"Ask an AI assistant which running shoes to buy. It doesn't show ten links. It names one or two. If your brand isn't one of them, you lose the sale and never find out why. So brands do the only thing they know: cut the price and give away margin. Chosen fixes that."

**[0:20 Arena, click Launch Live Wave]**
"This is the Arena, a focus group for AI shoppers. Ten Gemini personas, a busy parent, a marathoner with wide feet, a student on a budget, read two test stores through tool calls and each pick one. This is live." *(pods fill in)* "Our brand, Stridewell: zero."

**[0:45 click the chips]**
"We change one fact at a time. Ten percent off: 3 of 30. Free 2-day delivery: 3. Showing full product details: 7, and it costs nothing. So it was never the price."

**[1:05 Oasis tab]**
"Nothing goes live on an AI's say-so. In Oasis, four AI teammates run the decision. Scout reports the loss. The Strategist proposes the cheapest proven fix. Ledger checks the money: 10% off plus free delivery costs $26.50 per extra sale, over our $18 limit, blocked. Counsel checks the wording against FTC rules: 'Was $175, now $130, today only' is blocked, because the shoe was always $145. On 18 test offers Counsel caught all 10 bad ones with the right rule and no false alarms."

**[1:40 Fix review: Full product details → Ask Counsel → Check for reply → Approve & publish]**
"Counsel approves the clean fix, a person approves, and Base44 publishes it to the store endpoint the AI shoppers read. Every step is logged, with one-click undo."

**[2:00 Arena, Launch Live Wave again]**
"Same shoppers, live again." *(some pods turn green; if few, click the 9/30 chip)* "In our 30-pick runs this fix took us from 0 to 9."

**[2:15 Close]**
"Search ads were built for ten blue links. Chosen gets your brand picked by AI shoppers without breaking your margins. It's a subscription for e-commerce growth teams, starting as a Shopify app."

## Q&A sheet

| Likely question | Answer (all true) |
|---|---|
| Is this real data? | The stores are labelled test copies so we can change one fact at a time. The shoppers' choices are real live Gemini calls. Separately we asked Gemini 100 real shopping questions with live search: Brooks was the top pick in 46; HOKA was mentioned in 37 answers but picked in only 4. |
| Isn't 30 picks too small / noisy? | Yes, it's a directional test, not a statistic. The same fix measured twice gave 7 and 9 of 30; price and delivery never beat 3. A paid tier runs hundreds of picks and more models. |
| Why would real AI assistants read your endpoint? | Today they read product pages, feeds and marketplace data. Our endpoint stands in for those; publishing a fix means updating the brand's real product data, which assistants then read. |
| Only Gemini? | Gemini for the hackathon. The Arena is model-agnostic: the same tool-calling loop works with other assistants. |
| What does Oasis add vs. a script? | Separate AI teammates with their own jobs and rules, working in one room with people. Counsel is scored: 10/10 caught, right rule every time, 0 false alarms on 6 clean offers. The verdict decides whether publish unlocks. |
| How does Base44 fit? | The whole app runs on Base44: screens, data, 9 backend functions (store endpoint, live Arena, Oasis round trip, publish, undo, change log). |
| Who buys it? | Growth and e-commerce leads at mid-sized online brands (DTC footwear, apparel, beauty). |
| Pricing? | Monthly subscription by products tracked, $500 to $4,000 a month; Shopify app first; later a share of proven extra sales. |
| Competitors? | AI-visibility tools report whether you're mentioned. Chosen proves which fact makes the AI pick you, checks the fix for cost and ad-law, and publishes it. |
| What if the AI changes? | Re-run the Arena; Scout can run on a schedule and flag drops. |
| Weakness? | Two test stores in one category, and the cost check uses our own formula. Counsel approved one borderline former-price case we expected it to flag. |
| Who built what? | Arnab: product plan, the Arena and audit, Strategist, Arena UI. Eli: Counsel, the Oasis team, Base44 backend, pitch. |
