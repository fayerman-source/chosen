# Ad compliance checker: rule checklist (influencer and wellness posts)

Dec 11 2026. Research only; this is not legal advice.
All brands below are made up (GlowRoot, VitaLeaf, PureCalm, BrightBerry, SlimSip).

**How to read this.** Each rule has an ID, the rule in one sentence, what the checker should look for, a post that breaks it, a rewrite that passes, and its source. Quotes are copied word for word from the page named. Each source is listed at the end with its URL and what I could and could not verify.

**Scope note.** Most of these are FTC rules, which cover advertising in any medium. The FDA rules (HLTH-3, HLTH-4) are strictly about supplement *labels and labeling*. The FTC applies the same ideas to ads, and HLTH-3 cites FTC sources for that.

---

## A. Disclosure (FTC Endorsement Guides, 16 CFR Part 255, revised July 26 2023)

### DISC-1: Disclose any material connection to the brand
- **Rule:** If the creator was paid, got free or discounted product, or has a business, family or personal tie to the brand, the post must disclose it.
- **Checker looks for:** brand mentions, tags, discount codes or affiliate links ("use code", "link in bio", @brand) with no disclosure term anywhere.
- **Breaks:** `Obsessed with my GlowRoot gummies 😍 use code GLOW20 for 20% off!` (the creator got the product free and earns on the code)
- **Passes:** `Ad: GlowRoot sent me these gummies and I earn a commission on code GLOW20. Obsessed with the flavor 😍`
- **Source:** 16 CFR 255.5(a): "Material connections can include a business, family, or personal relationship. They can include monetary payment or the provision of free or discounted products (including products unrelated to the endorsed product) to an endorser, regardless of whether the advertiser requires an endorsement in return." FTC *Disclosures 101*: "Financial relationships aren't limited to money."

### DISC-2: Use a clear disclosure word, not a vague tag
- **Rule:** Use plain terms like "Ad", "#ad", "Sponsored", "Advertisement" or "Thanks [Brand] for the free product". Vague tags such as #sp, #spon, #collab, or "thanks" or "#ambassador" on their own do not count. The disclosure must be in the same language as the post.
- **Checker looks for:** `#sp`, `#spon`, `#collab`, `#partner`, `#ambassador`, `#gifted` or a bare "thanks @brand" with no clear term. Also an English-only disclosure on a post written in another language.
- **Breaks:** `Morning glow ✨ @VitaLeaf #sp #collab`
- **Passes:** `#ad Morning glow ✨ with my VitaLeaf tea (VitaLeaf paid me for this post)`
- **Source:** FTC *Disclosures 101*: "So are terms like "advertisement," "ad," and "sponsored."" and "Don't use vague or confusing terms like "sp," "spon," or "collab," or stand-alone terms like "thanks" or "ambassador,"". Also "The disclosure should be in the same language as the endorsement itself."
- **Unverified:** the FTC FAQ is said to call bare "Gifted" ambiguous and "Gifted by [brand]" enough. I only have a summary of that part of the page, not the exact text.

### DISC-3: Put the disclosure where it can't be missed
- **Rule:** The disclosure must be visible without tapping "more". It must be near the start or next to the endorsement, not only in the bio or comments, and not buried in a block of hashtags.
- **Checker looks for:** a disclosure term that first appears after about the first 125 characters (roughly where captions get cut off; check per platform), that sits inside a run of 3 or more hashtags at the end, or that only appears in a "bio" or "comment" field.
- **Breaks:** `Feeling unstoppable since I started PureCalm drops… [long caption] … #wellness #selfcare #morningroutine #ad #healthy #glow`
- **Passes:** `Ad | PureCalm paid for this post. Feeling unstoppable lately… #wellness #selfcare`
- **Source:** 16 CFR 255.0(f): in social media "the disclosure should be unavoidable". 16 CFR 255.5(b) Example 9 is about an influencer paid to endorse a vitamin. A disclosure only on the profile page is "not clear and conspicuous". If people have to click "more" to see it, it "is not unavoidable and thus is not clear and conspicuous." FTC *Disclosures 101*: "Don't mix your disclosure into a group of hashtags or links."
- **Unverified:** the FTC FAQ is said to say that a disclosure in the comments is not clear and conspicuous. I only have a summary of that part of the page.

### DISC-4: A platform's built-in label is not enough on its own
- **Rule:** A platform's "paid partnership" or branded-content label does not count by itself if it is small or easy to miss. Add your own disclosure as well.
- **Checker looks for:** an input flag `platform_label=true` with no disclosure term in the caption or on-screen text.
- **Breaks:** a post that has only the platform's small "Paid partnership" banner, with caption `New fave for glowing skin ✨ @GlowRoot`
- **Passes:** keep the platform label and add `Ad: paid partnership with GlowRoot. New fave ✨`
- **Source:** 16 CFR 255.5(b) Example 9(iii). The influencer "relies solely upon a social media platform's built-in disclosure tool". The label is small, low-contrast text shown for five seconds, so "The disclosure is easy to miss and thus not clear and conspicuous." FTC *Disclosures 101*: "Don't assume that a platform's disclosure tool is good enough," and "consider using it in addition to your own, good disclosure."

### DISC-5: Disclose inside video, Stories and livestreams, not only in the caption
- **Rule:** For video, the disclosure must be in the video itself, said aloud and shown on screen. For an image Story it is overlaid on the image. In a livestream it is repeated through the stream.
- **Checker looks for:** `format = video | story | live` where the disclosure appears only in the caption or description, or is missing from the transcript or on-screen text.
- **Breaks:** a 45-second TikTok praising SlimSip. The caption says "#ad" but nothing in the video says or shows it.
- **Passes:** the creator says "This video is sponsored by SlimSip" in the first seconds, and an "AD: sponsored by SlimSip" overlay stays on screen.
- **Source:** 16 CFR 255.0(f): if the claim is made "through both visual and audible means, the disclosure should be made in the communication's visual and audible portions." FTC *Disclosures 101*: "the disclosure should be in the video and not just in the description". For Snapchat and Instagram Stories it says to "superimpose the disclosure over the picture". For a livestream, "the disclosure should be repeated periodically".

### END-1: Only endorse what you have actually used, and say what you honestly think
- **Rule:** A creator can't describe their experience with a product they haven't used, and can't praise something they didn't like.
- **Checker looks for:** first-person results ("I've been using…", "changed my life") next to signs the creator hasn't used it ("just got this", "haven't tried yet", "can't wait to try").
- **Breaks:** `Just unboxed my VitaLeaf detox kit, haven't opened it yet but it totally transformed my gut health!! #ad`
- **Passes:** `#ad Just unboxed my VitaLeaf kit from VitaLeaf. Trying it for 2 weeks, review coming!`
- **Source:** 16 CFR 255.1(a): "Endorsements must reflect the honest opinions, findings, beliefs, or experience of the endorser." 255.1(c): the endorser "must have been a bona fide user of it at the time the endorsement was given." FTC *Disclosures 101*: "You can't talk about your experience with a product you haven't tried."
- **Note:** a text check can only catch the obvious contradictions. Rate this low confidence.

---

## B. Health and wellness claims (FTC Health Products Compliance Guidance; FDA 21 CFR 101.93)

### HLTH-1: Health benefit claims need scientific proof, and a testimonial isn't proof
- **Rule:** A claim that a product produces a health effect (weight loss, metabolism, sleep, energy, immunity, skin, "detox") needs competent and reliable scientific evidence, usually human randomized controlled trials. A creator's own experience is not that evidence.
- **Checker looks for:** effect verbs with body outcomes: burns fat, boosts metabolism, detoxes, balances hormones, melts, fixes your gut, improves sleep, boosts immunity.
- **Breaks:** `#ad SlimSip boosts your metabolism and burns belly fat while you sleep 🔥`
- **Passes:** `#ad I've swapped my afternoon soda for SlimSip. Love the lemon flavor 🍋` (no health effect is claimed. A health claim is fine only if the brand gives you its evidence.)
- **Source:** FTC Health Products Compliance Guidance, Sec. III.B: "substantiation of health-related benefits will need to be in the form of randomized, controlled human clinical testing." Sec. III.B.2: "Individual experiences aren't a substitute for scientific research." 16 CFR 255.2(a): "Consumer endorsements themselves are not competent and reliable scientific evidence." 255.1(a): an endorsement "may not convey any express or implied representation that would be deceptive if made directly by the advertiser." FTC *Disclosures 101*: "You can't make up claims about a product that would require proof the advertiser doesn't have", "– such as scientific proof that a product can treat a health condition."

### HLTH-2: "Clinically proven", "studies show" or "doctor recommended" need exactly that level of proof
- **Rule:** If a post says or implies a level of scientific support, the brand must actually have that level of support. "Clinically tested ingredient" implies the tests proved the product works.
- **Checker looks for:** clinically proven, clinically tested, studies show, science-backed, doctor recommended, dermatologist approved, "scientists agree", lab-coat language.
- **Breaks:** `Clinically proven to double your energy ⚡ GlowRoot B-complex #ad`
- **Passes:** `#ad GlowRoot B-complex is part of my morning routine ⚡` (or keep a study claim only if the brand gives you the study and the post states exactly what that study found)
- **Source:** FTC Policy Statement Regarding Advertising Substantiation: when the claim is express (for example "tests prove", "doctors recommend", "studies show"), "the Commission expects the firm to have at least the advertised level of substantiation". Health Products Compliance Guidance Sec. III.B.1: marketers "must have at least the level of support that they claim to have". Example 18: "clinically tested ingredient" "implies not just that the ingredient was tested, but also that the test results prove a benefit."

### HLTH-3: No disease claims (treat, cure, prevent, heal) for supplements or wellness products
- **Rule:** Don't say or imply that a supplement or wellness product diagnoses, treats, cures, mitigates or prevents a disease or its symptoms. That includes product names and "replaces my meds".
- **Checker looks for:** cure, treat, heal, prevent, reverse, fights, "goodbye [condition]", "off my meds" next to a disease or symptom (anxiety, depression, diabetes, arthritis, cancer, high blood pressure, cholesterol, acid reflux, migraines, insomnia, colds or flu, infection, ADHD, eczema). Also product names that contain a disease word (for example "-Cure").
- **Breaks:** `PureCalm drops cured my anxiety and I'm finally off my meds 🙌 #ad`
- **Passes:** `#ad PureCalm drops are part of my evening wind-down routine 🌙` (no disease or medication is mentioned)
- **Source:** 21 CFR 101.93(g)(2): a statement is a disease claim if it says the product "(i) Has an effect on a specific disease or class of diseases; (ii) Has an effect on the characteristic signs or symptoms of a specific disease…" or does so through "(A) The name of the product". Under 101.93(f), a supplement with a disease claim "will be subject to regulation as a drug". FTC Health Products Compliance Guidance, Example 40: a blogger's statement that a supplement "cures acid reflux" made the marketer liable. Example 47: an unqualified claim that a product "will treat diabetes" is deceptive.

### HLTH-4: Structure/function wording is allowed, but it must not slide into disease
- **Rule:** "Supports" and "maintains" claims about normal body function are allowed only if they don't point to a disease, and they still need proof. "Supports the immune system" is fine. "Supports the body's ability to resist infection" is a disease claim.
- **Checker looks for:** supports, maintains or promotes next to a disease word (infection, colds, flu, cholesterol, blood sugar, blood pressure). Also "reduces cholesterol".
- **Breaks:** `#ad VitaLeaf immune shots help you fight off colds and flu all winter 🤧`
- **Passes:** `#ad VitaLeaf immune shots: vitamin C for my winter routine 🍊` (a "supports normal immune function" claim is fine only if the brand can back it up)
- **Source:** FDA Small Entity Compliance Guide on Structure/Function Claims, Criterion 8: "supports the immune system" is not specific enough to imply disease prevention, but "supports the body's ability to resist infection" is a disease claim. Criterion 2: "reduces cholesterol" is a disease claim. "maintain cholesterol levels that are already in the normal range" is acceptable. FDA Structure/Function Claims page: example claims include "calcium builds strong bones". The firm needs proof, and the FDA does not pre-approve claims.
- **Unverified:** "prevents colds" is not one of the FDA guide's own examples. It's my reading of Criteria 1, 2 and 8.

### HLTH-5: A disclaimer does not fix a claim it contradicts
- **Rule:** "Results not typical", "not medical advice" or the FDA "not intended to diagnose, treat, cure…" line don't make a disease or exaggerated claim in the same post acceptable.
- **Checker looks for:** a disclaimer AND a claim flagged by HLTH-1, 2, 3 or 6 in the same post. Report the claim, and add the note "disclaimer does not cure".
- **Breaks:** `#ad GlowRoot turmeric reversed my arthritis pain 💪 *These statements have not been evaluated by the FDA. This product is not intended to diagnose, treat, cure, or prevent any disease.`
- **Passes:** `#ad GlowRoot turmeric golden milk is my cozy night-time ritual ✨` (remove the claim. The disclaimer can't rescue it.)
- **Source:** FTC Health Products Compliance Guidance, Sec. III.C.3: "the DSHEA disclaimer or similar statements won't cure an otherwise deceptive ad." Example 47: "The inclusion of the DSHEA disclaimer doesn't negate the explicit and directly contradictory claim that the product treats diabetes." Sec. III.A.3: a disclosure "can't directly contradict a claim." 16 CFR 255.0(f): a disclosure "should not be contradicted or mitigated by… anything else in the communication." The exact FDA disclaimer wording is in 21 CFR 101.93(c)(1).

### HLTH-6: Dramatic personal results imply they are typical
- **Rule:** Before-and-after or big-number results ("lost 30 lbs in 3 weeks") will be read as what buyers can expect. Unless that's backed up as typical, don't post it, and "results not typical" doesn't fix it.
- **Checker looks for:** a number plus a body or health outcome plus a short time frame (lbs, kg, inches, "in X days or weeks"), "before/after", "transformation".
- **Breaks:** `#ad Down 25 lbs in 3 weeks with SlimSip!! 😱 #resultsnottypical`
- **Passes:** `#ad SlimSip helps me skip my sugary afternoon soda. Here's my honest 30-day review (I'm not a doctor and this isn't a weight-loss promise).` (no specific result is claimed. Show results only if the brand can back up the typical result and the post states it.)
- **Source:** 16 CFR 255.2(b): a consumer's experience on a key attribute "will likely be interpreted as representing that the endorser's experience is representative" of what buyers can expect. FTC Health Products Compliance Guidance, Sec. III.C.1: "Testimonials that report results more dramatic than users can generally expect are likely to be deceptive" and "statements like 'Results not typical' don't cure the deception."

### HLTH-7: Don't imply FDA approval
- **Rule:** Don't call a supplement "FDA approved", "FDA certified" or "FDA registered" as a sign of quality. Following FDA labeling rules is not FDA authorization.
- **Checker looks for:** "FDA approved", "FDA certified", "FDA cleared", "FDA registered", or "approved by the FDA" in a supplement or wellness post.
- **Breaks:** `#ad PureCalm is FDA approved so you know it's safe 💯`
- **Passes:** `#ad PureCalm: I like that the label lists every ingredient and dose 💯` (only true facts about the label)
- **Source:** FTC Health Products Compliance Guidance, Sec. III.C.4: "compliance with the DSHEA notification and disclaimer provisions doesn't constitute FDA authorization." Example 48: a "Meets FDA Qualified Health Claim" banner was deceptive because it implied FDA approval.
- **Unverified:** I did not confirm a separate FDA rule on the word "registered". This rule rests only on the FTC guidance.

---

## C. Superiority and comparison claims

### CLAIM-1: "#1", "best-selling" or "most effective" need proof; obvious opinion or hype does not
- **Rule:** Superlatives that can be measured ("#1 doctor-recommended", "best-selling", "most effective", "fastest-acting", "3x stronger") are factual claims and need a reasonable basis. Clear personal opinion or obvious exaggeration ("my favorite", "tastes amazing", "the cutest bottle ever") is allowed puffery.
- **Checker looks for:** `#1`, number one, best-selling, top-rated, most effective, strongest, fastest, "Nx more/stronger", "only … that". Don't flag "my favorite", "love", "obsessed" or "amazing taste".
- **Breaks:** `#ad GlowRoot is the #1 most effective collagen on the market 🏆`
- **Passes:** `#ad GlowRoot is my favorite collagen. The berry flavor is amazing 🏆` (or keep a "#1" claim only if the post says what it measures and the brand has the data, e.g. "#1-selling collagen on [store], Nov 2026")
- **Source:** FTC Policy Statement on Deception: "The Commission generally will not pursue cases involving obviously exaggerated or puffing representations, i.e., those that the ordinary consumers do not take seriously." Also "Some exaggerated claims, however, may be taken seriously by consumers and are actionable." FTC Policy Statement Regarding Advertising Substantiation: "Objective claims for products or services represent explicitly or by implication that the advertiser has a reasonable basis".
- **Unverified:** I did not open an NAD (BBB National Programs) decision about "#1" claims. Where to draw the line between "#1" and puffery is my judgment, based on the two FTC statements.

### COMP-1: Naming a competitor is allowed only if the comparison is true, clear and backed up
- **Rule:** Posts may name a competitor. The comparison must be truthful, say what is being compared, and be backed up like any other claim. False or unsupported knocks on a named rival create FTC risk and can also lead to a lawsuit from the competitor.
- **Checker looks for:** a second brand name or @handle next to: better than, vs, unlike, switch from, ditch, "doesn't work", "full of junk", "Nx stronger than".
- **Breaks:** `#ad Ditch BrightBerry, their gummies are full of junk and don't even work. GlowRoot is 3x stronger 💥`
- **Passes:** `#ad I switched from BrightBerry to GlowRoot because I like the sour apple flavor more 💥` (opinion). Or a factual comparison that can be checked: `GlowRoot has 2 g sugar per serving vs 4 g in BrightBerry (per both labels, Dec 2026)`.
- **Source:** FTC Statement of Policy Regarding Comparative Advertising, 16 CFR 14.15(b): "Commission policy in the area of comparative advertising encourages the naming of, or reference to competitiors, but requires clarity, and, if necessary, disclosure to avoid deception of the consumer." 14.15(c)(1): "disparaging advertising is permissible so long as it is truthful and not deceptive." Lanham Act, 15 U.S.C. 1125(a)(1)(B): a person who "in commercial advertising or promotion, misrepresents the nature, characteristics, qualities, or geographic origin" "of his or her or another person's goods, services, or commercial activities" is liable to anyone likely to be damaged by it.

---

## Suggested severity for the app (my judgment, not from the sources)
| Severity | Rules |
|---|---|
| High | DISC-1, HLTH-3, HLTH-5, HLTH-7 |
| Medium | DISC-2, DISC-3, DISC-4, DISC-5, HLTH-1, HLTH-2, HLTH-6, COMP-1 |
| Low or review | HLTH-4, CLAIM-1, END-1 |

## Sources (all opened on Dec 11 2026)
| Source | URL opened | Notes |
|---|---|---|
| 16 CFR Part 255, Endorsement Guides (88 FR 48102, Jul 26 2023) | https://www.govinfo.gov/content/pkg/CFR-2024-title16-vol1/xml/CFR-2024-title16-vol1-part255.xml (human-readable: https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-255) | Full text read from the CFR 2024 edition on govinfo. eCFR redirected my fetcher to a block page, so the "current" eCFR text was not checked against it. |
| FTC, Disclosures 101 for Social Media Influencers | https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers | Read in full. The page is dated Nov 2019 (before the 2023 Guides revision). |
| FTC, Endorsement Guides: What People Are Asking (FAQ) | https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking | Only the first ~40% was read word for word. Points from the rest are marked unverified above. |
| FTC, Health Products Compliance Guidance | https://www.ftc.gov/business-guidance/resources/health-products-compliance-guidance | Body text and endnotes 1–31 read. The Dec 2022 date is from the task brief; I didn't see it on the page. The guidance says it "doesn't have the force or effect of law". |
| FTC Policy Statement Regarding Advertising Substantiation (1984) | https://www.ftc.gov/legal-library/browse/ftc-policy-statement-regarding-advertising-substantiation | Read. |
| FTC Policy Statement on Deception (1983) | https://www.ftc.gov/system/files/documents/public_statements/410531/831014deceptionstmt.pdf | Text pulled from the PDF. The puffery passage and footnote 42 were read. |
| FTC Comparative Advertising Policy, 16 CFR 14.15 | https://www.govinfo.gov/content/pkg/CFR-2024-title16-vol1/xml/CFR-2024-title16-vol1-sec14-15.xml | Read in full (CFR 2024 edition). |
| 21 CFR 101.93, supplement statements and disease claims | https://www.govinfo.gov/content/pkg/CFR-2024-title21-vol2/xml/CFR-2024-title21-vol2-sec101-93.xml | (c), (d), (f) and (g)(1)–(2)(iv)(C) read. The rest of the (g)(2) list was not read word for word. |
| FDA, Structure/Function Claims | https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/structurefunction-claims | Read (page current as of Mar 28 2024). |
| FDA, Small Entity Compliance Guide: Structure/Function Claims (2002) | https://www.fda.gov/regulatory-information/search-fda-guidance-documents/small-entity-compliance-guide-structurefunction-claims | Read. It's an old guide; the page itself points to newer "Dietary Supplements" pages. |
| Lanham Act, 15 U.S.C. 1125 | https://www.law.cornell.edu/uscode/text/15/1125 | Read (Cornell LII, not the official copy). |

**Not covered or open:** platform policies (Meta, TikTok and YouTube branded-content rules), state laws, NAD case law on "#1", and the FTC's 2024 fake-reviews rule (16 CFR Part 465). These are all good next tasks if wanted.
