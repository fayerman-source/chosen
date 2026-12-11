# Counsel prompt log

One line per scored version of `SKILL.md`. Scoring policy: `needs_info` is counted as "asked", not as caught or missed.

- 12:55 **v1**: run thrown out, no score. The scoring script had a bug: Counsel posts "On it" before each answer, and the script took that as the reply, so most answers were scored against the next case. Fixed by sending an ID (`ref`) with each case and scoring only a JSON reply that echoes it.
- **v2** changes: Counsel echoes `ref`; told to send one message with no acknowledgement first.
- 13:18 **v2**: caught 10/10, right rule 10/10, missed 0, false alarms 0/6, asked 1, errors 1. See `results/score-v2.md`.
