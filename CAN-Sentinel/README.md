# CAN Sentinel

CAN Sentinel 是一个车辆传感器离线规则诊断原型。用模拟信号和导入的 JSON 数据识别电压跌落、踏板冲突、横摆残差、温度异常及局部转速尖峰。[真实缺陷、算法取舍与回归结果](docs/portfolio.md)。

## 功能

- 生成车辆时序信号：车速、转速、油门、制动、方向盘角、横摆角速度、电池电压、冷却液温度。
- 内置异常场景：电压跌落、踏板冲突、转向失配、温度升高和传感器尖峰。
- 输出异常等级、触发规则、异常帧与合并后的连续片段。
- 浏览器 JSON 导入带有限数字、时间顺序、踏板范围和大小校验；API 对无效帧返回 422。
- 提供 FastAPI 后端接口，便于接入前端或脚本调用。
- 提供浏览器版大屏，可直接打开 `web/index.html` 进行交互演示。

## 快速运行

### 方式一：浏览器演示

直接打开：

```text
web/index.html
```

### 方式二：后端接口

```bash
cd CAN-Sentinel/backend
python -m pip install -r requirements.txt
python app.py
```

启动后访问：

```text
http://127.0.0.1:8000/health
http://127.0.0.1:8000/api/sample-stream?scenario=voltage_drop
```

## 项目结构

回归测试：在 `backend/` 运行 `python -m unittest -v test_can_sentinel`，API 测试还需 `httpx`；5/5 已通过，包括六个场景同一输入的 Python/JavaScript 一致性比较。

规则使用合成场景标定，局部中值有三帧前视，属于离线诊断。输入是已解码信号，不是原始 CAN 帧，不支持直接读取 DBC/BLF/ASC，不声称真实故障准确率。

```text
CAN-Sentinel/
├── README.md
├── backend/
│   ├── app.py
│   ├── can_sentinel.py
│   └── requirements.txt
├── data/
│   └── sample_trace.json
└── web/
    └── index.html
```

## 技术栈

- Python
- FastAPI
- Pydantic
- Vanilla JavaScript
- Canvas 2D

## 可扩展方向

- 接入真实 CAN 日志解析，如 BLF、ASC、CSV。
- 增加 Isolation Forest、RandomForest 或 LSTM AutoEncoder 等模型。
- 添加回放速度控制、告警确认、规则配置和诊断报告导出。
- 接入车辆台架或仿真平台输出的数据流。

## License

本项目随仓库使用 MIT License，详见根目录 [LICENSE](../LICENSE)。
