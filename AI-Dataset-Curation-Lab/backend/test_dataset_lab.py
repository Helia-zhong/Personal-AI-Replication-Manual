from __future__ import annotations

import os
import json
import shutil
import subprocess
from pathlib import Path
import tempfile
import unittest

from dataset_lab import audit_all, audit_dataset, get_dataset, response_is_json_like, format_score, length_score, build_leakage_pairs, build_similarity_groups


class AuditTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node.js is required for cross-runtime parity")
    def test_browser_python_audit_parity(self):
        script = "require('./web/app.js'); const e=globalThis.DatasetLabCore; e.DATASETS.splice(0,e.DATASETS.length,...require('./data/datasets.json')); process.stdout.write(JSON.stringify(e.auditAll()));"
        output = subprocess.check_output(["node", "-e", script], cwd=Path(__file__).resolve().parents[1])
        self.assertEqual(json.loads(output), audit_all())

    def test_json_parser_rejects_invalid_objects_and_accepts_nested_objects(self) -> None:
        for invalid in ['{broken: yes}', '{"x": NaN}', '[]', 'null', '{"x":1} trailing']:
            self.assertFalse(response_is_json_like(invalid), invalid)
        self.assertTrue(response_is_json_like('{"nested":{"x":1}}'))

    def test_shared_prompt_with_distinct_evidence_is_not_leakage(self) -> None:
        samples = [dict(id="a", split="train", instruction="Summarize the notes", source="cats play"),
                   dict(id="b", split="test", instruction="Summarize the notes", source="solar wind")]
        self.assertEqual(build_leakage_pairs(samples), [])
        self.assertEqual(build_similarity_groups(samples), [])
        samples[1]["source"] = samples[0]["source"]
        self.assertEqual(len(build_leakage_pairs(samples)), 1)

    def test_summary_ratio_uses_source_not_short_prompt(self) -> None:
        sample = dict(instruction="Summarize", response="a" * 30, source="a" * 100, label="concise")
        self.assertEqual(format_score(sample, {"task_type": "summarization"}), 1)
        self.assertEqual(length_score(sample, {"task_type": "summarization"}), 1)
        sample["source"] = ""
        self.assertEqual(length_score(sample, {"task_type": "summarization"}), 0)

    def test_audit_has_quality_and_integrity_signals(self) -> None:
        report = audit_dataset(get_dataset("support-qa-playbook"))
        self.assertEqual(report["metrics"]["sample_count"], 5)
        self.assertGreaterEqual(report["metrics"]["leakage_count"], 1)
        self.assertTrue(report["recommendations"])


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.database = tempfile.NamedTemporaryFile(suffix=".sqlite3", delete=False)
        cls.database.close()
        os.environ["DATASET_LAB_DB"] = cls.database.name
        from fastapi.testclient import TestClient
        from app import app

        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls) -> None:
        os.unlink(cls.database.name)
        os.environ.pop("DATASET_LAB_DB", None)

    def test_health_and_audit_run(self) -> None:
        self.assertEqual(self.client.get("/health").status_code, 200)
        detail = self.client.get("/api/datasets/support-qa-playbook")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["id"], "support-qa-playbook")
        self.assertEqual(self.client.get("/api/datasets/missing").status_code, 404)
        run = self.client.post("/api/audit/runs", json={})
        self.assertEqual(run.status_code, 200)
        self.assertTrue(run.json()["run_id"].startswith("audit-"))
        self.assertEqual(len(self.client.get("/api/audit/runs").json()), 1)

    def test_review_is_persisted_and_validated(self) -> None:
        review = self.client.post("/api/reviews", json={"dataset_id": "support-qa-playbook", "sample_id": "qa-003", "status": "keep"})
        self.assertEqual(review.status_code, 200)
        self.assertEqual(review.json()["status"], "keep")
        reviews = self.client.get("/api/reviews", params={"dataset_id": "support-qa-playbook"})
        self.assertEqual(reviews.json()[0]["sample_id"], "qa-003")
        missing = self.client.post("/api/reviews", json={"dataset_id": "support-qa-playbook", "sample_id": "missing", "status": "drop"})
        self.assertEqual(missing.status_code, 404)

    def test_release_run_captures_decision(self) -> None:
        run = self.client.post("/api/release/runs", json={"dataset_id": "support-qa-playbook"})
        self.assertEqual(run.status_code, 200)
        self.assertEqual(run.json()["decision"], "blocked")
        history = self.client.get("/api/release/runs")
        self.assertEqual(history.json()[0]["total"], 4)


if __name__ == "__main__":
    unittest.main()
