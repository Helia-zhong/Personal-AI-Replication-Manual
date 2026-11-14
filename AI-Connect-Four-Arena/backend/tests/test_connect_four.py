from __future__ import annotations

import sys
import json
import shutil
import subprocess
from pathlib import Path
import unittest


PROJECT_DIR = Path(__file__).resolve().parents[2]
sys.path.append(str(PROJECT_DIR / "backend"))

from connect_four import AI, HUMAN, analyze_board, build_report, deserialize_board, serialize_board, winning_move, load_samples


class ConnectFourTests(unittest.TestCase):
    def test_full_draw_board_has_no_move(self):
        board = [[1, 1, 2, 2, 1, 1, 2] if row % 2 == 0 else [2, 2, 1, 1, 2, 2, 1] for row in range(6)]
        result = analyze_board(board, depth=2)
        self.assertEqual(result["terminal"], {"terminal": True, "winner": 0})
        self.assertIsNone(result["best_move"]["column"])
        self.assertEqual(result["best_move"]["score"], 0)

    @unittest.skipUnless(shutil.which("node"), "Node.js is required for cross-runtime parity")
    def test_browser_python_search_parity(self):
        script = "require('./web/engine.js'); const results=require('./data/sample_positions.json').map(s=>{ const a=ConnectFourEngine.analyzeBoard(s.board,4); delete a.search.elapsed_ms; return a; }); process.stdout.write(JSON.stringify(results));"
        output = subprocess.check_output(["node", "-e", script], cwd=PROJECT_DIR)
        expected = [analyze_board(sample["board"], 4) for sample in load_samples()]
        for analysis in expected:
            del analysis["search"]["elapsed_ms"]
        self.assertEqual(json.loads(output), expected)

    def test_terminal_board_has_no_move_or_search(self) -> None:
        board = [[0] * 7 for _ in range(6)]
        board[5] = [HUMAN] * 4 + [AI] * 3
        result = analyze_board(board, depth=1)
        self.assertIsNone(result["best_move"]["column"])
        self.assertEqual(result["candidate_scores"], [])
        self.assertEqual(result["best_move"]["score"], -1_000_000)
        self.assertEqual(result["search"]["nodes"], 0)

    def test_invalid_depth_rejected_and_depth_one_counts_seven_nodes(self) -> None:
        board = [[0] * 7 for _ in range(6)]
        for depth in (0, -1, 7, 1.5, True):
            with self.assertRaises(ValueError):
                analyze_board(board, depth=depth)
        result = analyze_board(board, depth=1)
        self.assertEqual(result["search"]["nodes"], 7)
        self.assertEqual(result["search"]["cutoffs"], 0)

    def test_deserialize_board_round_trip(self) -> None:
        board = [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [1, 2, 1, 2, 0, 0, 0],
        ]
        self.assertEqual(deserialize_board(serialize_board(board)), board)

    def test_winning_move_detects_horizontal_line(self) -> None:
        board = [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [HUMAN, HUMAN, HUMAN, HUMAN, 0, 0, 0],
        ]
        self.assertTrue(winning_move(board, HUMAN))
        self.assertFalse(winning_move(board, AI))

    def test_analysis_prioritizes_blocking_the_threat(self) -> None:
        board = [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [HUMAN, HUMAN, HUMAN, 0, AI, 0, 0],
        ]
        analysis = analyze_board(board, depth=4)
        self.assertEqual(analysis["best_move"]["column"], 3)
        self.assertEqual(analysis["threats"]["human_threats"], [3])

    def test_report_includes_board_key_and_table(self) -> None:
        board = [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0],
            [1, 1, 1, 0, 2, 0, 0],
        ]
        analysis = analyze_board(board, depth=4)
        report = build_report("Sample", analysis, history=["Loaded challenge"])
        self.assertIn("Board key:", report)
        self.assertIn("| Column | Score | Immediate win |", report)
        self.assertIn("Loaded challenge", report)


if __name__ == "__main__":
    unittest.main()
