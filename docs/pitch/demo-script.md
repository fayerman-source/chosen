# Demo script (3 minutes)

Follows the demo story in PRODUCT.md, Part 2. Read at a calm pace (about 150 words a minute); each section's word budget fits its time slot.

**Fill before rehearsal** (from `arena/out/` and `arena/margin.py`; never round in our favour):

| Placeholder | Where it comes from |
|---|---|
| `Brooks was its top pick in 46 of 100; HOKA came up in 37 answers but was the top pick in only 4.` | One sentence from `arena/out/audit.json` (`summary.headline_candidate`) |
| `{{baseline_wins}}` | `arena_baseline.json` wins out of 30 (filled: 0) |
| `{{price_wins}}`, express, specs (filled: 3, 3, 7) | Wins for the price −10%, free express and better specs variants |
| `showing full product details` | The variant with the biggest jump, in plain words (e.g. "free Friday delivery") |
| `{{after_wins}}` | `arena_after_fix.json` wins out of 30 (filled: 9) |
| `$14.50`, `$0`, `$18` | Cost per extra sale for the discount, for the winning fix, and the brand's limit, from `margin.py` |

**Honesty lines are in bold.** Say them out loud; they are what makes the result believable.

---

## 1. Hook (0:00–0:15)

**Screen:** Scoreboard, headline stat from the audit.

> We asked Gemini 100 real shopping questions. Brooks was its top pick in 46 of 100; HOKA came up in 37 answers but was the top pick in only 4. An AI shopper doesn't show ten links. It picks one or two. So how do you get picked?

## 2. The Arena (0:15–0:55)

**Screen:** click "Find out why". Arena with 10 shopper cards filling in live.

> This is the Arena: a focus group for AI shoppers. Ten Gemini shopper personas, each shopping 3 times,, each with a different need. A busy parent who needs shoes by Friday. A marathoner with wide feet who reads every spec.
>
> Same question for all: neutral running shoes under $150, delivered to New York in three days. Each one calls our store endpoints, reads the offers, and picks.
>
> **These stores are labelled test copies with made-up names, seeded from real brands' public product pages. This run is live. The personas are ours; the choices are Gemini's.**
>
> Our test brand, Stridewell: chosen by 0 of 30. Every card shows why.

## 3. The twist (0:55–1:20)

**Screen:** Test lab, all variants side by side, winning lever highlighted.

> Most brands would cut the price. Instead we change one fact at a time. Ten percent off: 3 of 30. Free express delivery: 3. Better product details: 7.
>
> The biggest jump came from showing full product details. We didn't ask the AI why. We tested it.

*If price wins:* "This time it really was price. Good to know before spending on anything else, and now Finance can check whether the discount pays for itself."
*If nothing moves much:* "None of these moved it much. That's a real answer too: it saves the brand from paying for a fix that doesn't work."

## 4. The Agency (1:20–2:20)

**Screen:** Oasis room "Chosen: Agency", then the approval card.

> Now the decision moves to Oasis, where four AI teammates work with two humans.
>
> Scout posts the morning report: we're losing on this question. The Strategist proposes the fixes the Arena proved.
>
> Ledger checks the money. The discount costs $14.50 per extra sale and wins 3 shoppers. Free express costs $12.00 and wins 3. Showing full product details costs $0 and wins 7, well under our $18 limit. Approved. The formula is right on the card.
>
> Then Counsel checks the wording. The Strategist's first draft *(read what's on screen, e.g. "Free shipping!*")* hides a condition in the fine print, which breaks the FTC's rules on "free" offers. Counsel blocks it and rewrites it so the condition is up front.
>
> Nothing goes live on an AI's say-so. Our Growth lead approves in the room, and our Finance lead approves the card.

*If teammate replies are slow:* Scout's report was posted earlier (it's a scheduled morning report); post Ledger's and Counsel's checks as one combined message and say so. The full four-teammate run is in the Loom.

## 5. The flip (2:20–2:50)

**Screen:** Base44 publishes the offer; Arena re-runs live; scoreboard climbs.

> Base44 publishes the approved offer to the store data the shoppers read, and the Arena runs again. Live.
>
> 0 of 30 before. 9 of 30 now. Logged with who proposed it, who approved it, what it costs, and an undo button.

*If the live re-run stalls past 20 seconds:* "We'll let that finish; here's the same run from this afternoon," and switch to the Loom.

## 6. Close (2:50–3:00)

**Screen:** Scoreboard with the new number.

> Advertising learned how to persuade people. We're building how brands persuade AI. Chosen, built on Base44 and Oasis, today.

---

**What not to say:** don't call the test stores real brands, don't say "ChatGPT picked us" (the shoppers are Gemini), don't say we've pushed to a real Shopify store (that's next), and don't quote a marketer unless they said yes to being quoted.
