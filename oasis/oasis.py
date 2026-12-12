"""Minimal Oasis REST client. Standard library only.

The key comes from the OASIS_API_KEY environment variable or from
oasis/.env.local (git-ignored). The key has owner access to the workspace,
so it never goes in the repo, the board or a browser.
"""
import json
import os
import re
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from urllib.parse import quote, urlencode

BASE = "https://api.joinoasis.com/api/v1"
HERE = Path(__file__).resolve().parent
IDS_FILE = HERE / "ids.json"

# Oasis ids are UUIDs or short slugs. Anything else (a "/", "..", "?", "%")
# could steer a request to a different endpoint, so it is refused.
_SEGMENT = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,127}")


def seg(value):
    """Check one path segment that came from ids.json or an API reply, then encode it."""
    if not isinstance(value, str) or not _SEGMENT.fullmatch(value):
        raise ValueError(f"not a valid Oasis path segment: {value!r}")
    return quote(value, safe="")


def api_path(*parts, **query):
    """Build an API path from checked segments: api_path("rooms", room_id, "messages", limit=20)."""
    path = "/" + "/".join(seg(part) for part in parts)
    if query:
        path += "?" + urlencode({key: int(value) for key, value in query.items()})
    return path


def api_key():
    key = os.environ.get("OASIS_API_KEY")
    env_file = HERE / ".env.local"
    if not key and env_file.exists():
        for line in env_file.read_text().splitlines():
            if line.startswith("OASIS_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"')
    if not key:
        raise SystemExit("Set OASIS_API_KEY or put OASIS_API_KEY=... in oasis/.env.local")
    return key


def call(method, path, body=None, retries=4):
    """One REST call. Retries on 429 and 503, which the docs say to back off on."""
    if not path.startswith("/") or any(bad in path for bad in ("..", "//", "\\", "#")):
        raise ValueError(f"refusing unsafe Oasis path: {path!r}")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={"X-API-Key": api_key(), "Content-Type": "application/json"},
    )
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read()
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as err:
            if err.code in (429, 503) and attempt < retries - 1:
                time.sleep(2 * (attempt + 1))
                continue
            detail = err.read().decode(errors="replace")[:500]
            raise SystemExit(f"Oasis {method} {path} failed: {err.code} {detail}")
        except (urllib.error.URLError, TimeoutError, ConnectionError) as err:
            # Flaky venue Wi-Fi: SSL handshake timeouts, resets. Sends carry an
            # idempotency_key, so a retried POST does not duplicate a message.
            if attempt < retries - 1:
                time.sleep(3 * (attempt + 1))
                continue
            raise SystemExit(f"Oasis {method} {path} failed after {retries} tries: {err}")


def load_ids():
    if not IDS_FILE.exists():
        raise SystemExit("Run oasis/setup.py first: oasis/ids.json is missing")
    return json.loads(IDS_FILE.read_text())


def send(room_id, content, mention_agent_id=None):
    """Post a message. A mentioned teammate in the room starts working on it."""
    body = {"content": content, "idempotency_key": str(uuid.uuid4())}
    if mention_agent_id:
        body["mentions"] = [mention_agent_id]
    return call("POST", api_path("rooms", room_id, "messages"), body)


def messages(room_id, limit=20):
    return call("GET", api_path("rooms", room_id, "messages", limit=limit)).get("messages", [])


def ask(agent_name, content, timeout=180, poll=3, room_id=None, accept=None):
    """Mention one teammate and wait for its reply.

    Returns (reply_text, seconds). Oasis has no webhook, so this polls the room.
    Pass room_id to use a room other than the agency room, such as a test room.

    Teammates often post a short acknowledgement ("On it") before the real
    answer. `accept` is a function that says whether a message is the answer;
    by default anything longer than a short acknowledgement counts.
    """
    accept = accept or (lambda text: len(text) > 40)
    ids = load_ids()
    room_id = room_id or ids["room_id"]
    sent = send(room_id, content, ids["agents"][agent_name])
    seen = {m.get("id") for m in messages(room_id, 50)} | {sent.get("id")}
    started = time.time()
    while time.time() - started < timeout:
        time.sleep(poll)
        # Teammates usually answer in a thread under the message that mentioned
        # them; the room listing leaves thread replies out, so read both.
        thread = call("GET", api_path("rooms", room_id, "threads", sent.get("id"))) or {}
        replies = (thread.get("replies") or {}).get("messages", [])
        for msg in replies + messages(room_id, 20):
            if msg.get("id") in seen:
                continue
            seen.add(msg.get("id"))
            if msg.get("sender_type") in ("user", "human"):
                continue
            text = (msg.get("content") or "").strip()
            if text and accept(text):
                return text, round(time.time() - started, 1)
    raise TimeoutError(f"{agent_name} did not reply within {timeout}s")
