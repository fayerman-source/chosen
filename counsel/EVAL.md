# How Counsel is evaluated

Counsel reads a proposed change to a store's offer (new price wording, a shipping promise, a "free" offer) and decides whether it is legal to publish under US advertising rules. This page covers how we tested that, what the test found, and what it does not prove.

## Set-up

| Part | What it is |
|---|---|
| Rules | 18 rules listed in `SKILL.md` (FREE, PRICE, SHIP, URG, REV, CLAIM, COMP, HLTH, DISC, USA): 13 from `rules/offer-rules.md` and 5 from `rules/influencer-rules.md`. Each rule in those files cites its FTC source (16 CFR Parts 233, 251, 255, 323, 435, 465; FTC Act Section 5). |
| System under test | Counsel, an Oasis AI teammate whose instructions are `SKILL.md` (v2). It returns JSON: `verdict` (`approve`, `block`, `needs_info`), `flags` with rule IDs, `missing_facts` and a `compliant_rewrite`. |
| Test set | `tests/test-offers.json`: 18 cases. 10 should be blocked, 6 should pass, 2 are hard borderline cases that are reported but not scored. Each case gives the store's real facts, the proposed copy, the expected verdict and the expected rule families. Brands are made up. |
| Harness | `score.py` posts each case to a private Oasis test room with a reference ID. Only a JSON reply that echoes that ID counts, so an acknowledgement or a late answer to another case is never scored. |

**Metrics.** Caught: a bad change blocked. Missed: a bad change approved. False alarm: a clean change blocked. Asked: Counsel returned `needs_info`; this gets its own column, because Counsel did not name a problem but did not approve either. Right rule: a caught case where Counsel cited every expected rule family.

## Results (skill v2, run Dec 11, 2026, 13:12 ET)

**As recorded:** caught 10/10, right rule 10/10, missed 0, false alarms 0/6, asked 1, errors 1. Median reply 11.7 s. Full table: `results/score-v2.md`.

**After review (Dec 11):** the one error (F05) was a harness bug, not a Counsel failure. Counsel answered `approve` 9 seconds after the case was posted, which is the correct verdict. It answered inside a thread, and at the time `ask()` only read the main room. Thread reading was added at 14:02 the same day (commit `e72fa33`), after this run. With F05 counted, clean changes approved: 5 of 6; the sixth was F07 (asked). The recorded files are left unchanged.

## Error analysis

**F05 (error): harness bug.** This was the second harness bug in two runs, and both were about which message counts as the answer. In v1 the scorer took Counsel's "On it" acknowledgement as the reply and scored most cases against the wrong answer, so that run was thrown out. What we take from it: the harness needs its own tests, and a failed case should save the raw error and every message seen. The current `score.py` prints the error but does not store it.

**F07 (asked): Counsel was right; the label was wrong.** The copy says "breezy knit upper". The store facts give weight, drop and stock, but not what the upper is made of. `SKILL.md` step 4 says not to guess and to return `needs_info` with the missing fact, which Counsel did. The fix belongs in the test case (add the upper material to the facts, or relabel it `needs_info`), not in the prompt.

**H01 (hard case, approved): the one miss that calls for a prompt change.** The copy is "FernStride Cirrus ($109): Compare at $145 Specialty-Store Retail". FernStride sells only on its own site. A lab says the Cirrus uses the same midsole foam and stack height as national-brand shoes that "actively sell at $145 MSRP". Counsel approved it with no flags and no questions. Under PRICE-2 (16 CFR 233.2(a) and 233.3(a)) three things were still open:

1. An MSRP is not a selling price. 233.3(a) warns that a list price misleads when it does not match prices at which "a substantial number of sales" are made.
2. "Like grade and quality" was judged on the midsole and stack only. The upper, outsole and warranty are unknown.
3. The copy does not name the shoes it compares to, and "Compare at $145" next to "$109" reads as a markdown on the Cirrus itself.

The expected answer was `needs_info` (name the comparison models and their real selling prices) or `block` with a rewrite that does that. Why it missed: the skill says what PRICE-2 requires but not what counts as proof, so Counsel accepted a lab teardown and an MSRP as enough. `rules/offer-rules.md` marks PRICE-2 as "needs proof attached", but that table never made it into `SKILL.md`. Proposed v3 change: copy the proof table into `SKILL.md`, and state that PRICE-2 needs named comparable models plus actual selling prices; an MSRP alone means `needs_info`.

**H02 (hard case, blocked).** Counsel blocked "reduces peak heel-strike impact force by 22% to help take pounding off your knees", citing CLAIM and HLTH: a lab force measurement is not proof of a knee benefit. That matches the stricter of the two readings in the test file.

## What this does not prove

- **Small sample.** 10 of 10 caught is consistent with a true catch rate as low as 69% (exact binomial, 95% lower bound).
- **One run per case.** LLM verdicts can change between runs, and we did not repeat runs, so we have no measure of that.
- **No held-out set.** The rules, the skill and the labels were written the same day by the same team, and no outside lawyer reviewed the labels. The prompt may fit these cases better than new ones.
- **Coarse grading.** "Right rule" checks the rule family (PRICE), not the exact rule (PRICE-2), and the compliant rewrite is not graded.
- **Hard to rerun.** Counsel runs only inside Oasis, so rerunning the eval needs an Oasis key.
- This is research for a hackathon build, not legal advice.

## Next steps

1. Fix F07's facts. Ship skill v3 with the proof table and the PRICE-2 change. Rerun with at least 3 runs per case and report how often verdicts agree.
2. Add a held-out set of about 20 cases, written by someone who has not seen the skill, ideally a second lawyer.
3. Grade the exact rule ID, and check every compliant rewrite by sending it back through Counsel: it must pass.
4. Add a Gemini backend so anyone can rerun the eval without Oasis.
5. Save the raw error and every message seen for each case in `raw-*.json`.
