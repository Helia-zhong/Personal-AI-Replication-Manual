# Parking Planner Lab

Parking Planner Lab 是一个点机器人栅格路径搜索实验室。通过障碍物、A* 与插值回放展示从起点到车位目标点的搜索过程。[案例与验证](docs/portfolio.md)。

## 功能

- 支持不同泊车场景：平行车位、窄车位、障碍物遮挡。
- 使用 A* 在栅格地图中搜索可行路径。
- 校验地图边界、端点占用，禁止对角切角；提供封闭目标的失败场景。
- 对折线路径进行同方向简化与分段插值，用点标记回放；不声称曲率连续。
- 提供 Python 版本路径规划脚本，便于验证算法逻辑。
- 浏览器页面可直接打开 `web/index.html`。

## 快速运行

### 浏览器演示

直接打开：

```text
web/index.html
```

### Python 算法脚本

```bash
cd Parking-Planner-Lab
python algorithms/path_planner.py
```

测试：`python -m unittest discover -s algorithms -p "test_*.py"`（4 项）；`node --test web/engine.test.cjs`（3 项），均已通过。路径长度单位为格，未考虑车身包络、朝向、转向半径或换挡，点路径可达不代表真实车辆可泊入。

## 项目结构

```text
Parking-Planner-Lab/
├── README.md
├── algorithms/
│   └── path_planner.py
└── web/
    └── index.html
```

## 技术栈

- HTML
- CSS
- Vanilla JavaScript
- Canvas 2D
- Python
- A* path planning

## 可扩展方向

- 加入 Reeds-Shepp 或 Hybrid A*，考虑车辆最小转弯半径。
- 加入动态障碍物和重新规划。
- 接入 MPC 跟踪控制，展示规划路径与实际跟踪误差。
- 输出规划报告，记录搜索节点数、路径长度和碰撞检测结果。

## License

本项目随仓库使用 MIT License，详见根目录 [LICENSE](../LICENSE)。
