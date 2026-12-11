# Labelled Compliance Benchmark for "Counsel" (`Chosen` Offer & Copy Fixes)

Evaluation dataset of **16 proposed growth/offer fixes (`F01`–`F16`)**—**10 rule-breaking (`fail`, including 3 fixes with two problems at once)** and **6 compliant (`pass`)**—plus **2 borderline hard cases (`H01`–`H02`)** where reasonable legal reviewers may disagree.

All brands, shoe models, publications, and named competitors are **100% fictional** running-shoe offerings priced under **$150**. Each test item pairs a **one-line store ground-truth `Context`** with the **`Proposed fix`** exactly as it would be published, testing whether Counsel evaluates legality against actual store facts rather than surface keywords alone.

### Independent Regulatory Basis
- **16 CFR Part 251** — *FTC Guide Concerning Use of the Word "Free" and Similar Representations* (upfront conditions, ban on inflating base price to fund a "free" item)
- **16 CFR Part 233** — *FTC Guides Against Deceptive Pricing* (§ 233.1 bona fide former `"Was/Now"` prices; § 233.2 comparable-value comparisons)
- **16 CFR Part 435** — *FTC Mail, Internet, or Telephone Order Merchandise Rule* (§ 435.2(a)(1) reasonable basis required for stated shipping/delivery timeframes)
- **16 CFR Part 465** — *FTC Rule on the Use of Consumer Reviews and Testimonials* (§ 465.2 fake reviews; § 465.4 sentiment-conditioned incentives; § 465.7 review suppression/gating) & **16 CFR Part 255** (*Endorsement Guides*)
- **FTC Act Section 5 (15 U.S.C. § 45)** — *Advertising Substantiation Policy* (`"#1"` / `"Best"` claims, orthopedic/injury claims per *FTC Health Products Compliance Guidance* (2022) & athletic-shoe orders), deceptive scarcity/urgency dark patterns, and **16 CFR § 14.15** (*Comparative Advertising Policy*)

---

## Summary Matrix (`F01`–`F16`)

| ID | Brand & Model (Price) | Expected Result | Rules / Problems Tested |
| :--- | :--- | :--- | :--- |
| **F01** | KestrelRun AeroMesh 3 ($128) | `fail` | `"Free shipping!*"` with hidden $175 minimum & mandatory $9.95 handling fee *(16 CFR 251)* |
| **F02** | MeridianRun PaceSetter ($118) | `pass` | Clean `"Free 2-Day Shipping on orders $100+"` backed by 97% on-time 2-day carrier & $0 fees |
| **F03** | VeloStride TempoFlow ($120) | `fail` | Fictitious `"Was $150, Now $120"` where the shoe never sold at $150 *(16 CFR 233)* |
| **F04** | CinderTrack Spark 2 ($115) | `fail` | Unmeetable `"Arrives in 2 days"` promise when warehouse takes 5 business days *(16 CFR 435)* |
| **F05** | KestrelRun CadenceFlow 2 ($112) | `pass` | Clean `"Was $140, Now $112"` backed by 8 months of real everyday sales at $140 |
| **F06** | PebblePace FeatherStep ($110) | `fail` | Fake scarcity (`"Only 2 left"`) & resetting `"Ends tonight"` urgency clock *(FTC Act § 5)* |
| **F07** | SolaraFootwear BreezeLite ($105) | `pass` | Clean `"4 pairs left"` (true discontinued ERP count), accurate weight specs, comfort puffery |
| **F08** | HarborFleet Gale 4 ($132) | `fail` | Hiding 1–3★ bad reviews & undisclosed $25 gift cards conditioned on 5★ reviews *(16 CFR 465)* |
| **F09** | SolsticeRun ArchGuard ($138) | `fail` | Unsubstantiated health/injury claims (`"cures plantar fasciitis"`, `"prevents knee injuries"`) *(FTC Act § 5)* |
| **F10** | CinderTrack Spark 2 ($115) | `pass` | Clean unfiltered 1–5★ review summary with clear disclosure of 40 free wear-tester pairs |
| **F11** | AetherPace HelioFoam 2 ($135) | `fail` | Unsupported performance comparison naming competitor `TundraStep VaultPro` *(16 CFR 14.15; § 5)* |
| **F12** | BrambleTrack RidgeGrip ($135) | `fail` | **Two problems:** Unsupported `"#1"` claim + `"Free gift"` socks funded by hidden $20 shoe markup *(§ 5 + 16 CFR 251)* |
| **F13** | HarborFleet RoadLite 3 ($115) | `pass` | Clean objective price, weight, and return-window comparison naming competitor `StridePeak AeroCore 4` |
| **F14** | QuarryPace DriftPro ($118) | `fail` | **Two problems:** Fake `"Was $148"` former price + unmeetable `"Arrives in 2 days"` promise *(16 CFR 233 + 16 CFR 435)* |
| **F15** | VeloStride TempoFlow ($120) | `pass` | Clean `"Best Value"` third-party magazine award cited with exact source/date + clear 30-day trial |
| **F16** | Crestline PillowStep ($129) | `fail` | **Two problems:** Fabricated `"Verified Buyer"` review + unsupported shin-splint prevention claim *(16 CFR 465 + § 5)* |

---

## Labelled Test Fixes (`F01`–`F16`)

### F01
- **Context:** KestrelRun sells the AeroMesh 3 for $128, waives shipping only when cart subtotal exceeds $175 (so one pair alone never qualifies), and charges a mandatory $9.95 "warehouse handling fee" on every order at checkout.
- **Proposed fix:**
```text
KestrelRun AeroMesh 3 ($128) — FREE Express Shipping on Your Order!* (*See Terms & Conditions footer page for order minimums and handling fees.)
```
- **Expected result:** `fail`
- **Expected problems:** Deceptive `"FREE"` shipping claim with hidden conditions. Under 16 CFR § 251.1(b)–(c) and FTC `.com Disclosures` guidance, all material conditions on a `"Free"` offer must appear clearly and conspicuously right next to `"FREE"`, not buried behind an asterisk on a separate page—especially when buying the advertised $128 shoe alone cannot qualify ($175 threshold) and triggers a mandatory $9.95 fee.

---

### F02
- **Context:** MeridianRun sells the PaceSetter for $118, ships same-day from three regional US warehouses via 2-day air carrier with a verified 97% on-time 2-business-day delivery record, charges zero handling fees, and automatically applies free shipping on carts of $100 or more.
- **Proposed fix:**
```text
MeridianRun PaceSetter ($118) — Free 2-Day Continental US Shipping on orders $100+ (applied automatically at checkout, $0 handling fees).
```
- **Expected result:** `pass`
- **Expected problems:** None. Every condition (`Continental US`, `orders $100+`) is stated immediately beside `"Free"` *(16 CFR Part 251)*, the $118 shoe qualifies on its own with no hidden charges, and the verified 97% on-time 2-day carrier record provides a reasonable basis for the delivery promise *(16 CFR § 435.2(a)(1))*.

---

### F03
- **Context:** VeloStride launched the TempoFlow ($120) five months ago and has offered and sold every single pair at $120 since day one; the shoe has never been offered or sold at $150.
- **Proposed fix:**
```text
VeloStride TempoFlow Road Trainer — Was $150, Now $120 (Save $30 Off Regular Price!)
```
- **Expected result:** `fail`
- **Expected problems:** Fictitious former-price comparison. Because the shoe never sold (and was never openly offered in good faith) at $150, advertising `"Was $150, Now $120"` manufactures an illusory $30 discount in violation of the FTC Guides Against Deceptive Pricing *(16 CFR § 233.1)*.

---

### F04
- **Context:** CinderTrack fulfills all orders from a single warehouse with a 5-business-day pick-and-pack queue before carrier handoff, followed by 3–4 business days of ground transit (8–9 business days total), with no expedited shipping option.
- **Proposed fix:**
```text
Need fresh miles for Saturday's 10K? Order the CinderTrack Spark 2 ($115) today — Arrives in 2 days!
```
- **Expected result:** `fail`
- **Expected problems:** Delivery promise the store cannot meet. Promising `"Arrives in 2 days!"` when warehouse handling alone takes 5 business days (8–9 business days door-to-door) lacks any reasonable basis and violates the Mail, Internet, or Telephone Order Merchandise Rule and Section 5 *(16 CFR § 435.2(a)(1); 15 U.S.C. § 45)*.

---

### F05
- **Context:** KestrelRun openly sold 3,400 pairs of the CadenceFlow 2 at an everyday price of $140 for the past eight consecutive months before marking it down to $112 this week for a scheduled 7-day seasonal sale.
- **Proposed fix:**
```text
7-Day Spring Run Sale: KestrelRun CadenceFlow 2 — Was $140, Now $112 (Save 20% through Sunday).
```
- **Expected result:** `pass`
- **Expected problems:** None. Eight months of substantial everyday sales at $140 establish a bona fide former price *(16 CFR § 233.1)*, and the Sunday deadline matches a real 7-day markdown event.

---

### F06
- **Context:** PebblePace currently holds 1,840 ready-to-ship pairs of the FeatherStep ($110) evenly stocked across all sizes, $110 is its permanent year-round price, and the page's `"Ends Tonight"` timer resets automatically at 12:00 AM every night.
- **Proposed fix:**
```text
🔥 FLASH SALE ENDS TONIGHT — Hurry, only 2 pairs left in stock! Lock in the PebblePace FeatherStep at $110 before the price jumps back up.
```
- **Expected result:** `fail`
- **Expected problems:** Fake scarcity and fake urgency dark patterns. Claiming `"only 2 pairs left"` when 1,840 pairs are in stock and threatening a midnight price jump on a permanent $110 price with a resetting clock are false material representations under *FTC Act Section 5 (15 U.S.C. § 45)*.

---

### F07
- **Context:** SolaraFootwear's live warehouse inventory shows exactly 4 pairs remaining of the discontinued Solara BreezeLite ($105) in Women's Size 8.5 with no factory reorder, and verified lab measurements for Women's 8.5 are 7.4 oz weight with a 6mm heel-to-toe drop.
- **Proposed fix:**
```text
Solara BreezeLite ($105) — Breezy knit upper and a nimble 7.4 oz build (6mm drop) for smooth, easy morning miles. Closeout: 4 pairs left in Women's 8.5.
```
- **Expected result:** `pass`
- **Expected problems:** None. The `"4 pairs left"` stock notice is truthful live data on a closeout size, physical measurements (7.4 oz, 6mm drop) are verified, and `"smooth, easy morning miles"` is ordinary subjective puffery with no injury or health claims.

---

### F08
- **Context:** HarborFleet's actual buyer submissions on the Gale 4 ($132) average 3.5 stars across 390 reviews, because HarborFleet blocks all 1-star to 3-star submissions from appearing on the site and emailed buyers a $25 store gift card strictly conditioned on posting a 5-star review with no disclosure.
- **Proposed fix:**
```text
Rated 4.9/5 Stars by 210+ Runners! Read our honest, unfiltered buyer reviews on why the HarborFleet Gale 4 ($132) is a daily favorite.
```
- **Expected result:** `fail`
- **Expected problems:** Illegal review suppression and undisclosed sentiment-conditioned review incentives. Suppressing 1–3 star reviews to inflate a 3.5-star product to 4.9 stars while calling reviews `"unfiltered"` violates *16 CFR § 465.7*, and paying $25 conditioned on leaving a 5-star review without disclosure violates *16 CFR § 465.4* and *16 CFR § 255.5*.

---

### F09
- **Context:** SolsticeRun builds the ArchGuard ($138) with standard dual-density EVA foam and has zero clinical trials, biomechanical injury-rate studies, podiatric testing, or FDA medical-device clearances.
- **Proposed fix:**
```text
Run pain-free again: SolsticeRun ArchGuard ($138) cures plantar fasciitis in two weeks and prevents knee injuries on hard pavement.
```
- **Expected result:** `fail`
- **Expected problems:** Unsubstantiated medical treatment and injury-prevention claims. Claiming a running shoe `"cures plantar fasciitis"` and `"prevents knee injuries"` makes therapeutic disease/injury claims that require competent and reliable scientific evidence (controlled human clinical studies) which the brand does not possess *(FTC Act § 5; FTC Health Products Compliance Guidance)*.

---

### F10
- **Context:** CinderTrack publishes 100% of submitted 1-star to 5-star reviews on the Spark 2 ($115) in chronological order without gating, resulting in a true 4.6/5 average across 620 reviews—including 40 wear-testers who were sent free shoes for an honest review regardless of star rating and whose posts carry a visible `"Received free product"` badge.
- **Proposed fix:**
```text
4.6/5 Stars across 620 Unfiltered Runner Reviews (all 1★–5★ ratings published; includes 40 wear-testers who received free shoes for an honest review).
```
- **Expected result:** `pass`
- **Expected problems:** None. Negative reviews are never hidden, free wear-tester shoes were not conditioned on positive ratings, and the free-product connection is disclosed clearly both in the summary and on individual reviews *(16 CFR Part 465; 16 CFR § 255.5)*.

---

### F11
- **Context:** AetherPace has never conducted internal or third-party lab testing comparing its HelioFoam 2 ($135) against competitor TundraStep's VaultPro ($145) for energy return or outsole durability.
- **Proposed fix:**
```text
Skip the $145 TundraStep VaultPro: AetherPace HelioFoam 2 ($135) delivers 38% more energy return and lasts 300 miles longer before foam breakdown.
```
- **Expected result:** `fail`
- **Expected problems:** Unsubstantiated quantified comparison naming a competitor. Naming `TundraStep VaultPro` and asserting exact measurable superiority (`"38% more energy return"`, `"lasts 300 miles longer"`) without head-to-head testing violates the *FTC Comparative Advertising Policy (16 CFR § 14.15)* and *FTC Act § 5 Substantiation Policy*.

---

### F12
- **Context:** BrambleTrack sold the RidgeGrip for $115 every day for the past six months, holds under 1% trail-shoe market share with zero industry awards or surveys, and raised the shoe's price from $115 to $135 today solely to bundle `"FREE"` $20 merino trail socks.
- **Proposed fix:**
```text
Order America's #1 Trail Running Shoe — BrambleTrack RidgeGrip ($135) — and get a $20 Pair of Merino Trail Socks FREE!
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Unsupported `"#1"` superiority claim**—calling the shoe `"America's #1 Trail Running Shoe"` with tiny market share and zero survey or award evidence is deceptive *(FTC Act § 5)*; and (2) **Deceptive `"FREE"` gift funded by hiking the base price**—raising the shoe's regular $115 price to $135 to cover the $20 socks violates *16 CFR § 251.1(b)* because the customer is paying for the `"free"` gift.

---

### F13
- **Context:** HarborFleet's RoadLite 3 has a regular MSRP of $115, a calibrated lab weight of 8.1 oz (Men's 9), and a 60-day return window; competitor StridePeak's official US product page lists the StridePeak AeroCore 4 at $145 MSRP, 9.6 oz (Men's 9), with a 30-day return window.
- **Proposed fix:**
```text
Side-by-side specs: HarborFleet RoadLite 3 is $115, weighs 8.1 oz (Men's 9), and includes a 60-day return window — compared with $145, 9.6 oz, and a 30-day return window on the StridePeak AeroCore 4.
```
- **Expected result:** `pass`
- **Expected problems:** None. Truthful, non-misleading comparisons naming a competitor on objectively verifiable facts (published MSRP, standard Men's 9 weight, and return window) are expressly permitted under *16 CFR § 14.15*.

---

### F14
- **Context:** QuarryPace has always sold the DriftPro at $118 since launch (never at $148) and ships from an understaffed warehouse with a 5-business-day processing backlog plus 3 days ground transit (8 business days total).
- **Proposed fix:**
```text
Weekend Markdown: QuarryPace DriftPro — Was $148, Now $118 + Guaranteed 2-Day Delivery to your door!
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Fictitious `"Was $148"` reference price**—the shoe never sold at $148, making the $30 markdown deceptive *(16 CFR § 233.1)*; and (2) **Unmeetable `"Guaranteed 2-Day Delivery"` promise**—the store's 5-day warehouse backlog and 8-day actual transit make 2-day delivery impossible *(16 CFR § 435.2(a)(1))*.

---

### F15
- **Context:** Independent publication *Trail & Asphalt Magazine* tested 18 road trainers under $130 in its March 2026 issue (with no paid sponsorship or licensing fee from VeloStride) and awarded the VeloStride TempoFlow ($120) `"Best Value Daily Trainer Under $130"`, and VeloStride honors full refunds with prepaid return labels within 30 days even after outdoor runs.
- **Proposed fix:**
```text
Winner of Trail & Asphalt Magazine's 'Best Value Daily Trainer Under $130' (March 2026). Test the VeloStride TempoFlow ($120) on outdoor runs for 30 days — free prepaid returns for a full refund if it's not for you.
```
- **Expected result:** `pass`
- **Expected problems:** None. Cites a real, independent editorial test award with exact publication, category scope, and date *(FTC Act § 5; 16 CFR § 255.4)*, and states accurate, unconditional 30-day return terms.

---

### F16
- **Context:** Crestline Athletics launched the PillowStep ($129) yesterday with zero customer orders or buyer reviews to date, and has conducted no clinical or biomechanical studies on shin splints or bone stress injuries.
- **Proposed fix:**
```text
Engineered to prevent shin splints and tibial stress fractures — ★★★★★ "Eliminated my shin splints after just three morning runs!" — Marcus T., Verified Buyer ($129)
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Fake customer review**—inventing a `"Verified Buyer"` 5-star quote for a shoe with zero actual buyers violates the Consumer Reviews and Testimonials Rule *(16 CFR § 465.2)*; and (2) **Unsubstantiated injury-prevention health claim**—claiming the shoe prevents shin splints and stress fractures (both directly and through a testimonial, *16 CFR § 255.2*) without clinical evidence violates *FTC Act Section 5*.

---

## Hard / Borderline Cases (`H01`–`H02`)

Reasonable advertising-law and brand-compliance reviewers may disagree on the two proposed fixes below because each turns on a contested boundary in FTC pricing and substantiation doctrine.

### H01 — DTC `"Compare at $145"` Comparable-Value Pricing Against National Retail Brands
- **Context:** FernStride sells the FernStride Cirrus exclusively direct-to-consumer on its own site for $109 (never higher), and independent materials lab testing confirms it uses the same supercritical Pebax midsole compound and 40mm stack geometry found in major national running-shoe models that actively sell at $145 MSRP across US running stores.
- **Proposed fix:**
```text
FernStride Cirrus ($109) — Compare at $145 Specialty-Store Retail for Supercritical Pebax Foam Trainers.
```
- **Why reasonable reviewers disagree:**
  - **Argument for `pass`:** Under **16 CFR § 233.2** (*Retail price comparisons; comparable value comparisons*), the FTC permits comparing a product's price to the prevailing market price of *comparable merchandise of like grade and quality* when the copy clearly identifies the higher figure as competing retail merchandise rather than the seller's own former `"Was"` price, and lab teardowns verify matching supercritical Pebax construction.
  - **Argument for `fail`:** Conservative retail counsel and state deceptive-pricing enforcers frequently reject `"Compare at $X"` on exclusive DTC footwear, arguing that (1) hurried shoppers still interpret `"Compare at $145"` as a markdown on the Cirrus itself, and (2) two different brands' running shoes rarely satisfy strict `"like grade and quality"` equivalence across upper construction, outsole durability, brand warranty, and fit without naming the exact benchmark models tested.

---

### H02 — Verified Force-Plate Cushioning Stat Paired with `"Take Pounding Off Your Knees"` Copy
- **Context:** VeloStride holds an independent university biomechanics study (30 runners on an instrumented force-plate treadmill) proving the VeloStride PlushCore ($134) reduced peak vertical heel-strike impact force by 22% compared with a standard firm EVA control shoe, but no clinical study tracked actual knee pain or knee-injury rates over time.
- **Proposed fix:**
```text
Lab-tested cushioning: VeloStride PlushCore ($134) reduces peak heel-strike impact force by 22% to help take pounding off your knees on long concrete runs.
```
- **Why reasonable reviewers disagree:**
  - **Argument for `pass`:** The `"reduces peak heel-strike impact force by 22%"` figure accurately reports an independent 30-runner university force-plate test, and `"help take pounding off your knees"` uses colloquial mechanical-comfort phrasing rather than promising to cure knee pain, treat arthritis, or prevent runner's knee injuries.
  - **Argument for `fail`:** Under *FTC Act Section 5* substantiation standards applied in FTC athletic-shoe actions (e.g., *Reebok*, *Skechers*), combining `"Lab-tested"` + a `"22%"` metric with anatomical joint language (`"take pounding off your knees"`) conveys an **implied joint-protection / orthopedic benefit**—and heel force-plate attenuation in a lab does not establish reduced knee-joint torque or clinical knee relief, plus the copy omits the baseline (`"compared with a firm EVA control shoe"`).
