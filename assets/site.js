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
