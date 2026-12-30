// ThakunBD SPA shell: header/footer + hash router.
import { state, saveState, clearSession, toggleTheme, isAdmin } from './services/state.js';
import { api } from './services/api.js';
import { esc, toast } from './utils/dom.js';
import { icon } from './components/icons.js';
import { homePage } from './pages/home.js';
import { searchPage } from './pages/search.js';
import { hotelPage } from './pages/hotel.js';
import { bookingsPage } from './pages/bookings.js';
import { wishlistPage } from './pages/wishlist.js';
import { authPage } from './pages/auth.js';
import { adminPage } from './pages/admin.js';

const app = document.getElementById('app');
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), params: Object.fromEntries(new URLSearchParams(query)) };
}
function shell(active) {
  const user = state.user;
  return `<header class="site-header"><div class="header-inner">
    <a class="logo" href="#/"><span class="logo-mark">${icon('bed', 22)}</span>Thakun<em>BD</em></a>
    <nav class="main-nav">
      <a href="#/" class="${active === 'home' ? 'active' : ''}">Home</a>
      <a href="#/search" class="${active === 'search' ? 'active' : ''}">Hotels</a>
      <a href="#/bookings" class="${active === 'bookings' ? 'active' : ''}">My bookings</a>
      <a href="#/wishlist" class="${active === 'wishlist' ? 'active' : ''}">Wishlist</a>
      ${isAdmin() ? `<a href="#/admin" class="${active === 'admin' ? 'active' : ''}">Admin</a>` : ''}
      <button class="icon-btn" id="theme-btn" title="Toggle theme">${icon(state.theme === 'dark' ? 'sun' : 'moon', 18)}</button>
      ${user
        ? `<span class="user-chip"><span class="avatar">${esc(user.name[0] || 'T')}</span><span>${esc(user.name.split(' ')[0])}</span></span>
           <button class="btn btn-ghost btn-sm" id="logout-btn">Logout</button>`
        : `<a href="#/login" class="${active === 'login' ? 'active' : ''}">Login</a>
           <a class="btn btn-primary btn-sm" href="#/register">Register</a>`}
    </nav></div></header>
    <main id="page"></main>
    <footer class="site-footer"><div class="container footer-grid">
      <div><a class="logo" href="#/"><span class="logo-mark">${icon('bed', 22)}</span>Thakun<em>BD</em></a>
        <p class="muted">Hotel booking for Bangladesh. Demo project — hotel listings, prices, photos and payments are simulated.</p></div>
      <div><strong>Stay</strong><a href="#/search">Search hotels</a><a href="#/bookings">My bookings</a><a href="#/wishlist">Wishlist</a></div>
      <div><strong>Popular</strong><a href="#/search?destination=coxs-bazar">Cox's Bazar</a><a href="#/search?destination=dhaka">Dhaka</a><a href="#/search?destination=saint-martin">Saint Martin</a></div>
      <div><strong>Support</strong><a href="#/login">Account</a><a href="#/admin">Admin console</a><span class="muted small">Hotline 16000 (demo)</span></div>
    </div><div class="container muted small" style="margin-top:1.4rem">Built by Md Rabbi Rayhan · MIT License</div></footer>`;
}
async function render() {
  const { parts, params } = parseHash();
  const [head, arg] = parts;
  const active = head === undefined ? 'home' : head === 'hotel' ? 'search' : head;
  app.innerHTML = shell(active);
  document.getElementById('theme-btn').addEventListener('click', () => { toggleTheme(); render(); });
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    try { await api.post('/api/auth/logout'); } catch { /* session already gone */ }
    clearSession(); toast('Logged out'); location.hash = '#/'; render();
  });
  const page = document.getElementById('page');
  window.scrollTo(0, 0);
  if (!head) return homePage(page);
  if (head === 'search') return searchPage(page, params);
  if (head === 'hotel' && arg) return hotelPage(page, arg, params);
  if (head === 'bookings') return bookingsPage(page);
  if (head === 'wishlist') return wishlistPage(page);
  if (head === 'login') return authPage(page, 'login');
  if (head === 'register') return authPage(page, 'register');
  if (head === 'admin') return adminPage(page, arg || 'dashboard');
  page.innerHTML = `<div class="container page"><div class="state"><h3>Page not found</h3>
    <p class="muted">The page you asked for does not exist.</p><a class="btn btn-primary" href="#/">Go home</a></div></div>`;
}
saveState();
window.addEventListener('hashchange', render);
render();
