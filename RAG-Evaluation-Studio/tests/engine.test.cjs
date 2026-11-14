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

test('retrieval and actual citation metrics agree with Python at every K', () => {
  for (const topK of [1, 2, 3, 4, 5]) {
    const actual = vm.runInContext(`evaluateAll(${topK})`, sandbox);
    const expected = JSON.parse(execFileSync(process.env.RAG_PYTHON || 'python', ['scripts/run_eval.py', '--top-k', String(topK)],
      { cwd: project, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }));
    for (const [index, item] of actual.results.entries()) {
      const backend = expected.results[index];
      for (const [rank, document] of item.retrieved.entries()) {
        assert.equal(document.id, backend.retrieved[rank].id);
        assert.equal(document.score, backend.retrieved[rank].score);
        assert.deepEqual(JSON.parse(JSON.stringify(document.contributions)), backend.retrieved[rank].contributions);
      }
      for (const [browserKey, pythonKey] of [['recallAtK', 'recall_at_k'], ['precisionAtK', 'precision_at_k'], ['citationRecall', 'citation_recall'], ['citationPrecision', 'citation_precision'], ['overall', 'overall']]) {
        assert.ok(Math.abs(item.metrics[browserKey] - backend.metrics[pythonKey]) < .0001, `${topK}: ${item.id}: ${pythonKey}`);
      }
    }
  }
});

test('unmatched queries return no arbitrary documents', () => {
  assert.equal(vm.runInContext("retrieve('zzzz_unique').length", sandbox), 0);
});
