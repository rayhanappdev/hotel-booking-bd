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

test('reviews list and hotel rating aggregation', async () => {
  const res = await ctx.request('GET', '/api/reviews?hotelId=hotel-cox-sea-pearl');
  assert.equal(res.json.reviews.length, 2);
  const detail = await ctx.request('GET', '/api/hotels/hotel-cox-sea-pearl');
  assert.equal(detail.json.hotel.rating, 4.5);
  assert.equal(detail.json.hotel.reviewCount, 2);
});

test('guest can review; rating updates; invalid rating rejected', async () => {
  const res = await ctx.request('POST', '/api/reviews', {
    token: guest,
    body: { hotelId: 'hotel-khulna-river', rating: 5, title: 'Sundarbans gateway', comment: 'Clean rooms and helpful tour desk for Sundarbans trips.' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.json.rating, 5);
  assert.equal(res.json.reviewCount, 1);
  const bad = await ctx.request('POST', '/api/reviews', {
    token: guest, body: { hotelId: 'hotel-khulna-river', rating: 9, comment: 'Too many stars here' },
  });
  assert.equal(bad.status, 400);
  const anon = await ctx.request('POST', '/api/reviews', {
    body: { hotelId: 'hotel-khulna-river', rating: 5, comment: 'Anonymous review attempt' },
  });
  assert.equal(anon.status, 401);
});

test('admin stats: totals, 7-day revenue, occupancy, popular destinations', async () => {
  const res = await ctx.request('GET', '/api/admin/stats', { token: admin });
  assert.equal(res.status, 200);
  assert.ok(res.json.totals.hotels >= 14);
  assert.ok(res.json.totals.revenue > 0);
  assert.equal(res.json.revenue7Days.length, 7);
  assert.ok(res.json.totals.occupancyRate >= 0 && res.json.totals.occupancyRate <= 100);
  assert.ok(res.json.popularDestinations.length >= 1);
  assert.ok(res.json.recentBookings.length >= 1);
});

test('admin routes are role-guarded', async () => {
  const asGuest = await ctx.request('GET', '/api/admin/stats', { token: guest });
  assert.equal(asGuest.status, 403);
  const anon = await ctx.request('GET', '/api/admin/stats');
  assert.equal(anon.status, 401);
  const createAsGuest = await ctx.request('POST', '/api/hotels', {
    token: guest, body: { name: 'Guest Hotel', destinationId: 'dhaka', area: 'Mirpur' },
  });
  assert.equal(createAsGuest.status, 403);
});

test('admin hotel + room CRUD lifecycle', async () => {
  const created = await ctx.request('POST', '/api/hotels', {
    token: admin,
    body: { name: 'Test View Hotel', destinationId: 'dhaka', area: 'Uttara', star: 3, amenities: ['Free Wi-Fi', 'Parking'] },
  });
  assert.equal(created.status, 201);
  const hotelId = created.json.hotel.id;
  const room = await ctx.request('POST', `/api/hotels/${hotelId}/rooms`, {
    token: admin, body: { name: 'Standard Double', pricePerNight: 3000, capacity: 2, totalUnits: 5 },
  });
  assert.equal(room.status, 201);
  const updatedRoom = await ctx.request('PUT', `/api/rooms/${room.json.room.id}`, {
    token: admin, body: { pricePerNight: 3500 },
  });
  assert.equal(updatedRoom.json.room.pricePerNight, 3500);
  const updated = await ctx.request('PUT', `/api/hotels/${hotelId}`, {
    token: admin, body: { star: 4, featured: true },
  });
  assert.equal(updated.json.hotel.star, 4);
  const badAmenity = await ctx.request('PUT', `/api/hotels/${hotelId}`, {
    token: admin, body: { amenities: ['Helipad'] },
  });
  assert.equal(badAmenity.status, 400);
  const removed = await ctx.request('DELETE', `/api/hotels/${hotelId}`, { token: admin });
  assert.equal(removed.status, 200);
  const gone = await ctx.request('GET', `/api/hotels/${hotelId}`);
  assert.equal(gone.status, 404);
});

test('admin cannot delete a hotel with active bookings', async () => {
  const res = await ctx.request('DELETE', '/api/hotels/hotel-cox-sea-pearl', { token: admin });
  assert.equal(res.status, 409);
});

test('admin booking status management and coupon CRUD', async () => {
  const list = await ctx.request('GET', '/api/admin/bookings?status=pending', { token: admin });
  assert.ok(list.json.bookings.length >= 1);
  const target = list.json.bookings[0];
  const updated = await ctx.request('PATCH', `/api/admin/bookings/${target.id}/status`, {
    token: admin, body: { status: 'confirmed' },
  });
  assert.equal(updated.json.booking.status, 'confirmed');
  const badStatus = await ctx.request('PATCH', `/api/admin/bookings/${target.id}/status`, {
    token: admin, body: { status: 'whatever' },
  });
  assert.equal(badStatus.status, 400);

  const coupon = await ctx.request('POST', '/api/coupons', {
    token: admin,
    body: { code: 'TEST20', description: '20% test', discountType: 'percent', value: 20, minSpend: 1000, maxDiscount: 2000, expiresAt: ctx.inDays(30) },
  });
  assert.equal(coupon.status, 201);
  const dup = await ctx.request('POST', '/api/coupons', {
    token: admin,
    body: { code: 'TEST20', discountType: 'percent', value: 5, expiresAt: ctx.inDays(30) },
  });
  assert.equal(dup.status, 409);
  const removed = await ctx.request('DELETE', `/api/coupons/${coupon.json.coupon.id}`, { token: admin });
  assert.equal(removed.status, 200);
});

test('admin users list never leaks password hashes', async () => {
  const res = await ctx.request('GET', '/api/admin/users', { token: admin });
  assert.equal(res.status, 200);
  assert.ok(res.json.users.length >= 4);
  assert.ok(res.json.users.every((u) => u.passwordHash === undefined));
});
