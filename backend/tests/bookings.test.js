const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');

let ctx; let guest; let admin;
before(async () => {
  ctx = await startTestServer();
  guest = await loginAs(ctx.request, 'guest@thakunbd.demo', 'guest123');
  admin = await loginAs(ctx.request, 'admin@thakunbd.demo', 'admin123');
});
after(async () => { await ctx.close(); });

async function firstRoom(hotelId) {
  const detail = await ctx.request('GET', `/api/hotels/${hotelId}`);
  return detail.json.rooms[0];
}

test('booking requires login', async () => {
  const room = await firstRoom('hotel-dhanmondi-inn');
  const res = await ctx.request('POST', '/api/bookings', {
    body: { roomId: room.id, checkIn: ctx.inDays(5), checkOut: ctx.inDays(6), guests: 2, guestName: 'Anon', guestPhone: '01712345678', paymentMethod: 'bKash' },
  });
  assert.equal(res.status, 401);
});

test('guest can book, gets a TBD code, sees it in my bookings', async () => {
  const room = await firstRoom('hotel-dhanmondi-inn');
  const res = await ctx.request('POST', '/api/bookings', {
    token: guest,
    body: { roomId: room.id, checkIn: ctx.inDays(5), checkOut: ctx.inDays(7), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'bKash' },
  });
  assert.equal(res.status, 201);
  assert.match(res.json.booking.code, /^TBD[A-Z2-9]{6}$/);
  assert.equal(res.json.booking.status, 'confirmed');
  assert.equal(res.json.booking.nights, 2);
  const mine = await ctx.request('GET', '/api/bookings/my', { token: guest });
  assert.ok(mine.json.bookings.some((b) => b.code === res.json.booking.code));
});

test('cash on arrival stays pending', async () => {
  const room = await firstRoom('hotel-barishal-grand');
  const res = await ctx.request('POST', '/api/bookings', {
    token: guest,
    body: { roomId: room.id, checkIn: ctx.inDays(6), checkOut: ctx.inDays(7), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'Cash on Arrival' },
  });
  assert.equal(res.json.booking.status, 'pending');
});

test('lookup by code + phone works, wrong phone 404s', async () => {
  const mine = await ctx.request('GET', '/api/bookings/my', { token: guest });
  const code = mine.json.bookings[0].code;
  const ok = await ctx.request('GET', `/api/bookings/lookup?code=${code}&phone=01810000002`);
  assert.equal(ok.status, 200);
  const wrong = await ctx.request('GET', `/api/bookings/lookup?code=${code}&phone=01712345678`);
  assert.equal(wrong.status, 404);
});

test('availability conflict: last unit cannot be double-booked', async () => {
  // Admin creates a 1-unit room (no demo occupancy) and the guest books it.
  const created = await ctx.request('POST', '/api/hotels/hotel-dhanmondi-inn/rooms', {
    token: admin,
    body: { name: 'Solo Test Room', pricePerNight: 2000, capacity: 2, totalUnits: 1 },
  });
  assert.equal(created.status, 201);
  const roomId = created.json.room.id;
  const body = { roomId, checkIn: ctx.inDays(8), checkOut: ctx.inDays(10), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'Nagad' };
  const first = await ctx.request('POST', '/api/bookings', { token: guest, body });
  assert.equal(first.status, 201);
  const second = await ctx.request('POST', '/api/bookings', { token: guest, body });
  assert.equal(second.status, 409);
  // Different dates are fine.
  const otherDates = await ctx.request('POST', '/api/bookings', {
    token: guest, body: { ...body, checkIn: ctx.inDays(12), checkOut: ctx.inDays(13) },
  });
  assert.equal(otherDates.status, 201);
});

test('refund bands: far future 90%, tomorrow 50%, non-refundable 0%', async () => {
  const room = await firstRoom('hotel-sylhet-city'); // refundable Deluxe
  const far = await ctx.request('POST', '/api/bookings', {
    token: guest,
    body: { roomId: room.id, checkIn: ctx.inDays(10), checkOut: ctx.inDays(11), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'Card' },
  });
  const cancelledFar = await ctx.request('POST', `/api/bookings/${far.json.booking.id}/cancel`, { token: guest });
  assert.equal(cancelledFar.json.booking.status, 'cancelled');
  assert.equal(cancelledFar.json.booking.refundPercent, 90);
  assert.equal(cancelledFar.json.booking.refundAmount, Math.round(far.json.booking.total * 0.9));

  const soon = await ctx.request('POST', '/api/bookings', {
    token: guest,
    body: { roomId: room.id, checkIn: ctx.tomorrow, checkOut: ctx.inDays(2), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'Card' },
  });
  const cancelledSoon = await ctx.request('POST', `/api/bookings/${soon.json.booking.id}/cancel`, { token: guest });
  assert.equal(cancelledSoon.json.booking.refundPercent, 50);

  const detail = await ctx.request('GET', '/api/hotels/hotel-dhaka-grand');
  const suite = detail.json.rooms.find((r) => !r.refundable);
  const nonRef = await ctx.request('POST', '/api/bookings', {
    token: guest,
    body: { roomId: suite.id, checkIn: ctx.inDays(10), checkOut: ctx.inDays(11), guests: 2, guestName: 'Demo Guest', guestPhone: '01810000002', paymentMethod: 'Card' },
  });
  assert.equal(nonRef.status, 201);
  const cancelledNonRef = await ctx.request('POST', `/api/bookings/${nonRef.json.booking.id}/cancel`, { token: guest });
  assert.equal(cancelledNonRef.json.booking.refundPercent, 0);
  assert.equal(cancelledNonRef.json.booking.refundAmount, 0);
});

test('double cancel conflicts; other guests cannot touch bookings', async () => {
  const mine = await ctx.request('GET', '/api/bookings/my', { token: guest });
  const cancelled = mine.json.bookings.find((b) => b.status === 'cancelled');
  const again = await ctx.request('POST', `/api/bookings/${cancelled.id}/cancel`, { token: guest });
  assert.equal(again.status, 409);
  const rahim = await loginAs(ctx.request, 'rahim@example.com', 'guest123');
  const confirmed = mine.json.bookings.find((b) => b.status === 'confirmed');
  const peek = await ctx.request('GET', `/api/bookings/${confirmed.id}`, { token: rahim });
  assert.equal(peek.status, 403);
});

test('wishlist add, list and remove', async () => {
  const seeded = await ctx.request('GET', '/api/wishlist', { token: guest });
  assert.equal(seeded.json.hotels.length, 2);
  const add = await ctx.request('POST', '/api/wishlist/hotel-dhaka-grand', { token: guest });
  assert.equal(add.status, 201);
  const afterAdd = await ctx.request('GET', '/api/wishlist', { token: guest });
  assert.equal(afterAdd.json.hotels.length, 3);
  const remove = await ctx.request('DELETE', '/api/wishlist/hotel-dhaka-grand', { token: guest });
  assert.equal(remove.status, 200);
  const missing = await ctx.request('DELETE', '/api/wishlist/hotel-dhaka-grand', { token: guest });
  assert.equal(missing.status, 404);
});
