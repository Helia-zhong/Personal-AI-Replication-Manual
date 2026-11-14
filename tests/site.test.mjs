import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { build, projects, categories, root } from '../scripts/build-site.mjs';
import { checkSite } from '../scripts/check-site.mjs';

test('all eighteen projects publish with complete case studies and working local references', async () => {
  assert.equal(projects.length, 18);
  assert.equal(new Set(projects.map(project => project.id)).size, 18);
  for (const project of projects) {
    assert.ok(categories[project.category]);
    assert.match(project.id, /^[a-z0-9-]+$/);
    assert.ok(!project.demo.startsWith('/') && !project.demo.includes('..'));
    assert.equal(project.walkthrough.length, 3);
    assert.ok(project.limitations.length > 0);
    assert.ok((await readFile(path.join(root, project.directory, 'docs/portfolio.md'), 'utf8')).length > 100);
  }
  const output = await build();
  const home = await readFile(path.join(output, 'index.html'), 'utf8');
  assert.equal((home.match(/class="project-card"/g) || []).length, 18);
  assert.ok(!home.includes('<!-- PROJECT_GRID -->'));
  for (const project of projects) {
    const caseHtml = await readFile(path.join(output, 'projects', project.id, 'index.html'), 'utf8');
    assert.ok(caseHtml.includes(project.title));
    assert.ok(caseHtml.includes('id="boundary"'));
    assert.ok(caseHtml.includes(`../../${project.demo}`));
  }
  const checked = await checkSite(output);
  assert.deepEqual(checked.errors, []);
  assert.ok(checked.pages >= 38);
});
