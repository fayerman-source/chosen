"""Offline tests for server.py: real HTTP on a free port, temp OUT_DIR, fake shoppers only (no Gemini calls).
Run from arena/: python -m unittest discover tests"""
import http.client
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import server  # noqa: E402

FULL_DETAILS = {"discount_pct": 0, "free_express": False, "full_details": True,
                "copy_text": "Full product details: foam, fit and features listed"}


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="server_test_")
        cls._saved = (server.OUT_DIR, server.FORCE_FAKE, server.QUIET)
        server.OUT_DIR = cls.tmp
        server.FORCE_FAKE = True   # no request can reach Gemini
        server.QUIET = True
        cls.srv = server.make_server(0)
        cls.port = cls.srv.server_address[1]
        cls.thread = threading.Thread(target=cls.srv.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()
        server.OUT_DIR, server.FORCE_FAKE, server.QUIET = cls._saved
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def setUp(self):
        self.call("POST", "/api/demo/reset")

    # ---- helpers
    def conn(self):
        return http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)

    def call(self, method, path, body=None):
        c = self.conn()
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Content-Type": "application/json"} if data is not None else {}
        c.request(method, path, body=data, headers=headers)
        r = c.getresponse()
        raw = r.read()
        c.close()
        return r.status, (json.loads(raw) if raw else None), r

    def approve_both(self):
        for role in ("growth", "finance"):
            s, b, _ = self.call("POST", "/api/oasis/approve", {"role": role, "by": f"{role} tester"})
            self.assertEqual(s, 200, b)

    # ---- tests
    def test_health(self):
        s, b, r = self.call("GET", "/api/health")
        self.assertEqual(s, 200)
        self.assertTrue(b["ok"])
        self.assertIsInstance(b["gemini_key_set"], bool)
        self.assertTrue(b["model"])
        self.assertEqual(r.getheader("Access-Control-Allow-Origin"), "*")
        self.assertNotIn("key", json.dumps(b).lower().replace("gemini_key_set", ""))

    def test_options_preflight(self):
        s, _, r = self.call("OPTIONS", "/api/stores/validate")
        self.assertEqual(s, 204)
        self.assertEqual(r.getheader("Access-Control-Allow-Origin"), "*")
        self.assertIn("POST", r.getheader("Access-Control-Allow-Methods"))

    def test_unknown_route_404(self):
        s, b, _ = self.call("GET", "/api/nope")
        self.assertEqual(s, 404)

    def test_audit_strips_answer(self):
        s, b, _ = self.call("GET", "/api/audit")
        self.assertEqual(s, 200)
        self.assertIn("summary", b)
        self.assertTrue(b["rows"])
        for row in b["rows"]:
            self.assertNotIn("answer", row)
        self.assertIn("top_pick_brand", b["rows"][0])

    def test_arena_runs(self):
        s, b, _ = self.call("GET", "/api/arena/runs")
        self.assertEqual(s, 200)
        self.assertIn("baseline", b["variants"])
        self.assertIn("better_specs", b["variants"])
        self.assertIn("proposal", b)

    def test_validate_approved(self):
        s, b, _ = self.call("POST", "/api/stores/validate", {**FULL_DETAILS, "wins_before": 0, "wins_after": 7})
        self.assertEqual(s, 200, b)
        self.assertEqual(b["verdict"], "APPROVED")
        self.assertEqual(b["status"], 200)
        self.assertEqual(b["cost_per_extra_sale"], 0.0)

    def test_validate_margin_cap(self):
        s, b, _ = self.call("POST", "/api/stores/validate",
                            {"discount_pct": 10, "free_express": True, "full_details": False, "copy_text": "x",
                             "wins_before": 0, "wins_after": 5, "cap": 18})
        self.assertEqual(s, 422, b)
        self.assertEqual(b["verdict"], "REJECTED")
        self.assertEqual(b["code"], "MARGIN_CAP")
        self.assertEqual(b["cost_per_extra_sale"], 26.5)
        self.assertTrue(b["reasons"])

    def test_validate_map_floor(self):
        s, b, _ = self.call("POST", "/api/stores/validate",
                            {"price": 110, "free_express": False, "wins_before": 0, "wins_after": 5})
        self.assertEqual(s, 422, b)
        self.assertEqual(b["code"], "MAP_FLOOR")
        self.assertEqual(b["new_price"], 110.0)

    def test_validate_missing_shipping(self):
        s, b, _ = self.call("POST", "/api/stores/validate",
                            {**FULL_DETAILS, "wins_before": 0, "wins_after": 7, "has_shipping_data": False})
        self.assertEqual(s, 422, b)
        self.assertEqual(b["code"], "MISSING_SHIPPING")

    def test_validate_no_lift_and_missing_wins(self):
        s, b, _ = self.call("POST", "/api/stores/validate", {**FULL_DETAILS, "wins_before": 3, "wins_after": 3})
        self.assertEqual(s, 422)
        self.assertEqual(b["code"], "NO_LIFT")
        s, b, _ = self.call("POST", "/api/stores/validate", {**FULL_DETAILS, "wins_before": 0})
        self.assertEqual(s, 400)

    def test_publish_flow(self):
        s, b, _ = self.call("POST", "/api/stores/publish", {"offer": FULL_DETAILS})
        self.assertEqual(s, 409, b)

        s, b, _ = self.call("POST", "/api/oasis/alert")
        self.assertEqual(s, 200)
        self.approve_both()
        s, st, _ = self.call("GET", "/api/oasis/status")
        self.assertEqual(st["mode"], "demo")
        self.assertTrue(st["alert_sent_at"])
        self.assertEqual(st["approvals"]["growth"]["status"], "approved")
        self.assertEqual(st["approvals"]["finance"]["source"], "demo-button")
        self.assertFalse(st["published"])

        # An over-cap offer with no Arena match needs wins in the body, then fails the guardrail.
        # 5% off + free express: no Arena variant tests this; cost 7.25 + 12 = 19.25 per order.
        bad_offer = {"discount_pct": 5, "free_express": True, "full_details": False, "copy_text": "x"}
        s, b, _ = self.call("POST", "/api/stores/publish", {"offer": bad_offer})
        self.assertEqual(s, 400, b)
        s, b, _ = self.call("POST", "/api/stores/publish", {"offer": bad_offer, "wins_before": 0, "wins_after": 5})
        self.assertEqual(s, 422, b)
        self.assertEqual(b["code"], "MARGIN_CAP")

        s, b, _ = self.call("POST", "/api/stores/publish", {"offer": FULL_DETAILS})
        self.assertEqual(s, 200, b)
        self.assertEqual(b["verdict"], "APPROVED")
        self.assertEqual((b["wins_before"], b["wins_after"]), (0, 7))

        s, v, _ = self.call("GET", "/api/stores/stridewell/offers")
        self.assertEqual(s, 200)
        self.assertTrue(v["published"])
        self.assertEqual(sorted(v["changed_fields"]), ["cushioning", "features", "offer"])
        self.assertEqual(len(v["products"][0]["features"]), 3)

        s, v, _ = self.call("GET", "/api/stores/velora/offers")
        self.assertEqual(s, 200)
        self.assertFalse(v["published"])
        self.assertEqual(v["changed_fields"], [])

        s, st, _ = self.call("GET", "/api/oasis/status")
        self.assertTrue(st["published"])
        self.assertEqual(st["published_offer"]["copy_text"], FULL_DETAILS["copy_text"])

        s, b, _ = self.call("POST", "/api/stores/rollback")
        self.assertEqual(s, 200)
        s, v, _ = self.call("GET", "/api/stores/stridewell/offers")
        self.assertFalse(v["published"])
        self.assertEqual(v["changed_fields"], [])
        self.assertEqual(len(v["products"][0]["features"]), 1)

        s, log, _ = self.call("GET", "/api/changelog")
        self.assertEqual(s, 200)
        self.assertEqual([e["action"] for e in log[:2]], ["rollback", "publish"])
        self.assertIn("growth tester", log[1]["approved_by"])
        for e in log:
            self.assertEqual(set(e), {"at", "change", "approved_by", "action"})

        s, b, _ = self.call("POST", "/api/demo/reset")
        self.assertEqual(s, 200)
        s, st, _ = self.call("GET", "/api/oasis/status")
        self.assertIsNone(st["alert_sent_at"])
        self.assertEqual(st["approvals"]["growth"]["status"], "pending")
        self.assertEqual(st["approvals"]["finance"]["status"], "pending")
        self.assertFalse(st["published"])
        s, log, _ = self.call("GET", "/api/changelog")
        self.assertEqual(log[0]["change"], "Demo reset")

        # State lives only in the temp OUT_DIR.
        self.assertTrue(os.path.exists(os.path.join(self.tmp, "live_state.json")))

    def test_free_express_changed_fields(self):
        self.approve_both()
        offer = {"discount_pct": 0, "free_express": True, "full_details": False, "copy_text": ""}
        s, b, _ = self.call("POST", "/api/stores/publish", {"offer": offer})
        self.assertEqual(s, 200, b)
        s, v, _ = self.call("GET", "/api/stores/stridewell/offers")
        self.assertEqual(v["changed_fields"], ["delivery_options"])

    def test_offers_unknown_slug(self):
        s, b, _ = self.call("GET", "/api/stores/nope/offers")
        self.assertEqual(s, 404)

    def read_sse(self, body):
        c = self.conn()
        c.request("POST", "/api/arena/run", body=json.dumps(body).encode("utf-8"),
                  headers={"Content-Type": "application/json"})
        r = c.getresponse()
        self.assertEqual(r.status, 200)
        self.assertTrue(r.getheader("Content-Type").startswith("text/event-stream"))
        events, event, data = [], None, []
        while True:
            line = r.fp.readline()
            if not line:
                break
            line = line.decode("utf-8").rstrip("\r\n")
            if line.startswith("event:"):
                event = line[6:].strip()
            elif line.startswith("data:"):
                data.append(line[5:].strip())
            elif line == "" and event:
                events.append((event, json.loads("\n".join(data))))
                event, data = None, []
        c.close()
        return events

    def test_arena_run_sse_fake(self):
        events = self.read_sse({"variant": "baseline", "fake": True})
        names = [e for e, _ in events]
        self.assertEqual(names[0], "start")
        self.assertEqual(events[0][1]["total"], 10)
        shoppers = [d for e, d in events if e == "shopper"]
        self.assertEqual(len(shoppers), 10)
        for row in shoppers:
            for k in ("persona_id", "persona_name", "picked_store", "product", "reason", "tool_calls",
                      "checked_all_stores", "error"):
                self.assertIn(k, row)
        self.assertEqual(names[-1], "done")
        done = events[-1][1]
        self.assertEqual(done["total"], 10)
        self.assertEqual(done["wins"], sum(1 for r in shoppers if r["picked_store"] == "stridewell"))
        saved = os.path.join(self.tmp, "live", "arena_baseline.json")
        with open(saved, encoding="utf-8") as f:
            doc = json.load(f)
        self.assertEqual(doc["mode"], "fake")
        self.assertEqual(len(doc["results"]), 10)

        s, b, _ = self.call("GET", "/api/arena/runs")
        self.assertIn("baseline", b["live_runs"])

    def test_arena_run_live_variant_and_errors(self):
        events = self.read_sse({"variant": "live", "fake": True})
        self.assertEqual(events[-1][0], "done")
        self.assertEqual(len([1 for e, _ in events if e == "shopper"]), 10)
        s, b, _ = self.call("POST", "/api/arena/run", {"variant": "nope", "fake": True})
        self.assertEqual(s, 400)

    def test_arena_run_409_when_busy(self):
        self.assertTrue(server.RUN_LOCK.acquire(blocking=False))
        try:
            s, b, _ = self.call("POST", "/api/arena/run", {"variant": "baseline", "fake": True})
            self.assertEqual(s, 409)
        finally:
            server.RUN_LOCK.release()


if __name__ == "__main__":
    unittest.main()
