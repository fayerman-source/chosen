"""Offline tests (no API calls). Run from arena/: python -m unittest discover tests"""
import math
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import arena  # noqa: E402
import margin  # noqa: E402


class MarginTests(unittest.TestCase):
    def test_spec_examples(self):
        self.assertAlmostEqual(margin.cost_per_extra_sale(21, 2, 9), 27.0)
        self.assertAlmostEqual(margin.cost_per_extra_sale(6, 2, 8), 8.0)

    def test_no_lift_is_infinite(self):
        self.assertTrue(math.isinf(margin.cost_per_extra_sale(6, 5, 5)))
        self.assertTrue(math.isinf(margin.cost_per_extra_sale(6, 5, 3)))

    def test_guardrails(self):
        blocked = margin.check_offer(price=150, discount_pct=10, free_express=True, express_cost=6, unit_cost=62,
                                     map_price=120, cap=18, wins_before=2, wins_after=9)
        self.assertFalse(blocked["passed"])
        self.assertEqual(blocked["cost_per_extra_sale"], 27.0)
        ok = margin.check_offer(price=150, discount_pct=0, free_express=True, express_cost=6, unit_cost=62,
                                map_price=120, cap=18, wins_before=2, wins_after=8)
        self.assertTrue(ok["passed"], ok["reasons"])
        below_map = margin.check_offer(price=145, discount_pct=30, free_express=False, express_cost=0, unit_cost=62,
                                       map_price=120, cap=100, wins_before=2, wins_after=8)
        self.assertTrue(any("minimum advertised price" in r for r in below_map["reasons"]))
        missing = margin.check_offer(price=145, discount_pct=0, free_express=True, express_cost=12, unit_cost=62,
                                     map_price=120, cap=18, wins_before=2, wins_after=8, has_shipping_data=False)
        self.assertIn("missing shipping data", missing["reasons"])


class ArenaTests(unittest.TestCase):
    def setUp(self):
        self.stores = arena.load_json("stores.json")

    def target(self, doc):
        return next(s for s in doc["stores"] if s["slug"] == doc["target_store"])

    def test_variants_change_one_fact(self):
        base = self.target(arena.apply_variant(self.stores, "baseline"))
        price = self.target(arena.apply_variant(self.stores, "price_minus_10"))
        self.assertAlmostEqual(price["products"][0]["price"], round(base["products"][0]["price"] * 0.9, 2))
        self.assertEqual(price["shipping"], base["shipping"])
        ship = self.target(arena.apply_variant(self.stores, "free_express"))
        self.assertEqual(ship["shipping"]["standard_days"], base["shipping"]["express_days"])
        self.assertEqual(ship["products"][0]["price"], base["products"][0]["price"])
        specs = self.target(arena.apply_variant(self.stores, "better_specs"))
        self.assertEqual(specs["products"][0]["detail_level"], "full")
        self.assertEqual(specs["shipping"], base["shipping"])

    def test_rival_store_never_changes(self):
        for v in arena.ONE_FACT_VARIANTS:
            doc = arena.apply_variant(self.stores, v)
            self.assertEqual([s for s in doc["stores"] if s["slug"] != doc["target_store"]],
                             [s for s in self.stores["stores"] if s["slug"] != self.stores["target_store"]])

    def test_offer_view_hides_details_when_basic(self):
        view = arena.offer_view(self.target(self.stores))["products"][0]
        self.assertEqual(len(view["features"]), 1)
        self.assertNotIn("cushioning", view)

    def test_after_fix_applies_offer(self):
        doc = arena.apply_variant(self.stores, "after_fix", {"free_express": True, "copy_text": "Free 2-day delivery"})
        t = self.target(doc)
        self.assertEqual(t["shipping"]["standard_days"], t["shipping"]["express_days"])
        self.assertEqual(t["products"][0]["offer_text"], "Free 2-day delivery")

    def test_parse_pick(self):
        slugs = ["stridewell", "velora"]
        self.assertEqual(arena.parse_pick('{"picked_store": "velora", "reason": "x"}', slugs)["picked_store"], "velora")
        self.assertIsNone(arena.parse_pick("I like velora", slugs))
        self.assertIsNone(arena.parse_pick('{"picked_store": "amazon"}', slugs))

    def test_fake_run_counts(self):
        r = arena.run_variant("baseline", fake=True)
        self.assertEqual(r["total"], 10)
        self.assertEqual(r["mode"], "fake")
        self.assertEqual(r["wins"], sum(1 for x in r["results"] if x["picked_store"] == "stridewell"))


if __name__ == "__main__":
    unittest.main()
