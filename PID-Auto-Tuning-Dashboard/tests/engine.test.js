'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');

const MANUAL = { kp: 10, ki: 16, kd: 1.5 };
const TARGET = 30;

test('simulation is deterministic', () => {
  const a = E.simulate(MANUAL, TARGET);
  const b = E.simulate(MANUAL, TARGET);
  assert.deepEqual(a.y, b.y);
  assert.deepEqual(a.u, b.u);
});

test('zero gains produce no motion', () => {
  const run = E.simulate({ kp: 0, ki: 0, kd: 0 }, TARGET);
  assert.ok(run.y.slice(0, 400).every(v => Math.abs(v) < 1e-9));
});

test('actuator command never exceeds the saturation limit', () => {
  const run = E.simulate({ kp: 40, ki: 30, kd: 12 }, TARGET);
  const peak = Math.max(...run.u.map(Math.abs));
  assert.ok(peak <= E.DEFAULT_PLANT.uMax + 1e-9, `peak ${peak}`);
});

test('anti-windup keeps a saturating step from overshooting', () => {
  // A 50 deg demand saturates the motor early on but is reachable in steady state
  // (50 * Ks + load < uMax). Mutation check: with kAw = 0 this same scenario
  // overshoots by ~30 % and never settles, so this test does discriminate.
  const m = E.metrics(E.simulate({ kp: 22, ki: 30, kd: 3.5 }, 50));
  assert.ok(m.saturated > 5, `scenario must actually saturate (${m.saturated}%)`);
  assert.ok(m.overshoot < 5, `overshoot ${m.overshoot}`);
  assert.notEqual(m.settling, null);
});

test('manual baseline shows a visible overshoot but still settles', () => {
  const m = E.metrics(E.simulate(MANUAL, TARGET));
  assert.ok(m.overshoot > 10 && m.overshoot < 20, `overshoot ${m.overshoot}`);
  assert.notEqual(m.settling, null);
  assert.ok(m.steadyError < 0.5);
});

test('integral action is what rejects the road-load step', () => {
  const withI = E.metrics(E.simulate(MANUAL, TARGET));
  const noI = E.metrics(E.simulate({ kp: 10, ki: 0, kd: 1.5 }, TARGET));
  assert.notEqual(withI.recovery, null);
  assert.equal(noI.recovery, null);
  assert.ok(noI.steadyError > withI.steadyError);
});

test('metrics: settling time is null when the response never settles', () => {
  const m = E.metrics(E.simulate({ kp: 1, ki: 0, kd: 0 }, TARGET));
  assert.equal(m.settling, null);
});

test('PSO is reproducible for a given seed and differs across seeds', () => {
  const a = E.optimise(TARGET, { seed: 7, iterations: 8, particles: 10 });
  const b = E.optimise(TARGET, { seed: 7, iterations: 8, particles: 10 });
  const c = E.optimise(TARGET, { seed: 8, iterations: 8, particles: 10 });
  assert.deepEqual(a.gains, b.gains);
  assert.deepEqual(a.history, b.history);
  assert.notDeepEqual(a.gains, c.gains);
});

test('PSO history never gets worse and results stay inside the bounds', () => {
  const r = E.optimise(TARGET, { seed: 3, iterations: 10, particles: 12 });
  for (let i = 1; i < r.history.length; i += 1) assert.ok(r.history[i] <= r.history[i - 1] + 1e-12);
  for (const k of ['kp', 'ki', 'kd']) {
    assert.ok(r.gains[k] >= E.BOUNDS[k][0] && r.gains[k] <= E.BOUNDS[k][1], k);
  }
  assert.equal(r.evaluations, 12 * 10);
});

test('tuned gains beat the manual baseline on every robustness case', () => {
  const tuned = E.optimise(TARGET, { seed: 7 }).gains;
  const manual = E.evaluateRobustness(MANUAL, TARGET);
  const ai = E.evaluateRobustness(tuned, TARGET);
  assert.equal(ai.length, E.ROBUSTNESS_CASES.length);
  ai.forEach((row, i) => {
    assert.notEqual(row.metrics.settling, null, row.name);
    assert.ok(row.metrics.overshoot < manual[i].metrics.overshoot, `${row.name} overshoot`);
    assert.ok(row.metrics.settling <= manual[i].metrics.settling, `${row.name} settling`);
  });
});

test('different seeds land on essentially the same solution', () => {
  const costs = [7, 11, 23].map(seed => E.optimise(TARGET, { seed }).cost);
  assert.ok(Math.max(...costs) - Math.min(...costs) < 0.05, costs.join(', '));
});

test('held-out combined plants remain stable without entering the optimisation cost', () => {
  const V = require('../validation.js');
  const gains = E.optimise(TARGET, { seed: 7 }).gains;
  for (const row of V.evaluate(E, gains, TARGET)) {
    assert.equal(E.ROBUSTNESS_CASES.some(c => JSON.stringify(c.plant) === JSON.stringify(row.plant)), false);
    assert.notEqual(row.metrics.settling, null, row.name);
    assert.notEqual(row.metrics.recovery, null, row.name);
    assert.ok(Number.isFinite(row.metrics.itae), row.name);
  }
});
