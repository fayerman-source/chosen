"""Offline tests for strategist.py (no API calls, temp out dir). Run from arena/: python -m unittest discover tests"""
import contextlib
import io
import json
import os
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import strategist  # noqa: E402

# Target store in data/stores.json: price 145, unit_cost 62, map 120, express 12.


class StrategistTests(unittest.TestCase):
    def setUp(self):
        self.out = tempfile.mkdtemp(prefix="strategist_test_")

    def tearDown(self):
        shutil.rmtree(self.out, ignore_errors=True)

    def write(self, variant, wins, mode="live", total=10):
        with open(os.path.join(self.out, f"arena_{variant}.json"), "w", encoding="utf-8") as f:
            json.dump({"variant": variant, "wins": wins, "total": total, "mode": mode}, f)

    def path(self, name):
        return os.path.join(self.out, name)

    def run_quiet(self, *args):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            strategist.main(["--out-dir", self.out, *args])
        with open(self.path("proposal.json"), encoding="utf-8") as f:
            return json.load(f), buf.getvalue()

    def test_free_express_passes_price_blocked(self):
        self.write("baseline", 2)
        self.write("price_minus_10", 9)   # 14.50 x 9 / 7 = 18.64 > 18 cap
        self.write("free_express", 8)     # 12.00 x 8 / 6 = 16.00 <= 18 cap
        self.write("better_specs", 2)     # no lift
        proposal, printed = self.run_quiet("--cap", "18")
        by = {c["variant"]: c for c in proposal["candidates"]}
        self.assertTrue(by["free_express"]["check"]["passed"])
        self.assertEqual(by["free_express"]["check"]["cost_per_extra_sale"], 16.0)
        self.assertFalse(by["price_minus_10"]["check"]["passed"])
        self.assertTrue(any("over the $18.00 cap" in r for r in by["price_minus_10"]["check"]["reasons"]))
        self.assertEqual(by["better_specs"]["check"]["offer_cost_per_order"], 0.0)
        self.assertFalse(by["better_specs"]["check"]["passed"])
        self.assertEqual(proposal["candidates"][0]["variant"], "free_express")  # passing first
        self.assertEqual(proposal["proposed"]["variant"], "free_express")
        self.assertEqual(proposal["status"], "awaiting_human_approval")
        self.assertFalse(os.path.exists(self.path("approved_offer.json")), "must wait for a human")
        self.assertIn("PASS", printed)
        self.assertIn("BLOCKED", printed)

        proposal, _ = self.run_quiet("--cap", "18", "--approve")
        self.assertEqual(proposal["status"], "approved")
        with open(self.path("approved_offer.json"), encoding="utf-8") as f:
            offer = json.load(f)
        self.assertEqual(offer, {"discount_pct": 0, "free_express": True, "full_details": False,
                                 "copy_text": "Free 2-day delivery on every order"})

    def test_nothing_lifts(self):
        self.write("baseline", 4)
        for v in strategist.CANDIDATES:
            self.write(v, 4 if v != "price_minus_10" else 3)
        proposal, printed = self.run_quiet("--approve")
        self.assertIsNone(proposal["proposed"])
        self.assertTrue(all(not c["check"]["passed"] for c in proposal["candidates"]))
        self.assertFalse(os.path.exists(self.path("approved_offer.json")))
        self.assertIn("Proposed: nothing", printed)

    def test_fake_results_skipped_unless_included(self):
        self.write("baseline", 2)
        self.write("price_minus_10", 2)
        self.write("free_express", 9, mode="fake")
        self.write("better_specs", 2)
        proposal, _ = self.run_quiet()
        self.assertNotIn("free_express", [c["variant"] for c in proposal["candidates"]])
        self.assertIn("free_express", [s["variant"] for s in proposal["skipped"]])
        self.assertIsNone(proposal["proposed"])
        proposal, _ = self.run_quiet("--include-fake")
        self.assertEqual(proposal["proposed"]["variant"], "free_express")

    def test_content_fix_wins_tie_on_cost(self):
        self.write("baseline", 2)
        self.write("price_minus_10", 2)
        self.write("free_express", 8)
        self.write("better_specs", 8)     # same lift, $0 per order
        proposal, _ = self.run_quiet()
        self.assertEqual(proposal["proposed"]["variant"], "better_specs")
        self.assertTrue(proposal["proposed"]["offer"]["full_details"])

    def test_copy_text_makes_no_superlative_claims(self):
        for offer in strategist.OFFERS.values():
            text = offer["copy_text"].lower()
            for banned in ("#1", "best", "guarantee", "number one"):
                self.assertNotIn(banned, text)


if __name__ == "__main__":
    unittest.main()
