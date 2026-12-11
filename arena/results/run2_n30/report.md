# Chosen: which store do AI shoppers pick?

**AI shoppers picked Stridewell (test store) 0/30 times before the fix and 9/30 after it.**

## Every variant we ran

Each row is the same 30 AI shoppers with exactly one fact changed on Stridewell (test store).

| Variant | What changed | Picked Stridewell (test store) | Win rate | No pick |
|---|---|---|---|---|
| baseline | No change | 0/30 | 0% | 0 |
| price_minus_10 | Price 10% lower | 3/30 | 10% | 0 |
| free_express | Free 2-day delivery on every order | 3/30 | 10% | 0 |
| better_specs | Full product details shown | 7/30 | 23% | 0 |
| after_fix | Approved offer applied | 9/30 | 30% | 0 |

Biggest lever: **Full product details shown** (+7 shoppers over no change).

Before the fix: 0/30. After the approved offer: 9/30 (+9 shoppers).

## Why shoppers picked Stridewell (test store)

- **Marathon runner** picked Stridewell (test store) (Approved offer applied): "The Stridewell Cruise is under $150, delivers within 2 business days, and features an engineered stretch mesh upper for wide feet with durable, plush cushioning suited for high-mileage long runs."
- **Run commuter** picked Stridewell (test store) (Approved offer applied): "The Stridewell Cruise is a durable and comfortable neutral daily trainer priced under $150 with 2-day express delivery to New York."
- **First-time runner** picked Stridewell (test store) (Approved offer applied): "The Stridewell Cruise provides a clearly explained, jargon-free design with plush cushioning and a cushioned heel collar to protect a beginner's feet, while meeting the 3-day delivery requirement."

## Why shoppers went elsewhere

- **Busy parent in Brooklyn** picked Velora (test store) (No change): "The Velora Swift is a neutral daily trainer priced under budget at $130 that arrives in New York within 2 business days via free standard shipping."
- **Marathon runner** picked Velora (test store) (No change): "The Velora Swift is a neutral daily trainer priced at $130 with responsive cushioning for daily miles and free delivery within 2 business days."
- **Student on a budget** picked Velora (test store) (No change): "The Velora Swift is a neutral daily trainer that fits within the budget at the lowest total cost of $130, including free standard delivery within two days."

## Share of agent: real brands in real AI answers

Brooks was Gemini's top pick in 46 of 100 real shopping questions (46%); only 9 brands ever got the top spot.

100 of 100 shopping questions got a clear top pick (33 used live Google Search results).

| Brand | Top picks | Top-pick share | Mentioned in |
|---|---|---|---|
| Brooks | 46 | 46% | 93 |
| ASICS | 20 | 20% | 62 |
| Saucony | 12 | 12% | 83 |
| Adidas | 5 | 5% | 26 |
| New Balance | 5 | 5% | 20 |
| HOKA | 4 | 4% | 37 |
| Nike | 4 | 4% | 51 |
| Reebok | 2 | 2% | 8 |

---

**How this was measured**

- Model: gemini-3.8-flash
- Arena runs: 2026-12-11T17:40:47+00:00 to 2026-12-11T17:45:27+00:00 (UTC)
- Audit run: 2026-12-11T17:42:54+00:00 (UTC)
- Shoppers: 30 per variant (10 frozen personas, one AI shopper each)
- Stores: test stores with fictional names seeded from real public product pages
- Every variant is shown, including ones that did not help. Replies without a valid pick count as "no pick"; nothing is dropped.
- Report generated 2026-12-11T17:45:30+00:00 (UTC)
