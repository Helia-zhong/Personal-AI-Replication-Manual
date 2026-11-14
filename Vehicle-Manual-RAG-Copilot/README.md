# Vehicle Manual RAG Copilot

基于本地车辆手册的证据约束问答。浏览器与 Python 使用唯一的 `docs/manual.md`，以连续中文双字词、英文/数字词、IDF 和别名归一化执行真实检索；答案引用原文，证据不足时拒答并移除无关引用。

## 体验与运行

通过 GitHub Pages 打开 `web/index.html`，或在仓库根目录运行 `python -m http.server 8000` 后访问。前端需 HTTP 加载手册，直接 file:// 打开会提示加载失败。

```bash
python backend/rag_engine.py "胎压报警怎么办"
cd backend
python -m pip install -r requirements.txt
python app.py
```

FastAPI 默认 `http://127.0.0.1:8010`，提供 `/health`、`POST /api/query` 与 `GET /api/search?q=...`。

## 证据判定

至少命中 2 个不同检索词，且查询词覆盖不低于 25%，才返回手册原文。证据强度按覆盖程度分级，不是概率置信度。支持刹车/制动、水温/冷却液温度、ACC、LKA 别名。页面展示命中词与来源，避免编造关联章节推断。

## 验证与边界

```bash
python -m unittest discover -s backend -p test_rag_engine.py -v
node scripts/test_engine.js
```

4 项 Python 测试含 6 条域内检索、7 条拒答和 10 问 JS/Python 完整答案一致性；Node 共 13 问、27 个断言。可用天气、银行账户、投影仪问题验证拒答。

[作品案例、三步体验与取舍](docs/portfolio.md)。这是一套无 LLM 的词法检索与原文回答系统，不是语义生成系统。8 段手册为自编演示，不对应官方车型资料；词法门槛仍可能漏检或误命中。

MIT，见根目录 [LICENSE](../LICENSE)。
