(function () {
  'use strict';
  const E = window.PIDEngine;

  const I18N = {
    zh: {
      holdoutTitle:'独立验证：未参与寻优的组合工况', holdoutNote:'这 3 个组合工况不参与代价函数。每格为超调 / 调节时间，仍属于简化模型仿真。', exportReport:'导出实验报告 JSON',
      title: '线控转向 PID 调参大屏',
      subtitle: '在带执行器饱和、抗积分饱和和路面负载扰动的转向角闭环上，对比手动 PID 与粒子群寻优结果，并检查增益在对象参数变化下是否依然可用。',
      controls: '控制参数', target: '目标转角', seed: '随机种子', run: '运行智能寻优', reset: '重置', running: '寻优中…',
      tunedGains: '寻优得到的增益',
      bounds: '寻优范围 Kp 1–40，Ki 0–30，Kd 0–12，用来代表噪声与 ECU 对增益的限制；结果位于这个范围的上沿，是受约束的最优解。',
      legTarget: '目标转角', legManual: '手动 PID', legAi: '寻优 PID', legLoad: '路面负载阶跃',
      metricsTitle: '时域指标', robTitle: '鲁棒性：对象参数变化', convTitle: '寻优收敛（最优代价）',
      metricsNote: '阶跃指标在负载扰动出现前计算；绿色表示更优，“未稳定”表示没有进入 ±2% 带。',
      robNote: '寻优时同时评估这 5 种对象，避免只对标称模型过拟合。每格为 超调 / 调节时间。',
      footer: '这是线性简化对象上的仿真，用来演示闭环仿真、指标计算和寻优流程，不是经过验证的整车模型，也不代表任何量产车辆的实测结果。',
      manual: '手动', tuned: '寻优', metric: '指标', notSettled: '未稳定', plant: '对象',
      kOvershoot: '超调量', kSettling: '调节时间', kLoad: '负载扰动最大偏差', kEval: '代价函数评估',
      rows: { overshoot: '超调量 (%)', riseTime: '上升时间 10–90% (s)', settling: '调节时间 ±2% (s)', steadyError: '稳态误差 (deg)',
        disturbanceDev: '扰动最大偏差 (deg)', recovery: '扰动恢复时间 (s)', itae: 'ITAE', peakEffort: '峰值控制量', saturated: '饱和占比 (%)' },
      runInfo: (s, n, ms) => `种子 ${s} · ${n} 次候选评估 × 5 种对象 · 用时 ${ms} ms`,
      axisTime: '时间 (s)', axisAngle: '转角 (deg)', axisU: '控制量', axisIter: '迭代', axisCost: '代价',
      aria: (m, a) => `手动超调 ${m.overshoot.toFixed(1)}%，寻优后 ${a.overshoot.toFixed(1)}%`
    },
    en: {
      holdoutTitle:'Held-out plant combinations', holdoutNote:'These 3 combinations do not enter the optimisation cost. Each cell is overshoot / settling time, still on a simplified model.', exportReport:'Export experiment JSON',
      title: 'Steer-by-Wire PID Tuning Dashboard',
      subtitle: 'Compare a hand-tuned PID with particle-swarm tuning on a rack-angle loop with actuator saturation, anti-windup and a road-load disturbance, then check the gains still hold when plant parameters change.',
      controls: 'Controller', target: 'Target angle', seed: 'Random seed', run: 'Run PSO tuning', reset: 'Reset', running: 'Optimising…',
      tunedGains: 'Tuned gains',
      bounds: 'Search box: Kp 1–40, Ki 0–30, Kd 0–12, standing in for noise and ECU limits. The result sits on the upper edge of this box, so it is a constrained optimum.',
      legTarget: 'Target angle', legManual: 'Manual PID', legAi: 'Tuned PID', legLoad: 'Road-load step',
      metricsTitle: 'Time-domain metrics', robTitle: 'Robustness: plant variations', convTitle: 'PSO convergence (best cost)',
      metricsNote: 'Step metrics are measured before the load disturbance. Green is better; "Not settled" means the response never entered the ±2% band.',
      robNote: 'The tuner evaluates all 5 plants at once so it does not overfit the nominal model. Each cell is overshoot / settling time.',
      footer: 'This is a simulation on a simplified linear plant, meant to demonstrate closed-loop simulation, metrics and tuning. It is not a validated vehicle model and does not represent measurements from any production vehicle.',
      manual: 'Manual', tuned: 'Tuned', metric: 'Metric', notSettled: 'Not settled', plant: 'Plant',
      kOvershoot: 'Overshoot', kSettling: 'Settling time', kLoad: 'Peak load deviation', kEval: 'Cost evaluations',
      rows: { overshoot: 'Overshoot (%)', riseTime: 'Rise time 10–90% (s)', settling: 'Settling ±2% (s)', steadyError: 'Steady-state error (deg)',
        disturbanceDev: 'Peak disturbance deviation (deg)', recovery: 'Disturbance recovery (s)', itae: 'ITAE', peakEffort: 'Peak control effort', saturated: 'Saturated time (%)' },
      runInfo: (s, n, ms) => `seed ${s} · ${n} candidate evaluations × 5 plants · ${ms} ms`,
      axisTime: 'Time (s)', axisAngle: 'Angle (deg)', axisU: 'Control effort', axisIter: 'Iteration', axisCost: 'Cost',
      aria: (m, a) => `Manual overshoot ${m.overshoot.toFixed(1)}%, tuned ${a.overshoot.toFixed(1)}%`
    }
  };

  const $ = id => document.getElementById(id);
  const els = {
    target: $('target'), kp: $('kp'), ki: $('ki'), kd: $('kd'), seed: $('seed'),
    targetVal: $('targetVal'), kpVal: $('kpVal'), kiVal: $('kiVal'), kdVal: $('kdVal'),
    runBtn: $('runBtn'), resetBtn: $('resetBtn'), runInfo: $('runInfo'),
    aiKp: $('aiKp'), aiKi: $('aiKi'), aiKd: $('aiKd'), kpis: $('kpis'),
    metricsTable: $('metricsTable'), robTable: $('robTable'),
    response: $('responseChart'), effort: $('effortChart'), conv: $('convChart')
  };
  const DEFAULTS = { target: 30, kp: 10, ki: 16, kd: 1.5, seed: 7 };

  let lang = 'zh';
  let tuned = null; // { gains, history, evaluations, seed, ms, target }

  const t = key => I18N[lang][key];
  const manualGains = () => ({ kp: +els.kp.value, ki: +els.ki.value, kd: +els.kd.value });
  const target = () => +els.target.value;

  // ---------- charts ----------
  function niceCeil(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function drawChart(canvas, o) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = rect.width, H = rect.height, L = 48, R = 14, T = 12, B = 36;
    const pw = W - L - R, ph = H - T - B;
    const X = x => L + (x - o.xMin) / (o.xMax - o.xMin) * pw;
    const Y = y => T + (o.yMax - y) / (o.yMax - o.yMin) * ph;

    ctx.clearRect(0, 0, W, H);
    ctx.font = '11.5px Inter, "Segoe UI", sans-serif';
    ctx.fillStyle = '#5d6b82';
    ctx.strokeStyle = '#e6ebf3';
    ctx.lineWidth = 1;

    const yTicks = o.yTicks || 4, xTicks = o.xTicks || 8;
    for (let i = 0; i <= yTicks; i += 1) {
      const v = o.yMin + (o.yMax - o.yMin) * i / yTicks, y = Y(v);
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(+v.toFixed(2) + '', L - 6, y + 4);
    }
    for (let i = 0; i <= xTicks; i += 1) {
      const v = o.xMin + (o.xMax - o.xMin) * i / xTicks, x = X(v);
      ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(+v.toFixed(1) + '', x, T + ph + 15);
    }
    ctx.textAlign = 'right';
    ctx.fillText(o.xLabel, L + pw, H - 5);
    ctx.textAlign = 'left';
    ctx.fillText(o.yLabel, L + 4, T + 11);

    (o.bands || []).forEach(b => { ctx.fillStyle = b.color; ctx.fillRect(L, Y(b.y1), pw, Y(b.y0) - Y(b.y1)); });
    (o.hLines || []).forEach(l => line([[o.xMin, l.y], [o.xMax, l.y]], l));
    (o.vLines || []).forEach(l => line([[l.x, o.yMin], [l.x, o.yMax]], l));
    o.series.forEach(s => line(s.x.map((x, i) => [x, s.y[i]]), s));

    function line(pts, st) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(L, T, pw, ph);
      ctx.clip();
      ctx.strokeStyle = st.color; ctx.lineWidth = st.width || 2;
      ctx.setLineDash(st.dash || []);
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))));
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- tables ----------
  const ROW_FORMAT = {
    overshoot: v => v.toFixed(1), riseTime: v => v.toFixed(2), settling: v => v.toFixed(2), steadyError: v => v.toFixed(2),
    disturbanceDev: v => v.toFixed(2), recovery: v => v.toFixed(2), itae: v => v.toFixed(1), peakEffort: v => v.toFixed(0), saturated: v => v.toFixed(1)
  };

  function cell(key, value, winner) {
    if (value === null) return `<td class="fail">${t('notSettled')}</td>`;
    return `<td class="${winner ? 'win' : ''}">${ROW_FORMAT[key](value)}</td>`;
  }

  function renderMetrics(m, a) {
    const keys = Object.keys(ROW_FORMAT);
    const rows = keys.map(k => {
      const mv = m[k] === null ? Infinity : m[k], av = a[k] === null ? Infinity : a[k];
      const mWin = mv < av - 1e-9, aWin = av < mv - 1e-9;
      return `<tr><td>${t('rows')[k]}</td>${cell(k, m[k], mWin)}${cell(k, a[k], aWin)}</tr>`;
    }).join('');
    els.metricsTable.innerHTML = `<thead><tr><th>${t('metric')}</th><th>${t('manual')}</th><th>${t('tuned')}</th></tr></thead><tbody>${rows}</tbody>`;
  }

  function renderRobustness(mRows, aRows, table = els.robTable) {
    const f = m => `${m.overshoot.toFixed(1)}% / ${m.settling === null ? t('notSettled') : m.settling.toFixed(2) + ' s'}`;
    const body = mRows.map((row, i) => {
      const ok = aRows[i].metrics.settling !== null &&
        (row.metrics.settling === null || aRows[i].metrics.settling <= row.metrics.settling);
      return `<tr><td>${row.label[lang]}</td><td class="${row.metrics.settling === null ? 'fail' : ''}">${f(row.metrics)}</td><td class="${ok ? 'win' : ''}">${f(aRows[i].metrics)}</td></tr>`;
    }).join('');
    table.innerHTML = `<thead><tr><th>${t('plant')}</th><th>${t('manual')}</th><th>${t('tuned')}</th></tr></thead><tbody>${body}</tbody>`;
  }

  function renderKpis(m, a) {
    const s = v => (v === null ? t('notSettled') : v.toFixed(2) + ' s');
    const items = [
      [t('kOvershoot'), `${a.overshoot.toFixed(1)}%`, `${t('manual')} ${m.overshoot.toFixed(1)}%`],
      [t('kSettling'), s(a.settling), `${t('manual')} ${s(m.settling)}`],
      [t('kLoad'), `${a.disturbanceDev.toFixed(2)}°`, `${t('manual')} ${m.disturbanceDev.toFixed(2)}°`],
      [t('kEval'), tuned ? String(tuned.evaluations) : '–', tuned ? `×5 · ${tuned.ms} ms` : '']
    ];
    els.kpis.innerHTML = items.map(i => `<div class="kpi"><span>${i[0]}</span><strong>${i[1]}</strong><small>${i[2]}</small></div>`).join('');
  }

  // ---------- render ----------
  function render() {
    els.targetVal.textContent = `${target()}°`;
    els.kpVal.textContent = (+els.kp.value).toFixed(1);
    els.kiVal.textContent = (+els.ki.value).toFixed(1);
    els.kdVal.textContent = (+els.kd.value).toFixed(1);

    const tg = target();
    const mRun = E.simulate(manualGains(), tg);
    const mMet = E.metrics(mRun);
    const aRun = tuned ? E.simulate(tuned.gains, tg) : null;
    const aMet = aRun ? E.metrics(aRun) : null;
    const loadAt = E.DEFAULT_PLANT.loadAt, uMax = E.DEFAULT_PLANT.uMax;

    const series = [{ x: mRun.t, y: mRun.y, color: '#2563eb', width: 2.4 }];
    if (aRun) series.push({ x: aRun.t, y: aRun.y, color: '#0f9f6e', width: 2.6 });
    const peak = Math.max(...mRun.y, ...(aRun ? aRun.y : []));
    const trough = Math.min(0, ...mRun.y, ...(aRun ? aRun.y : []));
    drawChart(els.response, {
      xMin: 0, xMax: E.SIM.duration, yMin: trough, yMax: niceCeil(Math.max(tg * 1.3, peak * 1.02)), xTicks: 8,
      xLabel: t('axisTime'), yLabel: t('axisAngle'),
      bands: [{ y0: tg * 0.98, y1: tg * 1.02, color: 'rgba(15,159,110,0.10)' }],
      hLines: [{ y: tg, color: '#8a94a6', dash: [7, 6], width: 1.6 }],
      vLines: [{ x: loadAt, color: '#d1495b', dash: [2, 4], width: 1.6 }],
      series
    });

    const uSeries = [{ x: mRun.t, y: mRun.u, color: '#2563eb', width: 1.8 }];
    if (aRun) uSeries.push({ x: aRun.t, y: aRun.u, color: '#0f9f6e', width: 1.8 });
    drawChart(els.effort, {
      xMin: 0, xMax: E.SIM.duration, yMin: -50, yMax: 250, xTicks: 8, yTicks: 6,
      xLabel: t('axisTime'), yLabel: `${t('axisU')} (sat. ±${uMax})`,
      hLines: [{ y: uMax, color: '#d1495b', dash: [6, 5], width: 1.2 }],
      vLines: [{ x: loadAt, color: '#d1495b', dash: [2, 4], width: 1.2 }],
      series: uSeries
    });

    if (tuned && aMet) {
      els.aiKp.textContent = tuned.gains.kp.toFixed(1);
      els.aiKi.textContent = tuned.gains.ki.toFixed(1);
      els.aiKd.textContent = tuned.gains.kd.toFixed(1);
      els.runInfo.textContent = I18N[lang].runInfo(tuned.seed, tuned.evaluations, tuned.ms);
      renderMetrics(mMet, aMet);
      renderRobustness(E.evaluateRobustness(manualGains(), tg), E.evaluateRobustness(tuned.gains, tg));
      renderRobustness(PIDValidation.evaluate(E, manualGains(), tg), PIDValidation.evaluate(E, tuned.gains, tg), $("holdoutTable"));
      renderKpis(mMet, aMet);
      els.response.setAttribute('aria-label', I18N[lang].aria(mMet, aMet));

      const h = tuned.history;
      const lo = Math.min(...h), hi = Math.max(...h);
      const pad = Math.max((hi - lo) * 0.1, 0.01);
      drawChart(els.conv, {
        xMin: 0, xMax: h.length, yMin: lo - pad, yMax: hi + pad, xTicks: 6, yTicks: 4,
        xLabel: t('axisIter'), yLabel: t('axisCost'),
        series: [{ x: h.map((_, i) => i + 1), y: h, color: '#d88914', width: 2.4 }]
      });
    }
  }

  // ---------- actions ----------
  function runSearch() {
    els.runBtn.disabled = true;
    els.runBtn.textContent = t('running');
    // Let the browser paint the disabled state before the (synchronous) search starts.
    setTimeout(() => {
      const t0 = performance.now();
      const seed = Math.max(1, Math.round(+els.seed.value) || DEFAULTS.seed);
      const r = E.optimise(target(), { seed });
      tuned = Object.assign(r, { ms: Math.round(performance.now() - t0), target: target() });
      els.runBtn.disabled = false;
      els.runBtn.textContent = t('run');
      render();
    }, 30);
  }

  function setLang(next) {
    lang = next;
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = I18N[lang][n.dataset.i18n]; });
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === next)));
    try { localStorage.setItem('pid-lang', next); } catch (e) { /* storage may be unavailable */ }
    render();
  }

  ['kp', 'ki', 'kd'].forEach(id => els[id].addEventListener('input', render));
  els.target.addEventListener('input', () => { els.targetVal.textContent = `${target()}°`; });
  els.target.addEventListener('change', runSearch);
  els.runBtn.addEventListener('click', runSearch);
  $('exportReport').addEventListener('click', () => {
    if (!tuned) return;
    const report={model:'simplified steer-by-wire rack',target:target(),seed:tuned.seed,manual:manualGains(),tuned:tuned.gains,settings:E.SIM,plant:E.DEFAULT_PLANT,
      optimisation:{evaluations:tuned.evaluations,cost:tuned.cost},
      training:{manual:E.evaluateRobustness(manualGains(),target()),tuned:E.evaluateRobustness(tuned.gains,target())},
      heldout:{manual:PIDValidation.evaluate(E,manualGains(),target()),tuned:PIDValidation.evaluate(E,tuned.gains,target())}};
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='pid-experiment.json';link.click();URL.revokeObjectURL(url);
  });
  els.resetBtn.addEventListener('click', () => {
    Object.keys(DEFAULTS).forEach(k => { els[k].value = DEFAULTS[k]; });
    runSearch();
  });
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  window.addEventListener('resize', render);

  function pickInitialLang() {
    const valid = v => (v === 'en' || v === 'zh' ? v : null);
    let q = null, saved = null;
    try { q = valid(new URLSearchParams(location.search).get('lang')); } catch (e) { /* ignore */ }
    try { saved = valid(localStorage.getItem('pid-lang')); } catch (e) { /* storage may be unavailable */ }
    const browser = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    return q || saved || browser;
  }
  setLang(pickInitialLang());
  runSearch();
})();
