# Chosen

**See how often AI shoppers pick your product, prove why you lose, and fix the offer safely.**

![Chosen Arena](docs/media/cover.png)

When someone asks an AI assistant which running shoes to buy, it doesn't show ten links. It names one or two. A brand that isn't named loses the sale and never learns why.

- **Live app:** https://pick-chosen-fast.base44.app
- **Demo video:** https://youtu.be/zG2OfqkA0M4
- **Code:** https://github.com/fayerman-source/chosen
- Built at Madison Avenue: The Media and Advertising Hackathon, NYC, Dec 11, 2026 (track: Ads After Search), by **Eli Fayerman** and **Arnab Das** ([@arnabdas1999](https://github.com/arnabdas1999)).

## What it does

1. **Arena.** 10 Gemini shopper personas (a busy parent, a marathoner with wide feet, a student on a budget...) each pick 3 times between two test stores, reading live store data through tool calls. We change one fact at a time.
2. **Result.** Our test brand started at 0 of 30. 10% off won 3, free 2-day delivery won 3, full product details won 7 at no cost. After that fix went live: 9 of 30.
3. **Oasis decides.** Four AI teammates in one Oasis room: Scout reports the loss, Strategist proposes the cheapest proven fix, Ledger blocks fixes over the cost limit (10% off plus free delivery: $26.50 per extra sale against an $18 limit), and Counsel blocks offer wording that breaks advertising rules ("Was $175, now $130. Today only!" was blocked: the shoe was always $145).
4. **A person approves, Base44 publishes.** Publishing changes the store endpoint the AI shoppers read. The Arena can re-run live. Every step is in the change log, with one-click undo.

The stores are labelled test copies. The shoppers' choices are Gemini's.

## Repo

| Folder | What's in it |
|---|---|
| `base44/` | Backend functions on Base44: `getOffers` (store endpoint), `runArena` (live Gemini shoppers), `notifyOasis` / `syncOasis` (Oasis round trip), `publishOffer`, `rollbackOffer`, `ingestArena`, `seedData` |
| `arena/` | The Arena script (`arena.py`), personas, saved runs, and the 100-question audit |
| `counsel/` | Counsel's 18 offer rules, its skill, the 18-case test set and the scoring script (caught 10/10, 0 false alarms on 6 clean) |
| `oasis/` | Oasis API client and the teammates' setup |
| `ui/` | React prototype of the Arena |
| `docs/` | Pitch, demo script and submission text |

See [PRODUCT.md](PRODUCT.md) for the full product plan.

## Team

- **Arnab Das** ([@arnabdas1999](https://github.com/arnabdas1999)): product plan (PRODUCT.md), the Arena (Gemini shopper personas, tool-calling shopper loop, saved runs, the 100-question audit, margin math), the Strategist and the Oasis team-chat function (`deliberate`), the Arena screen and the React UI.
- **Eli Fayerman** ([@fayerman-source](https://github.com/fayerman-source)): Counsel (offer rules, skill, test set and scoring), the Oasis room and teammates, the Base44 backend and Oasis round trip, pitch and submission.

## Built with

[Base44](https://base44.com) (app, data, backend functions) · [Oasis](https://joinoasis.com) (AI teammates) · Google Gemini (shoppers, audit, voice-over)

Thanks to Plug and Play, Base44, localhost:nyc, Somya Gupta and Olivia Iarmak for hosting.
