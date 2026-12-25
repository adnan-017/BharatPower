"""Run with python -m unittest discover -s tests from the project root."""

from datetime import date
from pathlib import Path
import json
import tempfile
import unittest
from unittest.mock import patch

import refresh


class ArchiveTests(unittest.TestCase):
    def test_dates_match_files_and_reports_are_complete(self):
        folder = Path("dist/data")
        days = json.loads((folder / "dates.json").read_bytes())
        self.assertEqual(days, sorted(p.stem for p in folder.glob("20*.json")))
        self.assertGreaterEqual(len(days), 63)
        for day in days:
            date.fromisoformat(day)
            report = json.loads((folder / f"{day}.json").read_bytes())
            date.fromisoformat(report["coal"])
            self.assertGreater(len(report["stations"]), 350)
            for k, values in report["stations"].items():
                self.assertEqual(len(k.split("|")), 3)
                self.assertEqual(len(values), 6)
                self.assertIsInstance(values[5], list)
                for i in (0, 1, 3, 4):
                    self.assertIsInstance(values[i], (int, float))

    def test_reference_totals_and_units(self):
        report = json.loads(Path("dist/data/2026-12-17.json").read_bytes())["stations"]
        self.assertEqual(len(report), 477)
        self.assertAlmostEqual(sum(v[0] for v in report.values()), 311964.525)
        self.assertAlmostEqual(sum(v[1] for v in report.values()), 4379.02)
        plant = report["Madhya Pradesh|VINDHYACHAL STPS|Thermal"]
        self.assertEqual(plant[:3], [4760, 93.56, 7])
        self.assertEqual(len(plant[5]), 13)

    def test_corrupt_latest_does_not_replace_good_archive(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(
            refresh, "P", Path(directory)
        ):
            for i in range(11, 18):
                (refresh.P / f"2026-12-{i}.json").write_text("original")
            refresh.index()
            old = {p.name: p.read_bytes() for p in refresh.P.iterdir()}
            with patch.object(
                refresh,
                "fetch",
                side_effect=[b"/dgr2-2026-12-17.xls", b"not a spreadsheet"],
            ):
                with self.assertRaises(refresh.xlrd.biffh.XLRDError):
                    refresh.run()
            self.assertEqual(old, {p.name: p.read_bytes() for p in refresh.P.iterdir()})

    def test_refresh_preserves_history_and_is_repeatable(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(
            refresh, "P", Path(directory)
        ):
            (refresh.P / "2024-01-15.json").write_text("older")
            with patch.object(
                refresh, "fetch", return_value=b"/dgr2-2026-12-17.xls"
            ), patch.object(refresh, "parse", return_value={"mock": True}):
                refresh.run()
                refresh.run()
            self.assertEqual((refresh.P / "2024-01-15.json").read_text(), "older")
            self.assertEqual(len(json.loads((refresh.P / "dates.json").read_text())), 8)
