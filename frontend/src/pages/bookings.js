// My bookings + voucher lookup by code/phone + printable voucher + cancel.
import { api, queryString } from '../services/api.js';
import { state } from '../services/state.js';
import { esc, toast, formData, openModal, confirmDialog } from '../utils/dom.js';
import { taka, prettyDate } from '../utils/format.js';
import { icon } from '../components/icons.js';
import { loading, emptyState, errorState, statusBadge } from '../components/ui.js';

export function voucherHtml(b) {
  return `<div class="voucher" id="print-voucher">
    <div class="row gap wrap" style="justify-content:space-between">
      <div><strong>ThakunBD</strong> <span class="muted small">hotel voucher (demo)</span>
        <div class="voucher-code">${esc(b.code)}</div></div>
      ${statusBadge(b.status)}
    </div>
    <hr />
    <dl class="kv">
      <dt>Hotel</dt><dd><strong>${esc(b.hotelName)}</strong> · ${esc(b.destinationName || '')}</dd>
      <dt>Room</dt><dd>${esc(b.roomName)} × ${b.roomsCount}</dd>
      <dt>Guest</dt><dd>${esc(b.guestName)} · ${esc(b.guestPhone)}</dd>
      <dt>Check-in</dt><dd>${prettyDate(b.checkIn)} (from 2:00 PM)</dd>
      <dt>Check-out</dt><dd>${prettyDate(b.checkOut)} (by 12:00 PM)</dd>
      <dt>Stay</dt><dd>${b.nights} night(s) · ${b.guests} guest(s)</dd>
      <dt>Payment</dt><dd>${esc(b.paymentMethod)} (demo)</dd>
      ${b.couponCode ? `<dt>Coupon</dt><dd>${esc(b.couponCode)} (− ${taka(b.discount)})</dd>` : ''}
      <dt>Total</dt><dd><strong>${taka(b.total)}</strong> <span class="muted small">incl. VAT ${taka(b.taxes)} + service ${taka(b.serviceCharge)}</span></dd>
      ${b.status === 'cancelled' ? `<dt>Refund</dt><dd>${taka(b.refundAmount || 0)} (${b.refundPercent ?? 0}% per policy)</dd>` : ''}
      ${b.specialRequests ? `<dt>Requests</dt><dd>${esc(b.specialRequests)}</dd>` : ''}
    </dl>
    <p class="muted small">Show this code at check-in with a valid NID/passport. Demo voucher — no real reservation or charge.</p>
  </div>`;
}

function bookingCard(b) {
  return `<div class="card" style="margin-bottom:1rem">
    <div class="row gap wrap" style="justify-content:space-between">
      <div><strong>${esc(b.hotelName)}</strong> <span class="muted">· ${esc(b.destinationName || '')}</span>
        <div class="muted small">${esc(b.roomName)} · ${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)} · ${b.nights} night(s) · ${b.guests} guest(s)</div>
        <div class="small">Code <strong>${esc(b.code)}</strong> · ${esc(b.paymentMethod)} (demo)</div></div>
      <div class="right">${statusBadge(b.status)}
        <div class="price">${taka(b.total)}</div>
        ${b.status === 'cancelled' ? `<div class="muted small">Refund ${taka(b.refundAmount || 0)}</div>` : ''}</div>
    </div>
    <div class="row gap wrap" style="margin-top:.8rem">
      <button class="btn btn-ghost btn-sm" data-voucher="${esc(b.id)}">${icon('ticket', 15)} View voucher</button>
      ${['confirmed', 'pending'].includes(b.status)
        ? `<button class="btn btn-danger btn-sm" data-cancel="${esc(b.id)}">Cancel booking</button>` : ''}
      <a class="btn btn-ghost btn-sm" href="#/hotel/${esc(b.hotelId)}">Hotel page</a>
    </div>
  </div>`;
}

export async function bookingsPage(page) {
  page.innerHTML = `<div class="container page">
    <h1>My bookings</h1>
    <div class="card" style="margin-bottom:1.2rem">
      <h3>Find a booking by voucher code</h3>
      <form id="lookup-form" class="row gap wrap">
        <input name="code" placeholder="TBDXXXXXX" required style="text-transform:uppercase" />
        <input name="phone" placeholder="01XXXXXXXXX" required />
        <button class="btn btn-primary" type="submit">Look up</button>
      </form>
      <div id="lookup-result" style="margin-top:1rem"></div>
    </div>
    <div id="my-bookings">${state.user ? loading('Loading your bookings…')
      : emptyState('Login to see your bookings', 'Your stays and vouchers will appear here.',
          '<a class="btn btn-primary" href="#/login">Login</a>')}</div>
  </div>`;

  page.querySelector('#lookup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = formData(e.target);
    const box = page.querySelector('#lookup-result');
    box.innerHTML = loading('Searching…');
    try {
      const { booking } = await api.get(`/api/bookings/lookup${queryString(data)}`);
      box.innerHTML = `${voucherHtml(booking)}
        <button class="btn btn-ghost btn-sm" style="margin-top:.6rem" onclick="window.print()">Print voucher</button>`;
    } catch (err) {
      box.innerHTML = `<p class="danger">${esc(err.message)}</p>`;
    }
  });

  if (!state.user) return;
  try {
    const { bookings } = await api.get('/api/bookings/my');
    const box = page.querySelector('#my-bookings');
    box.innerHTML = bookings.length
      ? bookings.map(bookingCard).join('')
      : emptyState('No bookings yet', 'Find a stay in Cox\'s Bazar, Sylhet or Dhaka to get started.',
          '<a class="btn btn-primary" href="#/search">Search hotels</a>');
    box.querySelectorAll('[data-voucher]').forEach((btn) => btn.addEventListener('click', () => {
      const b = bookings.find((x) => x.id === btn.dataset.voucher);
      const { root } = openModal(`${voucherHtml(b)}
        <div class="row gap end" style="margin-top:1rem">
          <button class="btn btn-primary" onclick="window.print()">Print voucher</button></div>`);
      root.querySelector('.modal').classList.add('modal-wide');
    }));
    box.querySelectorAll('[data-cancel]').forEach((btn) => btn.addEventListener('click', async () => {
      const b = bookings.find((x) => x.id === btn.dataset.cancel);
      const ok = await confirmDialog('Cancel this booking?',
        `Refund depends on how close check-in is (90% at 7+ days, 75% at 3+, 50% at 1+, 25% same day; non-refundable rooms 0%). Booking ${b.code} total ${taka(b.total)}.`);
      if (!ok) return;
      try {
        const { booking } = await api.post(`/api/bookings/${b.id}/cancel`);
        toast(`Cancelled — refund ${taka(booking.refundAmount)} (${booking.refundPercent}%)`);
        bookingsPage(page);
      } catch (err) { toast(err.message, 'error'); }
    }));
  } catch (err) {
    page.querySelector('#my-bookings').innerHTML = errorState(err);
  }
}
