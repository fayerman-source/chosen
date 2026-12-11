# Submission form: paste-ready (Team 06)

**Project name:** Chosen

**Track:** Ads After Search

**Team name:** Chosen

**Published Base44 app link:** https://pick-chosen-fast.base44.app

**Demo video link:** (Loom URL after recording)

**SDKs used:** Base44, Oasis

**LinkedIn post link:** (URL after posting)

---

## Project description (≈230 words)

When someone asks an AI assistant which running shoes to buy, it doesn't show ten links. It names one or two. A brand that isn't named loses the sale and never learns why, so it usually cuts the price and gives away margin.

Chosen shows a brand's growth team how often AI shoppers pick its product, proves why it loses, and fixes the offer safely.

The Arena is a focus group for AI shoppers: 10 Gemini personas with different needs (a busy parent, a marathoner with wide feet, a student on a budget) each pick 3 times between test stores. We change one fact at a time. Our test brand started at 0 of 30. Ten percent off won 3, free 2-day delivery won 3, and showing full product details won 7, at no cost. After publishing that fix: 9 of 30. The app runs the 30 shoppers live with one click; today's live run went from 0 to 6 of 30 after publishing.

Nothing goes live on an AI's say-so. In Oasis, Scout reports the loss, the Strategist proposes the cheapest proven fix, Ledger blocks fixes that cost more per extra sale than the brand allows (10% off plus free 2-day: $26.50 against an $18 limit, blocked), and Counsel blocks offer wording that breaks advertising rules ("Was $175, now $130. Today only!" was blocked for a fake reference price and false urgency). Then a person approves and Base44 publishes.

We also asked Gemini 100 real shopping questions with live search available: Brooks was the top pick in 46. HOKA was mentioned in 37 answers but picked in only 4.

The stores are labelled test copies; the shoppers' choices are Gemini's.

## How did you use Base44 and Oasis?

**Base44 is the product.** The app (Scoreboard, Arena, Fix review), its data (stores, products, offers, Arena runs, compliance checks, change log) and 8 backend functions all run on Base44. `getOffers` is the store endpoint the AI shoppers read. `runArena` runs 30 live Gemini shoppers that look up both stores through tool calls (the same loop as our Arena script) and saves the run; `ingestArena` stores runs from the script. `notifyOasis` sends a proposed offer to Counsel in Oasis. `syncOasis` reads Counsel's verdict back from the Oasis thread and records it. `publishOffer` refuses to publish unless Counsel approved and Ledger passed, then changes what `getOffers` serves. `rollbackOffer` is one-click undo. Every step is in the change log.

**Oasis is the decision team.** Four Oasis teammates work in one room: Scout, Strategist, Ledger and Counsel. Counsel follows our offer-rules skill (18 rules from FTC guidance on free offers, former-price claims, urgency, reviews and health claims) and replies with a JSON verdict, the rule broken, the quote, and a compliant rewrite. On our 18-case test set Counsel blocked all 10 non-compliant offers with the right rule and had 0 false alarms on the 6 clean ones. In the app, "Ask Counsel" posts to the Oasis room through the API, and the verdict decides whether "Approve & publish" unlocks.

## Customer and business model

Customer: growth and e-commerce leads at mid-sized online brands (DTC footwear, apparel, beauty) who are losing sales as shopping moves into AI assistants. Model: monthly subscription priced by products tracked ($500 to $4,000 a month), sold first as a Shopify app; later a share of proven extra sales.
