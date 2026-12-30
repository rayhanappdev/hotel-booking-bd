// Hotel detail: gallery, amenities, rooms with live availability, reviews,
// and the booking form (quote -> confirm) with demo payment methods.
import { api, queryString } from '../services/api.js';
import { state } from '../services/state.js';
import { esc, toast, formData } from '../utils/dom.js';
import { taka, prettyDate, stars, todayInput } from '../utils/format.js';
import { icon } from '../components/icons.js';
import { loading, emptyState, errorState, ratingBadge, starRow } from '../components/ui.js';

const PAYMENTS = ['bKash', 'Nagad', 'Card', 'Cash on Arrival'];

export async function hotelPage(page, id, params) {
  page.innerHTML = `<div class="container page">${loading('Loading hotel…')}</div>`;
  const checkIn = params.checkIn || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const checkOut = params.checkOut || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const guests = Number(params.guests || 2);
  try {
    const [detail, reviewRes] = await Promise.all([
      api.get(`/api/hotels/${id}${queryString({ checkIn, checkOut })}`),
      api.get(`/api/reviews?hotelId=${id}`),
    ]);
    const { hotel, rooms, stay } = detail;
    let wishlisted = false;
    if (state.user) {
      const wl = await api.get('/api/wishlist').catch(() => ({ hotels: [] }));
      wishlisted = wl.hotels.some((h) => h.id === hotel.id);
    }
    page.innerHTML = `<div class="container page">
      <p><a href="#/search?destination=${esc(hotel.destinationId)}">← Hotels in ${esc(hotel.destinationName)}</a></p>
      <div class="row gap wrap" style="justify-content:space-between">
        <div><h1 style="margin-bottom:.2rem">${esc(hotel.name)}</h1>
          <p class="muted" style="margin:0">${starRow(hotel.star)} · ${icon('pin', 15)} ${esc(hotel.address)}</p></div>
        <div class="row gap">${ratingBadge(hotel)}
          <button class="btn ${wishlisted ? 'btn-primary' : 'btn-ghost'} btn-sm" id="wish-btn">
            ${icon('heart', 15)} ${wishlisted ? 'Wishlisted' : 'Add to wishlist'}</button></div>
      </div>
      <div class="gallery" style="margin:1.1rem 0">
        <img src="${esc(hotel.images[0])}" alt="${esc(hotel.name)} (demo photo)" />
        <div class="side">${hotel.images.slice(1, 3).map((src) =>
          `<img src="${esc(src)}" alt="${esc(hotel.name)} (demo photo)" loading="lazy" />`).join('')}</div>
      </div>
      <p>${esc(hotel.description)}</p>
      <div class="grid grid-2">
        <div class="card"><h3>Amenities</h3>
          <div class="amenity-grid">${hotel.amenities.map((a) =>
            `<span>${icon('check', 15)} ${esc(a)}</span>`).join('')}</div></div>
        <div class="card"><h3>Good to know</h3>
          <ul>${hotel.policies.map((p) => `<li>${esc(p)}</li>`).join('')}
          <li>Check-in ${esc(hotel.checkInTime)} · Check-out ${esc(hotel.checkOutTime)}</li></ul></div>
      </div>

      <section class="section">
        <div class="section-head"><div><h2>Choose your room</h2>
          <p class="muted">${prettyDate(stay.checkIn)} → ${prettyDate(stay.checkOut)} · ${stay.nights} night${stay.nights === 1 ? '' : 's'} · ${guests} guest${guests === 1 ? '' : 's'}</p></div>
          <form id="dates-form" class="row gap wrap">
            <input type="date" name="checkIn" min="${todayInput()}" value="${esc(checkIn)}" required />
            <input type="date" name="checkOut" min="${todayInput()}" value="${esc(checkOut)}" required />
            <input type="number" name="guests" min="1" max="12" value="${guests}" style="width:80px" required />
            <button class="btn btn-ghost" type="submit">Update dates</button>
          </form></div>
        <div id="rooms">${rooms.map((room) => roomCard(room, stay, guests)).join('')}</div>
      </section>

      <section class="section" id="booking-section" hidden>
        <h2>Complete your booking</h2>
        <div class="booking-layout">
          <form id="booking-form" class="card">
            <h3 id="booking-room-name"></h3>
            <div class="form-grid">
              <div class="field"><label>Guest name</label><input name="guestName" required value="${esc(state.user?.name || '')}" /></div>
              <div class="field"><label>Mobile (BD)</label><input name="guestPhone" required placeholder="01XXXXXXXXX" value="${esc(state.user?.phone || '')}" /></div>
              <div class="field"><label>Email</label><input type="email" name="guestEmail" value="${esc(state.user?.email || '')}" /></div>
              <div class="field"><label>Rooms</label><input type="number" name="roomsCount" min="1" max="5" value="1" /></div>
              <div class="field"><label>Coupon code</label><input name="couponCode" placeholder="WELCOME10" /></div>
              <div class="field"><label>Special requests</label><input name="specialRequests" placeholder="High floor, early check-in…" /></div>
            </div>
            <div class="field"><label>Payment method (demo — no real charge)</label>
              <div class="payment-options">${PAYMENTS.map((p, i) =>
                `<label class="payment-option"><input type="radio" name="paymentMethod" value="${p}" ${i === 0 ? 'checked' : ''} /> ${p}</label>`).join('')}</div></div>
            <p class="danger small" id="booking-error" hidden></p>
            <button class="btn btn-primary btn-lg btn-block" type="submit">Confirm booking (demo)</button>
            ${state.user ? '' : '<p class="muted small center">You will need to <a href="#/login">login</a> to confirm — quote works without an account.</p>'}
          </form>
          <div class="card"><h3>Price summary</h3><div id="quote-box"><p class="muted">Pick a room to see the full price.</p></div></div>
        </div>
      </section>

      <section class="section" style="padding-bottom:2.5rem">
        <div class="section-head"><div><h2>Guest reviews</h2>
          <p class="muted">${hotel.reviewCount ? `${hotel.rating.toFixed(1)} average from ${hotel.reviewCount} review(s)` : 'No reviews yet — be the first'}</p></div></div>
        ${reviewRes.reviews.length
          ? `<div class="grid grid-2">${reviewRes.reviews.map((r) => `
              <div class="card review-card"><div class="stars">${stars(r.rating)}</div>
                <h3 style="margin:.3rem 0">${esc(r.title)}</h3><p>${esc(r.comment)}</p>
                <p class="small muted">— ${esc(r.userName)} · ${esc(r.stayType)}</p></div>`).join('')}</div>`
          : emptyState('No reviews yet', 'Stay here and share your experience.')}
        ${state.user ? `<form id="review-form" class="card" style="margin-top:1rem">
          <h3>Write a review</h3>
          <div class="form-grid">
            <div class="field"><label>Rating</label><select name="rating">
              ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} ★</option>`).join('')}</select></div>
            <div class="field"><label>Title</label><input name="title" placeholder="Great stay!" /></div>
          </div>
          <div class="field"><label>Your review</label><textarea name="comment" required minlength="5" rows="3"></textarea></div>
          <button class="btn btn-primary" type="submit">Post review</button></form>`
        : '<p class="muted" style="margin-top:1rem"><a href="#/login">Login</a> to write a review.</p>'}
      </section>
    </div>`;

    page.querySelector('#dates-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = formData(e.target);
      location.hash = `#/hotel/${id}${queryString(data)}`;
    });
    page.querySelector('#wish-btn').addEventListener('click', async () => {
      if (!state.user) { toast('Login to use your wishlist', 'error'); location.hash = '#/login'; return; }
      try {
        if (wishlisted) { await api.delete(`/api/wishlist/${hotel.id}`); toast('Removed from wishlist'); }
        else { await api.post(`/api/wishlist/${hotel.id}`); toast('Saved to wishlist'); }
        hotelPage(page, id, params);
      } catch (err) { toast(err.message, 'error'); }
    });

    let selectedRoom = null;
    async function refreshQuote() {
      if (!selectedRoom) return;
      const form = page.querySelector('#booking-form');
      const data = formData(form);
      try {
        const { quote } = await api.post('/api/bookings/quote', {
          roomId: selectedRoom.id, checkIn, checkOut, guests,
          roomsCount: Number(data.roomsCount || 1), couponCode: data.couponCode || undefined,
        });
        page.querySelector('#quote-box').innerHTML = `
          <div class="summary-row"><span>${esc(quote.roomName)} × ${quote.roomsCount} room(s) × ${quote.nights} night(s)</span><strong>${taka(quote.subtotal)}</strong></div>
          <div class="summary-row"><span>VAT (10%)</span><span>${taka(quote.taxes)}</span></div>
          <div class="summary-row"><span>Service charge (5%)</span><span>${taka(quote.serviceCharge)}</span></div>
          ${quote.discount ? `<div class="summary-row"><span>Coupon ${esc(quote.couponCode)}</span><span>− ${taka(quote.discount)}</span></div>` : ''}
          <div class="summary-row total"><span>Total (demo)</span><span>${taka(quote.total)}</span></div>
          <p class="small ${quote.available ? 'muted' : 'danger'}">${quote.available
            ? `${quote.availableUnits} unit(s) available for these dates`
            : 'Not enough units free for these dates'}</p>`;
      } catch (err) {
        page.querySelector('#quote-box').innerHTML = `<p class="danger">${esc(err.message)}</p>`;
      }
    }
    page.querySelectorAll('[data-book-room]').forEach((btn) => btn.addEventListener('click', () => {
      selectedRoom = rooms.find((r) => r.id === btn.dataset.bookRoom);
      page.querySelector('#booking-section').hidden = false;
      page.querySelector('#booking-room-name').textContent =
        `${selectedRoom.name} · ${taka(selectedRoom.pricePerNight)}/night`;
      page.querySelector('#booking-section').scrollIntoView({ behavior: 'smooth' });
      refreshQuote();
    }));
    const bookingForm = page.querySelector('#booking-form');
    bookingForm.addEventListener('change', refreshQuote);
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = page.querySelector('#booking-error');
      errBox.hidden = true;
      if (!state.user) { toast('Please login to confirm your booking', 'error'); location.hash = '#/login'; return; }
      const data = formData(bookingForm);
      try {
        const { booking } = await api.post('/api/bookings', {
          roomId: selectedRoom.id, checkIn, checkOut, guests,
          roomsCount: Number(data.roomsCount || 1),
          guestName: data.guestName, guestPhone: data.guestPhone, guestEmail: data.guestEmail || undefined,
          paymentMethod: data.paymentMethod, couponCode: data.couponCode || undefined,
          specialRequests: data.specialRequests || '',
        });
        toast(`Booked! Your voucher code is ${booking.code}`);
        location.hash = '#/bookings';
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
    page.querySelector('#review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = formData(e.target);
      try {
        await api.post('/api/reviews', { hotelId: hotel.id, rating: Number(data.rating), title: data.title, comment: data.comment });
        toast('Thanks for your review!');
        hotelPage(page, id, params);
      } catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) {
    page.innerHTML = `<div class="container page">${errorState(err)}</div>`;
  }
}

function roomCard(room, stay, guests) {
  const soldOut = room.availableUnits < 1;
  const tooSmall = room.capacity < guests;
  return `<div class="room-card" style="margin-bottom:1rem">
    <img src="${esc(room.image)}" alt="${esc(room.name)} (demo photo)" loading="lazy" />
    <div>
      <h3 style="margin:0">${esc(room.name)}</h3>
      <p class="muted small" style="margin:.2rem 0">${icon('users', 14)} Sleeps ${room.capacity} · ${esc(room.beds)} · ${room.sizeSqft} sq ft</p>
      <div class="chip-row">${room.perks.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>
      <p class="small ${soldOut ? 'danger' : 'muted'}" style="margin:.4rem 0 0">${soldOut
        ? 'Sold out for these dates'
        : `${room.availableUnits} unit(s) left · ${room.refundable ? 'Refundable (policy applies)' : 'Non-refundable rate'}`}</p>
    </div>
    <div class="right">
      <div class="price">${taka(room.pricePerNight)}</div>
      <div class="muted small">per night · ${taka(room.stayTotal)} for ${stay.nights} night(s) before tax</div>
      <button class="btn btn-primary" style="margin-top:.6rem" data-book-room="${esc(room.id)}"
        ${soldOut || tooSmall ? 'disabled' : ''}>${soldOut ? 'Sold out' : tooSmall ? `Sleeps ${room.capacity} max` : 'Book this room'}</button>
    </div>
  </div>`;
}
