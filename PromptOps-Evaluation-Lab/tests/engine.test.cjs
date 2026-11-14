const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const project = path.join(__dirname, '..');
const sandbox = { document: { addEventListener() {} }, window: { location: { protocol: 'file:', hostname: '' } }, localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(project, 'web/app.js'), 'utf8'), sandbox);

test('browser and Python evaluate the same prompt features and cases', () => {
  const actual = vm.runInContext('DEFAULT_VERSIONS.map(version => evaluateVersion(version, DEFAULT_CASES))', sandbox);
  const expected = JSON.parse(execFileSync(process.env.PROMPTOPS_PYTHON || 'python', ['scripts/run_eval.py', '--compare'],
    { cwd: project, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })).templates;
  for (const [index, version] of actual.entries()) {
    assert.ok(Math.abs(version.aggregate.overall - expected[index].aggregate.overall) < .0001);
    for (const [caseIndex, item] of version.results.entries()) {
      const python = expected[index].results[caseIndex];
      if (item.case.format === 'json') assert.deepEqual(JSON.parse(item.response), JSON.parse(python.response));
      else assert.equal(item.response, python.response);
      assert.ok(Math.abs(item.scores.overall - python.scores.overall) < .0001);
    }
  }
});

test('edits affect the simulator and empty output earns zero', () => {
  const result = vm.runInContext("evaluateVersion({...DEFAULT_VERSIONS[2], template:DEFAULT_VERSIONS[0].template}, DEFAULT_CASES)", sandbox);
  const baseline = vm.runInContext('evaluateVersion(DEFAULT_VERSIONS[0], DEFAULT_CASES)', sandbox);
  assert.equal(result.aggregate.overall, baseline.aggregate.overall);
  assert.equal(vm.runInContext("scoreResponse(DEFAULT_CASES[0], '').overall", sandbox), 0);
  assert.equal(vm.runInContext('getRuns().length', sandbox), 0);
  assert.equal(vm.runInContext("formatScore('[]', 'json')", sandbox), 0);
});
