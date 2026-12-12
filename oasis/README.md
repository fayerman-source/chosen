# oasis/: the Chosen agency room

Four Oasis teammates review each proposed fix in one room before a human approves it.

| Teammate | Job | Instructions |
|---|---|---|
| Scout | Reports where the brand wins and loses in the Arena | `agents/scout.md` |
| Strategist | Proposes the fix the Arena proved | `agents/strategist.md` |
| Ledger | Checks cost per extra sale against the cap | `agents/ledger.md` |
| Counsel | Checks the wording and promises against advertising rules | `../counsel/SKILL.md` |

## Setup

1. In Oasis, create an API key at Settings, API. Put `OASIS_API_KEY=...` in `oasis/.env.local` (git-ignored). The key has owner access: never commit it or post it.
2. `python3 oasis/setup.py` creates or updates the four teammates and the room "Chosen: Agency", and writes their IDs to `oasis/ids.json` (git-ignored).
3. `python3 oasis/ask.py Counsel "..."` sends one message, waits for the reply and prints how long it took.

Python 3, standard library only. Offline tests (no key needed): `cd oasis && python3 -m unittest discover tests`.

IDs from `ids.json` and from API replies reach a URL only through `api_path()`, which refuses anything that is not a plain ID and percent-encodes each segment, so a bad value cannot point a request at another endpoint.

## How the app talks to the room

Oasis has no webhooks, so the Chosen app calls Oasis, never the other way round. The app posts a message that mentions one teammate (`POST /rooms/{room_id}/messages` with `mentions`), then reads the room for the reply (`GET /rooms/{room_id}/messages`). `oasis.py` does the same from a script.
