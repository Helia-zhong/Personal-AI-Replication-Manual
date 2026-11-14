import unittest
import json
import shutil
import subprocess
from pathlib import Path

from evaluate import evaluate, load_scenes, parse_predictions


class RiskEvaluationTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node.js is required for cross-runtime parity")
    def test_browser_python_evaluation_parity(self):
        scenes = load_scenes()
        predictions = {scene["id"]: scene["risk_level"] for scene in scenes}
        predictions[scenes[0]["id"]] = "low"
        script = "require('./web/engine.js'); process.stdout.write(JSON.stringify(AutoRiskEngine.evaluate(require('./data/scenes.json'),JSON.parse(process.argv[1]))));"
        output = subprocess.check_output(["node", "-e", script, json.dumps(predictions)], cwd=Path(__file__).resolve().parents[1])
        self.assertEqual(json.loads(output), evaluate(scenes, predictions))

    def test_mock_outputs_are_not_counted_as_predictions(self):
        result = evaluate(load_scenes())
        self.assertEqual(result["evaluated"], 0)
        self.assertIsNone(result["risk_accuracy"])
        self.assertIsNone(result["high_risk_recall"])

    def test_supplied_predictions_reveal_a_high_risk_miss(self):
        scenes = load_scenes()
        predictions = {scene["id"]: scene["risk_level"] for scene in scenes}
        predictions[scenes[0]["id"]] = "low"
        result = evaluate(scenes, predictions)
        self.assertEqual(result["risk_accuracy"], 0.75)
        self.assertEqual(result["high_risk_recall"], 0.5)
        self.assertEqual(result["confusion_matrix"]["high"]["low"], 1)
        self.assertTrue(result["errors"][0]["underestimation"])

    def test_partial_prediction_denominator_and_label_override(self):
        scenes = load_scenes()
        result = evaluate(scenes, {scenes[0]["id"]: "low"}, {scenes[0]["id"]: "low"})
        self.assertEqual(result["evaluated"], 1)
        self.assertEqual(result["missing"], 3)
        self.assertEqual(result["risk_accuracy"], 1)
        self.assertIsNone(result["high_risk_recall"])

    def test_invalid_prediction_import_is_rejected(self):
        scenes = load_scenes()
        for payload in [[{"id": "unknown", "risk_level": "high"}], [{"id": scenes[0]["id"], "risk_level": "critical"}], [{"id": scenes[0]["id"], "risk_level": "high"}] * 2]:
            with self.assertRaises(ValueError):
                parse_predictions(payload, scenes)


if __name__ == "__main__":
    unittest.main()
