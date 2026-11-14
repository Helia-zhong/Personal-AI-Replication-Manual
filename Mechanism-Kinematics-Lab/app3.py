"""
四杆机构运动学仿真与轨迹分析
基于严谨的机械原理计算，包含格拉晓夫定理校验、矢量闭合求解、传动角监控
"""

import streamlit as st
import numpy as np
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import math

# ==================== 页面配置 ====================
st.set_page_config(
    page_title="曲柄摇杆机构运动学仿真系统",
    page_icon="⚙️",
    layout="wide"
)

st.title("⚙️ 四杆机构运动学仿真与轨迹分析")
st.markdown("---")


from kinematics import classify, solve_pose


def check_grashof_condition(L1, L2, L3, L4):
    result = classify([L1, L2, L3, L4])
    return result['assemblable'], result['kind'], '最长杆必须小于其余三杆之和'


def solve_mechanism_kinematics(L1, L2, L3, L4, theta2_array):
    lengths = [L1, L2, L3, L4]
    poses = [solve_pose(lengths, angle) for angle in theta2_array]
    return {'A': np.array([0, 0]), 'B0': np.array([L1, 0]),
            **{key: np.array([pose[key] if pose else [np.nan, np.nan] for pose in poses]) for key in ['B', 'C', 'P']},
            **{key: np.array([pose[key] if pose else np.nan for pose in poses]) for key in ['theta3', 'theta4']}}


def calculate_transmission_angle(L2, L3, L4, theta2_array, theta3_array, theta4_array):
    gamma = np.degrees(np.arccos(np.clip(np.abs(np.cos(theta3_array - theta4_array)), 0, 1)))
    return gamma, np.nanmin(gamma), np.nanargmin(gamma)


# ==================== 侧边栏参数输入 ====================
st.sidebar.header("📐 机构参数设置")
st.sidebar.markdown("调节各连杆长度（单位：mm）")

L1 = st.sidebar.slider("L₁ - 机架长度", min_value=50, max_value=300, value=200, step=5)
L2 = st.sidebar.slider("L₂ - 曲柄长度", min_value=20, max_value=200, value=60, step=5)
L3 = st.sidebar.slider("L₃ - 连杆长度", min_value=50, max_value=300, value=180, step=5)
L4 = st.sidebar.slider("L₄ - 摇杆长度", min_value=50, max_value=300, value=150, step=5)

st.sidebar.markdown("---")
st.sidebar.markdown("### 当前参数")
st.sidebar.write(f"- 机架: {L1} mm")
st.sidebar.write(f"- 曲柄: {L2} mm")
st.sidebar.write(f"- 连杆: {L3} mm")
st.sidebar.write(f"- 摇杆: {L4} mm")


# ==================== 格拉晓夫条件校验 ====================
is_valid, mechanism_type, error_msg = check_grashof_condition(L1, L2, L3, L4)

st.sidebar.markdown("---")
st.sidebar.markdown("### ⚙️ 机构类型判定")

if is_valid:
    st.sidebar.success(f"✅ {mechanism_type}")
else:
    st.sidebar.error(f"❌ {mechanism_type}")
    st.error(f"### ⚠️ 机构约束校验失败\n\n{error_msg}")
    st.stop()  # 停止后续渲染


classification = classify([L1, L2, L3, L4])
st.sidebar.info('输入杆可整周旋转' if classification['full_rotation'] else '输入杆只能在部分角度闭合')
if classification['critical']:
    st.sidebar.warning('临界 Grashof 构型存在共线奇异位形，不能据此保证驱动可穿越。')

# ==================== 运动学求解 ====================
# 曲柄旋转一周（0 到 2π）
theta2_array = np.linspace(0, 2*np.pi, 360)
positions = solve_mechanism_kinematics(L1, L2, L3, L4, theta2_array)

valid = np.isfinite(positions['theta3'])
if not np.any(valid):
    st.error('当前角度采样没有可解姿态。')
    st.stop()

# 传动角计算
gamma_deg, gamma_min, gamma_min_index = calculate_transmission_angle(
    L2, L3, L4,
    theta2_array,
    positions['theta3'],
    positions['theta4']
)


# ==================== 主界面可视化 ====================
col1, col2 = st.columns([2, 1])

with col1:
    st.subheader("📊 机构运动轨迹与包络线")

    # 创建 Plotly 图形
    fig_mechanism = go.Figure()

    # 绘制点 P 的完整运动轨迹（封闭曲线）
    fig_mechanism.add_trace(go.Scatter(
        x=positions['P'][:, 0],
        y=positions['P'][:, 1],
        mode='lines',
        name='点P轨迹',
        line=dict(color='rgba(255, 100, 100, 0.6)', width=2),
        hovertemplate='P轨迹<br>x: %{x:.2f}<br>y: %{y:.2f}<extra></extra>'
    ))

    # 选择一个典型位置绘制机构姿态（例如 θ2 = 45°）
    requested = st.slider('输入杆角度（度）', 0, 359, 45)
    idx = int(round(requested * (len(theta2_array) - 1) / 360))
    if not valid[idx]:
        st.warning('当前输入角度无闭合解；显示最近可解姿态。')
        idx = int(np.flatnonzero(valid)[np.argmin(abs(np.flatnonzero(valid) - idx))])
    A = positions['A']
    B0 = positions['B0']
    B = positions['B'][idx]
    C = positions['C'][idx]
    P = positions['P'][idx]

    # 绘制机架
    fig_mechanism.add_trace(go.Scatter(
        x=[A[0], B0[0]],
        y=[A[1], B0[1]],
        mode='lines+markers',
        name='机架 L₁',
        line=dict(color='black', width=4),
        marker=dict(size=10, color='black')
    ))

    # 绘制曲柄
    fig_mechanism.add_trace(go.Scatter(
        x=[A[0], B[0]],
        y=[A[1], B[1]],
        mode='lines+markers',
        name='曲柄 L₂',
        line=dict(color='blue', width=3),
        marker=dict(size=8, color='blue')
    ))

    # 绘制连杆
    fig_mechanism.add_trace(go.Scatter(
        x=[B[0], C[0]],
        y=[B[1], C[1]],
        mode='lines+markers',
        name='连杆 L₃',
        line=dict(color='green', width=3),
        marker=dict(size=8, color='green')
    ))

    # 绘制摇杆
    fig_mechanism.add_trace(go.Scatter(
        x=[B0[0], C[0]],
        y=[B0[1], C[1]],
        mode='lines+markers',
        name='摇杆 L₄',
        line=dict(color='orange', width=3),
        marker=dict(size=8, color='orange')
    ))

    # 标注点 P
    fig_mechanism.add_trace(go.Scatter(
        x=[P[0]],
        y=[P[1]],
        mode='markers+text',
        name='点P（连杆中点）',
        marker=dict(size=12, color='red', symbol='star'),
        text=['P'],
        textposition='top center',
        textfont=dict(size=14, color='red')
    ))

    # 设置等比例坐标轴
    fig_mechanism.update_layout(
        xaxis=dict(
            scaleanchor="y",
            scaleratio=1,
            title="X (mm)"
        ),
        yaxis=dict(title="Y (mm)"),
        height=500,
        showlegend=True,
        hovermode='closest',
        plot_bgcolor='rgba(240, 240, 240, 0.5)'
    )

    st.plotly_chart(fig_mechanism, use_container_width=True)

with col2:
    st.subheader("📈 关键参数")

    # 显示传动角信息
    st.metric("最小传动角 γ_min", f"{gamma_min:.2f}°")
    st.metric("最小传动角位置", f"θ₂ = {np.degrees(theta2_array[gamma_min_index]):.1f}°")

    # 工程死角预警
    if gamma_min < 40:
        st.error("⚠️ 工程死角预警")
        st.markdown(f"""
        <div style='background-color: #ffcccc; padding: 15px; border-radius: 5px; border-left: 5px solid red;'>
        <strong>传动性能不佳！</strong><br>
        最小传动角 {gamma_min:.2f}° < 40°<br>
        建议重新调整连杆尺寸
        </div>
        """, unsafe_allow_html=True)
    else:
        st.success("✅ 传动性能良好")
        st.markdown(f"最小传动角 {gamma_min:.2f}° ≥ 40°")

    st.markdown("---")

    # 机构特性参数
    st.markdown("### 机构特性")
    st.write(f"- 可解采样姿态: {np.count_nonzero(valid)} / {len(valid)}")
    st.write(f"- 摇杆摆角: {np.degrees(np.ptp(np.unwrap(positions['theta4'][valid]))):.2f}°")
    st.write(f"- 点P轨迹范围:")
    st.write(f"  - X: [{np.nanmin(positions['P'][:, 0]):.1f}, {np.nanmax(positions['P'][:, 0]):.1f}] mm")
    st.write(f"  - Y: [{np.nanmin(positions['P'][:, 1]):.1f}, {np.nanmax(positions['P'][:, 1]):.1f}] mm")


# ==================== 传动角监控面板 ====================
st.markdown("---")
st.subheader("📉 传动角监控面板")

fig_gamma = go.Figure()

# 绘制传动角曲线
fig_gamma.add_trace(go.Scatter(
    x=np.degrees(theta2_array),
    y=gamma_deg,
    mode='lines',
    name='传动角 γ',
    line=dict(color='blue', width=2),
    hovertemplate='θ₂: %{x:.1f}°<br>γ: %{y:.2f}°<extra></extra>'
))

# 标注最小传动角
fig_gamma.add_trace(go.Scatter(
    x=[np.degrees(theta2_array[gamma_min_index])],
    y=[gamma_min],
    mode='markers+text',
    name='最小传动角',
    marker=dict(size=12, color='red', symbol='x'),
    text=[f'γ_min = {gamma_min:.2f}°'],
    textposition='top center',
    textfont=dict(size=12, color='red')
))

# 添加 40° 警戒线
fig_gamma.add_hline(
    y=40,
    line_dash="dash",
    line_color="red",
    annotation_text="工程警戒线 (40°)",
    annotation_position="right"
)

fig_gamma.update_layout(
    xaxis_title="曲柄转角 θ₂ (度)",
    yaxis_title="传动角 γ (度)",
    height=400,
    hovermode='x unified',
    showlegend=True
)

st.plotly_chart(fig_gamma, use_container_width=True)


# ==================== 页脚信息 ====================
st.markdown("---")
st.markdown("""
<div style='text-align: center; color: gray; font-size: 12px;'>
<p>工程级曲柄摇杆机构运动学仿真系统 | 基于格拉晓夫定理与矢量闭合方程</p>
<p>© 2024 机械原理仿真平台</p>
</div>
""", unsafe_allow_html=True)
