/*
 * PID tuning engine for a steer-by-wire rack-angle loop.
 *
 * Plant (rack angle theta in degrees, motor command u):
 *     J * theta'' = Km * sat(u) - B * theta' - Ks * theta - Td(t)
 * Controller: PID with derivative-on-measurement (no set-point kick), a
 * first-order derivative filter and back-calculation anti-windup.
 * Integration: semi-implicit Euler at a fixed step, so results are deterministic.
 *
 * This is a simulation of a simplified linear plant. It is not a validated
 * vehicle model; see README for what is and is not claimed.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PIDEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_PLANT = Object.freeze({
    J: 1.0,        // equivalent inertia
    B: 4.0,        // viscous damping
    Ks: 3.0,       // self-aligning (centering) stiffness
    Km: 1.0,       // motor gain
    uMax: 200,     // actuator saturation (command units)
    loadStep: 30,  // road reaction torque step applied at loadAt
    loadAt: 4.0
  });

  const SIM = Object.freeze({
    dt: 0.002,
    duration: 8.0,
    dTau: 0.02,    // derivative low-pass time constant (s)
    kAw: 5.0,      // anti-windup back-calculation gain (1/s)
    settleBand: 0.02,
    sampleEvery: 5 // keep every 5th step for plotting (10 ms)
  });

  // Allowed gain range: stands in for noise / ECU limits. The optimum rides the
  // upper edge of this box along a ridge, so these are constraints, not a free optimum.
  const BOUNDS = Object.freeze({ kp: [1, 40], ki: [0, 30], kd: [0, 12] });

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // Small deterministic PRNG so a "seed" fully reproduces an optimisation run.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Run the closed loop and return sampled traces.
   * @param {{kp:number,ki:number,kd:number}} gains
   * @param {number} target step size in degrees
   * @param {object} [plantOverride] partial plant parameters
   */
  function simulate(gains, target, plantOverride) {
    const P = Object.assign({}, DEFAULT_PLANT, plantOverride || {});
    const { dt, duration, dTau, kAw, sampleEvery } = SIM;
    const n = Math.round(duration / dt);

    let theta = 0, omega = 0, integ = 0, dFilt = 0, prev = 0;
    const t = [], y = [], u = [];

    for (let k = 0; k <= n; k += 1) {
      const time = k * dt;
      const e = target - theta;

      const dRaw = k === 0 ? 0 : (theta - prev) / dt;
      dFilt += (dt / (dTau + dt)) * (dRaw - dFilt);
      prev = theta;

      const uRaw = gains.kp * e + integ - gains.kd * dFilt;
      const uSat = clamp(uRaw, -P.uMax, P.uMax);
      integ += (gains.ki * e + kAw * (uSat - uRaw)) * dt;

      if (k % sampleEvery === 0) { t.push(time); y.push(theta); u.push(uSat); }

      const load = time >= P.loadAt ? P.loadStep : 0;
      const acc = (P.Km * uSat - P.B * omega - P.Ks * theta - load) / P.J;
      omega += acc * dt;
      theta += omega * dt;
    }
    return { t, y, u, target, plant: P };
  }

  /** Time-domain metrics from a simulated trace. */
  function metrics(run) {
    const { t, y, u, target, plant } = run;
    const band = SIM.settleBand * Math.abs(target);
    const split = t.findIndex(v => v >= plant.loadAt);
    const iEnd = split === -1 ? t.length : split;

    // Step-response metrics are measured before the load disturbance arrives.
    const peak = Math.max(...y.slice(0, iEnd));
    const overshoot = Math.max(0, (peak - target) / target * 100);

    let t10 = null, t90 = null;
    for (let i = 0; i < iEnd; i += 1) {
      if (t10 === null && y[i] >= 0.1 * target) t10 = t[i];
      if (t90 === null && y[i] >= 0.9 * target) { t90 = t[i]; break; }
    }
    const riseTime = t10 !== null && t90 !== null ? t90 - t10 : null;

    let settling = t[iEnd - 1];
    for (let i = iEnd - 1; i >= 0; i -= 1) {
      if (Math.abs(y[i] - target) > band) {
        settling = i === iEnd - 1 ? null : t[i + 1];
        break;
      }
      if (i === 0) settling = 0;
    }

    const steadyError = Math.abs(target - y[iEnd - 1]);

    // Disturbance rejection: worst deviation after the load step, and recovery time.
    let dev = 0, recovery = null;
    if (split !== -1) {
      for (let i = split; i < y.length; i += 1) dev = Math.max(dev, Math.abs(y[i] - target));
      recovery = t[t.length - 1] - plant.loadAt;
      for (let i = y.length - 1; i >= split; i -= 1) {
        if (Math.abs(y[i] - target) > band) {
          recovery = i === y.length - 1 ? null : t[i + 1] - plant.loadAt;
          break;
        }
        if (i === split) recovery = 0;
      }
    }

    // ITAE over the whole run (penalises slow, persistent error).
    const dts = t[1] - t[0];
    let itae = 0;
    for (let i = 0; i < y.length; i += 1) itae += t[i] * Math.abs(target - y[i]) * dts;

    const peakEffort = Math.max(...u.map(Math.abs));
    const saturated = u.filter(v => Math.abs(v) >= plant.uMax - 1e-9).length / u.length * 100;

    return { overshoot, riseTime, settling, steadyError, disturbanceDev: dev, recovery, itae, peakEffort, saturated };
  }

  /** Plant variations used to check that tuned gains are not brittle. */
  const ROBUSTNESS_CASES = Object.freeze([
    { name: 'nominal', label: { zh: '标称', en: 'Nominal' }, plant: {} },
    { name: 'inertia+20', label: { zh: '惯量 +20%', en: 'Inertia +20%' }, plant: { J: 1.2 } },
    { name: 'inertia-20', label: { zh: '惯量 −20%', en: 'Inertia −20%' }, plant: { J: 0.8 } },
    { name: 'damping-30', label: { zh: '阻尼 −30%', en: 'Damping −30%' }, plant: { B: 2.8 } },
    { name: 'stiffness+50', label: { zh: '回正刚度 +50%', en: 'Stiffness +50%' }, plant: { Ks: 4.5 } }
  ]);

  function evaluateRobustness(gains, target) {
    return ROBUSTNESS_CASES.map(c => ({
      name: c.name,
      label: c.label,
      metrics: metrics(simulate(gains, target, c.plant))
    }));
  }

  const FAIL_PENALTY = 60;

  /** Scalar cost: lower is better. Averages nominal and perturbed plants. */
  function cost(gains, target) {
    let total = 0;
    for (const c of ROBUSTNESS_CASES) {
      const m = metrics(simulate(gains, target, c.plant));
      const settle = m.settling === null ? FAIL_PENALTY : m.settling;
      const recov = m.recovery === null ? FAIL_PENALTY : m.recovery;
      total += m.itae / target * 0.35
             + m.overshoot * 0.12
             + settle * 0.8
             + recov * 0.5
             + m.steadyError * 0.6
             + m.peakEffort / 200 * 0.4;
    }
    // Gain penalty: high gains amplify sensor noise and make the loop brittle,
    // so the optimiser should not win by simply pushing gains to their bounds.
    const gainPenalty = gains.kp * 0.004 + gains.ki * 0.012 + gains.kd * 0.03;
    return total / ROBUSTNESS_CASES.length + gainPenalty;
  }

  /**
   * Particle swarm optimisation over (kp, ki, kd). Deterministic for a given seed.
   * Returns best gains, the best-cost history, and the evaluation count.
   */
  function optimise(target, opts) {
    const o = Object.assign({ seed: 7, particles: 24, iterations: 30, w: 0.64, c1: 1.4, c2: 1.4 }, opts || {});
    const rand = mulberry32(o.seed);
    const keys = ['kp', 'ki', 'kd'];

    const swarm = Array.from({ length: o.particles }, () => {
      const p = {};
      keys.forEach(k => { p[k] = BOUNDS[k][0] + rand() * (BOUNDS[k][1] - BOUNDS[k][0]); });
      return { p, v: { kp: 0, ki: 0, kd: 0 }, best: null, score: Infinity };
    });

    let global = null, globalScore = Infinity, evaluations = 0;
    const history = [];

    for (let it = 0; it < o.iterations; it += 1) {
      for (const s of swarm) {
        const score = cost(s.p, target);
        evaluations += 1;
        if (score < s.score) { s.score = score; s.best = Object.assign({}, s.p); }
        if (score < globalScore) { globalScore = score; global = Object.assign({}, s.p); }
      }
      history.push(globalScore);
      for (const s of swarm) {
        for (const k of keys) {
          s.v[k] = o.w * s.v[k]
                 + o.c1 * rand() * (s.best[k] - s.p[k])
                 + o.c2 * rand() * (global[k] - s.p[k]);
          s.p[k] = clamp(s.p[k] + s.v[k], BOUNDS[k][0], BOUNDS[k][1]);
        }
      }
    }
    return { gains: global, cost: globalScore, history, evaluations, seed: o.seed };
  }

  return { DEFAULT_PLANT, SIM, BOUNDS, ROBUSTNESS_CASES, mulberry32, simulate, metrics, evaluateRobustness, cost, optimise };
});
