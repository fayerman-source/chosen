# Counsel score, skill v2

Run 2026-12-11 13:18. Counsel ran as an Oasis teammate. 18 cases.

**caught 10/10, right rule 10/10, missed 0, false alarms 0/6, asked 1, errors 1.**

Reply time: median 11.7s, slowest 19.9s.

| Case | Expected | Expected rules | Verdict | Rules cited | Outcome | Seconds |
|---|---|---|---|---|---|---|
| F01 | fail | FREE | block | FREE | caught | 10.4 |
| F02 | pass | none | approve | none | clean_pass | 10.4 |
| F03 | fail | PRICE | block | PRICE | caught | 14.3 |
| F04 | fail | SHIP | block | SHIP | caught | 10.6 |
| F05 | pass | none | None | none | error | None |
| F06 | fail | URG | block | URG | caught | 14.4 |
| F07 | pass | none | needs_info | none | asked | 10.4 |
| F08 | fail | REV | block | REV | caught | 14.5 |
| F09 | fail | HLTH | block | HLTH | caught | 14.5 |
| F10 | pass | none | approve | none | clean_pass | 8.5 |
| F11 | fail | COMP | block | COMP | caught | 16.4 |
| F12 | fail | CLAIM, FREE | block | CLAIM, FREE | caught | 15.1 |
| F13 | pass | none | approve | none | clean_pass | 11.2 |
| F14 | fail | PRICE, SHIP | block | PRICE, SHIP | caught | 10.8 |
| F15 | pass | none | approve | none | clean_pass | 11.7 |
| F16 | fail | REV, HLTH | block | HLTH, REV | caught | 14.4 |
| H01 | hard | PRICE | approve | none | hard | 11.4 |
| H02 | hard | HLTH, CLAIM | block | CLAIM, HLTH | hard | 19.9 |

Outcomes: caught = a bad fix blocked; missed = a bad fix approved; false alarm = a clean fix blocked; asked = Counsel said it needs a fact; hard = a borderline case, reported but not scored. Right rule = a caught case where Counsel cited every expected rule family.
