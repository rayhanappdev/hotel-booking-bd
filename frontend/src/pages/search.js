// Search results with filters and sorting (state lives in the hash query).
import { api, queryString } from '../services/api.js';
import { esc } from '../utils/dom.js';
import { prettyDate } from '../utils/format.js';
import { loading, emptyState, errorState, searchBar, wireSearchBar } from '../components/ui.js';
import { hotelCard } from '../components/hotelCard.js';

const AMENITY_FILTERS = ['Free Wi-Fi', 'Breakfast', 'Swimming Pool', 'Beach Access', 'Family Rooms', 'Parking'];

export async function searchPage(page, params) {
  page.innerHTML = `<div class="container page">${loading('Searching hotels…')}</div>`;
  try {
    const destRes = await api.get('/api/destinations');
    const query = { limit: 50, ...params };
    const res = await api.get(`/api/hotels/search${queryString(query)}`);
    const selectedAmenities = String(params.amenities || '').split(',').filter(Boolean);
    const destName = (destRes.destinations.find((d) => d.id === params.destination) || {}).name;
    page.innerHTML = `<div class="container page">
      <h1>${destName ? `Hotels in ${esc(destName)}` : 'Hotels across Bangladesh'}</h1>
      <p class="muted">${res.hotels.length} propert${res.hotels.length === 1 ? 'y' : 'ies'}
        ${res.stay ? `· ${prettyDate(res.stay.checkIn)} → ${prettyDate(res.stay.checkOut)} (${res.stay.nights} night${res.stay.nights === 1 ? '' : 's'})` : ''}
        · ${res.guests} guest${res.guests === 1 ? '' : 's'}</p>
      <div class="card" style="margin-bottom:1.2rem">${searchBar(destRes.destinations, params)}</div>
      <form id="filters" class="filters card">
        <div class="field"><label>Keyword</label><input name="q" value="${esc(params.q || '')}" placeholder="Hotel or area" /></div>
        <div class="field"><label>Min star</label>
          <select name="minStar">${[0, 3, 4, 5].map((s) =>
            `<option value="${s}" ${Number(params.minStar || 0) === s ? 'selected' : ''}>${s ? `${s}★ & up` : 'Any'}</option>`).join('')}</select></div>
        <div class="field"><label>Max price / night (৳)</label>
          <input type="number" name="maxPrice" min="0" step="100" value="${esc(params.maxPrice || '')}" placeholder="Any" /></div>
        <div class="field"><label>Sort by</label>
          <select name="sort">${[['recommended', 'Recommended'], ['price-asc', 'Price: low to high'],
            ['price-desc', 'Price: high to low'], ['rating', 'Guest rating'], ['stars', 'Star rating']]
            .map(([v, label]) => `<option value="${v}" ${(params.sort || 'recommended') === v ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
        <div class="field"><label>Amenities</label>
          <div class="operator-checks">${AMENITY_FILTERS.map((a) =>
            `<label><input type="checkbox" name="amenity" value="${esc(a)}" ${selectedAmenities.includes(a) ? 'checked' : ''} /> ${esc(a)}</label>`).join('')}</div></div>
        <button class="btn btn-primary" type="submit">Apply filters</button>
        <a class="btn btn-ghost" href="#/search">Reset</a>
      </form>
      ${res.hotels.length
        ? `<div class="hotel-grid">${res.hotels.map((h) => hotelCard(h, {
            checkIn: params.checkIn, checkOut: params.checkOut, guests: params.guests })).join('')}</div>`
        : emptyState('No hotels match', 'Try widening your price range, removing amenities, or picking different dates.',
            '<a class="btn btn-primary" href="#/search">Clear filters</a>')}
    </div>`;
    wireSearchBar(page, (data) => { location.hash = `#/search${queryString({ ...params, ...data })}`; });
    page.querySelector('#filters').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const data = Object.fromEntries(new FormData(form).entries());
      const amenities = [...form.querySelectorAll('[name=amenity]:checked')].map((i) => i.value);
      location.hash = `#/search${queryString({ ...params, ...data, amenities: amenities.join(',') })}`;
    });
  } catch (err) {
    page.innerHTML = `<div class="container page">${errorState(err)}</div>`;
  }
}
