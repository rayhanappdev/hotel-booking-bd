// Home: hero search, popular destinations, featured hotels, offers, reviews.
import { api, queryString } from '../services/api.js';
import { esc } from '../utils/dom.js';
import { taka, stars } from '../utils/format.js';
import { icon } from '../components/icons.js';
import { loading, errorState, searchBar, wireSearchBar } from '../components/ui.js';
import { hotelCard } from '../components/hotelCard.js';

export async function homePage(page) {
  page.innerHTML = `<div class="container page">${loading('Finding stays across Bangladesh…')}</div>`;
  try {
    const [destRes, hotelRes, couponRes, reviewRes] = await Promise.all([
      api.get('/api/destinations'),
      api.get('/api/hotels/search?limit=50'),
      api.get('/api/coupons'),
      api.get('/api/reviews'),
    ]);
    const destinations = destRes.destinations;
    const featured = hotelRes.hotels.filter((h) => h.featured).slice(0, 6);
    page.innerHTML = `
    <section class="hero"><div class="container">
      <h1>Stay anywhere in Bangladesh</h1>
      <p>Beach resorts in Cox's Bazar, tea-garden stays in Sylhet, city hotels in Dhaka — compare rooms, check real availability and book in minutes. Demo data, prices in BDT.</p>
      <div class="hero-stats">
        <div><strong>${destinations.length}</strong><span>Destinations</span></div>
        <div><strong>${hotelRes.hotels.length}+</strong><span>Hotels</span></div>
        <div><strong>৳2,400</strong><span>Stays from / night</span></div>
        <div><strong>90%</strong><span>Refund 7+ days ahead*</span></div>
      </div>
    </div></section>
    <div class="container">
      <div class="search-card">${searchBar(destinations)}</div>

      <section class="section">
        <div class="section-head"><div><h2>Popular destinations</h2><p class="muted">From coral islands to tea gardens</p></div></div>
        <div class="dest-grid">${destinations.map((d) => `
          <a class="dest-card" href="#/search?destination=${esc(d.id)}">
            <img src="${esc(d.image)}" alt="${esc(d.name)} (demo photo)" loading="lazy" />
            <div class="dest-info"><strong>${esc(d.name)}</strong>
              <span class="small">${d.hotelCount} hotel${d.hotelCount === 1 ? '' : 's'} · ${esc(d.division)}</span></div>
          </a>`).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Featured hotels</h2><p class="muted">Hand-picked demo stays guests love</p></div>
          <a class="btn btn-ghost" href="#/search">See all hotels</a></div>
        <div class="hotel-grid">${featured.map((h) => hotelCard(h)).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Offers for you</h2><p class="muted">Apply a coupon at checkout</p></div></div>
        <div class="grid grid-2">${couponRes.coupons.map((c) => `
          <div class="offer-card"><span class="code">${esc(c.code)}</span>
            <p style="margin:.6rem 0 0">${esc(c.description)} · min spend ${taka(c.minSpend)}</p></div>`).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Why book with ThakunBD</h2></div></div>
        <div class="grid grid-2">
          ${[['shield', 'Transparent pricing', 'Nightly rate, 10% VAT and 5% service charge shown before you pay — no surprises.'],
             ['calendar', 'Flexible cancellation', 'Refundable rooms return up to 90% when you cancel 7+ days before check-in.'],
             ['ticket', 'Instant voucher', 'Get a booking code immediately and look it up anytime with your phone number.'],
             ['heart', 'Wishlist your trips', 'Save dream stays in Saint Martin or Rangamati and book when the season is right.']]
            .map(([ic, title, text]) => `<div class="card feature-card"><div class="icon-wrap">${icon(ic, 24)}</div>
              <h3>${title}</h3><p class="muted">${text}</p></div>`).join('')}
        </div>
      </section>

      <section class="section" style="padding-bottom:2.5rem">
        <div class="section-head"><div><h2>Guest reviews</h2><p class="muted">Real words from demo guests</p></div></div>
        <div class="grid grid-2">${reviewRes.reviews.slice(0, 4).map((r) => `
          <div class="card review-card"><div class="stars">${stars(r.rating)}</div>
            <h3 style="margin:.3rem 0">${esc(r.title)}</h3><p>${esc(r.comment)}</p>
            <p class="small muted">— ${esc(r.userName)} · ${esc(r.hotelName)} · ${esc(r.stayType)}</p></div>`).join('')}</div>
        <p class="muted small">*Refund policy applies to refundable rooms. All listings and payments on this demo are simulated.</p>
      </section>
    </div>`;
    wireSearchBar(page, (data) => { location.hash = `#/search${queryString(data)}`; });
  } catch (err) {
    page.innerHTML = `<div class="container page">${errorState(err)}</div>`;
  }
}
