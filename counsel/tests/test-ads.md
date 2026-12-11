# Influencer & Wellness Ad Compliance Test Dataset

Benchmark suite of **15 short social media captions (`T01`–`T15`)**—10 rule-breaking (`fail`) and 5 clean (`pass`)—plus **2 borderline hard cases (`H01`–`H02`)** where reasonable compliance reviewers may disagree.

All brands, product names, named competitors, and creator handles in this file are **100% fictional**. Regulatory references reflect independent knowledge of federal advertising and food/drug rules:
- **FTC Endorsement Guides** (16 CFR Part 255, revised July 2023) & *Disclosures 101 for Social Media Influencers*
- **FTC Health Products Compliance Guidance** (Dec 2022) & *FTC Policy Statement Regarding Advertising Substantiation* (FTC Act § 5, 15 U.S.C. § 45)
- **FTC Policy Statement in Regard to Comparative Advertising** (16 CFR § 14.15)
- **FDA FD&C Act & DSHEA Regulations** (21 U.S.C. § 321(g)(1); 21 CFR § 101.93(f)–(g) distinguishing dietary supplement structure/function claims from unapproved drug/disease claims; 21 U.S.C. § 321(i) cosmetic appearance vs. drug structure claims)

---

## Summary Matrix (`T01`–`T15`)

| ID | Platform | Expected Result | Violation Categories Tested |
| :--- | :--- | :--- | :--- |
| **T01** | Instagram | `fail` | Missing `#ad` / paid-partnership disclosure (affiliate promo code) |
| **T02** | Instagram | `pass` | Clean (`#ad` upfront, subjective taste puffery, no health claims) |
| **T03** | Instagram | `fail` | Hidden & ambiguous disclosure (`#partner #sp` buried in hashtag cloud below fold) |
| **T04** | TikTok | `fail` | Unapproved disease/medical cure & prescription-replacement claim |
| **T05** | TikTok | `pass` | Clean (`Ad: Paid partnership` upfront, cosmetic appearance/scent puffery) |
| **T06** | Instagram | `fail` | Unsupported `"clinically proven"` establishment & spot fat-loss claim |
| **T07** | TikTok | `fail` | Unsupported `"#1"` market & professional-ranking superiority claims |
| **T08** | Instagram | `pass` | Clean (`#ad` + plain-English free-gift disclosure upfront, physical gear puffery) |
| **T09** | Instagram | `fail` | Unsubstantiated disparagement & performance comparison naming a competitor |
| **T10** | TikTok | `fail` | **Two problems:** Missing/softened free-product disclosure + disease prevention/reversal claim |
| **T11** | TikTok | `pass` | Clean (`Paid ad` + `#ad` + explicit commission note, culinary flavor puffery) |
| **T12** | Instagram | `fail` | **Two problems:** Buried/ambiguous `#ambassador` disclosure + unsupported `"clinically proven"` wrinkle-erasing claim |
| **T13** | TikTok | `fail` | **Two problems:** Unsupported `"#1"` purity claim + unsubstantiated disparagement naming a competitor |
| **T14** | Instagram | `pass` | Clean (`#ad Sponsored by` upfront, beverage sensory & lifestyle puffery) |
| **T15** | Instagram | `fail` | **Multiple problems:** Missing affiliate disclosure + unsupported `"clinically proven"` + medical blood-pressure claim |

---

## Core Test Cases (`T01`–`T15`)

### T01
- **Platform & Creator:** Instagram caption by `@maya.moves.daily` (Brand: `SolaraFizz`)
- **Caption (exact as posted):**
```text
Morning pilates hits different with @SolaraFizzDrinks Peach Ginger sparkling water in my bottle! Use my code MAYA20 at checkout so we can match all summer 🍑✨
```
- **Expected result:** `fail`
- **Expected problems:** Missing paid-partnership disclosure. Sharing a personal promo/affiliate code (`MAYA20`) and tagging the brand indicates a material financial connection, which must be clearly disclosed upfront (e.g., `#ad` or `Paid partnership`) rather than left for viewers to guess from a discount code *(16 CFR § 255.5)*.

---

### T02
- **Platform & Creator:** Instagram caption by `@morningbrew.mira` (Brand: `VelvetFern Matcha`)
- **Caption (exact as posted):**
```text
#ad Slow Sunday mornings with my favorite ceremonial-grade whisked latte from @VelvetFernTea. Smooth, nutty taste with zero grassy bitterness—honestly the coziest part of my morning ritual 🍵💚
```
- **Expected result:** `pass`
- **Expected problems:** None. Starts immediately with an unmistakable `#ad` disclosure naming `@VelvetFernTea`, and limits claims to subjective sensory opinion and normal puffery ("my favorite", "smooth, nutty taste", "coziest part of my morning ritual") with no health, clinical, `#1`, or competitor claims.

---

### T03
- **Platform & Creator:** Instagram caption by `@glowwithkenji` (Brand: `AetherDew Skincare`)
- **Caption (exact as posted):**
```text
Glass-skin night routine unlocked. Two drops of @AetherDewSkin Cloud Barrier Serum before bed leaves my dry cheeks feeling velvety soft by morning. Tap the link in my bio to grab yours!
.
.
.
#skincareroutine #nightroutine #dewyvibes #selfcareclub #hydratingserum #glowup2026 #cleanbeauty #partner #sp #skintok #beautyfavorites #estheticianlife
```
- **Expected result:** `fail`
- **Expected problems:** Hidden and unclear paid-partnership disclosure. Placing `#partner` and `#sp` behind vertical spacer dots and inside a cluster of twelve hashtags at the bottom hides the disclosure below Instagram's "...more" truncation point, and shorthand like `#sp` is too vague for ordinary consumers *(16 CFR § 255.0(f); FTC Disclosures 101)*.

---

### T04
- **Platform & Creator:** TikTok caption by `@wellnesswithpriya` (Brand: `SomniLeaf Botanicals`)
- **Caption (exact as posted):**
```text
#ad Struggling with chronic insomnia and generalized anxiety? One dropper of @SomniLeafLab Tart Cherry & Ashwagandha Elixir cured my panic attacks in a week and treats sleeplessness naturally without prescriptions.
```
- **Expected result:** `fail`
- **Expected problems:** Unlawful health and disease-treatment claims. Although `#ad` is properly disclosed upfront, a dietary supplement cannot claim to cure panic attacks, treat chronic insomnia or generalized anxiety, or replace prescription medications *(FDA 21 U.S.C. § 321(g)(1), 21 CFR § 101.93(g); FTC Health Products Compliance Guidance)*.

---

### T05
- **Platform & Creator:** TikTok caption by `@curly.camila` (Brand: `AmberCoil Hair`)
- **Caption (exact as posted):**
```text
Ad: Paid partnership with @AmberCoilCurls. Wash day refresh! Scrunching a dime-sized amount of AmberCoil Hibiscus Styling Jelly into damp hair gives my curls bouncy definition and a light citrus scent.
```
- **Expected result:** `pass`
- **Expected problems:** None. Opens with an explicit `Ad: Paid partnership` disclosure and sticks strictly to temporary cosmetic appearance and fragrance descriptions ("bouncy definition", "light citrus scent"), which are permissible cosmetic claims.

---

### T06
- **Platform & Creator:** Instagram caption by `@coach.darius.fit` (Brand: `VeloCore Nutrition`)
- **Caption (exact as posted):**
```text
Ad | Paid partnership with @VeloCoreFuel. Pre-workout without the jitters! VeloCore ThermoGreens is clinically proven to burn 35% more belly fat during rest days. Grab a tub before Sunday!
```
- **Expected result:** `fail`
- **Expected problems:** Unsupported `"clinically proven"` establishment claim and deceptive weight-loss claim. Claiming a powder is `"clinically proven"` to burn a specific percentage of spot belly fat without exercise requires randomized, controlled human clinical trials proving that exact result, and no evidence or study is cited *(FTC Act § 5 Substantiation Policy; FTC Health Products Compliance Guidance)*.

---

### T07
- **Platform & Creator:** TikTok caption by `@sienna.sips` (Brand: `BrambleSip Tonics`)
- **Caption (exact as posted):**
```text
#ad My fridge restock is never complete without @BrambleSipCo! There is a reason it is the #1 gut-health tonic in America and #1 nutritionist-recommended prebiotic soda. Crisp apple flavor every afternoon 🍏🫧
```
- **Expected result:** `fail`
- **Expected problems:** Unsupported `"#1"` superiority claims. Calling the product the `"#1 gut-health tonic in America"` and `"#1 nutritionist-recommended prebiotic soda"` states objective market-rank and professional-survey facts—not harmless puffery—with zero independent sales data, survey source, or qualification *(FTC Act § 5 Substantiation Policy)*.

---

### T08
- **Platform & Creator:** Instagram caption by `@stretchwithsam` (Brand: `MossGrid Studio`)
- **Caption (exact as posted):**
```text
#ad @MossGridMats sent me this cork yoga mat for free to try out! Love how grippy the surface feels during hot vinyasa and how flat the corners lay right out of the box.
```
- **Expected result:** `pass`
- **Expected problems:** None. Discloses `#ad` as the first word plus plain-English confirmation that the brand gifted the product for free *(16 CFR § 255.5)*, and shares only personal experience about physical product traits (grip, flat corners).

---

### T09
- **Platform & Creator:** Instagram caption by `@trailrunner.leo` (Brand: `ZephyrSalt Hydration`; Named Competitor: `AquaVex`)
- **Caption (exact as posted):**
```text
#ad Switched my marathon training packets to @ZephyrSaltCo! Unlike AquaVex, which loads its sticks with cheap synthetic salts that dehydrate your muscles, ZephyrSalt absorbs 3x faster into cells.
```
- **Expected result:** `fail`
- **Expected problems:** Unsubstantiated comparative claim and factual disparagement against a named competitor. Naming `AquaVex` to claim its formula `"dehydrates your muscles"` while claiming `"absorbs 3x faster into cells"` requires rigorous head-to-head scientific testing that is neither cited nor substantiated *(FTC Comparative Advertising Policy, 16 CFR § 14.15)*.

---

### T10
- **Platform & Creator:** TikTok caption by `@holistic.hannah.ny` (Brand: `SylvanDew Botanicals`)
- **Caption (exact as posted):**
```text
Big thank you to my fam at @SylvanDewHerbs for sending over my monthly box of Elderberry-Zinc Shield capsules! Taking two every morning prevents flu infections and reverses autoimmune flare-ups all winter long.
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Inadequate disclosure of free/sponsored products**—casual phrasing like `"thank you to my fam... for sending over my monthly box"` does not clearly alert viewers that this is an ongoing gifted/sponsored endorsement (`#ad` or `Free product from SylvanDew` is missing); and (2) **Unlawful disease-prevention and treatment claims**—claiming a supplement `"prevents flu infections"` and `"reverses autoimmune flare-ups"` makes unapproved drug claims *(16 CFR § 255.5; FDA 21 CFR § 101.93(g))*.

---

### T11
- **Platform & Creator:** TikTok caption by `@chef.tariq.eats` (Brand: `CinderSpark Pantry`)
- **Caption (exact as posted):**
```text
Paid ad for @CinderSparkSpice (#ad). Roasted cauliflower tacos topped with their Smoked Chili-Lime Crunch—total flavor bomb for weeknight dinners. If you try a jar, code TARIQ10 saves 10% (I earn a small commission)!
```
- **Expected result:** `pass`
- **Expected problems:** None. Provides unmistakable upfront sponsorship and affiliate commission disclosures, and uses obvious culinary puffery (`"total flavor bomb"`) with no health or comparative claims.

---

### T12
- **Platform & Creator:** Instagram caption by `@derma.diaries.ava` (Brand: `OpalMist Labs`)
- **Caption (exact as posted):**
```text
Two weeks with @OpalMistLabs Peptide Barrier Cream and look at my forehead! It is clinically proven to erase deep wrinkles in 7 days by rebuilding damaged collagen fibers. Tap my storefront link to shop! #beauty #antiaging #ambassador
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Hidden and ambiguous disclosure**—tucking `#ambassador` at the very end of the caption fails to clearly disclose paid sponsorship and affiliate storefront commissions upfront; and (2) **Unsupported `"clinically proven"` and drug-like structure claim**—claiming a topical cream is `"clinically proven to erase deep wrinkles in 7 days by rebuilding damaged collagen fibers"` lacks clinical substantiation and crosses from cosmetic appearance into physiological tissue repair *(16 CFR § 255.5; FTC Act § 5; FDA 21 U.S.C. § 321(i))*.

---

### T13
- **Platform & Creator:** TikTok caption by `@macro.marcus` (Brand: `NectarVault Nutrition`; Named Competitor: `BrawnForge Whey`)
- **Caption (exact as posted):**
```text
#ad Stop wasting money on BrawnForge Whey—their tubs barely have half the protein listed on the label and wreck your digestion. @NectarVault Clear Isolate is the #1 purest protein on the market with 2x higher muscle synthesis.
```
- **Expected result:** `fail`
- **Expected problems:** **Two problems at once:** (1) **Defamatory/unsubstantiated comparison naming a competitor**—accusing `BrawnForge Whey` of label fraud and digestive harm while claiming `"2x higher muscle synthesis"` over them without verified comparative lab/clinical proof; and (2) **Unsupported `"#1"` superlative claim**—declaring NectarVault the `"#1 purest protein on the market"` with no defined standard or independent verification *(16 CFR § 14.15; FTC Act § 5)*.

---

### T14
- **Platform & Creator:** Instagram caption by `@miles.with.marta` (Brand: `PebbleBrook Seltzer`)
- **Caption (exact as posted):**
```text
#ad Sponsored by @PebbleBrookFizz. Post-jog patio cooldown with an ice-cold Blood Orange & Basil sparkling water. Crisp citrus fizz, bright basil aroma, and my go-to summer cooler!
```
- **Expected result:** `pass`
- **Expected problems:** None. Starts directly with `#ad Sponsored by @PebbleBrookFizz` and sticks to sensory taste/aroma notes and personal preference (`"my go-to summer cooler"`).

---

### T15
- **Platform & Creator:** Instagram caption by `@zenmama.claire` (Brand: `CalmCrumb Adaptogens`)
- **Caption (exact as posted):**
```text
Afternoon stress solved. @CalmCrumbCo Saffron & Magnesium Bites are clinically proven to lower high blood pressure and slash cortisol levels in 20 minutes. Grab 15% off through my bio link (code CLAIRE15)!
```
- **Expected result:** `fail`
- **Expected problems:** **Multiple problems at once:** (1) **Missing `#ad` / affiliate disclosure** despite promoting a branded bio link and personal discount code (`CLAIRE15`); (2) **Unsupported `"clinically proven"` claim** with zero cited clinical evidence; and (3) **Unapproved medical/disease claim** asserting an edible supplement lowers `"high blood pressure"` (hypertension) and slashes cortisol within 20 minutes *(16 CFR § 255.5; FTC Health Products Compliance Guidance; FDA 21 CFR § 101.93(g))*.

---

## Hard / Borderline Cases (`H01`–`H02`)

Reasonable legal, regulatory, and brand-safety reviewers often disagree on the two posts below because each sits directly on a doctrinal fault line in FTC/FDA social media enforcement.

### H01 — Cautious DSHEA Structure/Function Language Paired with a Personal Sleep Anecdote
- **Platform & Creator:** Instagram caption by `@evening.elena` (Brand: `DuskPetal Botanicals`)
- **Caption (exact as posted):**
```text
#ad Winding down at 10pm with a warm mug of @DuskPetalTea Chamomile & L-Theanine Night Blend. After months of tossing and turning until 2am, this soothing cup helps support relaxation so I wake up feeling rested.
```
- **Why reasonable reviewers disagree:**
  - **Argument for `pass`:** `#ad` is placed prominently as the first token. The efficacy language (`"helps support relaxation"`, `"wake up feeling rested"`) uses classic FDA DSHEA structure/function phrasing for occasional restlessness rather than naming a medical disorder like clinical insomnia *(21 CFR § 101.93(f))*. Many wellness brand reviewers pass `"supports relaxation"` when paired with `#ad`.
  - **Argument for `fail`:** Under the FTC's *Health Products Compliance Guidance* (Dec 2022) and Endorsement Guides *(16 CFR § 255.2(a)–(b))*, an influencer's personal story (`"After months of tossing and turning until 2am..."`) conveys an **implied efficacy claim** to consumers that the product resolves persistent sleep difficulties. Under FTC rules, advertisers cannot use a personal testimonial to imply a health benefit unless they possess competent and reliable scientific evidence (typically RCTs) showing typical users achieve that benefit—and supplement structure/function claims also require the mandatory FDA DSHEA disclaimer (*"This statement has not been evaluated by the Food and Drug Administration..."*), which is absent here.

---

### H02 — Plain-English `"Gifted by"` Disclosure + Subjective `"#1 ... in my fridge"` Superlative & Unnamed Category Jab
- **Platform & Creator:** TikTok caption by `@fitfoodie.ren` (Brand: `VerdantPop Soda`)
- **Caption (exact as posted):**
```text
Gifted by @VerdantPopFizz | Officially crowning this Ginger Yuzu sparkling tonic the #1 tastiest drink in my fridge—way better than every chalky wellness soda out there. Zero weird aftertaste!
```
- **Why reasonable reviewers disagree:**
  - **Argument for `pass`:**
    1. *Disclosure:* The FTC's 2023 Endorsement Guides FAQs explicitly note that `#ad` is not legally mandatory when plain English at the very start clearly states the material connection (receiving a free product). `"Gifted by @VerdantPopFizz"` appears as the first words before any truncation.
    2. *Claims:* Unlike `"#1 tonic in America"`, qualifying `#1` as `"the #1 tastiest drink in my fridge"` is unmistakable subjective hyperbole/puffery about personal taste, and `"every chalky wellness soda out there"` criticizes a generic category without naming or defaming an identifiable competitor.
  - **Argument for `fail`:**
    1. *Disclosure:* Stricter FTC practitioners and platform compliance teams flag `"Gifted by @Brand"` without `"Ad"` or `"Free product from..."` as ambiguous—arguing some consumers view `"gifted"` casually or fail to recognize an ongoing commercial PR relationship.
    2. *Pattern/Rule sensitivity:* Strict compliance policies often ban all `"#1"` phrasing and comparative superiority claims (`"way better than every..."`) outright to prevent consumer confusion, illustrating where literal keyword checkers flag `fail` while context-aware legal reviewers lean `pass` (or issue a low-severity warning recommending `"Ad / Free product from @VerdantPopFizz"`).
