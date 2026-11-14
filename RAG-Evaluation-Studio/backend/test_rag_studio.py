import unittest

from rag_studio import RetrievalIndex, evaluate_all, evaluate_case, generate_with_ollama, load_cases, load_corpus, retrieve
from unittest.mock import patch
import json


class RetrievalIndexTests(unittest.TestCase):
    def setUp(self):
        self.corpus = load_corpus()
        self.index = RetrievalIndex(self.corpus)

    def test_search_exposes_explainability_fields(self):
        results = retrieve("Embedding 和 BM25 适合什么场景？", top_k=2, index=self.index)
        self.assertEqual(results[0]["id"], "kb-004")
        self.assertEqual(results[0]["rank"], 1)
        self.assertIn("embedding", results[0]["matched_tokens"])
        self.assertIn("embedding", results[0]["contributions"])
        self.assertEqual(results[0]["query_tokens"], ["embedding", "bm25", "适", "合", "什", "么", "场", "景"])

    def test_min_score_filters_candidates_before_top_k(self):
        results = retrieve("zzzz_unique", top_k=3, min_score=0.1, index=self.index)
        self.assertEqual(results, [])

    def test_explicit_empty_corpus_is_not_replaced_by_demo_data(self):
        self.assertEqual(retrieve("RAG", corpus=[]), [])

    def test_truncation_describes_unreturned_candidates(self):
        complete = self.index.search("RAG", top_k=100)
        self.assertGreater(len(complete), 1)
        self.assertTrue(all(not item["truncated"] for item in complete))
        self.assertTrue(self.index.search("RAG", top_k=1)[0]["truncated"])


class EvaluationTests(unittest.TestCase):
    def test_answer_citations_are_independent_from_retrieval(self):
        case = load_cases()[0]
        generation = {"answer": "无法引用 [kb-fabricated]", "error": None}
        with patch("rag_studio.generate_with_ollama", return_value=generation):
            result = evaluate_case(case, top_k=3, provider="ollama")
        self.assertGreater(result["metrics"]["recall_at_k"], 0)
        self.assertEqual(result["metrics"]["citation_recall"], 0)
        self.assertEqual(result["metrics"]["citation_precision"], 0)
        self.assertIn("unsupported_answer_citation", result["diagnostics"]["failure_reasons"])

    def test_no_citations_gets_zero_citation_precision(self):
        with patch("rag_studio.generate_with_ollama", return_value={"answer": "没有引用的答案", "error": None}):
            result = evaluate_case(load_cases()[0], provider="ollama")
        self.assertEqual(result["metrics"]["citation_precision"], 0)
        self.assertIn("answer_citation_missing", result["diagnostics"]["failure_reasons"])

    def test_malformed_provider_response_becomes_case_error(self):
        class FakeResponse:
            def __enter__(self): return self
            def __exit__(self, *args): return False
            def read(self): return json.dumps({"response": ["invalid"]}).encode()
        with patch("rag_studio.urlopen", return_value=FakeResponse()):
            result = generate_with_ollama("question", [])
        self.assertIsNotNone(result["error"])

    def test_missing_usage_remains_unknown(self):
        class FakeResponse:
            def __enter__(self): return self
            def __exit__(self, *args): return False
            def read(self): return b'{"response":"answer"}'
        with patch("rag_studio.urlopen", return_value=FakeResponse()):
            result = generate_with_ollama("question", [])
        self.assertIsNone(result["total_tokens"])

    def test_aggregate_contains_rank_metrics(self):
        result = evaluate_all(top_k=3)
        self.assertEqual(result["case_count"], len(load_cases()))
        self.assertIn("mrr", result["aggregate"])
        self.assertIn("recall_at_k", result["aggregate"])
        self.assertIn("diagnostics", result["results"][0])

    def test_ollama_failure_is_recorded(self):
        result = evaluate_case(
            load_cases()[0], top_k=2, corpus=load_corpus(), provider="ollama",
            model="test", ollama_url="http://127.0.0.1:1",
        )
        self.assertEqual(result["generation"]["provider"], "ollama")
        self.assertIsNotNone(result["generation"]["error"])
        self.assertIn("模型未返回", result["answer"])


if __name__ == "__main__":
    unittest.main()
