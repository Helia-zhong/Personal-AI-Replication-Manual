# 从演示评分到可复现的数据门禁

## 问题与实现

同一摘要模板配不同原文，旧规则只比较 instruction 会误报泄漏；形如 `{broken: yes}` 的文本会被括号规则认作 JSON；摘要压缩率使用短指令作分母。现在使用严格 JSON 对象解析（拒绝 NaN/Infinity）、响应长度 / 原文长度，缺原文时不伪造长度通过；重复与泄漏用 `min(Jaccard(instruction), Jaccard(source))`，两侧都没有来源时仅比较指令，一侧缺来源则不做来源一致性推断。

## 取舍

保留无依赖、可离线的词法规则，而非把相似度包装为语义模型。同来源不同表述可能漏检；缺来源应先修复来源缺失，不能把未命中泄漏视为无泄漏证明。完整性页的矩阵仍展示指令相似度，正式泄漏判定另外要求来源一致。

## 三步体验

1. 打开数据健康页，进入 Meeting Summary Set，观察摘要长度问题与来源缺失。
2. 在完整性页定位跨 split 重复，查看样本原文和响应。
3. 进入发布门禁，改变阈值并导出 JSON，比较四项门禁的阻断原因。

## 验证与边界

`python -m unittest discover -s backend -p test_dataset_lab.py -v`：8 项测试，覆盖非法 JSON、嵌套对象、模板误报、正确分母、SQLite 持久化与 JS/Python 全报告一致性。`node scripts/test_engine.js`：6 个断言。测试需要安装 backend/requirements.txt，跨端测试需要 Node.js。

20 条人工构造样本仅用于解释审计规则；质量分是工程启发式，不代表训练收益或模型事实正确率。当前平均质量 0.4648，5 组泄漏，问题如实保留。
