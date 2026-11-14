import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { build, projects, categories, artworks, artCard, projectDemo, projectSource, root } from '../scripts/build-site.mjs';
import { checkSite } from '../scripts/check-site.mjs';

test('21 cases preserve 18 local demos and link three independent full-stack apps correctly', async () => {
  assert.equal(projects.length, 21);
  assert.equal(new Set(projects.map(project => project.id)).size, 21);
  assert.equal(projects.filter(project => project.directory).length, 18);
  assert.equal(projects.filter(project => project.featured).length, 3);
  for (const project of projects) {
    assert.ok(categories[project.category]);
    assert.match(project.id, /^[a-z0-9-]+$/);
    assert.ok(!project.demo.startsWith('/') && !project.demo.includes('..'));
    assert.equal(project.walkthrough.length, 3);
    assert.ok(project.limitations.length > 0);
    if (project.directory) assert.ok((await readFile(path.join(root, project.directory, 'docs/portfolio.md'), 'utf8')).length > 100);
    else {
      assert.equal(project.category, 'commerce');
      assert.equal(new URL(projectDemo(project, '../../')).protocol, 'https:');
      assert.match(projectSource(project), /^https:\/\/github\.com\/Helia-zhong\//);
      assert.ok(project.evidenceLinks.length > 0);
      for (const shot of project.screenshots) await stat(path.join(root, shot.src));
    }
  }
  const output = await build();
  const home = await readFile(path.join(output, 'index.html'), 'utf8');
  assert.equal((home.match(/class="project-card"/g) || []).length, 21);
  assert.equal((home.match(/class="feature-card product-feature"/g) || []).length, 3);
  assert.ok(home.indexOf('id="selected"') < home.indexOf('id="visuals"'));
  assert.ok(!home.includes('<!-- PROJECT_GRID -->'));
  assert.equal((home.match(/class="art-card"/g) || []).length, 6);
  assert.equal((home.match(/class="stage-art stage-art-/g) || []).length, 3);
  for (const placeholder of ['ART_PREVIEW', 'ART_LIGHTBOX', 'HERO_ART', 'FEATURED_PROJECTS']) assert.ok(!home.includes(`<!-- ${placeholder} -->`));
  const gallery = await readFile(path.join(output, 'visuals/index.html'), 'utf8');
  assert.equal((gallery.match(/class="art-card"/g) || []).length, artworks.length);
  assert.equal((gallery.match(/data-art-filter=/g) || []).length, 5);
  assert.ok(gallery.includes('MIDJOURNEY'));
  assert.equal((gallery.match(/id="art-lightbox"/g) || []).length, 1);
  assert.ok((await readFile(path.join(output, 'sitemap.xml'), 'utf8')).includes('/visuals/'));
  for (const project of projects) {
    const caseHtml = await readFile(path.join(output, 'projects', project.id, 'index.html'), 'utf8');
    assert.ok(caseHtml.includes(project.title));
    assert.ok(caseHtml.includes('id="boundary"'));
    assert.ok(caseHtml.includes(`href="${projectDemo(project, '../../')}"`));
    assert.ok(caseHtml.includes(`href="${projectSource(project)}"`));
    assert.ok(!caseHtml.includes('../../https:'));
    assert.ok(!caseHtml.includes('undefined'));
    if (project.featured) {
      assert.ok(caseHtml.includes('id="preview"'));
      for (const link of project.evidenceLinks) assert.ok(caseHtml.includes(link.url));
    }
  }
  const external = JSON.parse(await readFile(path.join(root, 'portfolio/external-verification.json'), 'utf8'));
  const quality = await readFile(path.join(output, 'quality/index.html'), 'utf8');
  assert.equal(external.projects.length, 3);
  assert.equal(external.projects.reduce((sum, record) => sum + record.passed, 0), 73);
  for (const record of external.projects) assert.ok(quality.includes(`/tree/${record.commit}`));
  const checked = await checkSite(output);
  assert.deepEqual(checked.errors, []);
  assert.ok(checked.pages >= 42);
});

test('curated artwork assets remain local, complete, compact and safe to render', async () => {
  assert.equal(artworks.length, 24);
  assert.equal(new Set(artworks.map(artwork => artwork.id)).size, 24);
  assert.equal(new Set(artworks.map(artwork => artwork.key)).size, 4);
  assert.equal(new Set(artworks.slice(0, 6).map(artwork => artwork.key)).size, 4);
  let totalBytes = 0;
  for (const artwork of artworks) {
    for (const key of ['id', 'title', 'series', 'key', 'description', 'alt']) assert.ok(artwork[key].length > 0);
    assert.ok(Number.isInteger(artwork.width) && artwork.width > 0 && artwork.width <= 960);
    assert.ok(Number.isInteger(artwork.height) && artwork.height > 0 && artwork.height <= 960);
    for (const key of ['thumb', 'full']) {
      assert.match(artwork[key], /^assets\/art\/[a-z0-9-]+\.webp$/);
      const asset = path.join(root, artwork[key]);
      const buffer = await readFile(asset);
      assert.equal(buffer.toString('ascii', 0, 4), 'RIFF');
      assert.equal(buffer.toString('ascii', 8, 12), 'WEBP');
      totalBytes += (await stat(asset)).size;
    }
  }
  assert.ok(totalBytes <= 12 * 1024 * 1024, `Artwork assets total ${totalBytes} bytes`);
  const unsafe = '\"><img src=x onerror=alert(1)>';
  const html = artCard({ ...artworks[0], title: unsafe, description: unsafe, alt: unsafe }, 0);
  assert.ok(!html.includes(unsafe));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
});
