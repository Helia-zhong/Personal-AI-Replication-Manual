from __future__ import annotations

import json
import math
from time import perf_counter
from pathlib import Path
from typing import Any


PROJECT_DIR = Path(__file__).resolve().parents[1]
DATA_FILE = PROJECT_DIR / "data" / "sample_positions.json"
ROWS = 6
COLS = 7
HUMAN = 1
AI = 2


def load_samples() -> list[dict[str, Any]]:
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def get_sample(sample_id: str) -> dict[str, Any]:
    for sample in load_samples():
        if sample["id"] == sample_id:
            return sample
    raise KeyError(f"Sample not found: {sample_id}")


def serialize_board(board: list[list[int]]) -> str:
    return "".join(str(cell) for row in board for cell in row)


def deserialize_board(board_key: str) -> list[list[int]]:
    digits = [int(char) for char in str(board_key).strip() if char.isdigit()]
    if len(digits) != ROWS * COLS:
        raise ValueError("Board key must contain 42 digits.")
    if any(cell not in {0, 1, 2} for cell in digits):
        raise ValueError("Board key may only contain digits 0, 1, and 2.")
    return [digits[index : index + COLS] for index in range(0, ROWS * COLS, COLS)]


def clone_board(board: list[list[int]]) -> list[list[int]]:
    return [row[:] for row in board]


def new_board() -> list[list[int]]:
    return [[0 for _ in range(COLS)] for _ in range(ROWS)]


def valid_moves(board: list[list[int]]) -> list[int]:
    return [col for col in range(COLS) if board[0][col] == 0]


def ordered_moves(moves: list[int]) -> list[int]:
    center = COLS // 2
    return sorted(moves, key=lambda col: (abs(center - col), col))


def next_row(board: list[list[int]], col: int) -> int | None:
    for row in range(ROWS - 1, -1, -1):
        if board[row][col] == 0:
            return row
    return None


def drop_piece(board: list[list[int]], col: int, piece: int) -> int:
    row = next_row(board, col)
    if row is None:
        raise ValueError(f"Column {col} is full")
    board[row][col] = piece
    return row


def winning_move(board: list[list[int]], piece: int) -> bool:
    for row in range(ROWS):
        for col in range(COLS - 3):
            if all(board[row][col + offset] == piece for offset in range(4)):
                return True

    for row in range(ROWS - 3):
        for col in range(COLS):
            if all(board[row + offset][col] == piece for offset in range(4)):
                return True

    for row in range(ROWS - 3):
        for col in range(COLS - 3):
            if all(board[row + offset][col + offset] == piece for offset in range(4)):
                return True

    for row in range(3, ROWS):
        for col in range(COLS - 3):
            if all(board[row - offset][col + offset] == piece for offset in range(4)):
                return True

    return False


def board_full(board: list[list[int]]) -> bool:
    return all(cell != 0 for cell in board[0])


def board_to_ascii(board: list[list[int]]) -> str:
    symbols = {0: ".", HUMAN: "H", AI: "A"}
    lines = ["      1 2 3 4 5 6 7"]
    for row in board:
        lines.append("      " + " ".join(symbols.get(cell, "?") for cell in row))
    return "\n".join(lines)


def _format_columns(columns: list[int]) -> str:
    if not columns:
        return "none"
    return ", ".join(str(col + 1) for col in columns)


def terminal_state(board: list[list[int]]) -> dict[str, Any]:
    if winning_move(board, AI):
        return {"terminal": True, "winner": AI}
    if winning_move(board, HUMAN):
        return {"terminal": True, "winner": HUMAN}
    if board_full(board):
        return {"terminal": True, "winner": 0}
    return {"terminal": False, "winner": 0}


def evaluate_window(window: list[int], piece: int) -> int:
    opponent = HUMAN if piece == AI else AI
    piece_count = window.count(piece)
    opp_count = window.count(opponent)
    empty_count = window.count(0)
    score = 0

    if piece_count == 4:
        score += 1000
    elif piece_count == 3 and empty_count == 1:
        score += 60
    elif piece_count == 2 and empty_count == 2:
        score += 12

    if opp_count == 3 and empty_count == 1:
        score -= 55
    elif opp_count == 2 and empty_count == 2:
        score -= 8

    return score


def score_position(board: list[list[int]], piece: int) -> int:
    score = 0
    center_col = COLS // 2
    center_count = sum(1 for row in range(ROWS) if board[row][center_col] == piece)
    score += center_count * 8

    for row in range(ROWS):
        for col in range(COLS - 3):
            score += evaluate_window([board[row][col + offset] for offset in range(4)], piece)

    for col in range(COLS):
        for row in range(ROWS - 3):
            score += evaluate_window([board[row + offset][col] for offset in range(4)], piece)

    for row in range(ROWS - 3):
        for col in range(COLS - 3):
            score += evaluate_window([board[row + offset][col + offset] for offset in range(4)], piece)

    for row in range(3, ROWS):
        for col in range(COLS - 3):
            score += evaluate_window([board[row - offset][col + offset] for offset in range(4)], piece)

    return score


def immediate_wins(board: list[list[int]], piece: int) -> list[int]:
    wins = []
    for col in valid_moves(board):
        trial = clone_board(board)
        drop_piece(trial, col, piece)
        if winning_move(trial, piece):
            wins.append(col)
    return wins


def minimax(board: list[list[int]], depth: int, alpha: int, beta: int, maximizing: bool, stats: dict | None = None) -> dict[str, Any]:
    stats = stats if stats is not None else {"nodes": 0, "cutoffs": 0}
    stats["nodes"] += 1
    terminal = terminal_state(board)
    moves = valid_moves(board)
    if depth <= 0 or terminal["terminal"]:
        if terminal["terminal"]:
            if terminal["winner"] == AI:
                return {"column": None, "score": 1_000_000}
            if terminal["winner"] == HUMAN:
                return {"column": None, "score": -1_000_000}
            return {"column": None, "score": 0}
        return {"column": None, "score": score_position(board, AI)}

    ordered = ordered_moves(moves)
    if maximizing:
        value = -math.inf
        best_col = ordered[0]
        for col in ordered:
            trial = clone_board(board)
            drop_piece(trial, col, AI)
            score = minimax(trial, depth - 1, alpha, beta, False, stats)["score"]
            if score > value:
                value = score
                best_col = col
            alpha = max(alpha, value)
            if alpha >= beta:
                stats["cutoffs"] += 1
                break
        return {"column": best_col, "score": int(value)}

    value = math.inf
    best_col = ordered[0]
    for col in ordered:
        trial = clone_board(board)
        drop_piece(trial, col, HUMAN)
        score = minimax(trial, depth - 1, alpha, beta, True, stats)["score"]
        if score < value:
            value = score
            best_col = col
        beta = min(beta, value)
        if alpha >= beta:
            stats["cutoffs"] += 1
            break
    return {"column": best_col, "score": int(value)}


def candidate_scores(board: list[list[int]], depth: int = 4, stats: dict | None = None) -> list[dict[str, Any]]:
    if type(depth) is not int or not 1 <= depth <= 6:
        raise ValueError("Depth must be an integer between 1 and 6.")
    if terminal_state(board)["terminal"]:
        return []
    stats = stats if stats is not None else {"nodes": 0, "cutoffs": 0}
    scores = []
    for col in ordered_moves(valid_moves(board)):
        trial = clone_board(board)
        drop_piece(trial, col, AI)
        if winning_move(trial, AI):
            stats["nodes"] += 1
            score = 1_000_000
        else:
            score = minimax(trial, depth - 1, -math.inf, math.inf, False, stats)["score"]
        scores.append({"column": col, "score": int(score), "immediate_win": winning_move(trial, AI)})
    return sorted(scores, key=lambda item: item["score"], reverse=True)


def analyze_board(board: list[list[int]], depth: int = 4) -> dict[str, Any]:
    started = perf_counter()
    stats = {"nodes": 0, "cutoffs": 0}
    scores = candidate_scores(board, depth=depth, stats=stats)
    terminal = terminal_state(board)
    terminal_score = 1_000_000 if terminal["winner"] == AI else -1_000_000 if terminal["winner"] == HUMAN else 0
    best_move = scores[0] if scores else {"column": None, "score": terminal_score, "immediate_win": False}
    ai_wins = [] if terminal["terminal"] else immediate_wins(board, AI)
    human_threats = [] if terminal["terminal"] else immediate_wins(board, HUMAN)
    recommendation = "AI can press for a win." if ai_wins else "AI should balance control and threats."
    if human_threats:
        recommendation = f"Human threat columns: {', '.join(str(col + 1) for col in human_threats)}."
    if best_move["immediate_win"]:
        recommendation = f"AI has a direct win in column {best_move['column'] + 1}."
    if terminal["terminal"]:
        recommendation = "Game finished; no further move is legal."

    return {
        "board": board,
        "board_key": serialize_board(board),
        "board_ascii": board_to_ascii(board),
        "depth": depth,
        "search": {**stats, "elapsed_ms": round((perf_counter() - started) * 1000, 3)},
        "terminal": terminal,
        "best_move": best_move,
        "candidate_scores": scores,
        "threats": {
            "ai_wins": ai_wins,
            "human_threats": human_threats,
        },
        "recommendation": recommendation,
        "overall": score_position(board, AI),
    }


def build_report(title: str, analysis: dict[str, Any], history: list[str] | None = None) -> str:
    best_move = analysis["best_move"]
    terminal = analysis["terminal"]
    winner = terminal["winner"]
    winner_label = "AI" if winner == AI else "Human" if winner == HUMAN else "Draw" if terminal["terminal"] else "In progress"
    lines = [
        f"# {title}",
        "",
        f"- Depth: {analysis['depth']}",
        f"- Search: {analysis['search']['nodes']} nodes, {analysis['search']['cutoffs']} cutoffs, {analysis['search']['elapsed_ms']} ms",
        f"- Overall score: {analysis['overall']}",
        f"- Recommendation: {analysis['recommendation']}",
        f"- Board key: `{analysis['board_key']}`",
        "",
        "## Board",
        "```text",
        analysis["board_ascii"],
        "```",
        "",
        "## Signals",
        f"- AI winning columns: {_format_columns(analysis['threats']['ai_wins'])}",
        f"- Human threat columns: {_format_columns(analysis['threats']['human_threats'])}",
        f"- Terminal: {terminal['terminal']} ({winner_label})",
        "",
        "## Best Move",
        f"- Column: {best_move['column'] + 1 if best_move['column'] is not None else 'None'}",
        f"- Score: {best_move['score']}",
        f"- Immediate win: {'yes' if best_move['immediate_win'] else 'no'}",
        "",
        "## Candidate Scores",
        "| Column | Score | Immediate win |",
        "| --- | ---: | --- |",
    ]
    for item in analysis["candidate_scores"]:
        lines.append(
            f"| {item['column'] + 1} | {item['score']} | {'yes' if item['immediate_win'] else 'no'} |"
        )
    if history:
        lines.extend(
            [
                "",
                "## History",
                *[f"- {entry}" for entry in history],
            ]
        )
    return "\n".join(lines).strip() + "\n"


def apply_move(board: list[list[int]], col: int, piece: int) -> dict[str, Any]:
    trial = clone_board(board)
    row = drop_piece(trial, col, piece)
    return {
        "board": trial,
        "board_key": serialize_board(trial),
        "row": row,
        "winner": AI if winning_move(trial, AI) else HUMAN if winning_move(trial, HUMAN) else 0,
        "terminal": terminal_state(trial),
    }
