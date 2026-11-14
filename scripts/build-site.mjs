import { readFile, writeFile, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const categories = { product: 'AI 产品与工作流', engineering: 'AI 工程与评测', systems: '智能系统与仿真' };
export const sourceBase = 'https://github.com/Helia-zhong/Personal-AI-Replication-Manual/tree/main/';
export const siteBase = 'https://helia-zhong.github.io/Personal-AI-Replication-Manual/';
export const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[character]));
export const projects = JSON.parse(await readFile(path.join(root, 'portfolio/projects.json'), 'utf8'));

function header(prefix) {
  return `<noscript><style>@media(max-width:720px){.menu-toggle{display:none}.desktop-nav{display:flex;position:static;flex-direction:row;flex-wrap:wrap;padding:0;border:0;gap:10px}.header-inner{height:auto;min-height:68px;flex-wrap:wrap;padding-block:14px}.nav-github{border:0;padding:0}}</style></noscript><a class="skip-link" href="#main">跳到正文</a><header class="site-header"><div class="container header-inner"><a href="${prefix}" class="wordmark" aria-label="Helia 作品集首页"><span class="brand-symbol" aria-hidden="true">H</span>Helia<small>AI PRODUCT<br>&amp; ENGINEERING</small></a><button class="menu-toggle" aria-controls="main-nav" aria-expanded="false">菜单 ＋</button><nav class="desktop-nav" id="main-nav" aria-label="主导航"><a href="${prefix}#works">作品</a><a href="${prefix}#approach">探索路线</a><a href="${prefix}#about">关于</a><a class="nav-github" href="https://github.com/Helia-zhong" target="_blank" rel="noopener noreferrer">GitHub ↗</a></nav></div></header>`;
}
function footer(prefix) {
  return `<footer class="site-footer"><div class="container footer-inner"><span>© 2026 HELIA · BUILT TO BE EXPLORED.</span><div class="footer-links"><a href="${prefix}quality/">验证与边界</a><a href="${sourceBase}" target="_blank" rel="noopener noreferrer">Source ↗</a><a href="${prefix}#works">全部作品 ↑</a></div></div></footer>`;
}
function layout({ title, description, url, prefix, body }) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} — Helia</title><meta name="description" content="${escape(description)}"><meta name="theme-color" content="#f5f4f0"><meta property="og:title" content="${escape(title)} — Helia"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="article"><link rel="canonical" href="${siteBase}${url}"><link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}assets/site.css"><script src="${prefix}assets/site.js" defer></script></head><body>${header(prefix)}<main id="main">${body}</main>${footer(prefix)}</body></html>`;
}
function list(items, ordered = false) {
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map(item => `<li>${escape(item)}</li>`).join('')}</${tag}>`;
}
export function projectCard(project, index) {
  return `<article class="project-card" data-category="${project.category}"><div class="project-top"><span class="project-number">${String(index + 1).padStart(2, '0')} /</span><span class="category-tag">${categories[project.category]}</span></div><h3><a href="projects/${project.id}/">${escape(project.title)}</a></h3><p class="project-description">${escape(project.description)}</p><div class="project-tags">${project.tags.map(tag => `<span>${escape(tag)}</span>`).join('')}</div><div class="project-actions"><a href="projects/${project.id}/">查看案例 ↗</a><a href="${sourceBase}${project.directory}/" target="_blank" rel="noopener noreferrer">源码</a><a class="demo-link" href="${project.demo}" target="_blank" rel="noopener noreferrer" aria-label="体验 ${escape(project.name)}，在新标签页打开">在线体验 ↗</a></div></article>`;
}
function casePage(project, index) {
  const next = projects[(index + 1) % projects.length];
  const prefix = '../../';
  return layout({ title: project.title, description: project.description, url: `projects/${project.id}/`, prefix, body: `
    <div class="container"><nav class="breadcrumb" aria-label="面包屑"><a href="../../#works">全部作品</a> / ${escape(categories[project.category])} / ${escape(project.name)}</nav>
    <section class="case-hero"><p class="eyebrow">CASE ${String(index + 1).padStart(2, '0')} / ${escape(project.name)}</p><h1>${escape(project.title)}</h1><p class="case-tagline">${escape(project.tagline)}</p><p class="case-intro">${escape(project.description)}</p><div class="case-meta"><span>方向 <strong>${categories[project.category]}</strong></span><span>形态 <strong>独立交互原型</strong></span><span>技术 <strong>${project.tags.map(escape).join(' / ')}</strong></span></div><div class="hero-actions"><a class="button primary" href="${prefix}${project.demo}" target="_blank" rel="noopener noreferrer">在线体验 ↗</a><a class="button" href="${sourceBase}${project.directory}/" target="_blank" rel="noopener noreferrer">查看源码 ↗</a></div></section>
    <div class="case-layout"><nav class="case-aside" aria-label="案例目录"><a href="#problem">01 / 问题与目标</a><a href="#decisions">02 / 关键设计</a><a href="#experience">03 / 亲手体验</a><a href="#evidence">04 / 验证依据</a><a href="#boundary">05 / 适用边界</a></nav><article class="case-main">
    <section class="case-section" id="problem"><p class="eyebrow">THE PROBLEM</p><h2>先明确，要解决什么。</h2><p>${escape(project.problem)}</p><div class="case-flow" aria-label="处理流程">${project.flow.map((step, i) => `${i ? '<b aria-hidden="true">→</b>' : ''}<span>${escape(step)}</span>`).join('')}</div></section>
    <section class="case-section" id="decisions"><p class="eyebrow">DESIGN DECISIONS</p><h2>让实现经得起追问。</h2><div class="decision-list">${project.decisions.map(decision => `<div class="decision"><strong>${escape(decision.title)}</strong><p>${escape(decision.body)}</p></div>`).join('')}</div></section>
    <section class="case-section" id="experience"><p class="eyebrow">TRY IT YOURSELF</p><h2>用三步，检查这个想法。</h2>${list(project.walkthrough, true)}<a class="text-link" href="${prefix}${project.demo}" target="_blank" rel="noopener noreferrer">打开交互演示 ↗</a></section>
    <section class="case-section" id="evidence"><p class="eyebrow">REPRODUCIBLE EVIDENCE</p><h2>结果，应该可以复查。</h2>${list(project.evidence)}<p>以下命令在 <strong>${escape(project.directory)}</strong> 目录执行。Python 依赖与完整启动方式见项目 README。</p><pre class="code-command"><code>${project.commands.map(escape).join('\n')}</code></pre><div class="hero-actions"><a class="text-link" href="${sourceBase}${project.directory}/docs/portfolio.md" target="_blank" rel="noopener noreferrer">项目验证与设计说明 ↗</a><a class="text-link" href="${sourceBase}${project.directory}/README.md" target="_blank" rel="noopener noreferrer">运行指南 ↗</a><a class="text-link" href="../../quality/">本站验证记录 ↗</a></div></section>
    <section class="case-section case-boundary" id="boundary"><p class="eyebrow">SCOPE &amp; LIMITATIONS</p><h2>也说明，这个原型的边界。</h2>${list(project.limitations)}</section>
    <a class="next-project" href="../${next.id}/"><div><small>继续探索 / NEXT PROJECT</small><strong>${escape(next.title)}</strong></div><span aria-hidden="true">↗</span></a>
    </article></div></div>` });
}
async function qualityPage() {
  let verification;
  try { verification = JSON.parse(await readFile(path.join(root, 'portfolio/verification.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const summary = verification ? `<p>验证日期：${escape(verification.date)}。环境：${escape(verification.environment)}。</p><div style="overflow:auto"><table class="quality-table"><thead><tr><th>验证项</th><th>结果</th><th>说明</th></tr></thead><tbody>${verification.checks.map(check => `<tr><td>${escape(check.name)}</td><td class="quality-status">${escape(check.status)}</td><td>${escape(check.detail)}</td></tr>`).join('')}</tbody></table></div>` : '<p>验证记录整理中。各项目测试入口与方法见下方说明。</p>';
  return layout({ title: '验证记录与能力边界', description: '查看作品集的可复现测试、运行方式与证据范围。', url: 'quality/', prefix: '../', body: `<div class="container"><nav class="breadcrumb" aria-label="面包屑"><a href="../">首页</a> / 验证记录</nav><section class="case-hero"><p class="eyebrow">EVIDENCE / NOT JUST A DEMO</p><h1>把可验证，落到具体记录。</h1><p class="case-intro">这里记录已执行的检查与适用范围。合成数据上的测试结果用来验证实现，不应被解释为真实业务成绩。</p></section><div class="case-layout"><nav class="case-aside" aria-label="验证页目录"><a href="#checks">本次验证</a><a href="#reproduce">逐项目复查</a><a href="#scope">运行范围</a></nav><article class="case-main"><section class="case-section" id="checks"><h2>本次执行的检查</h2>${summary}</section><section class="case-section" id="reproduce"><h2>按项目查看依据</h2><p>源码中的设计说明记录算法、回归场景、实际验证与限制。可按 README 在本地复现。</p>${list(projects.map(project => project.title))}<div class="route-links">${projects.map(project => `<a href="${sourceBase}${project.directory}/docs/portfolio.md" target="_blank" rel="noopener noreferrer">${escape(project.name)} <span>查看记录 ↗</span></a>`).join('')}</div></section><section class="case-section case-boundary" id="scope"><h2>这些结果覆盖什么</h2>${list(['GitHub Pages 运行静态页面与浏览器计算；Python 服务、SQLite 与本地 Ollama 需要自行在本机启动。','样例、模型画像、价格和合成信号用于解释设计，不是用户增长、生产收入或行业性能基准。','未执行真实云模型或硬件测评；浏览器耗时受到设备、输入和运行环境影响。','全部项目为公开学习与产品原型，不提供驾驶控制、工业设备或内容真实性的生产保证。'])}</section></article></div></div>` });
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
  for (const project of projects) await copyPublic(path.join(root, project.directory), path.join(output, project.directory));
  const home = (await readFile(path.join(root, 'index.html'), 'utf8')).replace('<!-- PROJECT_GRID -->', projects.map(projectCard).join('\n'));
  await writeFile(path.join(output, 'index.html'), home);
  for (let index = 0; index < projects.length; index++) {
    const folder = path.join(output, 'projects', projects[index].id);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, 'index.html'), casePage(projects[index], index));
  }
  await mkdir(path.join(output, 'quality'), { recursive: true });
  await writeFile(path.join(output, 'quality/index.html'), await qualityPage());
  await writeFile(path.join(output, '.nojekyll'), '');
  const urls = ['', 'quality/', ...projects.map(project => `projects/${project.id}/`)];
  await writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${siteBase}${url}</loc></url>`).join('')}</urlset>`);
  await writeFile(path.join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteBase}sitemap.xml\n`);
  console.log(`Built ${projects.length} case studies and ${projects.length} demos in _site/`);
  return output;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
