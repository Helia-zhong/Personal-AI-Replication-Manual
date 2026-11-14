# Agent Monitor：可导入、可复盘的终态运行轨迹

## 问题与改动

观察并行工作流时，累加步骤耗时会夸大端到端延迟，把未记录成本当零会产生错误预算结论。本项目已有按实际偏移计算 Waterfall、未知用量标记、幂等事务导入和本地 Recorder；本轮保留这些功能，并修复后端对 `"100"` / `true` 自动转换成耗时的问题，使数值输入与浏览器契约一致。

回归覆盖并行与串行时序、P95、小样本、失败标识、来源标签、未知 Token / 成本和冲突回滚。实际 Python 流程可通过 Recorder 导出，失败只记录异常类名，避免把异常中的原始输入写入轨迹。

## 三步演示

1. 在总览打开样本运行，再进入 Trace 查看步骤偏移、端到端耗时和工作量的区别。
2. 在项目目录运行 `python scripts/capture_rag.py --inject-failure --output .monitor/check.json`，导入这份本次实测 Trace。
3. 在异常中心跳到失败步骤，检查成本未知状态，再导出运行 JSON 与分析结果。

## 验证

2026-11-14，Python 3.12：14 项后端测试、4 项 Node 测试。新增输入类型子用例先复现了字符串/布尔耗时被自动接收的问题；严格数值校验后通过。

```bash
python -m unittest discover -s backend -p 'test_*.py' -v
node --test tests/data.test.cjs
python scripts/capture_rag.py --inject-failure --output .monitor/check.json
python scripts/analyze_runs.py --input .monitor/check.json
```

Node 使用 `MONITOR_PYTHON` 指定已安装依赖的解释器。固定合成基准：3 次运行、7 条异常、P95 `40900 ms`；这不是线上延迟实测。

## 边界

单用户本地终态 Trace；没有流式事件、OTLP、多租户和身份认证。导入方的 `source=measured` 只是一条声明，系统不会认证来源。当前健康分与告警是规则诊断，不能替代实际服务 SLO。
