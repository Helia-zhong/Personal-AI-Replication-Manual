import unittest
import json
import shutil
import subprocess
from pathlib import Path

from rag_engine import answer, load_chunks, retrieve


class ManualRetrievalTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node.js is required for cross-runtime parity")
    def test_browser_python_answer_parity(self):
        queries = ["胎压报警怎么办", "自动泊车时要注意什么", "自适应巡航什么时候需要接管", "刹车踏板变硬怎么办", "水温过高怎么处理", "12V电池报警", "今天北京天气怎么样", "我的银行账户如何取消", "写一首关于车辆的诗", "如何打开车载投影仪"]
        script = "require('./web/engine.js'); const e=VehicleManualEngine;const chunks=e.parseManual(require('node:fs').readFileSync('./docs/manual.md','utf8'));process.stdout.write(JSON.stringify(JSON.parse(process.argv[1]).map(q=>e.answer(q,chunks))));"
        output = subprocess.check_output(["node", "-e", script, json.dumps(queries)], cwd=Path(__file__).resolve().parents[1])
        self.assertEqual(json.loads(output), [answer(query) for query in queries])

    def test_in_scope_queries_retrieve_the_expected_evidence(self):
        cases = {"胎压报警怎么办": "胎压报警", "自动泊车时要注意什么": "自动泊车",
                 "自适应巡航什么时候需要接管": "自适应巡航", "刹车踏板变硬怎么办": "制动系统报警",
                 "水温过高怎么处理": "冷却液温度过高", "12V电池报警": "低压蓄电池报警"}
        for query, expected in cases.items():
            with self.subTest(query=query):
                result = answer(query)
                self.assertFalse(result["abstained"])
                self.assertEqual(result["sources"][0]["title"], expected)
                self.assertIn(result["sources"][0]["text"], result["answer"])

    def test_unknown_questions_abstain_without_irrelevant_citations(self):
        for query in ["", "今天北京天气怎么样", "我的银行账户如何取消", "写一首关于车辆的诗", "如何打开车载投影仪", "?", "车"]:
            with self.subTest(query=query):
                result = answer(query)
                self.assertTrue(result["abstained"])
                self.assertEqual(result["sources"], [])

    def test_empty_supplied_corpus_is_respected(self):
        self.assertEqual(retrieve("胎压报警", chunks=[]), [])
        self.assertEqual(len(load_chunks()), 8)


if __name__ == "__main__":
    unittest.main()
