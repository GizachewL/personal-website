(()=>{
const $ = id => document.getElementById(id);
// Storage can be blocked (private mode, sandboxed frames), so never let it break the page.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

// ===== Theme =====
const root = document.documentElement;
function labelTheme() {
  const dark = root.classList.contains('dark');
  $('themeToggle').textContent = dark ? '☀️' : '🌙';
  $('themeToggle').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
$('themeToggle').addEventListener('click', () => {
  root.classList.toggle('dark');
  store.set('theme', root.classList.contains('dark') ? 'dark' : 'light');
  labelTheme();
});
labelTheme();

// ===== Menu =====
const menu = $('menu'), menuToggle = $('menuToggle'), menuSearch = $('menuSearch');
function filterMenu() {
  const q = menuSearch.value.trim().toLowerCase();
  menu.querySelectorAll('.group').forEach(group => {
    let any = false;
    group.querySelectorAll('a').forEach(a => {
      a.hidden = !a.textContent.toLowerCase().includes(q);
      any = any || !a.hidden;
    });
    group.hidden = !any;
  });
}
menuToggle.addEventListener('click', () => {
  menuSearch.value = '';
  filterMenu();
  menu.showModal();
  menuToggle.setAttribute('aria-expanded', 'true');
});
menuSearch.addEventListener('input', filterMenu);
$('menuClose').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => menuToggle.setAttribute('aria-expanded', 'false'));
menu.addEventListener('click', e => {
  const r = menu.getBoundingClientRect();
  if (e.target.closest('a') || (e.target === menu && e.clientX > r.right)) menu.close();
});

})();
