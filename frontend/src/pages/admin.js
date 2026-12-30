// Admin console shell + dashboard. Management sections live in adminManage.js.
import { api } from '../services/api.js';
import { state, isAdmin } from '../services/state.js';
import { esc } from '../utils/dom.js';
import { taka, prettyDate } from '../utils/format.js';
import { icon } from '../components/icons.js';
import { loading, emptyState, errorState, statusBadge } from '../components/ui.js';
import { revenueChart } from '../components/charts.js';
import { hotelsSection, bookingsSection, couponsSection } from './adminManage.js';

const SECTIONS = [
  ['dashboard', 'Dashboard', 'chart'],
  ['hotels', 'Hotels & rooms', 'building'],
  ['bookings', 'Bookings', 'ticket'],
  ['coupons', 'Coupons', 'tag'],
];

export async function adminPage(page, section) {
  if (!state.user) {
    page.innerHTML = `<div class="container page">${emptyState('Admin login required',
      'Login with the demo admin account to open the console.',
      '<a class="btn btn-primary" href="#/login">Login</a>')}</div>`;
    return;
  }
  if (!isAdmin()) {
    page.innerHTML = `<div class="container page">${emptyState('Admins only',
      'Your account does not have admin access. Try the demo admin login.',
      '<a class="btn btn-primary" href="#/">Go home</a>')}</div>`;
    return;
  }
  page.innerHTML = `<div class="container page">
    <h1>Admin console</h1>
    <div class="console">
      <aside class="console-sidebar"><h3>ThakunBD</h3>
        <nav class="console-nav">${SECTIONS.map(([key, label, ic]) =>
          `<a href="#/admin/${key}" class="${section === key ? 'active' : ''}">${icon(ic, 17)} ${label}</a>`).join('')}
        </nav>
        <p class="muted small" style="margin-top:1rem">Demo data resets on server restart.</p>
      </aside>
      <section id="admin-section">${loading('Loading…')}</section>
    </div>
  </div>`;
  const box = page.querySelector('#admin-section');
  try {
    if (section === 'hotels') return hotelsSection(box);
    if (section === 'bookings') return bookingsSection(box);
    if (section === 'coupons') return couponsSection(box);
    return dashboardSection(box);
  } catch (err) {
    box.innerHTML = errorState(err);
  }
}

async function dashboardSection(box) {
  const stats = await api.get('/api/admin/stats');
  const t = stats.totals;
  const cards = [
    ['Revenue (demo)', taka(t.revenue)],
    ['Bookings', t.bookings],
    ['Hotels', `${t.activeHotels}/${t.hotels} active`],
    ['Room types', t.rooms],
    ['Occupancy (next 7 nights)', `${t.occupancyRate}%`],
    ['Avg rating', t.avgRating ? `${t.avgRating} ★` : '—'],
    ['Users', t.users],
    ['Reviews', t.reviews],
  ];
  box.innerHTML = `
    <div class="grid grid-2" style="margin-bottom:1.2rem">
      ${cards.map(([label, value]) => `<div class="stat-card"><div class="label">${esc(label)}</div>
        <div class="value">${esc(String(value))}</div></div>`).join('')}
    </div>
    <div class="card" style="margin-bottom:1.2rem"><h3>Revenue — last 7 days</h3>
      ${revenueChart(stats.revenue7Days)}</div>
    <div class="grid grid-2">
      <div class="card"><h3>Popular destinations</h3>
        ${stats.popularDestinations.length ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>Destination</th><th>Bookings</th><th>Revenue</th></tr></thead>
          <tbody>${stats.popularDestinations.map((d) => `<tr><td>${esc(d.destination)}</td>
            <td>${d.bookings}</td><td>${taka(d.revenue)}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="muted">No bookings yet.</p>'}
        <h3 style="margin-top:1.2rem">Booking statuses</h3>
        <div class="chip-row">${Object.entries(stats.statusCounts).map(([s, n]) =>
          `<span class="chip">${esc(s)}: ${n}</span>`).join('')}</div>
      </div>
      <div class="card"><h3>Recent bookings</h3>
        ${stats.recentBookings.map((b) => `<div class="summary-row">
          <span><strong>${esc(b.code)}</strong> · ${esc(b.hotelName)}<br />
            <span class="muted small">${esc(b.guestName)} · ${prettyDate(b.checkIn)}</span></span>
          <span class="right">${statusBadge(b.status)}<br /><strong>${taka(b.total)}</strong></span>
        </div>`).join('') || '<p class="muted">No bookings yet.</p>'}
      </div>
    </div>`;
}
