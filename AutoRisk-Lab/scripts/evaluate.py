from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATASET = ROOT / "data" / "scenes.json"
LEVELS = ["low", "medium", "high"]


def load_scenes() -> list[dict]:
    return json.loads(DATASET.read_text(encoding="utf-8"))


def parse_predictions(payload: list | dict, scenes: list[dict]) -> tuple[dict, dict]:
    rows = payload if isinstance(payload, list) else payload.get("predictions")
    if not isinstance(rows, list):
        raise ValueError("Expected a prediction list or an object containing predictions.")
    ids = {scene["id"] for scene in scenes}
    predictions = {}
    for row in rows:
        if row.get("id") not in ids or row.get("risk_level") not in LEVELS or row["id"] in predictions:
            raise ValueError("Unknown/duplicate scene ID or invalid risk level.")
        predictions[row["id"]] = row["risk_level"]
    labels = {} if isinstance(payload, list) else payload.get("label_overrides", {})
    if any(key not in ids or value not in LEVELS for key, value in labels.items()):
        raise ValueError("Invalid label override.")
    return predictions, labels


def evaluate(scenes: list[dict], predictions: dict | None = None, labels: dict | None = None) -> dict:
    predictions, labels = predictions or {}, labels or {}
    matrix = {expected: {predicted: 0 for predicted in LEVELS} for expected in LEVELS}
    evaluated = correct = high_expected = high_hit = 0
    errors = []
    for scene in scenes:
        predicted = predictions.get(scene["id"])
        if predicted not in LEVELS:
            continue
        expected = labels.get(scene["id"], scene["risk_level"])
        evaluated += 1
        matrix[expected][predicted] += 1
        correct += expected == predicted
        if expected == "high":
            high_expected += 1
            high_hit += predicted == "high"
        if expected != predicted:
            errors.append({"id": scene["id"], "expected": expected, "predicted": predicted,
                           "underestimation": LEVELS.index(predicted) < LEVELS.index(expected)})
    return {"samples": len(scenes), "evaluated": evaluated, "missing": len(scenes) - evaluated,
            "risk_accuracy": correct / evaluated if evaluated else None,
            "high_risk_recall": high_hit / high_expected if high_expected else None,
            "confusion_matrix": matrix, "errors": errors}


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate supplied predictions; built-in mock outputs are never scored.")
    parser.add_argument("--predictions", type=Path)
    args = parser.parse_args()
    scenes = load_scenes()
    predictions, labels = parse_predictions(json.loads(args.predictions.read_text(encoding="utf-8")), scenes) if args.predictions else ({}, {})
    print(json.dumps(evaluate(scenes, predictions, labels), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
