// Shared UI pieces: loading / empty / error states, badges, search bar.
import { esc } from '../utils/dom.js';
import { todayInput } from '../utils/format.js';
import { icon } from './icons.js';

export const loading = (label = 'Loading…') =>
  `<div class="state"><div class="spinner"></div><p class="muted">${esc(label)}</p></div>`;
export const emptyState = (title, message, actionHtml = '') =>
  `<div class="state"><h3>${esc(title)}</h3><p class="muted">${esc(message)}</p>${actionHtml}</div>`;
export const errorState = (err) =>
  `<div class="state state-error"><h3>Something went wrong</h3><p class="muted">${esc(err.message || err)}</p>
   <button class="btn btn-primary" onclick="location.reload()">Try again</button></div>`;

export function statusBadge(status) {
  const kind = { confirmed: 'ok', 'checked-in': 'ok', pending: 'warn', cancelled: 'bad', completed: 'info' }[status] || 'info';
  return `<span class="badge badge-${kind}">${esc(status)}</span>`;
}
export function ratingBadge(hotel) {
  if (!hotel.reviewCount) return '<span class="muted small">No reviews yet</span>';
  return `<span class="rating-badge">${hotel.rating.toFixed(1)}</span>
    <span class="small muted">${hotel.reviewCount} review${hotel.reviewCount === 1 ? '' : 's'}</span>`;
}
export function starRow(star) {
  return `<span class="stars" title="${star}-star hotel">${'★'.repeat(star)}${'☆'.repeat(5 - star)}</span>`;
}

// Hero / search-bar form. `values` pre-fills from the current search.
export function searchBar(destinations, values = {}) {
  const today = todayInput();
  const inDefault = values.checkIn || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const outDefault = values.checkOut || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const options = ['<option value="">Anywhere in Bangladesh</option>']
    .concat(destinations.map((d) =>
      `<option value="${esc(d.id)}" ${values.destination === d.id ? 'selected' : ''}>${esc(d.name)}</option>`))
    .join('');
  return `<form id="search-form" class="search-bar">
    <div class="field grow"><label>${icon('pin', 15)} Destination</label>
      <select name="destination">${options}</select></div>
    <div class="field"><label>${icon('calendar', 15)} Check-in</label>
      <input type="date" name="checkIn" min="${today}" value="${esc(inDefault)}" required /></div>
    <div class="field"><label>${icon('calendar', 15)} Check-out</label>
      <input type="date" name="checkOut" min="${today}" value="${esc(outDefault)}" required /></div>
    <div class="field"><label>${icon('users', 15)} Guests</label>
      <input type="number" name="guests" min="1" max="12" value="${esc(values.guests || 2)}" required /></div>
    <button class="btn btn-primary btn-lg" type="submit">${icon('search', 17)} Search hotels</button>
  </form>`;
}
export function wireSearchBar(root, navigate) {
  const form = root.querySelector('#search-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.checkOut <= data.checkIn) {
      form.querySelector('[name=checkOut]').setCustomValidity('Check-out must be after check-in');
      form.reportValidity();
      return;
    }
    navigate(data);
  });
}
