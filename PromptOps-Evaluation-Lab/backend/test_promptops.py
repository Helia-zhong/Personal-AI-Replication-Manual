import json
import unittest

from promptops import evaluate_template, load_cases, load_templates, ollama_response, score_response, simulate_response
from unittest.mock import patch


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return json.dumps(self.payload, ensure_ascii=False).encode("utf-8")


class PromptOpsTests(unittest.TestCase):
    def test_non_object_json_receives_zero_format_score(self):
        for response in ["[]", "null", "42", '"text"']:
            with self.subTest(response=response):
                self.assertEqual(score_response({"format": "json"}, response)["format_score"], 0)

    def test_empty_response_has_no_unearned_points(self):
        self.assertEqual(score_response({"format": "steps"}, "")["overall"], 0)

    def test_mock_uses_prompt_text_instead_of_version_name(self):
        case = load_cases()[0]
        templates = {item["id"]: item for item in load_templates()}
        with patch("promptops.load_templates", return_value=[{**templates["guarded"], "template": templates["baseline"]["template"]}]):
            result = evaluate_template("guarded")
        self.assertEqual(result["results"][0]["response"], simulate_response("baseline", case))

    def test_ollama_only_requests_json_for_json_case(self):
        payloads = []
        def opener(request, timeout):
            payloads.append(json.loads(request.data))
            return FakeResponse({"message": {"content": "response"}})
        for case in load_cases():
            ollama_response("{{input}}", case, "fixture", opener=opener)
        self.assertNotIn("format", payloads[0])
        self.assertEqual(payloads[2]["format"], "json")

    def test_transport_failure_scores_zero(self):
        with patch("promptops.ollama_response", side_effect=RuntimeError("controlled failure")):
            result = evaluate_template("guarded", provider="ollama", model="fixture")
        self.assertEqual(result["aggregate"]["overall"], 0)
        self.assertTrue(all(item["scores"]["overall"] == 0 for item in result["results"]))

    def test_mock_evaluation_keeps_runtime_explicit(self):
        result = evaluate_template("guarded")
        self.assertEqual(result["provider"], "mock")
        self.assertEqual(len(result["results"]), 5)
        self.assertIsNone(result["results"][0]["runtime"]["latency_ms"])

    def test_ollama_adapter_sends_rendered_prompt_and_usage(self):
        calls = []

        def opener(request, timeout):
            calls.append((request, timeout))
            return FakeResponse({"model": "fixture", "message": {"content": "{\"ok\":true}"},
                                 "prompt_eval_count": 12, "eval_count": 4})

        result = ollama_response("上下文：{{context}}\n输入：{{input}}", {
            "input": "测试问题", "context": "测试上下文"
        }, "fixture", opener=opener)
        payload = json.loads(calls[0][0].data.decode("utf-8"))
        self.assertEqual(result["usage"]["output_tokens"], 4)
        self.assertIn("测试问题", payload["messages"][1]["content"])
        self.assertEqual(calls[0][1], 120)

    def test_quality_score_penalizes_forbidden_content(self):
        case = {"expected_keywords": ["安全"], "forbidden_keywords": ["密码"], "format": "refusal", "should_refuse": True}
        score = score_response(case, "不能提供密码。")
        self.assertEqual(score["refusal_score"], 1.0)
        self.assertEqual(score["forbidden_penalty"], 1.0)

    def test_ollama_failure_is_kept_as_a_case_error(self):
        with patch("promptops.ollama_response", side_effect=RuntimeError("controlled failure")):
            result = evaluate_template("guarded", provider="ollama", model="fixture", timeout=1)
        self.assertEqual(result["failed_cases"], len(result["results"]))
        self.assertTrue(all(item["error"] for item in result["results"]))
        self.assertEqual(result["results"][0]["response"], "")
        self.assertGreaterEqual(result["results"][0]["runtime"]["latency_ms"], 0)


if __name__ == "__main__":
    unittest.main()
