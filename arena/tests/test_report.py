"""Offline tests for report.py (no API calls). Run from arena/: python -m unittest discover tests"""
import io
import json
import os
import shutil
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import report  # noqa: E402

PERSONAS = [("busy_parent", "Busy parent in Brooklyn"), ("marathoner", "Marathon trainee"),
            ("student", "College student"), ("gift_buyer", "Gift buyer"), ("commuter", "Commuter")]


def arena_doc(variant, target_picks, mode="live", offer=None):
    results = []
    for i, (pid, pname) in enumerate(PERSONAS):
        picked = "stridewell" if i < target_picks else "velora"
        if i == len(PERSONAS) - 1 and target_picks < len(PERSONAS) - 1:
            picked = None  # one no-pick
        results.append({"persona_id": pid, "persona_name": pname, "picked_store": picked, "product": None,
                        "reason": f"{pname} | {variant} reason for {picked}" if picked else "",
                        "tool_calls": [], "error": None if picked else "no valid pick (counted as no pick)"})
    wins = sum(1 for r in results if r["picked_store"] == "stridewell")
    return {"variant": variant, "variant_label": report.VARIANT_LABELS[variant], "mode": mode,
            "model": None if mode == "fake" else "gemini-test", "question": "q", "target_store": "stridewell",
            "target_view": {"store": "stridewell", "store_name": "Stridewell (test store)"}, "offer": offer,
            "started_at": f"2026-12-11T17:0{len(variant) % 10}:00+00:00",
            "finished_at": f"2026-12-11T17:1{len(variant) % 10}:00+00:00",
            "results": results, "wins": wins, "total": len(results),
            "no_picks": sum(1 for r in results if not r["picked_store"]),
            "win_rate": round(wins / len(results), 3)}


AUDIT = {"created_at": "2026-12-11T18:00:00+00:00", "model": "gemini-test", "mode": "live",
         "summary": {"questions": 100, "answered_with_top_pick": 90, "grounded": 88, "errors": 10,
                     "share_of_agent": [{"brand": f"Brand{i}", "top_picks": 20 - i, "top_pick_share": 0.1,
                                         "mentioned_in": 30, "mention_share": 0.3} for i in range(12)],
                     "top_pick_reasons": [["cushioning / comfort", 40]],
                     "headline_candidate": "Brand0 was the AI's top pick in 20 of 90 shopping questions (22%)."},
         "rows": []}


class ReportTests(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def put(self, name, doc):
        with open(os.path.join(self.dir, name), "w", encoding="utf-8") as f:
            f.write(doc if isinstance(doc, str) else json.dumps(doc))

    def by_variant(self, rep):
        return {v["variant"]: v for v in rep["variants"]}

    def test_all_missing(self):
        json_path, md_path, rep = report.write_report(self.dir)
        self.assertTrue(os.path.exists(json_path) and os.path.exists(md_path))
        self.assertEqual(rep["headline"], "No live results yet.")
        self.assertIsNone(rep["audit"])
        self.assertIsNone(rep["lever"])
        self.assertEqual(rep["skipped"], [])
        self.assertTrue(all(v["status"] == "not run" for v in rep["variants"]))
        self.assertEqual([v["variant"] for v in rep["variants"]], report.VARIANT_ORDER)
        with open(md_path, encoding="utf-8") as f:
            md = f.read()
        self.assertIn("not run yet", md)
        self.assertIn("Audit not run yet.", md)
        self.assertIn(report.STORES_NOTE, md)
        with open(json_path, encoding="utf-8") as f:
            self.assertEqual(json.load(f)["headline"], "No live results yet.")

    def test_full_run(self):
        self.put("arena_baseline.json", arena_doc("baseline", 1))
        self.put("arena_price_minus_10.json", arena_doc("price_minus_10", 2))
        self.put("arena_free_express.json", arena_doc("free_express", 4))
        self.put("arena_better_specs.json", arena_doc("better_specs", 1))
        self.put("arena_after_fix.json", arena_doc("after_fix", 5, offer={"free_express": True}))
        self.put("summary.json", {"created_at": "2026-12-11T17:30:00+00:00", "mode": "live", "variants": [],
                                  "lever": "free_express", "lever_label": "Free 2-day delivery on every order",
                                  "lift": 3})
        self.put("audit.json", AUDIT)
        _, md_path, rep = report.write_report(self.dir)

        v = self.by_variant(rep)
        self.assertEqual((v["baseline"]["wins"], v["baseline"]["total"], v["baseline"]["no_picks"]), (1, 5, 1))
        self.assertEqual(v["after_fix"]["win_rate"], 1.0)
        self.assertEqual(len(v["baseline"]["shoppers"]), 5)
        self.assertEqual(set(v["baseline"]["shoppers"][0]), {"persona_id", "persona_name", "picked_store",
                                                             "reason", "error"})
        self.assertEqual(rep["lever"]["variant"], "free_express")
        self.assertEqual(rep["lever"]["lift"], 3)
        self.assertEqual(rep["before_after"]["before"]["wins"], 1)
        self.assertEqual(rep["before_after"]["after"]["wins"], 5)
        self.assertEqual(rep["before_after"]["lift"], 4)
        self.assertIn("1/5", rep["headline"])
        self.assertIn("5/5", rep["headline"])
        self.assertEqual(len(rep["audit"]["share_of_agent_top8"]), 8)
        self.assertEqual(rep["audit"]["headline"], AUDIT["summary"]["headline_candidate"])
        self.assertEqual(rep["models"], ["gemini-test"])
        self.assertEqual(rep["target_store"], "stridewell")
        self.assertEqual(rep["run_window"]["summary_created_at"], "2026-12-11T17:30:00+00:00")
        self.assertFalse(rep["includes_fake"])

        fors, againsts = rep["reasons_for_target"], rep["reasons_against_target"]
        self.assertEqual(len(fors), 3)
        self.assertTrue(all(q["picked_store"] == "stridewell" for q in fors))
        self.assertEqual(fors[0]["variant"], "after_fix")
        self.assertEqual(len({q["persona_name"] for q in fors}), 3)
        self.assertEqual(len(againsts), 3)
        self.assertTrue(all(q["picked_store"] not in (None, "stridewell") for q in againsts))
        self.assertEqual(againsts[0]["variant"], "baseline")

        with open(md_path, encoding="utf-8") as f:
            md = f.read()
        for needle in ["gemini-test", report.STORES_NOTE, "Brand7", "Price 10% lower", "Full product details shown",
                       "Approved offer applied", "baseline reason for velora", "after_fix reason for stridewell",
                       "5 per variant", "2026-12-11T18:00:00+00:00"]:
            self.assertIn(needle, md)
        self.assertNotIn("Brand8", md)
        self.assertNotIn("not run yet", md)
        self.assertIn("\\|", md)  # pipes inside quoted reasons are escaped
        self.assertNotIn("FAKE", md)

    def test_no_lever(self):
        self.put("arena_baseline.json", arena_doc("baseline", 2))
        self.put("arena_price_minus_10.json", arena_doc("price_minus_10", 2))
        rep = report.build_report(self.dir)
        self.assertIsNone(rep["lever"]["variant"])
        self.assertEqual(rep["lever"]["lift"], 0)
        self.assertIsNone(rep["before_after"])
        self.assertIn("2/5", rep["headline"])
        self.assertIn("No single change", report.render_markdown(rep))

    def test_fake_skipped_unless_included(self):
        self.put("arena_baseline.json", arena_doc("baseline", 2, mode="fake"))
        rep = report.build_report(self.dir)
        self.assertEqual(self.by_variant(rep)["baseline"]["status"], "not run")
        self.assertEqual(rep["skipped"][0]["file"], "arena_baseline.json")
        rep = report.build_report(self.dir, include_fake=True)
        self.assertEqual(self.by_variant(rep)["baseline"]["wins"], 2)
        self.assertTrue(rep["includes_fake"])
        self.assertIn("FAKE DATA INCLUDED", report.render_markdown(rep))

    def test_partial_file_skipped(self):
        self.put("arena_baseline.json", arena_doc("baseline", 3))
        self.put("arena_free_express.json", '{"variant": "free_express", "results": [')
        self.put("audit.json", "")
        rep = report.build_report(self.dir)
        self.assertEqual(self.by_variant(rep)["baseline"]["wins"], 3)
        self.assertEqual(self.by_variant(rep)["free_express"]["status"], "not run")
        self.assertEqual(sorted(s["file"] for s in rep["skipped"]), ["arena_free_express.json", "audit.json"])
        self.assertIsNone(rep["audit"])

    def test_cli(self):
        self.put("arena_baseline.json", arena_doc("baseline", 1))
        buf = io.StringIO()
        with redirect_stdout(buf):
            self.assertEqual(report.main(["--out-dir", self.dir]), 0)
        lines = buf.getvalue().splitlines()
        self.assertEqual(lines[0], os.path.join(self.dir, "report.md"))
        self.assertIn("1/5", lines[1])


if __name__ == "__main__":
    unittest.main()
