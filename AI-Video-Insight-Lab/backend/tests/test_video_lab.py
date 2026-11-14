from __future__ import annotations

import sys
import json
import shutil
import subprocess
from pathlib import Path
import unittest


PROJECT_DIR = Path(__file__).resolve().parents[2]
sys.path.append(str(PROJECT_DIR / "backend"))

from video_lab import clip_report_markdown, get_clip, inspect_all, inspect_clip, highlight_ratio, coverage_score


class VideoLabTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node.js is required for cross-runtime parity")
    def test_browser_python_inspection_parity(self):
        script = "require('./web/engine.js'); process.stdout.write(JSON.stringify(VideoInsightEngine.inspectAll(require('./data/clips.json'))));"
        output = subprocess.check_output(["node", "-e", script], cwd=PROJECT_DIR)
        self.assertEqual(json.loads(output), inspect_all())

    def test_overlapping_highlights_are_counted_once_and_clipped(self) -> None:
        clip = {"duration_sec": 72, "highlights": [{"start": -5, "end": 60}, {"start": 0, "end": 60}]}
        self.assertAlmostEqual(highlight_ratio(clip), 60 / 72)
        clip["highlights"].append({"start": 60, "end": 90})
        self.assertEqual(highlight_ratio(clip), 1)

    def test_caption_coverage_is_media_time_and_does_not_double_count(self) -> None:
        clip = {"duration_sec": 72, "scenes": [{"start": 0, "end": 1, "transcript": "caption"}, {"start": 1, "end": 72, "transcript": ""}]}
        self.assertAlmostEqual(coverage_score(clip, "transcript"), 1 / 72)
        clip["scenes"].append({"start": 0, "end": 1, "transcript": "duplicate"})
        self.assertAlmostEqual(coverage_score(clip, "transcript"), 1 / 72)

    def test_inspect_all_reports_all_clips(self) -> None:
        report = inspect_all()
        self.assertEqual(report["aggregate"]["clip_count"], 4)
        self.assertGreaterEqual(len(report["aggregate"]["risky_clips"]), 1)

    def test_known_clip_flags_expected_issues(self) -> None:
        clip = get_clip("webinar-cutdown")
        inspection = inspect_clip(clip)
        issue_types = {issue["type"] for issue in inspection["issues"]}
        self.assertIn("missing_caption", issue_types)
        self.assertIn("long_scene", issue_types)
        self.assertIn("highlight_overflow", issue_types)

    def test_report_contains_scene_table(self) -> None:
        clip = get_clip("launch-teaser")
        report = clip_report_markdown(clip, inspect_clip(clip))
        self.assertIn("# Product Launch Teaser", report)
        self.assertIn("## Scenes", report)
        self.assertIn("| Scene | Window | Duration | Visual | Transcript |", report)


if __name__ == "__main__":
    unittest.main()
