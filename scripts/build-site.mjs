import { readFile, writeFile, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const categories = { commerce: '全栈业务应用', product: 'AI 产品与工作流', engineering: 'AI 工程与评测', systems: '智能系统与仿真' };
export const sourceBase = 'https://github.com/Helia-zhong/Personal-AI-Replication-Manual/tree/main/';
export const siteBase = 'https://helia-zhong.github.io/Personal-AI-Replication-Manual/';
export const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[character]));
export const projects = JSON.parse(await readFile(path.join(root, 'portfolio/projects.json'), 'utf8'));
export const artworks = JSON.parse(await readFile(path.join(root, 'portfolio/artworks.json'), 'utf8'));
export const projectSource = project => project.sourceUrl || `${sourceBase}${project.directory}/`;
export const projectDemo = (project, prefix = '') => /^https:\/\//.test(project.demo) ? project.demo : prefix + project.demo;
const projectDocs = project => project.docsUrl || `${projectSource(project)}docs/portfolio.md`;

function projectSnapshots(project) {
  if (!project.screenshots?.length) return '';
  return `<section class="case-section" id="preview"><p class="eyebrow">THE ACTUAL WORKSPACE</p><h2>先看它怎样运转。</h2><div class="case-screenshots">${project.screenshots.map(shot => `<figure class="case-screenshot"><a href="../../${escape(shot.src)}" target="_blank" rel="noopener noreferrer" aria-label="打开完整截图：${escape(shot.alt)}"><img src="../../${escape(shot.src)}" alt="${escape(shot.alt)}" width="${shot.width}" height="${shot.height}" loading="lazy" decoding="async"></a><figcaption>${escape(shot.caption)} <a href="../../${escape(shot.src)}" target="_blank" rel="noopener noreferrer">完整截图 ↗</a></figcaption></figure>`).join('')}</div></section>`;
}

export function featuredProjects() {
  return projects.filter(project => project.featured).map((project, index) => {
    const shot = project.screenshots[0];
    return `<a class="feature-card product-feature" href="projects/${project.id}/" data-reveal><div class="feature-visual"><img src="${escape(shot.src)}" alt="${escape(shot.alt)}" width="${shot.width}" height="${shot.height}" loading="lazy" decoding="async"><span class="feature-number">0${index + 1} / FULL-STACK APPLICATION</span></div><div class="feature-meta">${escape(project.name)} <span>↗</span></div><h3>${escape(project.featuredHeading)}</h3><p>${escape(project.description)}</p><div class="feature-footer"><span>${escape(project.featuredProof)}</span><span class="arrow" aria-hidden="true">↗</span></div></a>`;
  }).join('\n');
}

function header(prefix) {
  return `<noscript><style>@media(max-width:720px){.menu-toggle{display:none}.desktop-nav{display:flex;position:static;flex-wrap:wrap;padding:0;border:0;gap:14px}.header-inner{height:auto;min-height:68px;flex-wrap:wrap;padding-block:14px}.nav-github{border:0;padding:0}}</style></noscript><a class="skip-link" href="#main">跳到正文</a><header class="site-header"><div class="container header-inner"><a href="${prefix}" class="wordmark" aria-label="Helia 作品集首页"><span class="brand-symbol" aria-hidden="true">H</span>helia<span class="brand-period">.</span><small>INDEPENDENT<br>AI EXPLORER</small></a><button class="menu-toggle" aria-controls="main-nav" aria-expanded="false">菜单 <span aria-hidden="true">＋</span></button><nav class="desktop-nav" id="main-nav" aria-label="主导航"><a href="${prefix}#selected">精选应用</a><a href="${prefix}visuals/">视觉实验</a><a href="${prefix}#works">全部项目</a><a href="${prefix}#about">关于</a><a class="nav-github" href="https://github.com/Helia-zhong" target="_blank" rel="noopener noreferrer">GitHub ↗</a></nav></div></header>`;
}
function footer(prefix) {
  return `<footer class="site-footer"><div class="container footer-inner"><span>© 2026 HELIA · ALWAYS EXPLORING.</span><div class="footer-links"><button type="button" class="motion-toggle" data-motion-toggle aria-pressed="true">动效：开</button><a href="${prefix}quality/">验证与边界</a><a href="https://github.com/Helia-zhong/Personal-AI-Replication-Manual" target="_blank" rel="noopener noreferrer">Source ↗</a><a href="#main">回到顶部 ↑</a></div></div></footer>`;
}
function layout({ title, description, url, prefix, body }) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} — Helia</title><meta name="description" content="${escape(description)}"><meta name="theme-color" content="#080b12"><meta property="og:title" content="${escape(title)} — Helia"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="article"><link rel="canonical" href="${siteBase}${url}"><link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}assets/site.css"><script src="${prefix}assets/site.js" defer></script></head><body>${header(prefix)}<main id="main">${body}</main>${footer(prefix)}</body></html>`;
}
function list(items, ordered = false) {
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map(item => `<li>${escape(item)}</li>`).join('')}</${tag}>`;
}
export function projectCard(project, index) {
  return `<article class="project-card" data-category="${project.category}"><div class="project-top"><span class="project-number">${String(index + 1).padStart(2, '0')} /</span><span class="category-tag">${categories[project.category]}</span></div><h3><a href="projects/${project.id}/">${escape(project.title)}</a></h3><p class="project-description">${escape(project.description)}</p><div class="project-tags">${project.tags.map(tag => `<span>${escape(tag)}</span>`).join('')}</div><div class="project-actions"><a href="projects/${project.id}/">查看案例 ↗</a><a href="${escape(projectSource(project))}" target="_blank" rel="noopener noreferrer">源码</a><a class="demo-link" href="${escape(projectDemo(project))}" target="_blank" rel="noopener noreferrer" aria-label="体验 ${escape(project.name)}，在新标签页打开">${project.featured ? '打开应用' : '在线体验'} ↗</a></div></article>`;
}
export function artCard(artwork, index, prefix = '') {
  return `<figure class="art-card" data-series="${escape(artwork.key)}"><a class="art-image" href="${escape(prefix + artwork.full)}" data-art-open data-art-id="${escape(artwork.id)}" data-art-full="${escape(prefix + artwork.full)}" data-art-title="${escape(artwork.title)}" data-art-series="${escape(artwork.series)}" data-art-caption="${escape(artwork.description)}" aria-label="放大查看：${escape(artwork.title)}"><img src="${escape(prefix + artwork.thumb)}" alt="${escape(artwork.alt)}" width="${escape(artwork.width)}" height="${escape(artwork.height)}" loading="lazy" decoding="async"><span class="art-open-hint" aria-hidden="true">↗</span></a><figcaption><span class="art-index">${String(index + 1).padStart(2, '0')}</span><div><h3>${escape(artwork.title)}</h3><p class="art-series">${escape(artwork.series)}</p></div></figcaption></figure>`;
}
export function artPreview() {
  return artworks.slice(0, 6).map((artwork, index) => artCard(artwork, index)).join('\n');
}
export function heroArt() {
  const layers = [['neon-canopy', 'main'], ['folded-space', 'back'], ['nocturne-archipelago', 'front']];
  return layers.map(([id, layer]) => {
    const artwork = artworks.find(item => item.id === id);
    if (!artwork) throw new Error(`Missing hero artwork: ${id}`);
    return `<a class="stage-art stage-art-${layer}" href="visuals/#art-${escape(artwork.id)}" aria-label="探索视觉作品：${escape(artwork.title)}"><img src="${escape(artwork.thumb)}" alt="${escape(artwork.alt)}" width="${escape(artwork.width)}" height="${escape(artwork.height)}" ${layer === 'main' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"><span>${escape(artwork.title)}</span></a>`;
  }).join('\n');
}
export function lightbox() {
  return `<dialog class="art-lightbox" id="art-lightbox" aria-labelledby="lightbox-title"><div class="lightbox-shell"><button class="lightbox-close" type="button" data-lightbox-close aria-label="关闭作品预览">×</button><div class="lightbox-stage"><img id="lightbox-image" alt=""></div><div class="lightbox-footer"><div class="lightbox-copy"><p id="lightbox-series" class="eyebrow"></p><h2 id="lightbox-title"></h2><p id="lightbox-caption"></p></div><div class="lightbox-controls"><button type="button" data-lightbox-prev aria-label="上一件作品">←</button><button type="button" data-lightbox-next aria-label="下一件作品">→</button></div></div></div></dialog>`;
}
function visualsPage() {
  const series = [...new Map(artworks.map(artwork => [artwork.key, artwork.series])).entries()];
  return layout({ title: '赛博朋克 · 视觉实验', description: '以 Midjourney 探索未来城市、机械生命与异界空间，查看 Helia 的 AIGC 视觉作品。', url: 'visuals/', prefix: '../', body: `<div class="container"><nav class="breadcrumb" aria-label="面包屑"><a href="../">首页</a> / 视觉实验</nav><section class="gallery-hero"><p class="eyebrow">MIDJOURNEY / CYBERPUNK VISUAL EXPLORATIONS</p><h1>未来的切片。</h1><p class="gallery-intro">霓虹、机械与人的边界。以赛博朋克为线索，将未来想象编排成一组可以漫游的视觉叙事。</p><div class="gallery-meta"><span>AI 生成 · 视觉实验</span><span>Midjourney</span><span>${artworks.length} 件精选作品</span></div></section><section class="gallery-section" aria-label="AIGC 作品画廊"><div class="gallery-toolbar"><div class="art-filters" aria-label="按视觉系列筛选"><button type="button" class="active" data-art-filter="all" aria-pressed="true">全部</button>${series.map(([key, label]) => `<button type="button" data-art-filter="${escape(key)}" aria-pressed="false">${escape(label)}</button>`).join('')}</div><p id="art-count" aria-live="polite">${artworks.length} 件作品</p></div><div class="art-grid" data-art-gallery>${artworks.map((artwork, index) => artCard(artwork, index, '../')).join('\n')}</div></section><div class="gallery-outro"><p>从视觉想象，走向可交互的系统。</p><a class="button" href="../#works">探索交互作品 ↗</a></div></div>${lightbox()}` });
}
function casePage(project, index) {
  const next = projects[(index + 1) % projects.length];
  const prefix = '../../';
  return layout({ title: project.title, description: project.description, url: `projects/${project.id}/`, prefix, body: `
    <div class="container"><nav class="breadcrumb" aria-label="面包屑"><a href="../../#works">全部作品</a> / ${escape(categories[project.category])} / ${escape(project.name)}</nav>
    <section class="case-hero"><p class="eyebrow">CASE ${String(index + 1).padStart(2, '0')} / ${escape(project.name)}</p><h1>${escape(project.title)}</h1><p class="case-tagline">${escape(project.tagline)}</p><p class="case-intro">${escape(project.description)}</p><div class="case-meta"><span>方向 <strong>${categories[project.category]}</strong></span><span>形态 <strong>${escape(project.format || '独立交互原型')}</strong></span><span>技术 <strong>${project.tags.map(escape).join(' / ')}</strong></span></div><div class="hero-actions"><a class="button primary" href="${escape(projectDemo(project, prefix))}" target="_blank" rel="noopener noreferrer">${project.featured ? '打开应用' : '在线体验'} ↗</a><a class="button" href="${escape(projectSource(project))}" target="_blank" rel="noopener noreferrer">查看源码 ↗</a></div>${project.runtime ? `<p class="runtime-note">${escape(project.runtime)} · 也可先浏览下方实测截图</p>` : ''}</section>
    <div class="case-layout"><nav class="case-aside" aria-label="案例目录">${project.screenshots?.length ? '<a href="#preview">界面实录</a>' : ''}<a href="#problem">01 / 问题与目标</a><a href="#decisions">02 / 关键设计</a><a href="#experience">03 / 亲手体验</a><a href="#evidence">04 / 验证依据</a><a href="#boundary">05 / 适用边界</a></nav><article class="case-main">
    ${projectSnapshots(project)}
    <section class="case-section" id="problem"><p class="eyebrow">THE PROBLEM</p><h2>先明确，要解决什么。</h2><p>${escape(project.problem)}</p><div class="case-flow" aria-label="处理流程">${project.flow.map((step, i) => `${i ? '<b aria-hidden="true">→</b>' : ''}<span>${escape(step)}</span>`).join('')}</div></section>
    <section class="case-section" id="decisions"><p class="eyebrow">DESIGN DECISIONS</p><h2>让实现经得起追问。</h2><div class="decision-list">${project.decisions.map(decision => `<div class="decision"><strong>${escape(decision.title)}</strong><p>${escape(decision.body)}</p></div>`).join('')}</div></section>
    <section class="case-section" id="experience"><p class="eyebrow">TRY IT YOURSELF</p><h2>用三步，检查这个想法。</h2>${list(project.walkthrough, true)}<a class="text-link" href="${escape(projectDemo(project, prefix))}" target="_blank" rel="noopener noreferrer">打开交互演示 ↗</a></section>
    <section class="case-section" id="evidence"><p class="eyebrow">REPRODUCIBLE EVIDENCE</p><h2>结果，应该可以复查。</h2>${list(project.evidence)}${project.evidenceLinks ? `<div class="route-links evidence-links">${project.evidenceLinks.map(link => `<a href="${escape(link.url)}" target="_blank" rel="noopener noreferrer">${escape(link.label)} <span>源码依据 ↗</span></a>`).join('')}</div>` : ''}<p>${project.directory ? `以下命令在 <strong>${escape(project.directory)}</strong> 目录执行。` : '克隆独立仓库后按项目 README 准备环境。'}依赖与完整启动方式见项目说明。</p><pre class="code-command"><code>${project.commands.map(escape).join('\n')}</code></pre><div class="hero-actions"><a class="text-link" href="${escape(projectDocs(project))}" target="_blank" rel="noopener noreferrer">项目验证与设计说明 ↗</a><a class="text-link" href="${escape(project.docsUrl || `${projectSource(project)}README.md`)}" target="_blank" rel="noopener noreferrer">运行指南 ↗</a><a class="text-link" href="../../quality/">本站验证记录 ↗</a></div></section>
    <section class="case-section case-boundary" id="boundary"><p class="eyebrow">SCOPE &amp; LIMITATIONS</p><h2>也说明，这个原型的边界。</h2>${list(project.limitations)}</section>
    <a class="next-project" href="../${next.id}/"><div><small>继续探索 / NEXT PROJECT</small><strong>${escape(next.title)}</strong></div><span aria-hidden="true">↗</span></a>
    </article></div></div>` });
}
async function qualityPage() {
  let verification;
  try { verification = JSON.parse(await readFile(path.join(root, 'portfolio/verification.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const summary = verification ? `<p>验证日期：${escape(verification.date)}。环境：${escape(verification.environment)}。</p><div style="overflow:auto"><table class="quality-table"><thead><tr><th>验证项</th><th>结果</th><th>说明</th></tr></thead><tbody>${verification.checks.map(check => `<tr><td>${escape(check.name)}</td><td class="quality-status">${escape(check.status)}</td><td>${escape(check.detail)}</td></tr>`).join('')}</tbody></table></div>` : '<p>验证记录整理中。各项目测试入口与方法见下方说明。</p>';
  const external = JSON.parse(await readFile(path.join(root, 'portfolio/external-verification.json'), 'utf8'));
  const appChecks = `<p>验证日期：${escape(external.date)}。环境：${escape(external.environment)}。</p><p>${escape(external.scope)}</p><div class="audit-grid">${external.projects.map(record => `<article class="audit-card"><h3><a href="../projects/${record.id}/">${escape(record.name)} ↗</a></h3><p><strong>${record.passed} / ${record.tests}</strong> 项自动化测试通过</p><p>${escape(record.checks)}</p><a class="audit-commit" href="${record.sourceUrl}/tree/${record.commit}" target="_blank" rel="noopener noreferrer">审查版本 ${record.commit.slice(0, 8)} ↗</a></article>`).join('')}</div>`;
  return layout({ title: '验证记录与能力边界', description: '查看作品集的可复现测试、运行方式与证据范围。', url: 'quality/', prefix: '../', body: `<div class="container"><nav class="breadcrumb" aria-label="面包屑"><a href="../">首页</a> / 验证记录</nav><section class="case-hero"><p class="eyebrow">EVIDENCE / NOT JUST A DEMO</p><h1>把可验证，落到具体记录。</h1><p class="case-intro">这里记录已执行的检查与适用范围。合成数据上的测试结果用来验证实现，不应被解释为真实业务成绩。</p></section><div class="case-layout"><nav class="case-aside" aria-label="验证页目录"><a href="#apps">全栈应用审查</a><a href="#checks">站内实验回归</a><a href="#reproduce">逐项目复查</a><a href="#scope">运行范围</a></nav><article class="case-main"><section class="case-section" id="apps"><p class="eyebrow">INDEPENDENT APP AUDIT</p><h2>三个全栈应用的实测记录</h2>${appChecks}</section><section class="case-section" id="checks"><h2>18 个站内实验项目的回归</h2>${summary}</section><section class="case-section" id="reproduce"><h2>按项目查看依据</h2><p>源码中的设计说明记录算法、回归场景、实际验证与限制。可按 README 在本地复现。</p><div class="route-links">${projects.map(project => `<a href="${escape(projectDocs(project))}" target="_blank" rel="noopener noreferrer">${escape(project.name)} <span>查看记录 ↗</span></a>`).join('')}</div></section><section class="case-section case-boundary" id="scope"><h2>这些结果覆盖什么</h2>${list(['GitHub Pages 承载个人站、案例、视觉展厅与 18 个静态演示；三个全栈应用链接到各自 Render 后端，免费实例可能冷启动。','三个全栈应用本轮共 73 项本地测试通过；模型增强为可选配置，部分 Agent 为确定性工具编排，支付为 Sandbox 或仿真，具体以各案例说明为准。','样例、模型画像、价格和合成信号用于解释设计，不是用户增长、生产收入或行业性能基准。本轮未执行真实云模型、真实资金支付或硬件测评。','全部项目为公开学习与产品原型；驾驶、工业监测与科研内容仍需要相应的专业验证。'])}</section></article></div></div>` });
}

const excludedDirectories = new Set(['node_modules', 'backend', 'tests', 'test-results', 'playwright-report', '__pycache__', '.venv', 'venv', '.git', '.github']);
const publicExtensions = new Set(['.html','.css','.js','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.woff','.woff2','.ttf','.md','.txt','.csv','.mp4','.webm','.vtt','.srt']);
async function copyPublic(directory, target) {
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || excludedDirectories.has(entry.name)) continue;
    const from = path.join(directory, entry.name), to = path.join(target, entry.name);
    if (entry.isDirectory()) await copyPublic(from, to);
    else if (entry.isFile() && publicExtensions.has(path.extname(entry.name).toLowerCase())) await copyFile(from, to);
  }
}
export async function build() {
  const output = path.join(root, '_site');
  if (path.dirname(output) !== root || path.basename(output) !== '_site') throw new Error('Unexpected output directory');
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await copyPublic(path.join(root, 'assets'), path.join(output, 'assets'));
  for (const project of projects.filter(project => project.directory)) await copyPublic(path.join(root, project.directory), path.join(output, project.directory));
  const home = (await readFile(path.join(root, 'index.html'), 'utf8')).replace('<!-- PROJECT_GRID -->', projects.map(projectCard).join('\n')).replace('<!-- FEATURED_PROJECTS -->', featuredProjects()).replace('<!-- ART_PREVIEW -->', artPreview()).replace('<!-- ART_LIGHTBOX -->', lightbox()).replace('<!-- HERO_ART -->', heroArt());
  await writeFile(path.join(output, 'index.html'), home);
  for (let index = 0; index < projects.length; index++) {
    const folder = path.join(output, 'projects', projects[index].id);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, 'index.html'), casePage(projects[index], index));
  }
  await mkdir(path.join(output, 'quality'), { recursive: true });
  await writeFile(path.join(output, 'quality/index.html'), await qualityPage());
  await mkdir(path.join(output, 'visuals'), { recursive: true });
  await writeFile(path.join(output, 'visuals/index.html'), visualsPage());
  await writeFile(path.join(output, '.nojekyll'), '');
  const urls = ['', 'quality/', 'visuals/', ...projects.map(project => `projects/${project.id}/`)];
  await writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${siteBase}${url}</loc></url>`).join('')}</urlset>`);
  await writeFile(path.join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteBase}sitemap.xml\n`);
  console.log(`Built ${projects.length} case studies, ${projects.filter(project => project.directory).length} local demos, ${projects.filter(project => project.sourceUrl).length} external apps and ${artworks.length} artworks in _site/`);
  return output;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
