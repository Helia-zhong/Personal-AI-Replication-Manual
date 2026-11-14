# Mechanism Kinematics Lab

四杆机构运动学仿真与轨迹分析。区分可装配、Grashof 与输入杆整周可解条件，展示上下支路、连杆中点轨迹、锐角传动角与杆长闭合残差。[修复案例与验证](docs/portfolio.md)。

## 项目亮点

- 分别检查非退化四杆可装配条件、Grashof 条件与指定输入杆整周位置可解条件。
- 使用矢量闭合方程求解曲柄、连杆和摇杆的姿态。
- 绘制机构运动动画、连杆中点轨迹和传动角变化曲线。
- 对最小传动角进行监控，并对可能的工程死角给出提示。
- 静态浏览器入口无需安装依赖，可在 GitHub Pages 运行；保留 Streamlit 入口。

## 快速运行

直接打开 `index.html` 即可体验静态仿真，支持角度扫描、支路切换和无解姿态提示。Streamlit 版本：

```bash
cd Mechanism-Kinematics-Lab
python -m pip install -r requirements.txt
python -m streamlit run app3.py
```

启动后访问 `http://localhost:8501`。如果默认端口被占用，可以使用：

```bash
python -m streamlit run app3.py --server.port 8502
```

GitHub Pages：<https://helia-zhong.github.io/Personal-AI-Replication-Manual/Mechanism-Kinematics-Lab/index.html>

## 计算内容

1. 根据四根杆件长度判断机构类型和闭合条件。
2. 对曲柄转角进行离散采样，求解各关节坐标。
3. 计算连杆中点的运动轨迹和摇杆角度。
4. 计算传动角，并标记小于 40° 的低效区间。

## 项目结构

```text
app3.py            Streamlit 应用与运动学计算
kinematics.py      独立 Python 几何求解核心
index.html         无需构建的静态仿真入口
engine.js          浏览器几何求解核心
check.py           机构条件检查辅助脚本
test.py            5 项真实断言回归测试
requirements.txt   Python 依赖
启动说明.md        启动与排错说明
```

## 默认参数

- 机架 L1：200 mm
- 曲柄 L2：60 mm
- 连杆 L3：180 mm
- 摇杆 L4：150 mm

这些参数用于展示标准曲柄摇杆机构。调整杆长后，界面会重新检查机构是否能够闭合。

## 技术栈与边界

- Python
- Streamlit
- NumPy
- Plotly

项目聚焦运动学分析，不包含动力学、摩擦、材料强度或闭环控制器仿真。计算结果适合作品集演示和机构方案比较。

测试：`python -m unittest -v test`（5 项）与 `node --test engine.test.cjs`（4 项）均通过。默认杆长两条支路的 720 个采样姿态闭合残差 <1e-9mm。Grashof 临界共线位形存在奇异性，位置可解不能保证驱动可穿越。

## License

本项目随仓库使用 MIT License，详见根目录 [LICENSE](../LICENSE)。
