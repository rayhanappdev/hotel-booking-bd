// Hotel card used on home, search and wishlist.
import { esc } from '../utils/dom.js';
import { taka } from '../utils/format.js';
import { icon } from './icons.js';
import { ratingBadge, starRow } from './ui.js';

export function hotelCard(hotel, params = {}) {
  const q = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)).toString();
  const href = `#/hotel/${hotel.id}${q ? `?${q}` : ''}`;
  const price = hotel.priceForGuests ?? hotel.minPricePerNight;
  return `<article class="hotel-card">
    <a href="${href}"><img class="cover" src="${esc(hotel.images[0])}" alt="${esc(hotel.name)} (demo photo)" loading="lazy" /></a>
    <div class="body">
      <div class="row gap wrap">${starRow(hotel.star)} ${hotel.featured ? '<span class="chip">Featured</span>' : ''}
        ${hotel.available === false ? '<span class="badge badge-bad">Sold out for dates</span>' : ''}</div>
      <h3 style="margin:0"><a href="${href}">${esc(hotel.name)}</a></h3>
      <p class="muted small" style="margin:0">${icon('pin', 14)} ${esc(hotel.area)}, ${esc(hotel.destinationName)}</p>
      <div class="row gap">${ratingBadge(hotel)}</div>
      <div class="chip-row">${hotel.amenities.slice(0, 4).map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</div>
      <div class="row gap" style="margin-top:auto;justify-content:space-between">
        <span><span class="price">${price ? taka(price) : '—'}</span> <span class="muted small">/ night</span></span>
        <a class="btn btn-primary btn-sm" href="${href}">View rooms</a>
      </div>
    </div>
  </article>`;
}
