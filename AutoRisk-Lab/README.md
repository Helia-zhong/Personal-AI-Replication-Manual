# AutoRisk Lab

风险预测评估与人工复核工作台。使用 4 条人工构造的行车场景，支持导入预测、修订标注、生成真实混淆矩阵和风险低估列表。没有输入预测时不显示准确率，内置模拟说明不作为模型实测。

## 浏览器体验

通过 GitHub Pages 打开 `web/index.html`，或在仓库根目录运行 `python -m http.server 8000`。前端从唯一的 `data/scenes.json` 读取场景，需通过 HTTP 访问。

逐个录入预测标签，或粘贴：

```json
[{"id":"urban-crosswalk-001","risk_level":"low"}]
```

导入支持 low / medium / high，拒绝未知 ID、重复 ID 和非法标签。可单独修订人工标签，浏览器本地保存；JSON 报告包含预测、标签修订和计算结果，支持重新导入。

## CLI 与验证

```bash
python scripts/evaluate.py
python scripts/evaluate.py --predictions report.json
python -m unittest discover -s scripts -p test_evaluate.py -v
node scripts/test_engine.js
```

无预测时准确率与高风险召回为 null；部分预测只以已评估样本为准确率分母。5 项 Python 测试含前后端一致性，9 个 Node 断言覆盖真实漏判与导入边界。

[作品案例、三步体验与取舍](docs/portfolio.md)。人工场景、SVG 框和内置说明不代表真实 VLM；外部预测的来源由使用者记录，4 条样本不足以外推模型效果。

MIT，见根目录 [LICENSE](../LICENSE)。
