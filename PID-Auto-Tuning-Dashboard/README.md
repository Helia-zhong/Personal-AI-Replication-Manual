# PID Auto-Tuning Dashboard · 线控转向 PID 调参

[在线演示 / Live demo](https://helia-zhong.github.io/Personal-AI-Replication-Manual/PID-Auto-Tuning-Dashboard/index.html) · 中文 | English

![Dashboard](docs/dashboard-en.png)

## English

A closed-loop simulation of a steer-by-wire rack-angle controller, with a seeded particle-swarm optimiser that tunes the PID gains and a robustness check on the result. Everything runs in the browser with no dependencies and no build step.

**What it simulates.** A second-order plant `J·θ'' = Km·sat(u) − B·θ' − Ks·θ − Td(t)` (inertia, viscous damping, self-aligning stiffness) driven by a PID with derivative-on-measurement, a filtered derivative and back-calculation anti-windup. The motor command saturates at ±200, and a road-load step hits at t = 4 s. Integration is fixed-step, so every run is deterministic.

**What the optimiser does.** Particle-swarm search over `(Kp, Ki, Kd)` inside an allowed box. The cost combines ITAE, overshoot, settling time, disturbance recovery, steady-state error, control effort and a small gain penalty, and is averaged over five plants (nominal, inertia ±20%, damping −30%, stiffness +50%) so the result is not tuned to one model only. A seed reproduces a run exactly.

**Result for the default 30° step (seed 7).**

| | Manual (10 / 16 / 1.5) | Tuned (22.3 / 30.0 / 3.5) |
| --- | --- | --- |
| Overshoot | 15.4 % | 1.2 % |
| Settling time (±2 %) | 2.49 s | 1.21 s |
| Peak deviation after load step | 1.75° | 0.99° |
| Across the 5 plant variations | 7.2–18.2 % overshoot, 2.29–3.52 s | ≤ 1.6 % overshoot, 1.03–1.61 s |

Seeds 7, 11 and 23 reach the same solution within 0.05 in cost. Rise time is slightly worse after tuning (0.78 s vs 0.70 s); that trade is visible in the metrics table rather than hidden.

**Limits, stated plainly.**

- The plant is linear and simplified. It is not identified from a real vehicle and the numbers are not measurements.
- The tuned `Ki` sits at the upper bound of the search box. Raising the bound moves the optimum further along a ridge where all gains grow together, so the bounds act as constraints (standing in for noise and ECU limits), not as a free optimum.
- No sensor noise, quantisation, communication delay or friction model.

**Run.** Open `index.html`, or `npm test` to run the engine tests (Node 22, no install needed). Add `?lang=en` or `?lang=zh` to the URL to choose the language.

**Tests.** 12 tests cover determinism, actuator saturation, anti-windup, disturbance rejection by integral action, seed reproducibility, bounds, robustness and held-out plant combinations. The anti-windup test was checked by mutation: with the anti-windup gain set to 0 it fails (the same step overshoots by about 30 % and never settles).

**Independent validation.** Three combined plant/load cases in `validation.js` are excluded from the PSO objective. The dashboard shows their results separately and exports a JSON experiment report. See [the case study](docs/portfolio.md) for the reproducible settings, measured simulation results and limitations.

```text
engine.js            plant, PID, metrics, PSO (UMD, runs in browser and Node)
app.js               UI, charts, i18n
tests/engine.test.js node:test suite
```

## 中文

线控转向转角控制器的闭环仿真：用带种子的粒子群算法整定 PID 增益，并对结果做鲁棒性检查。纯浏览器运行，无依赖、无需构建。

**仿真内容。** 二阶对象 `J·θ'' = Km·sat(u) − B·θ' − Ks·θ − Td(t)`（惯量、黏性阻尼、回正刚度），控制器为 PID：微分作用于测量值（避免设定值突变冲击）、带滤波的微分项、反算式抗积分饱和。电机指令在 ±200 处饱和，t = 4 s 时施加路面负载阶跃。采用定步长积分，所以每次运行结果完全确定。

**寻优做了什么。** 在允许的增益范围内对 `(Kp, Ki, Kd)` 做粒子群搜索。代价函数综合 ITAE、超调、调节时间、扰动恢复、稳态误差、控制量和一个较小的增益惩罚，并在 5 种对象（标称、惯量 ±20%、阻尼 −30%、刚度 +50%）上取平均，避免只对单一模型过拟合。同一个种子可以精确复现一次寻优。

**默认 30° 阶跃结果（种子 7）：** 超调从 15.4% 降到 1.2%，调节时间从 2.49 s 降到 1.21 s，负载阶跃后的最大偏差从 1.75° 降到 0.99°。在 5 种对象变化下，手动增益超调 7.2–18.2%、调节 2.29–3.52 s，寻优增益超调不超过 1.6%、调节 1.03–1.61 s。种子 7、11、23 得到的代价相差不到 0.05。寻优后上升时间略差（0.78 s 对 0.70 s），这个取舍直接显示在指标表里。

**局限（直接说明）。**

- 对象是线性简化模型，没有用真实车辆数据辨识，界面中的数字不是实测值。
- 寻优得到的 `Ki` 落在搜索范围上沿。放宽上界后最优点会沿着“所有增益一起变大”的山脊继续移动，所以这里的范围是约束（代表噪声和 ECU 限制），不是自由最优。
- 没有传感器噪声、量化、通信延迟和摩擦模型。

**运行。** 直接打开 `index.html`；运行引擎测试用 `npm test`（Node 22，无需安装依赖）。在地址后加 `?lang=en` 或 `?lang=zh` 可指定语言。

**测试。** 12 项测试覆盖确定性、执行器饱和、抗积分饱和、积分作用对负载扰动的抑制、种子复现、增益边界、鲁棒性和独立组合工况。抗积分饱和的测试做过变异验证：把抗饱和增益设为 0 后测试会失败（同一阶跃超调约 30% 且不收敛）。

**独立验证。** 新增 3 个不进入 PSO 代价函数的组合参数/负载工况，页面分别呈现优化目标与独立验证结果，并支持导出 JSON 实验记录。完整问题、取舍、复现步骤见 [作品案例](docs/portfolio.md)。

## License

MIT, see [LICENSE](../LICENSE).
