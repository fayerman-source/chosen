"""Local JSON API for the Chosen demo UI (Python 3 standard library only).

Usage (from the arena/ folder):
  python server.py                 # http://127.0.0.1:8787
  python server.py --port 9000
  python server.py --fake          # every Arena run uses the offline fake shopper (no Gemini calls)

Endpoints (all JSON except the SSE run):
  GET  /api/health                  {ok, model, gemini_key_set}
  GET  /api/audit                   results/audit.json without the long "answer" field
  GET  /api/arena/runs              {variants, live_runs, proposal}
  POST /api/arena/run               SSE stream: start, shopper x10, done
  GET  /api/stores/<slug>/offers    offer view with the published offer applied (target only)
  POST /api/stores/validate         margin guardrails: 200 APPROVED / 422 REJECTED
  POST /api/stores/publish          needs both approvals; validates; publishes
  POST /api/stores/rollback         clears the published offer
  GET  /api/oasis/status            alert + approvals (demo mode)
  POST /api/oasis/alert             marks the alert as sent
  POST /api/oasis/approve           {"role": "growth"|"finance", "by": "..."}
  POST /api/demo/reset              clears offer, approvals and alert
  GET  /api/changelog               newest first

The Gemini key is never read, logged or returned here; /api/health only says whether one is set.
"""
import argparse
import concurrent.futures as cf
import copy
import datetime as dt
import glob
import json
import os
import re
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import arena  # noqa: E402
import margin  # noqa: E402
import strategist  # noqa: E402

# Frozen demo results (read only).
RESULTS_DIR = os.path.join(HERE, "results")
RUNS_DIR = os.path.join(RESULTS_DIR, "run2_n30")
AUDIT_FILE = os.path.join(RESULTS_DIR, "audit.json")
STORES_FILE = os.path.join(HERE, "data", "stores.json")

# Writable state. Tests point OUT_DIR at a temp folder; every path below is computed at call time.
OUT_DIR = os.path.join(HERE, "out")

DEFAULT_PORT = 8787
DEFAULT_CAP = 18.0
FORCE_FAKE = False   # --fake: every Arena run uses arena.fake_shopper
QUIET = False        # silence request logging (tests)
ROLES = ("growth", "finance")

STATE_LOCK = threading.RLock()
RUN_LOCK = threading.Lock()


def live_dir():
    return os.path.join(OUT_DIR, "live")


def state_path():
    return os.path.join(OUT_DIR, "live_state.json")


def changelog_path():
    return os.path.join(OUT_DIR, "changelog.json")


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


# ---------------------------------------------------------------- files

def read_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json_atomic(path, doc):
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".tmp_", suffix=".json", dir=folder)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=2)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def load_stores():
    with open(STORES_FILE, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------- demo state

def pending_approval():
    return {"status": "pending", "by": None, "at": None, "source": None}


def default_state():
    return {"published_offer": None, "published_at": None,
            "approvals": {r: pending_approval() for r in ROLES}, "alert_sent_at": None}


def load_state():
    with STATE_LOCK:
        st = read_json(state_path()) or default_state()
        base = default_state()
        for k, v in base.items():
            st.setdefault(k, v)
        for r in ROLES:
            st["approvals"].setdefault(r, pending_approval())
        return st


def save_state(st):
    with STATE_LOCK:
        write_json_atomic(state_path(), st)


def log_change(change, action, approved_by=None):
    with STATE_LOCK:
        log = read_json(changelog_path(), []) or []
        entry = {"at": now(), "change": change, "approved_by": approved_by, "action": action}
        log.append(entry)
        write_json_atomic(changelog_path(), log)
        return entry


def normalize_offer(offer):
    if not isinstance(offer, dict):
        raise ValueError("offer must be an object")
    try:
        pct = float(offer.get("discount_pct") or 0)
    except (TypeError, ValueError):
        raise ValueError("discount_pct must be a number")
    if pct < 0 or pct >= 100:
        raise ValueError("discount_pct must be between 0 and 100")
    return {"discount_pct": int(pct) if pct == int(pct) else pct,
            "free_express": bool(offer.get("free_express")),
            "full_details": bool(offer.get("full_details")),
            "copy_text": str(offer.get("copy_text") or "")}


def stores_with_offer(offer):
    """stores.json with the offer applied to the target store (a copy)."""
    doc = copy.deepcopy(load_stores())
    if offer:
        target = next(s for s in doc["stores"] if s["slug"] == doc["target_store"])
        arena.apply_offer(target, offer)
    return doc


# ---------------------------------------------------------------- margin

CODE_RULES = [  # (code, reason substring); order = which code is reported first
    ("MISSING_SHIPPING", "missing shipping data"),
    ("MAP_FLOOR", "minimum advertised price"),
    ("LOSS", "sells at a loss"),
    ("NO_LIFT", "no extra sales"),
    ("MARGIN_CAP", "over the"),
    ("OUT_OF_CATEGORY", "outside the category"),
]


def reason_codes(reasons):
    codes = []
    for code, needle in CODE_RULES:
        if any(needle in r for r in reasons):
            codes.append(code)
    return codes


def run_check(offer, wins_before, wins_after, cap=DEFAULT_CAP, has_shipping_data=True, price=None):
    """margin.check_offer on the target store. `price` (optional) is the offered price."""
    t = strategist.target_product(STORES_FILE)
    discount = float(offer.get("discount_pct") or 0)
    if price is not None:
        discount = (t["price"] - float(price)) / t["price"] * 100
    check = margin.check_offer(
        price=t["price"], discount_pct=discount, free_express=bool(offer.get("free_express")),
        express_cost=t["express_cost"], unit_cost=t["unit_cost"], map_price=t["map_price"],
        cap=float(cap), wins_before=int(wins_before), wins_after=int(wins_after),
        has_shipping_data=bool(has_shipping_data))
    check["discount_pct_used"] = round(discount, 4)
    check["list_price"] = t["price"]
    return check


def verdict_body(check):
    if check["passed"]:
        return 200, {"status": 200, "verdict": "APPROVED", **check}
    codes = reason_codes(check["reasons"])
    return 422, {"status": 422, "verdict": "REJECTED", "code": codes[0] if codes else "REJECTED",
                 "codes": codes, **check}


def arena_wins_for(offer):
    """(wins_before, wins_after, variant) from RUNS_DIR for an offer matching a tested variant, else None."""
    key = (float(offer["discount_pct"]), bool(offer["free_express"]), bool(offer["full_details"]))
    candidates = [(v, o) for v, o in strategist.OFFERS.items()]
    fix = read_json(os.path.join(RUNS_DIR, "arena_after_fix.json"))
    if fix and fix.get("offer"):
        candidates.append(("after_fix", fix["offer"]))
    base = read_json(os.path.join(RUNS_DIR, "arena_baseline.json"))
    if not base:
        return None
    for v, o in candidates:
        if (float(o.get("discount_pct") or 0), bool(o.get("free_express")), bool(o.get("full_details"))) != key:
            continue
        r = read_json(os.path.join(RUNS_DIR, f"arena_{v}.json"))
        if r and r.get("total") == base.get("total"):
            return base["wins"], r["wins"], v
    return None


# ---------------------------------------------------------------- arena runs

def resolve_run(variant):
    """(stores_doc, offer, label) for a run variant. Raises ValueError for unknown variants."""
    if variant == "live":
        offer = load_state()["published_offer"]
        label = "Live store with the published offer" if offer else "Live store (no offer published)"
        return stores_with_offer(offer), offer, label
    if variant not in arena.VARIANTS:
        raise ValueError(f"unknown variant {variant!r}; use 'live' or one of {sorted(arena.VARIANTS)}")
    offer = None
    if variant == "after_fix":
        offer = load_state()["published_offer"] or read_json(os.path.join(RUNS_DIR, "approved_offer.json"))
        if not offer:
            raise ValueError("after_fix needs a published offer or results approved_offer.json")
    try:
        doc = arena.apply_variant(load_stores(), variant, offer)
    except SystemExit as e:  # arena raises SystemExit for bad input
        raise ValueError(str(e))
    return doc, offer, arena.VARIANTS[variant]


def run_arena(variant, fake, emit):
    """Run the 10 shoppers, calling emit(event, data) as each finishes. Returns the saved result."""
    doc, offer, label = resolve_run(variant)
    personas_doc = arena.load_json("personas.json")
    personas = personas_doc["personas"]
    question = personas_doc["question"]
    target = doc["target_store"]
    shopper = arena.fake_shopper if fake else arena.run_shopper
    started = now()
    emit("start", {"variant": variant, "variant_label": label, "total": len(personas),
                   "mode": "fake" if fake else "live", "started_at": started})
    results = []
    with cf.ThreadPoolExecutor(max_workers=10) as pool:
        futs = {pool.submit(shopper, p, question, doc): p for p in personas}
        for fut in cf.as_completed(futs):
            p = futs[fut]
            try:
                r = fut.result()
            except Exception as e:  # same as arena.run_variant: an API error, not counted
                r = {"picked_store": None, "product": None, "reason": "", "tool_calls": [],
                     "checked_all_stores": False, "error": str(e)[:300], "api_error": True}
            row = {"persona_id": p["id"], "persona_name": p["name"], **r}
            results.append(row)
            emit("shopper", row)
    order = {p["id"]: i for i, p in enumerate(personas)}
    results.sort(key=lambda r: order.get(r["persona_id"], 99))
    counted = [r for r in results if not r.get("api_error")]
    wins = sum(1 for r in counted if r["picked_store"] == target)
    target_store = next(s for s in doc["stores"] if s["slug"] == target)
    model = None
    if not fake:
        import gemini
        model = gemini.model_name()
    result = {
        "variant": variant,
        "variant_label": label,
        "mode": "fake" if fake else "live",
        "model": model,
        "question": question,
        "target_store": target,
        "target_view": arena.offer_view(target_store),
        "offers_source": "local stores.json",
        "offer": offer,
        "started_at": started,
        "finished_at": now(),
        "results": results,
        "wins": wins,
        "runs_per_persona": 1,
        "total": len(counted),
        "no_picks": sum(1 for r in counted if not r["picked_store"]),
        "api_errors": len(results) - len(counted),
        "checked_all_stores": sum(1 for r in counted if r.get("checked_all_stores")),
        "win_rate": round(wins / len(counted), 3) if counted else 0.0,
    }
    safe = re.sub(r"[^A-Za-z0-9_-]", "_", variant)
    write_json_atomic(os.path.join(live_dir(), f"arena_{safe}.json"), result)
    return result


# ---------------------------------------------------------------- HTTP

class ApiError(Exception):
    def __init__(self, status, body):
        super().__init__(body.get("error") if isinstance(body, dict) else str(body))
        self.status = status
        self.body = body


def bad(status, message, **extra):
    return ApiError(status, {"status": status, "error": message, **extra})


class Handler(BaseHTTPRequestHandler):
    server_version = "ChosenArena/1.0"

    def log_message(self, fmt, *args):
        if not QUIET:
            super().log_message(fmt, *args)

    # -- helpers
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Max-Age", "600")

    def send_json(self, status, body):
        data = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if not n:
            return {}
        raw = self.rfile.read(n)
        try:
            doc = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise bad(400, "body must be JSON")
        if not isinstance(doc, dict):
            raise bad(400, "body must be a JSON object")
        return doc

    def path_only(self):
        return self.path.split("?", 1)[0].rstrip("/") or "/"

    # -- verbs
    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        self.dispatch("GET")

    def do_POST(self):
        self.dispatch("POST")

    def dispatch(self, method):
        path = self.path_only()
        try:
            if method == "POST" and path == "/api/arena/run":
                return self.arena_run()  # streams its own response
            route = ROUTES.get((method, path))
            if route:
                status, out = route(self)
            else:
                m = re.fullmatch(r"/api/stores/([^/]+)/offers", path)
                if method == "GET" and m:
                    status, out = self.store_offers(m.group(1))
                elif any(p == path for (_, p) in ROUTES) or path == "/api/arena/run":
                    raise bad(405, f"{method} not allowed on {path}")
                else:
                    raise bad(404, f"no route {method} {path}")
            self.send_json(status, out)
        except ApiError as e:
            self.send_json(e.status, e.body)
        except Exception as e:  # never leak a traceback to the UI
            self.send_json(500, {"status": 500, "error": f"{type(e).__name__}: {str(e)[:300]}"})

    # -- read-only
    def health(self):
        import gemini  # loads the key into the environment; we only report whether it is set
        return 200, {"ok": True, "model": gemini.model_name(),
                     "gemini_key_set": bool(os.environ.get("GEMINI_API_KEY")),
                     "fake_mode": FORCE_FAKE, "arena_running": RUN_LOCK.locked()}

    def audit(self):
        doc = read_json(AUDIT_FILE)
        if doc is None:
            raise bad(404, "results/audit.json not found")
        doc["rows"] = [{k: v for k, v in r.items() if k != "answer"} for r in doc.get("rows", [])]
        return 200, doc

    def arena_runs(self):
        variants = {}
        for p in sorted(glob.glob(os.path.join(RUNS_DIR, "arena_*.json"))):
            d = read_json(p)
            variants[d.get("variant") or os.path.basename(p)[6:-5]] = d
        out = {"runs_dir": os.path.relpath(RUNS_DIR, HERE).replace("\\", "/"), "variants": variants}
        live = {}
        for p in sorted(glob.glob(os.path.join(live_dir(), "arena_*.json"))):
            d = read_json(p)
            live[d.get("variant") or os.path.basename(p)[6:-5]] = d
        if live:
            out["live_runs"] = live
        proposal = read_json(os.path.join(RUNS_DIR, "proposal.json"))
        if proposal is not None:
            out["proposal"] = proposal
        return 200, out

    def store_offers(self, slug):
        st = load_state()
        offer = st["published_offer"]
        base_doc = load_stores()
        base = next((s for s in base_doc["stores"] if s["slug"] == slug), None)
        if base is None:
            raise bad(404, f"unknown store {slug!r}")
        is_target = slug == base_doc["target_store"]
        live_doc = stores_with_offer(offer if is_target else None)
        live = next(s for s in live_doc["stores"] if s["slug"] == slug)
        view, base_view = arena.offer_view(live), arena.offer_view(base)
        changed = []
        for new_p, old_p in zip(view["products"], base_view["products"]):
            for k in list(new_p) + [k for k in old_p if k not in new_p]:
                if new_p.get(k) != old_p.get(k) and k not in changed:
                    changed.append(k)
        return 200, {**view, "published": bool(is_target and offer), "changed_fields": changed,
                     "published_at": st["published_at"] if is_target and offer else None}

    def changelog(self):
        log = read_json(changelog_path(), []) or []
        return 200, list(reversed(log))

    def oasis_status(self):
        st = load_state()
        return 200, {"alert_sent_at": st["alert_sent_at"], "approvals": st["approvals"],
                     "published": bool(st["published_offer"]), "published_offer": st["published_offer"],
                     "published_at": st["published_at"], "mode": "demo",
                     "note": "Approvals here are set by the demo buttons; the real approvals live in Oasis."}

    # -- validation and publishing
    def validate(self):
        b = self.body()
        if b.get("wins_before") is None or b.get("wins_after") is None:
            raise bad(400, "wins_before and wins_after are required")
        try:
            offer = normalize_offer(b)
            wb, wa = int(b["wins_before"]), int(b["wins_after"])
            cap = float(b["cap"]) if b.get("cap") is not None else DEFAULT_CAP
            price = float(b["price"]) if b.get("price") is not None else None
        except (TypeError, ValueError) as e:
            raise bad(400, f"bad input: {e}")
        if price is not None and price <= 0:
            raise bad(400, "price must be positive")
        has_ship = b.get("has_shipping_data", True)
        check = run_check(offer, wb, wa, cap, True if has_ship is None else bool(has_ship), price)
        check["offer"] = offer
        if price is not None:
            check["offered_price"] = price
        return verdict_body(check)

    def publish(self):
        b = self.body()
        try:
            offer = normalize_offer(b.get("offer"))
        except ValueError as e:
            raise bad(400, str(e))
        with STATE_LOCK:
            st = load_state()
            missing = [r for r in ROLES if st["approvals"][r]["status"] != "approved"]
            if missing:
                raise bad(409, "both approvals are needed before publishing", missing_approvals=missing,
                          approvals=st["approvals"])
            if b.get("wins_before") is not None and b.get("wins_after") is not None:
                try:
                    wb, wa = int(b["wins_before"]), int(b["wins_after"])
                except (TypeError, ValueError):
                    raise bad(400, "wins_before and wins_after must be integers")
                source = "request body"
            else:
                found = arena_wins_for(offer)
                if not found:
                    raise bad(400, "no Arena result matches this offer; pass wins_before and wins_after")
                wb, wa, v = found
                source = f"{os.path.relpath(RUNS_DIR, HERE)}: baseline vs {v}".replace("\\", "/")
            cap = float(b.get("cap") if b.get("cap") is not None else DEFAULT_CAP)
            check = run_check(offer, wb, wa, cap)
            check["wins_source"] = source
            status, body = verdict_body(check)
            if status != 200:
                return status, body
            at = now()
            st["published_offer"] = offer
            st["published_at"] = at
            save_state(st)
            ap = st["approvals"]
            approved_by = "; ".join(f"{r}: {ap[r].get('by') or r}" for r in ROLES)
            log_change(f"Published offer: {offer['copy_text'] or describe_offer(offer)}", "publish", approved_by)
            return 200, {**body, "published": True, "published_offer": offer, "published_at": at}

    def rollback(self):
        with STATE_LOCK:
            st = load_state()
            prev = st["published_offer"]
            st["published_offer"] = None
            st["published_at"] = None
            save_state(st)
            what = (prev.get("copy_text") or describe_offer(prev)) if prev else "nothing was published"
            entry = log_change(f"Rolled back offer: {what}", "rollback")
        return 200, {"ok": True, "published": False, "rolled_back": prev, "changelog_entry": entry}

    # -- demo Oasis
    def oasis_alert(self):
        with STATE_LOCK:
            st = load_state()
            st["alert_sent_at"] = now()
            save_state(st)
        return 200, {"ok": True, "alert_sent_at": st["alert_sent_at"]}

    def oasis_approve(self):
        b = self.body()
        role = b.get("role")
        if role not in ROLES:
            raise bad(400, "role must be 'growth' or 'finance'")
        with STATE_LOCK:
            st = load_state()
            st["approvals"][role] = {"status": "approved", "by": b.get("by") or f"{role.title()} lead",
                                     "at": now(), "source": "demo-button"}
            save_state(st)
        return 200, {"ok": True, "approvals": st["approvals"]}

    def demo_reset(self):
        with STATE_LOCK:
            save_state(default_state())
            entry = log_change("Demo reset", "reset")
        return 200, {"ok": True, **default_state(), "changelog_entry": entry}

    # -- SSE arena run
    def arena_run(self):
        b = self.body()
        variant = str(b.get("variant") or "baseline")
        fake = FORCE_FAKE or bool(b.get("fake"))
        try:
            resolve_run(variant)
        except ValueError as e:
            raise bad(400, str(e))
        if not RUN_LOCK.acquire(blocking=False):
            raise bad(409, "an Arena run is already in progress")
        try:
            self.send_response(200)
            self.cors()
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "close")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            self.close_connection = True
            client = {"alive": True}

            def emit(event, data):
                if not client["alive"]:
                    return
                try:
                    self.wfile.write(f"event: {event}\ndata: {json.dumps(data)}\n\n".encode("utf-8"))
                    self.wfile.flush()
                except OSError:  # browser went away; finish and save the run anyway
                    client["alive"] = False

            try:
                result = run_arena(variant, fake, emit)
            except Exception as e:
                emit("error", {"variant": variant, "error": f"{type(e).__name__}: {str(e)[:300]}"})
                return
            emit("done", {"variant": variant, "wins": result["wins"], "total": result["total"],
                          "win_rate": result["win_rate"], "finished_at": result["finished_at"],
                          "no_picks": result["no_picks"], "api_errors": result["api_errors"],
                          "mode": result["mode"], "saved_to": f"out/live/arena_{variant}.json"})
        finally:
            RUN_LOCK.release()


def describe_offer(offer):
    parts = []
    if offer.get("discount_pct"):
        parts.append(f"{offer['discount_pct']}% off")
    if offer.get("free_express"):
        parts.append("free 2-day delivery")
    if offer.get("full_details"):
        parts.append("full product details")
    return ", ".join(parts) or "no change"


ROUTES = {
    ("GET", "/api/health"): Handler.health,
    ("GET", "/api/audit"): Handler.audit,
    ("GET", "/api/arena/runs"): Handler.arena_runs,
    ("GET", "/api/oasis/status"): Handler.oasis_status,
    ("GET", "/api/changelog"): Handler.changelog,
    ("POST", "/api/stores/validate"): Handler.validate,
    ("POST", "/api/stores/publish"): Handler.publish,
    ("POST", "/api/stores/rollback"): Handler.rollback,
    ("POST", "/api/oasis/alert"): Handler.oasis_alert,
    ("POST", "/api/oasis/approve"): Handler.oasis_approve,
    ("POST", "/api/demo/reset"): Handler.demo_reset,
}


def make_server(port=DEFAULT_PORT, host="127.0.0.1"):
    srv = ThreadingHTTPServer((host, port), Handler)
    srv.daemon_threads = True
    return srv


def main(argv=None):
    global FORCE_FAKE
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=DEFAULT_PORT)
    ap.add_argument("--fake", action="store_true", help="Arena runs use the offline fake shopper (no Gemini calls)")
    a = ap.parse_args(argv)
    FORCE_FAKE = a.fake
    srv = make_server(a.port)
    print(f"Chosen API on http://127.0.0.1:{srv.server_address[1]}  (fake mode: {FORCE_FAKE})", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
