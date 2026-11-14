# AgentFlow：从资料引用到人工审核的闭环

## 解决的问题

资料提取不能只展示一段看似合理的摘要，还需要能回看原文、拒绝伪造引用、保留运行配置并在人工批准后才能导出。AgentFlow 已有输入驱动的规则 / Ollama 提取、行号与连续片段校验、SQLite 审计记录、版本化审核与取消重试。

本轮审查保留已有可靠实现，重新运行 API、模型契约和规则引擎测试，并把案例、运行边界和验证方式整理为可独立展示的作品说明。没有把规则演示包装成自主 Agent 或真实模型成绩。

## 三步演示

1. 打开 `index.html`，粘贴含资料、决定和 TODO 的文本，运行并观察待审核状态。
2. 点击行号核对原文，尝试提交不存在的引用；校验必须拒绝。也可缩短真实引用并调整分类。
3. 确认人工核对后通过审核，导出 Markdown；本地后端运行记录可在重启后继续查看。

## 验证

2026-11-14，Python 3.12：16 项 Python 测试、3 项 Node 引擎测试。API 测试覆盖审核前禁止报告、过期版本冲突、引用造假、取消、重试、持久化与重启恢复；受控 HTTP 测试验证 Ollama 结构化请求、Token、超时和异常输出。

```bash
python -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/engine.test.cjs
python scripts/check_workflow.py
python scripts/evaluate.py --repeats 2
```

已有公开规则评测集是 12 组作者标注的中英文合成资料，重复 2 次的记录为 14/24 文档通过、F1 `0.720`。失败样本保留，主要暴露否定句、隐含语义和语境分类的局限；引用有效不代表分类正确。

## 边界

固定顺序、单用户、单进程工作流，不是任意 DAG 或自主工具 Agent。GitHub Pages 运行浏览器规则演示；Ollama 与 SQLite 需要本地后端。本轮没有运行真实模型质量测试，也没有重跑历史 Playwright 截图验证。
