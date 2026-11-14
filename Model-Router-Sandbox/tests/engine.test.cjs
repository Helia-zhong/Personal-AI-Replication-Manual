const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const project = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(project, 'web/app.js'), 'utf8');
const sandbox = { document: { addEventListener() {} } };
vm.createContext(sandbox);
vm.runInContext(source.replace('  document.addEventListener("DOMContentLoaded"', '  globalThis.engine = { routeAll, routeTask, constraintReasons, MODELS, TASKS };\n  document.addEventListener("DOMContentLoaded"'), sandbox);

test('browser and Python agree after cost and window constraints', () => {
  const actual = sandbox.engine.routeAll();
  const expected = JSON.parse(execFileSync(process.env.ROUTER_PYTHON || 'python', ['scripts/route_tasks.py'],
    { cwd: project, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }));
  const routes = Array.isArray(actual) ? actual : actual.routes;
  for (const [index, route] of routes.entries()) {
    assert.equal(route.recommended?.model_id, expected.routes[index].recommended?.model_id);
    assert.equal(route.recommended?.score, expected.routes[index].recommended?.score);
    assert.deepEqual(Array.from(route.candidates, item => item.score_breakdown.cost_score), expected.routes[index].candidates.map(item => item.score_breakdown.cost_score));
  }
});

test('cost-only policy chooses lowest cost and output consumes context', () => {
  const { engine } = sandbox;
  const route = engine.routeTask(engine.TASKS[0], { weights: { quality: 0, safety: 0, latency: 0, cost: 1, context: 0 } });
  assert.equal(route.recommended.model_id, 'local-private');
  const model = { ...engine.MODELS[0], context_window: engine.TASKS[0].context_tokens };
  assert.ok(engine.constraintReasons(model, engine.TASKS[0]).includes('上下文窗口不足'));
});
