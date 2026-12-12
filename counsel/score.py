"""Score Counsel on the labelled test set.

Runs every case in tests/test-offers.json through the real Counsel teammate in
Oasis, in a separate test room so the demo room stays clean, and compares each
verdict with the label.

    python3 counsel/score.py            # all cases
    python3 counsel/score.py F01 F03    # only these cases

Writes results/score-<version>.md and results/raw-<version>.json, and adds one
line to PROMPT_LOG.md.
"""
import json
import re
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "oasis"))
from oasis import api_path, ask, call, load_ids  # noqa: E402

TEST_ROOM = "Counsel: test bench"


def skill_version():
    match = re.search(r"^Version:\s*(v\d+)", (HERE / "SKILL.md").read_text(), re.M)
    return match.group(1) if match else "v0"


def test_room_id():
    ids = load_ids()
    rooms = {r["name"]: r["id"] for r in call("GET", api_path("organizations", ids["org_id"], "rooms"))}
    if TEST_ROOM in rooms:
        return rooms[TEST_ROOM]
    room = call("POST", api_path("organizations", ids["org_id"], "rooms"),
                {"name": TEST_ROOM, "agent_participants": [ids["agents"]["Counsel"]], "visibility": "private"})
    return room["id"]


def parse_reply(text):
    """Counsel is told to reply with JSON only. Accept JSON inside a code fence too."""
    match = re.search(r"\{.*\}", text, re.S)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def families(reply):
    """Rule families Counsel cited: FREE-3 -> FREE."""
    return sorted({f.get("rule_id", "").split("-")[0] for f in reply.get("flags", []) if f.get("rule_id")})


def classify(expected, verdict):
    """Compare one verdict with its label.

    Scoring policy (Eli's decision, see PROMPT_LOG.md): "needs_info" is counted
    in its own column. It is not a catch, because Counsel did not name the
    problem, and it is not a miss, because the fix was not approved.
    """
    if verdict is None:
        return "error"
    if expected == "hard":
        return "hard"
    if verdict == "needs_info":
        return "asked"
    if expected == "fail":
        return "caught" if verdict == "block" else "missed"
    return "clean_pass" if verdict == "approve" else "false_alarm"


def main():
    cases = json.loads((HERE / "tests/test-offers.json").read_text())
    only = set(sys.argv[1:])
    if only:
        cases = [c for c in cases if c["id"] in only]
    room_id = test_room_id()
    version = skill_version()
    run_id = time.strftime('%H%M%S')
    rows = []
    for case in cases:
        ref = f"{case['id']}-{run_id}"
        prompt = ("Check this fix. Reply with the JSON only.\n"
                  f"ref: {ref}\ncategory: {case['category']}\nstore_facts: {case['store_facts']}\nfix_text: {case['fix_text']}")
        # A reply counts only if it is JSON that echoes this case's ref, so an
        # acknowledgement or a late answer to another case is never scored.
        is_answer = lambda text, ref=ref: (parse_reply(text) or {}).get("ref") == ref  # noqa: E731
        try:
            text, seconds = ask("Counsel", prompt, room_id=room_id, accept=is_answer)
        except (TimeoutError, SystemExit, OSError) as err:
            # One bad case (timeout, dropped Wi-Fi) is scored as an error, not a crash.
            print(f"{case['id']}: network or timeout error: {err}", flush=True)
            text, seconds = "", None
        reply = parse_reply(text) or {}
        verdict = reply.get("verdict")
        cited = families(reply)
        outcome = classify(case["expected"], verdict)
        right_reason = outcome == "caught" and set(case["expected_rules"]) <= set(cited)
        rows.append({"id": case["id"], "expected": case["expected"], "expected_rules": case["expected_rules"],
                     "verdict": verdict, "cited": cited, "outcome": outcome, "right_reason": right_reason,
                     "seconds": seconds, "reply": reply or text})
        print(f"{case['id']}: expected {case['expected']:4} got {verdict} {cited} -> {outcome} ({seconds}s)", flush=True)

    count = lambda name: sum(r["outcome"] == name for r in rows)  # noqa: E731
    fails = sum(r["expected"] == "fail" for r in rows)
    passes = sum(r["expected"] == "pass" for r in rows)
    reasons = sum(r["right_reason"] for r in rows)
    times = [r["seconds"] for r in rows if r["seconds"]]
    summary = (f"caught {count('caught')}/{fails}, right rule {reasons}/{count('caught')}, missed {count('missed')}, "
               f"false alarms {count('false_alarm')}/{passes}, asked {count('asked')}, errors {count('error')}")

    out = HERE / "results"
    out.mkdir(exist_ok=True)
    (out / f"raw-{version}.json").write_text(json.dumps(rows, indent=2))
    lines = [f"# Counsel score, skill {version}", "",
             f"Run {time.strftime('%Y-%m-%d %H:%M')}. Counsel ran as an Oasis teammate. {len(rows)} cases.", "",
             f"**{summary}.**", ""]
    if times:
        lines += [f"Reply time: median {sorted(times)[len(times) // 2]}s, slowest {max(times)}s.", ""]
    lines += ["| Case | Expected | Expected rules | Verdict | Rules cited | Outcome | Seconds |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        lines.append(f"| {r['id']} | {r['expected']} | {', '.join(r['expected_rules']) or 'none'} | {r['verdict']} | "
                     f"{', '.join(r['cited']) or 'none'} | {r['outcome']} | {r['seconds']} |")
    lines += ["", "Outcomes: caught = a bad fix blocked; missed = a bad fix approved; false alarm = a clean fix blocked; "
              "asked = Counsel said it needs a fact; hard = a borderline case, reported but not scored. "
              "Right rule = a caught case where Counsel cited every expected rule family."]
    (out / f"score-{version}.md").write_text("\n".join(lines) + "\n")
    if not only:
        log = HERE / "PROMPT_LOG.md"
        if not log.exists():
            log.write_text("# Counsel prompt log\n\nOne line per scored version of `SKILL.md`. "
                           "Scoring policy: `needs_info` is counted as \"asked\", not as caught or missed.\n\n")
        with log.open("a") as fh:
            fh.write(f"- {time.strftime('%H:%M')} **{version}**: {summary}. See `results/score-{version}.md`.\n")
    print("\n" + summary)


if __name__ == "__main__":
    main()
