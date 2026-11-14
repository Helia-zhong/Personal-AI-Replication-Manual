const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const project = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(project, 'web/app.js'), 'utf8');

test('browser bundle parses and keeps the content data contract', () => {
  assert.doesNotThrow(() => new Function(app));
  const sandbox = { document: { addEventListener() {} }, window: {}, localStorage: { getItem() { return null; }, setItem() {} } };
  vm.createContext(sandbox);
  vm.runInContext(app, sandbox);
  const result = vm.runInContext("validateSamples([{id:'sample-1',title:'A',content:'这是一个足够长的内容句子。',sources:[]}])", sandbox);
  assert.equal(result[0].source, 'imported');
  assert.throws(() => vm.runInContext("validateSamples([{id:'bad id',title:'A',content:'这是一个足够长的内容句子。',sources:[]}])", sandbox));
});

test('all pages include the shared data-source toolbar hooks', () => {
  for (const page of ['index', 'review', 'sources', 'report']) {
    const html = fs.readFileSync(path.join(project, `web/${page}.html`), 'utf8');
    assert.match(html, /app\.js\?v=6\.0\.0/);
  }
});

test('browser and Python agree on numeric evidence and short claims', () => {
  const samples = [
    { id: 'numeric', title: 'Changed number', content: '系统保留300天日志 [S1]。', sources: [{ id: 'S1', title: 'Policy', text: '系统保留30天日志。' }] },
    { id: 'short', title: 'Short claim', content: '准确率99%。', sources: [] },
    { id: 'english', title: 'English', content: 'Latency is 1.8 seconds [S3]. Unsupported claim.', sources: [{ id: 'S3', title: 'Metrics', text: 'Latency is 1.8 seconds.' }] }
  ];
  const sandbox = { document: { addEventListener() {} }, window: {}, localStorage: { getItem() { return null; }, setItem() {} }, samples };
  vm.createContext(sandbox); vm.runInContext(app, sandbox);
  const actual = vm.runInContext('samples.map(auditSample)', sandbox);
  const python = 'import json,sys; sys.path.insert(0,"backend"); from content_qa import audit_all; print(json.dumps(audit_all(json.load(sys.stdin))))';
  const expected = JSON.parse(execFileSync(process.env.CONTENT_QA_PYTHON || 'python', ['-c', python],
    { cwd: project, input: JSON.stringify(samples), encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })).samples;
  for (const [index, item] of actual.entries()) {
    assert.equal(item.metrics.claimCount, expected[index].metrics.claim_count);
    assert.equal(item.metrics.highCount, expected[index].metrics.high_count);
    assert.deepEqual(Array.from(item.claims.flatMap(claim => claim.issues), issue => issue.type), expected[index].claims.flatMap(claim => claim.issues.map(issue => issue.type)));
  }
  assert.equal(actual[0].metrics.highCount, 1);
  assert.equal(actual[1].metrics.claimCount, 1);
});
