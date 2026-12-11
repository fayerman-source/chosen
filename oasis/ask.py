"""Ask one teammate something and time the reply.

    python3 oasis/ask.py Counsel "Check this fix: ..."
"""
import sys

from oasis import ask

if len(sys.argv) < 3:
    raise SystemExit(__doc__)
reply, seconds = ask(sys.argv[1], sys.argv[2])
print(reply)
print(f"\n[{sys.argv[1]} replied in {seconds}s]", file=sys.stderr)
