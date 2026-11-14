const menu = document.querySelector('.menu-toggle');
if (menu) {
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('mobile-nav-open', open);
  });
  document.querySelectorAll('.desktop-nav a').forEach(link => link.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('mobile-nav-open');
  }));
}
const search = document.querySelector('#project-search');
const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.project-card')];
let activeCategory = new URLSearchParams(location.search).get('category') || 'all';
if (!filters.some(button => button.dataset.filter === activeCategory)) activeCategory = 'all';
function updateProjects() {
  const query = (search?.value || '').trim().toLocaleLowerCase();
  let visible = 0;
  for (const card of cards) {
    const matches = (activeCategory === 'all' || card.dataset.category === activeCategory) && card.textContent.toLocaleLowerCase().includes(query);
    card.hidden = !matches;
    visible += Number(matches);
  }
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === activeCategory));
  const count = document.querySelector('#project-count');
  if (count) count.textContent = `${String(visible).padStart(2, '0')} / ${cards.length} 件作品`;
  const empty = document.querySelector('#empty-state');
  if (empty) empty.hidden = visible !== 0;
}
for (const button of filters) button.addEventListener('click', () => {
  activeCategory = button.dataset.filter;
  const url = new URL(location.href);
  if (activeCategory === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', activeCategory);
  history.replaceState(null, '', url);
  updateProjects();
});
search?.addEventListener('input', updateProjects);
if (cards.length) updateProjects();
document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')];
let motionPreference = 'on';
try { motionPreference = localStorage.getItem('helia-motion') || 'on'; } catch {}
let motionEnabled = motionPreference !== 'off' && !reducedMotion.matches;
let refreshField = () => {};
function updateMotion() {
  motionEnabled = motionPreference !== 'off' && !reducedMotion.matches;
  document.body.classList.toggle('motion-paused', !motionEnabled);
  for (const button of motionButtons) {
    button.textContent = `动效：${motionEnabled ? '开' : '关'}`;
    button.setAttribute('aria-pressed', String(motionEnabled));
    button.disabled = reducedMotion.matches;
    button.title = reducedMotion.matches ? '已跟随系统的减少动态效果设置' : '切换页面动态效果';
  }
  refreshField();
}
for (const button of motionButtons) button.addEventListener('click', () => {
  motionPreference = motionEnabled ? 'off' : 'on';
  try { localStorage.setItem('helia-motion', motionPreference); } catch {}
  updateMotion();
});
reducedMotion.addEventListener('change', updateMotion);
updateMotion();

const revealElements = [...document.querySelectorAll('[data-reveal]')];
if ('IntersectionObserver' in window && revealElements.length) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  for (const element of revealElements) {
    element.classList.add('reveal-ready');
    revealObserver.observe(element);
  }
}

const field = document.querySelector('#signal-field');
const fieldContext = field?.getContext('2d');
if (fieldContext) {
  let fieldWidth = 1, fieldHeight = 1, fieldFrame = 0, fieldLastFrame = 0, fieldTime = 0;
  let fieldVisible = true;
  let pointer = { x: -1000, y: -1000 };
  let particles = [];
  const fieldHost = field.parentElement;
  function drawField() {
    const ctx = fieldContext;
    ctx.clearRect(0, 0, fieldWidth, fieldHeight);
    const radius = Math.min(fieldWidth * 0.43, fieldHeight * 0.6);
    const centerX = fieldWidth * 0.5, centerY = fieldHeight * 0.49;
    for (const particle of particles) {
      const angle = particle.phase + fieldTime * particle.speed;
      const orbit = radius * particle.orbit;
      const drift = Math.sin(angle * 2 + particle.phase) * 14;
      let x = centerX + Math.cos(angle) * (orbit + drift);
      let y = centerY + Math.sin(angle) * orbit * 0.58 + Math.sin(angle * 3) * 16;
      const dx = x - pointer.x, dy = y - pointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 130 && distance > 0) {
        const force = (1 - distance / 130) * 20;
        x += dx / distance * force;
        y += dy / distance * force;
      }
      particle.x = x;
      particle.y = y;
    }
    ctx.lineWidth = 0.7;
    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      for (let j = i + 1; j < Math.min(i + 6, particles.length); j++) {
        const other = particles[j];
        const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
        if (distance < radius * 0.65) {
          ctx.strokeStyle = `rgba(151, 170, 255, ${0.19 * (1 - distance / (radius * 0.65))})`;
          ctx.beginPath();
          ctx.moveTo(particle.x, particle.y);
          ctx.lineTo(other.x, other.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = i % 5 === 0 ? 'rgba(204, 255, 112, .86)' : 'rgba(173, 181, 255, .7)';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, i % 5 === 0 ? 2 : 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function animateField(now) {
    fieldFrame = 0;
    if (!motionEnabled || !fieldVisible || document.hidden) return;
    if (now - fieldLastFrame >= 33) {
      fieldTime += Math.min((now - fieldLastFrame) / 1000, 0.05);
      fieldLastFrame = now;
      drawField();
    }
    fieldFrame = requestAnimationFrame(animateField);
  }
  refreshField = () => {
    if (fieldFrame) cancelAnimationFrame(fieldFrame);
    fieldFrame = 0;
    if (motionEnabled && fieldVisible && !document.hidden) {
      fieldLastFrame = performance.now();
      fieldFrame = requestAnimationFrame(animateField);
    } else if (fieldVisible && !document.hidden) drawField();
  };
  function resizeField(width, height) {
    fieldWidth = Math.max(width, 1);
    fieldHeight = Math.max(height, 1);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    field.width = Math.round(fieldWidth * ratio);
    field.height = Math.round(fieldHeight * ratio);
    fieldContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = window.innerWidth <= 767 ? 35 : 70;
    particles = Array.from({ length: count }, (_, i) => ({
      phase: i * 2.39996, orbit: 0.22 + (i / count) * 0.78,
      speed: (i % 2 ? -1 : 1) * (0.08 + (i % 7) * 0.008), x: 0, y: 0,
    }));
    drawField();
    refreshField();
  }
  const initialFieldBounds = field.getBoundingClientRect();
  resizeField(initialFieldBounds.width, initialFieldBounds.height);
  if ('ResizeObserver' in window) new ResizeObserver(entries => {
    const { width, height } = entries[0].contentRect;
    resizeField(width, height);
  }).observe(field);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    fieldVisible = entries[0].isIntersecting;
    refreshField();
  }).observe(field);
  document.addEventListener('visibilitychange', refreshField);
  fieldHost.addEventListener('pointermove', event => {
    if (!motionEnabled || event.pointerType === 'touch') return;
    const bounds = field.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }, { passive: true });
  fieldHost.addEventListener('pointerleave', () => { pointer = { x: -1000, y: -1000 }; });
}

const artGallery = document.querySelector('[data-art-gallery]');
const artCards = [...(artGallery?.querySelectorAll('.art-card[data-series]') || [])];
const artFilters = [...document.querySelectorAll('[data-art-filter]')];
let artSeries = 'all';
function updateArtGallery() {
  let visible = 0;
  for (const card of artCards) {
    card.hidden = artSeries !== 'all' && card.dataset.series !== artSeries;
    visible += Number(!card.hidden);
  }
  for (const button of artFilters) button.setAttribute('aria-pressed', String(button.dataset.artFilter === artSeries));
  const count = document.querySelector('#art-count');
  if (count) count.textContent = `${String(visible).padStart(2, '0')} / ${artCards.length} 件视觉作品`;
}
for (const button of artFilters) button.addEventListener('click', () => {
  artSeries = button.dataset.artFilter;
  updateArtGallery();
});
if (artCards.length) updateArtGallery();

const lightbox = document.querySelector('#art-lightbox');
const artOpeners = [...(artGallery?.querySelectorAll('[data-art-open]') || [])];
if (lightbox && typeof lightbox.showModal === 'function') {
  const lightboxImage = lightbox.querySelector('#lightbox-image');
  const lightboxTitle = lightbox.querySelector('#lightbox-title');
  const lightboxSeries = lightbox.querySelector('#lightbox-series');
  const lightboxCaption = lightbox.querySelector('#lightbox-caption');
  const previousArt = lightbox.querySelector('[data-lightbox-prev]');
  const nextArt = lightbox.querySelector('[data-lightbox-next]');
  let currentArt = null, returnFocus = null, returnHash = '';
  function visibleArt() { return artOpeners.filter(opener => !opener.closest('.art-card')?.hidden); }
  function openArt(opener, changeHash = true) {
    if (!lightbox.open) {
      returnFocus = opener;
      returnHash = location.hash.startsWith('#art-') ? '' : location.hash;
    }
    currentArt = opener;
    lightboxImage.src = opener.dataset.artFull || opener.dataset.full || opener.href;
    lightboxImage.alt = opener.dataset.artTitle || opener.dataset.title || '';
    lightboxTitle.textContent = opener.dataset.artTitle || opener.dataset.title || '';
    lightboxSeries.textContent = opener.dataset.artSeries || opener.dataset.series || '';
    lightboxCaption.textContent = opener.dataset.artCaption || opener.dataset.caption || '';
    const onlyOne = visibleArt().length < 2;
    if (previousArt) previousArt.disabled = onlyOne;
    if (nextArt) nextArt.disabled = onlyOne;
    if (!lightbox.open) lightbox.showModal();
    document.body.classList.add('lightbox-open');
    if (changeHash && opener.dataset.artId) history.replaceState(null, '', `#art-${encodeURIComponent(opener.dataset.artId)}`);
  }
  function stepArt(direction) {
    const visible = visibleArt();
    if (visible.length > 1) openArt(visible[(visible.indexOf(currentArt) + direction + visible.length) % visible.length]);
  }
  for (const opener of artOpeners) opener.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openArt(opener);
  });
  lightbox.querySelector('[data-lightbox-close]')?.addEventListener('click', () => lightbox.close());
  previousArt?.addEventListener('click', () => stepArt(-1));
  nextArt?.addEventListener('click', () => stepArt(1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepArt(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  lightbox.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    if (location.hash.startsWith('#art-')) {
      const url = new URL(location.href);
      url.hash = returnHash;
      history.replaceState(null, '', url);
    }
    returnFocus?.focus({ preventScroll: true });
  });
  function openArtFromHash() {
    if (!location.hash.startsWith('#art-')) {
      if (lightbox.open) lightbox.close();
      return;
    }
    let id;
    try { id = decodeURIComponent(location.hash.slice(5)); } catch { return; }
    const opener = artOpeners.find(item => item.dataset.artId === id);
    if (opener) {
      if (opener.closest('.art-card')?.hidden) {
        artSeries = 'all';
        updateArtGallery();
      }
      openArt(opener, false);
    }
  }
  window.addEventListener('hashchange', openArtFromHash);
  openArtFromHash();
}
