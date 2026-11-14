import json
from pathlib import Path
import subprocess
import unittest

from can_sentinel import detect_anomalies, generate_trace


class DetectionTests(unittest.TestCase):
    def test_normal_trace_has_no_false_positives_for_ten_seeds(self):
        for seed in range(10):
            self.assertEqual(detect_anomalies(generate_trace(seed=seed))["events"], [], seed)

    def test_injected_spikes_are_found_including_adjacent_spikes(self):
        for seed in range(10):
            result = detect_anomalies(generate_trace("sensor_spike", seed=seed))
            self.assertEqual([e["timestamp_s"] for e in result["events"]], [9.6, 9.8, 19.2, 19.4, 28.8])
            self.assertEqual(len(result["episodes"]), 3)

    def test_invalid_input_is_rejected(self):
        for frames in [[{}], [{"timestamp_s": 0}], generate_trace(count=2)[::-1]]:
            with self.assertRaises(ValueError):
                detect_anomalies(frames)
        frame = generate_trace(count=1)[0]
        frame["rpm"] = float("nan")
        with self.assertRaises(ValueError):
            detect_anomalies([frame])

    def test_javascript_matches_python_on_identical_frames(self):
        engine = str(Path(__file__).resolve().parents[1] / "web" / "engine.js")
        script = "let s='';process.stdin.on('data',c=>s+=c);process.stdin.on('end',()=>process.stdout.write(JSON.stringify(require(process.argv[1]).detect(JSON.parse(s)))));"
        for scenario in ["normal", "voltage_drop", "pedal_conflict", "steering_mismatch", "thermal_rise", "sensor_spike"]:
            frames = generate_trace(scenario)
            actual = json.loads(subprocess.check_output(["node", "-e", script, engine], input=json.dumps(frames).encode()))
            expected = detect_anomalies(frames)
            self.assertEqual(actual["summary"], expected["summary"], scenario)
            self.assertEqual([e["rules"] for e in actual["events"]], [e["rules"] for e in expected["events"]])

    def test_api_returns_validation_error(self):
        from fastapi.testclient import TestClient
        from app import app
        client = TestClient(app)
        self.assertEqual(client.post("/api/analyze", json={"frames": [{}]}).status_code, 422)
        self.assertEqual(client.get("/api/sample-stream?count=0").status_code, 422)


if __name__ == "__main__":
    unittest.main()
