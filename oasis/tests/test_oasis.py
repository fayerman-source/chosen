"""Offline tests for the Oasis client's path building (no network, no key).

Run from oasis/: python -m unittest discover tests
"""
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import oasis  # noqa: E402

ROOM = "63378272-1c2b-4f0e-9a51-3d0c4b7e8f10"


class SegmentTests(unittest.TestCase):
    def test_accepts_uuids_and_slugs(self):
        self.assertEqual(oasis.seg(ROOM), ROOM)
        self.assertEqual(oasis.seg("org_01ABC"), "org_01ABC")
        self.assertEqual(oasis.seg("rooms"), "rooms")

    def test_refuses_values_that_change_the_endpoint(self):
        for bad in ["", "..", "../agents", "a/b", "a?b=1", "a#b", "%2e%2e", "a b", "a\\b", "-x", "x" * 129, None]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                oasis.seg(bad)


class ApiPathTests(unittest.TestCase):
    def test_builds_path_and_query(self):
        self.assertEqual(oasis.api_path("rooms", ROOM, "messages", limit=20), f"/rooms/{ROOM}/messages?limit=20")

    def test_query_values_must_be_integers(self):
        with self.assertRaises(ValueError):
            oasis.api_path("rooms", ROOM, "messages", limit="20&admin=1")


class CallTests(unittest.TestCase):
    def test_call_refuses_unsafe_paths_before_any_request(self):
        with mock.patch.object(oasis.urllib.request, "urlopen") as urlopen:
            for bad in ["rooms", "/rooms/../agents", "//evil.example/x", "/rooms/a\\b", "/rooms#x"]:
                with self.subTest(bad=bad), self.assertRaises(ValueError):
                    oasis.call("GET", bad)
            urlopen.assert_not_called()

    def test_helpers_send_encoded_paths(self):
        with mock.patch.object(oasis, "call", return_value={"messages": []}) as call:
            oasis.messages(ROOM, limit=5)
            call.assert_called_once_with("GET", f"/rooms/{ROOM}/messages?limit=5")
            with self.assertRaises(ValueError):
                oasis.messages("../organizations")


if __name__ == "__main__":
    unittest.main()
