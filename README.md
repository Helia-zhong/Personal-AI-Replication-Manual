# Helia · AI Engineering × Generative Art

从可运行的系统，到尚未存在的世界。这个作品集包含 3 个全栈业务应用、18 个 AI 与工程实验、24 件 Midjourney 视觉作品，连接产品思考、应用开发与赛博朋克视觉探索。

**[访问个人网站](https://helia-zhong.github.io/Personal-AI-Replication-Manual/)** · **[视觉展厅](https://helia-zhong.github.io/Personal-AI-Replication-Manual/visuals/)** · **[验证记录](https://helia-zhong.github.io/Personal-AI-Replication-Manual/quality/)**

视觉展厅以“未来城域、合成生态、异界之门、意识与能量”四个系列策展，支持筛选、全图预览、键盘切换与作品直达链接。首页提供粒子流场和影像拼贴，动效支持关闭并遵循系统的减少动态效果设置。图片采用保留完整构图的 WebP 展示版与缩略图。编排与维护见 [视觉策展说明](docs/visual-curation.md)。

## TRAE 参赛作品

| 作品与说明 | 可以试什么 | 在线演示 |
| --- | --- | --- |
| [静界 SensorySafe](docs/trae/sensory-safe.md) | 拖动卷帘，对比商超、教室和地铁中的感官刺激 | [体验静界](https://37qbyay5x1ir8cvznmi.traesite.cn/) |
| [车控实验台 AutoControl Lab](docs/trae/autocontrol-lab.md) | 改变路面附着条件，对比三种控制器的轨迹与误差 | [进入实验台](https://37qbyk1tetrte9yys9o.traesite.cn/) |
| [宿舍 3D 爆改沙盘](docs/trae/dorm-desk.md) | 在平面蓝图和立体视图中检查桌面占地、上铺限高与用电预算 | [打开沙盘](https://37qhapethoo3rfnk6c8.traesite.cn/) |

## 从哪里开始

| 你关心的问题 | 建议阅读 |
| --- | --- |
| 业务需求如何走到后端与付费交付？ | [DealPact](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/dealpact/) → [CartSplit](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/cartsplit/) → [PaperPatent](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/paperpatent/) |
| 产品需求如何形成可用闭环？ | [AgentFlow](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/agentflow/) → [Content QA](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/content-qa/) → [Video Insight](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/video-insight/) |
| 如何评价与解释 AI 系统？ | [RAG Studio](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/rag-studio/) → [Model Router](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/model-router/) → [PromptOps](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/promptops/) |
| 如何用原型验证工程假设？ | [PID Tuning](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/pid-tuning/) → [CAN Sentinel](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/can-sentinel/) → [Parking Trajectory](https://helia-zhong.github.io/Personal-AI-Replication-Manual/projects/parking-trajectory/) |

每个网站案例包含问题与目标、关键取舍、三步体验、验证命令和能力边界。三个全栈应用增加真实截图、独立源码与演示入口；本轮共 73 项本地测试通过，审查版本见 [应用集成说明](docs/portfolio-apps.md)。站内实验项目的 `docs/portfolio.md` 记录具体实验与实际结果；README 提供完整启动说明。

## 项目目录

| 项目 | 主要能力 | 浏览器演示 |
| --- | --- | --- |
| [DealPact AI](https://github.com/Helia-zhong/dealpact-ai) | 合同协商、静态验收、付款门禁与对账证据 | [外部应用](https://dealpact-ai.onrender.com) |
| [CartSplit AI](https://github.com/Helia-zhong/cartsplit-ai) | 精确美分分账、捕获核验、幂等与 SQLite | [外部应用](https://cartsplit-ai.onrender.com) |
| [PaperPatent VibePay](https://github.com/Helia-zhong/paperpatent-vibepay) | 科研文档交付、付费权益、支付仿真与退款撤权 | [外部应用](https://paperpatent-vibepay.onrender.com) |
| [AgentFlow Visualizer](AgentFlow-Visualizer/) | 原文引用、人工审核、任务重试与 SQLite 审计 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AgentFlow-Visualizer/index.html) |
| [PromptOps Evaluation Lab](PromptOps-Evaluation-Lab/) | Prompt 版本比较、任务契约与失败诊断 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/PromptOps-Evaluation-Lab/web/index.html) |
| [RAG Evaluation Studio](RAG-Evaluation-Studio/) | BM25、独立检索/引用指标、失败诊断 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/RAG-Evaluation-Studio/web/index.html) |
| [Agent Run Monitor](Agent-Run-Monitor/) | Trace 采集、并行时序、异常与预算分析 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Agent-Run-Monitor/web/index.html) |
| [AI Content QA Workbench](AI-Content-QA-Workbench/) | 声明、数字证据、人工复核与发布门禁 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AI-Content-QA-Workbench/web/index.html) |
| [Model Router Sandbox](Model-Router-Sandbox/) | 任务硬约束、预算与可解释多目标评分 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Model-Router-Sandbox/web/index.html) |
| [AI Dataset Curation Lab](AI-Dataset-Curation-Lab/) | JSON 结构检查、重复与泄漏审计、样本复核 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AI-Dataset-Curation-Lab/web/index.html) |
| [AI Connect Four Arena](AI-Connect-Four-Arena/) | Minimax、Alpha-Beta、搜索节点与剪枝观察 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AI-Connect-Four-Arena/web/index.html) |
| [AI Video Insight Lab](AI-Video-Insight-Lab/) | 标注时间轴、时长覆盖、重叠高光合并 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AI-Video-Insight-Lab/web/index.html) |
| [AutoVision Copilot](AutoVision-Copilot/) | 真实像素统计、人工场景标注与规则证据问答 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AutoVision-Copilot/index.html) |
| [AutoRisk Lab](AutoRisk-Lab/) | 预测导入、标签修订、混淆矩阵与风险低估 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/AutoRisk-Lab/web/index.html) |
| [Vehicle Manual RAG Copilot](Vehicle-Manual-RAG-Copilot/) | 共享手册检索、引用定位与证据不足拒答 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Vehicle-Manual-RAG-Copilot/web/index.html) |
| [PID Auto Tuning Dashboard](PID-Auto-Tuning-Dashboard/) | 闭环仿真、PSO、独立组合工况与实验报告 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/PID-Auto-Tuning-Dashboard/index.html) |
| [Auto Parking Trajectory Simulator](Auto-Parking-Trajectory-Simulator/) | 切向约束曲线、车辆姿态、曲率与空间余量 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Auto-Parking-Trajectory-Simulator/index.html) |
| [CAN Sentinel](CAN-Sentinel/) | 时序 JSON 导入、异常帧与连续片段复盘 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/CAN-Sentinel/web/index.html) |
| [Parking Planner Lab](Parking-Planner-Lab/) | A*、防对角穿角、点路径与无路径场景 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Parking-Planner-Lab/web/index.html) |
| [Mechanism Kinematics Lab](Mechanism-Kinematics-Lab/) | 四杆机构闭合、指定输入杆可转性与可解姿态 | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Mechanism-Kinematics-Lab/index.html) |
| [Industrial Motor Health Dashboard](Industrial-Motor-Health-Dashboard/) | 合成信号、迟滞告警、可重复恢复与 CSV | [体验](https://helia-zhong.github.io/Personal-AI-Replication-Manual/Industrial-Motor-Health-Dashboard/index.html) |

## 在本地查看网站

需要 Node.js 22+；构建与网站校验不依赖第三方 Node 包。

```bash
git clone https://github.com/Helia-zhong/Personal-AI-Replication-Manual.git
cd Personal-AI-Replication-Manual
npm test
npm run build
python -m http.server 8000 --directory _site
```

访问 `http://127.0.0.1:8000`。网站构建包括首页、21 个案例页、视觉展厅、验证页和 18 个项目的静态演示。三个全栈应用链接到独立 Render 服务，免费实例可能冷启动。案例内容集中在 `portfolio/projects.json`，视觉作品清单在 `portfolio/artworks.json`，样式与交互位于 `assets/site.css` 和 `assets/site.js`。

## 复现全部项目回归

需要 Python 3.12 和 Node.js。建议在虚拟环境安装统一回归依赖：

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS / Linux: source .venv/bin/activate
python -m pip install -r requirements-verification.txt
python scripts/verify-projects.py
```

脚本对 18 个项目执行独立 Python / Node 回归，不调用真实模型或硬件。全部通过后，可用 `python scripts/verify-projects.py --publish` 更新网站验证记录，再重新构建。

各项目的 API、CLI、SQLite 和可选 Ollama 用法见对应 README。Streamlit 机构分析保留在 `Mechanism-Kinematics-Lab/app3.py`，同时提供无需服务端的 Pages 入口。

## 部署

`.github/workflows/pages.yml` 先验证 18 个站内实验和全部站内资源，再构建 `_site` 并发布到 GitHub Pages。三个独立应用的审查记录位于 `portfolio/external-verification.json`，不会随本站 CI 自动重跑。仓库 Pages 的发布来源应选择 GitHub Actions。发布产物只包含静态资源，不包含 Python 后端、数据库、虚拟环境或 Node 依赖。

## 证据范围

在线项目包含规则算法、搜索、数值仿真与人工构造样例。真实模型接入需要本地服务，页面会明确区分规则与模型模式。项目内测试与合成数据结果用来检验实现，不代表生产业务成效、通用模型精度或真实硬件表现。

三个全栈应用的支付使用 Sandbox 或 RSA2 仿真，不代表真实资金结算。DealPact 与 PaperPatent 的模型为可选接入，CartSplit 使用确定性工具编排。具体已验证范围、公开演示模式与限制见各案例。

## License

[MIT](LICENSE)。独立资源的许可见各项目说明。
