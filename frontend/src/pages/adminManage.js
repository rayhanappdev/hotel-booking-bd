// Admin management: hotels/rooms CRUD (modal), bookings status, coupons CRUD.
import { api, queryString } from '../services/api.js';
import { esc, toast, formData, openModal, confirmDialog } from '../utils/dom.js';
import { taka, prettyDate, todayInput } from '../utils/format.js';
import { loading, emptyState, statusBadge } from '../components/ui.js';

const STATUSES = ['confirmed', 'pending', 'checked-in', 'completed', 'cancelled'];

export async function hotelsSection(box) {
  box.innerHTML = loading('Loading hotels…');
  const [hotelRes, destRes, meta] = await Promise.all([
    api.get('/api/hotels?all=true'), api.get('/api/destinations'), api.get('/api/meta'),
  ]);
  const hotels = hotelRes.hotels;
  box.innerHTML = `
    <div class="toolbar"><h2 class="grow" style="margin:0">Hotels & rooms</h2>
      <button class="btn btn-primary" id="new-hotel">+ New hotel</button></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Hotel</th><th>Destination</th><th>Star</th><th>From</th><th>Rating</th><th>Active</th><th></th></tr></thead>
      <tbody>${hotels.map((h) => `<tr>
        <td><strong>${esc(h.name)}</strong><br /><span class="muted small">${esc(h.area)} · ${h.roomTypeCount} room type(s)</span></td>
        <td>${esc(h.destinationName)}</td><td>${h.star}★</td>
        <td>${h.minPricePerNight ? taka(h.minPricePerNight) : '—'}</td>
        <td>${h.reviewCount ? h.rating.toFixed(1) : '—'}</td>
        <td>${h.active ? 'Yes' : 'No'}</td>
        <td class="right"><button class="btn btn-ghost btn-sm" data-rooms="${esc(h.id)}">Rooms</button>
          <button class="btn btn-ghost btn-sm" data-edit="${esc(h.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${esc(h.id)}">Delete</button></td>
      </tr>`).join('')}</tbody></table></div>`;

  function hotelForm(hotel = {}) {
    const { root, close } = openModal(`
      <h3>${hotel.id ? 'Edit hotel' : 'New hotel'}</h3>
      <form id="hotel-form">
        <div class="form-grid">
          <div class="field"><label>Name</label><input name="name" required value="${esc(hotel.name || '')}" /></div>
          <div class="field"><label>Destination</label><select name="destinationId">
            ${destRes.destinations.map((d) => `<option value="${esc(d.id)}" ${hotel.destinationId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Area</label><input name="area" required value="${esc(hotel.area || '')}" /></div>
          <div class="field"><label>Star (1-5)</label><input type="number" name="star" min="1" max="5" value="${hotel.star || 3}" /></div>
        </div>
        <div class="field"><label>Description</label><textarea name="description" rows="3">${esc(hotel.description || '')}</textarea></div>
        <div class="field"><label>Amenities</label><div class="operator-checks">
          ${meta.amenities.map((a) => `<label><input type="checkbox" name="amenity" value="${esc(a)}"
            ${(hotel.amenities || ['Free Wi-Fi']).includes(a) ? 'checked' : ''} /> ${esc(a)}</label>`).join('')}</div></div>
        <div class="row gap wrap">
          <label><input type="checkbox" name="featured" ${hotel.featured ? 'checked' : ''} /> Featured</label>
          <label><input type="checkbox" name="active" ${hotel.active !== false ? 'checked' : ''} /> Active</label>
        </div>
        <p class="danger small" id="hotel-error" hidden></p>
        <div class="row gap end" style="margin-top:1rem">
          <button type="button" class="btn btn-ghost" data-close>Cancel</button>
          <button class="btn btn-primary" type="submit">${hotel.id ? 'Save changes' : 'Create hotel'}</button>
        </div>
      </form>`);
    root.querySelector('[data-close]').addEventListener('click', close);
    root.querySelector('#hotel-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const data = formData(form);
      const body = {
        name: data.name, destinationId: data.destinationId, area: data.area,
        star: Number(data.star), description: data.description,
        amenities: [...form.querySelectorAll('[name=amenity]:checked')].map((i) => i.value),
        featured: !!data.featured, active: !!data.active,
      };
      try {
        if (hotel.id) await api.put(`/api/hotels/${hotel.id}`, body);
        else await api.post('/api/hotels', body);
        toast(hotel.id ? 'Hotel updated' : 'Hotel created');
        close(); hotelsSection(box);
      } catch (err) {
        const errBox = root.querySelector('#hotel-error');
        errBox.textContent = err.message; errBox.hidden = false;
      }
    });
  }
  box.querySelector('#new-hotel').addEventListener('click', () => hotelForm());
  box.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () =>
    hotelForm(hotels.find((h) => h.id === btn.dataset.edit))));
  box.querySelectorAll('[data-delete]').forEach((btn) => btn.addEventListener('click', async () => {
    const hotel = hotels.find((h) => h.id === btn.dataset.delete);
    if (!await confirmDialog('Delete hotel?', `${hotel.name} and its rooms will be removed. Hotels with active bookings cannot be deleted.`)) return;
    try { await api.delete(`/api/hotels/${hotel.id}`); toast('Hotel deleted'); hotelsSection(box); }
    catch (err) { toast(err.message, 'error'); }
  }));
  box.querySelectorAll('[data-rooms]').forEach((btn) => btn.addEventListener('click', () =>
    roomsModal(box, hotels.find((h) => h.id === btn.dataset.rooms))));
}

async function roomsModal(box, hotel) {
  const { rooms } = await api.get(`/api/hotels/${hotel.id}/rooms`);
  const { root, close } = openModal(`
    <h3>Rooms — ${esc(hotel.name)}</h3>
    <div id="room-list">${rooms.map((r) => `
      <div class="summary-row"><span><strong>${esc(r.name)}</strong><br />
        <span class="muted small">Sleeps ${r.capacity} · ${r.totalUnits} unit(s) · ${r.refundable ? 'refundable' : 'non-refundable'}</span></span>
        <span class="right"><strong>${taka(r.pricePerNight)}</strong>/night<br />
          <button class="btn btn-ghost btn-sm" data-edit-room="${esc(r.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete-room="${esc(r.id)}">Delete</button></span></div>`).join('')
      || '<p class="muted">No rooms yet.</p>'}</div>
    <h4 style="margin-top:1.2rem">Add / edit room</h4>
    <form id="room-form">
      <input type="hidden" name="id" />
      <div class="form-grid">
        <div class="field"><label>Room name</label><input name="name" required placeholder="Deluxe King Room" /></div>
        <div class="field"><label>Price / night (৳)</label><input type="number" name="pricePerNight" min="1" required /></div>
        <div class="field"><label>Capacity (guests)</label><input type="number" name="capacity" min="1" max="12" value="2" /></div>
        <div class="field"><label>Total units</label><input type="number" name="totalUnits" min="1" value="5" /></div>
        <div class="field"><label>Beds</label><input name="beds" value="1 King Bed" /></div>
        <div class="field"><label>Size (sq ft)</label><input type="number" name="sizeSqft" min="50" value="320" /></div>
      </div>
      <div class="row gap wrap">
        <label><input type="checkbox" name="breakfast" checked /> Breakfast included</label>
        <label><input type="checkbox" name="refundable" checked /> Refundable</label>
      </div>
      <p class="danger small" id="room-error" hidden></p>
      <div class="row gap end" style="margin-top:1rem">
        <button type="button" class="btn btn-ghost" data-close>Close</button>
        <button class="btn btn-primary" type="submit">Save room</button>
      </div>
    </form>`);
  root.querySelector('.modal').classList.add('modal-wide');
  root.querySelector('[data-close]').addEventListener('click', close);
  const form = root.querySelector('#room-form');
  root.querySelectorAll('[data-edit-room]').forEach((btn) => btn.addEventListener('click', () => {
    const room = rooms.find((r) => r.id === btn.dataset.editRoom);
    form.elements.id.value = room.id;
    form.elements.name.value = room.name;
    form.elements.pricePerNight.value = room.pricePerNight;
    form.elements.capacity.value = room.capacity;
    form.elements.totalUnits.value = room.totalUnits;
    form.elements.beds.value = room.beds;
    form.elements.sizeSqft.value = room.sizeSqft;
    form.elements.breakfast.checked = room.breakfast;
    form.elements.refundable.checked = room.refundable;
    form.scrollIntoView({ behavior: 'smooth' });
  }));
  root.querySelectorAll('[data-delete-room]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete room?', 'Rooms with active bookings cannot be deleted.')) return;
    try {
      await api.delete(`/api/rooms/${btn.dataset.deleteRoom}`);
      toast('Room deleted'); close(); roomsModal(box, hotel);
    } catch (err) { toast(err.message, 'error'); }
  }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = formData(form);
    const body = {
      name: data.name, pricePerNight: Number(data.pricePerNight),
      capacity: Number(data.capacity), totalUnits: Number(data.totalUnits),
      beds: data.beds, sizeSqft: Number(data.sizeSqft),
      breakfast: !!data.breakfast, refundable: !!data.refundable,
    };
    try {
      if (data.id) await api.put(`/api/rooms/${data.id}`, body);
      else await api.post(`/api/hotels/${hotel.id}/rooms`, body);
      toast('Room saved'); close(); roomsModal(box, hotel);
    } catch (err) {
      const errBox = root.querySelector('#room-error');
      errBox.textContent = err.message; errBox.hidden = false;
    }
  });
}

export async function bookingsSection(box) {
  box.innerHTML = loading('Loading bookings…');
  const { bookings } = await api.get('/api/admin/bookings');
  box.innerHTML = `
    <div class="toolbar"><h2 class="grow" style="margin:0">Bookings</h2>
      <div class="field"><label>Status</label><select id="status-filter">
        <option value="">All statuses</option>
        ${STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}</select></div>
      <div class="field"><label>Search</label><input id="booking-q" placeholder="Code, guest, phone" /></div>
    </div>
    <div id="booking-table"></div>`;
  function render(list) {
    box.querySelector('#booking-table').innerHTML = list.length ? `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Code</th><th>Guest</th><th>Hotel / room</th><th>Stay</th><th>Total</th><th>Status</th><th>Set status</th></tr></thead>
        <tbody>${list.map((b) => `<tr>
          <td><strong>${esc(b.code)}</strong></td>
          <td>${esc(b.guestName)}<br /><span class="muted small">${esc(b.guestPhone)}</span></td>
          <td>${esc(b.hotelName)}<br /><span class="muted small">${esc(b.roomName)}</span></td>
          <td>${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}<br /><span class="muted small">${b.nights} night(s), ${b.guests} guest(s)</span></td>
          <td>${taka(b.total)}<br /><span class="muted small">${esc(b.paymentMethod)}</span></td>
          <td>${statusBadge(b.status)}</td>
          <td><select data-status="${esc(b.id)}">
            ${STATUSES.map((s) => `<option value="${s}" ${b.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('No bookings match', 'Try a different status or search.');
    box.querySelectorAll('[data-status]').forEach((select) => select.addEventListener('change', async () => {
      try {
        await api.patch(`/api/admin/bookings/${select.dataset.status}/status`, { status: select.value });
        toast('Booking status updated');
        bookingsSection(box);
      } catch (err) { toast(err.message, 'error'); }
    }));
  }
  render(bookings);
  async function refilter() {
    const status = box.querySelector('#status-filter').value;
    const q = box.querySelector('#booking-q').value;
    const res = await api.get(`/api/admin/bookings${queryString({ status, q })}`);
    render(res.bookings);
  }
  box.querySelector('#status-filter').addEventListener('change', refilter);
  box.querySelector('#booking-q').addEventListener('input', refilter);
}

export async function couponsSection(box) {
  box.innerHTML = loading('Loading coupons…');
  const { coupons } = await api.get('/api/coupons?all=true');
  box.innerHTML = `
    <div class="toolbar"><h2 class="grow" style="margin:0">Coupons</h2>
      <button class="btn btn-primary" id="new-coupon">+ New coupon</button></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Code</th><th>Description</th><th>Discount</th><th>Min spend</th><th>Expires</th><th>Active</th><th></th></tr></thead>
      <tbody>${coupons.map((c) => `<tr>
        <td><strong>${esc(c.code)}</strong></td><td>${esc(c.description)}</td>
        <td>${c.discountType === 'percent' ? `${c.value}% (max ${taka(c.maxDiscount)})` : taka(c.value)}</td>
        <td>${taka(c.minSpend)}</td><td>${prettyDate(c.expiresAt)}</td><td>${c.active ? 'Yes' : 'No'}</td>
        <td class="right"><button class="btn btn-ghost btn-sm" data-edit="${esc(c.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${esc(c.id)}">Delete</button></td>
      </tr>`).join('')}</tbody></table></div>`;

  function couponForm(coupon = {}) {
    const { root, close } = openModal(`
      <h3>${coupon.id ? 'Edit coupon' : 'New coupon'}</h3>
      <form id="coupon-form">
        <div class="form-grid">
          <div class="field"><label>Code</label><input name="code" required value="${esc(coupon.code || '')}" style="text-transform:uppercase" /></div>
          <div class="field"><label>Type</label><select name="discountType">
            <option value="percent" ${coupon.discountType === 'percent' ? 'selected' : ''}>Percent %</option>
            <option value="fixed" ${coupon.discountType === 'fixed' ? 'selected' : ''}>Fixed ৳</option></select></div>
          <div class="field"><label>Value</label><input type="number" name="value" min="1" required value="${coupon.value || ''}" /></div>
          <div class="field"><label>Min spend (৳)</label><input type="number" name="minSpend" min="0" value="${coupon.minSpend ?? 0}" /></div>
          <div class="field"><label>Max discount (৳)</label><input type="number" name="maxDiscount" min="0" value="${coupon.maxDiscount ?? 0}" /></div>
          <div class="field"><label>Expires</label><input type="date" name="expiresAt" min="${todayInput()}" required value="${esc(coupon.expiresAt || '')}" /></div>
        </div>
        <div class="field"><label>Description</label><input name="description" value="${esc(coupon.description || '')}" /></div>
        <label><input type="checkbox" name="active" ${coupon.active !== false ? 'checked' : ''} /> Active</label>
        <p class="danger small" id="coupon-error" hidden></p>
        <div class="row gap end" style="margin-top:1rem">
          <button type="button" class="btn btn-ghost" data-close>Cancel</button>
          <button class="btn btn-primary" type="submit">${coupon.id ? 'Save changes' : 'Create coupon'}</button>
        </div>
      </form>`);
    root.querySelector('[data-close]').addEventListener('click', close);
    root.querySelector('#coupon-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = formData(e.target);
      const body = { ...data, value: Number(data.value), minSpend: Number(data.minSpend),
        maxDiscount: Number(data.maxDiscount), active: !!data.active };
      try {
        if (coupon.id) await api.put(`/api/coupons/${coupon.id}`, body);
        else await api.post('/api/coupons', body);
        toast(coupon.id ? 'Coupon updated' : 'Coupon created');
        close(); couponsSection(box);
      } catch (err) {
        const errBox = root.querySelector('#coupon-error');
        errBox.textContent = err.message; errBox.hidden = false;
      }
    });
  }
  box.querySelector('#new-coupon').addEventListener('click', () => couponForm());
  box.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () =>
    couponForm(coupons.find((c) => c.id === btn.dataset.edit))));
  box.querySelectorAll('[data-delete]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete coupon?', 'Guests will no longer be able to use it.')) return;
    try { await api.delete(`/api/coupons/${btn.dataset.delete}`); toast('Coupon deleted'); couponsSection(box); }
    catch (err) { toast(err.message, 'error'); }
  }));
}
