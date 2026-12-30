const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

let ctx;
before(async () => { ctx = await startTestServer(); });
after(async () => { await ctx.close(); });

test('destinations list has 10 BD destinations with hotel counts', async () => {
  const res = await ctx.request('GET', '/api/destinations');
  assert.equal(res.status, 200);
  assert.equal(res.json.destinations.length, 10);
  const dhaka = res.json.destinations.find((d) => d.id === 'dhaka');
  assert.equal(dhaka.hotelCount, 3);
  assert.ok(res.json.destinations.some((d) => d.name === "Cox's Bazar"));
});

test('search returns 14+ hotels with price and rating', async () => {
  const res = await ctx.request('GET', '/api/hotels/search?limit=50');
  assert.equal(res.status, 200);
  assert.ok(res.json.hotels.length >= 14, `got ${res.json.hotels.length}`);
  for (const h of res.json.hotels) {
    assert.ok(h.minPricePerNight > 0);
    assert.ok(h.star >= 1 && h.star <= 5);
  }
});

test('search filters by destination, star, price and amenities', async () => {
  const cox = await ctx.request('GET', '/api/hotels/search?destination=coxs-bazar');
  assert.ok(cox.json.hotels.length >= 2);
  assert.ok(cox.json.hotels.every((h) => h.destinationId === 'coxs-bazar'));

  const fiveStar = await ctx.request('GET', '/api/hotels/search?minStar=5');
  assert.ok(fiveStar.json.hotels.length >= 2);
  assert.ok(fiveStar.json.hotels.every((h) => h.star === 5));

  const budget = await ctx.request('GET', '/api/hotels/search?maxPrice=3000');
  assert.ok(budget.json.hotels.length >= 1);
  assert.ok(budget.json.hotels.every((h) => h.priceForGuests <= 3000));

  const pool = await ctx.request('GET', '/api/hotels/search?amenities=Swimming%20Pool');
  assert.ok(pool.json.hotels.length >= 3);
  assert.ok(pool.json.hotels.every((h) => h.amenities.includes('Swimming Pool')));
});

test('search guests filter needs a room that sleeps everyone', async () => {
  const res = await ctx.request('GET', '/api/hotels/search?guests=4&limit=50');
  assert.ok(res.json.hotels.length >= 10); // family rooms sleep 4 everywhere
  const impossible = await ctx.request('GET', '/api/hotels/search?guests=9');
  assert.equal(impossible.json.hotels.length, 0);
});

test('search sorting by price and rating', async () => {
  const asc = await ctx.request('GET', '/api/hotels/search?sort=price-asc&limit=50');
  const prices = asc.json.hotels.map((h) => h.priceForGuests);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  const rated = await ctx.request('GET', '/api/hotels/search?sort=rating&limit=50');
  assert.ok(rated.json.hotels[0].rating >= rated.json.hotels[rated.json.hotels.length - 1].rating);
});

test('search with dates reports availability; past dates rejected', async () => {
  const ok = await ctx.request('GET', `/api/hotels/search?checkIn=${ctx.inDays(3)}&checkOut=${ctx.inDays(5)}&limit=50`);
  assert.equal(ok.status, 200);
  assert.equal(ok.json.stay.nights, 2);
  assert.ok(ok.json.hotels.every((h) => typeof h.available === 'boolean'));
  const past = await ctx.request('GET', `/api/hotels/search?checkIn=${ctx.inDays(-1)}&checkOut=${ctx.inDays(1)}`);
  assert.equal(past.status, 400);
  const backwards = await ctx.request('GET', `/api/hotels/search?checkIn=${ctx.inDays(5)}&checkOut=${ctx.inDays(5)}`);
  assert.equal(backwards.status, 400);
});

test('hotel detail includes rooms with availability for the stay', async () => {
  const res = await ctx.request('GET', `/api/hotels/hotel-cox-sea-pearl?checkIn=${ctx.inDays(4)}&checkOut=${ctx.inDays(6)}`);
  assert.equal(res.status, 200);
  assert.equal(res.json.hotel.destinationName, "Cox's Bazar");
  assert.equal(res.json.rooms.length, 3);
  for (const room of res.json.rooms) {
    assert.ok(room.availableUnits >= 0 && room.availableUnits <= room.totalUnits);
    assert.equal(room.stayTotal, room.pricePerNight * 2);
  }
  const missing = await ctx.request('GET', '/api/hotels/nope');
  assert.equal(missing.status, 404);
});

test('quote math: nights x rate + 10% tax + 5% service - coupon', async () => {
  const detail = await ctx.request('GET', '/api/hotels/hotel-dhaka-grand');
  const room = detail.json.rooms[0]; // Deluxe King 8500/night
  const res = await ctx.request('POST', '/api/bookings/quote', {
    body: { roomId: room.id, checkIn: ctx.inDays(7), checkOut: ctx.inDays(9), guests: 2, roomsCount: 1, couponCode: 'WELCOME10' },
  });
  assert.equal(res.status, 200);
  const q = res.json.quote;
  assert.equal(q.nights, 2);
  assert.equal(q.subtotal, room.pricePerNight * 2);
  assert.equal(q.taxes, Math.round(q.subtotal * 0.10));
  assert.equal(q.serviceCharge, Math.round(q.subtotal * 0.05));
  assert.equal(q.discount, Math.min(Math.round(q.subtotal * 0.10), 1500));
  assert.equal(q.total, q.subtotal + q.taxes + q.serviceCharge - q.discount);
});

test('quote rejects too many guests, bad coupon and expired coupon', async () => {
  const detail = await ctx.request('GET', '/api/hotels/hotel-dhaka-grand');
  const room = detail.json.rooms[0];
  const crowded = await ctx.request('POST', '/api/bookings/quote', {
    body: { roomId: room.id, checkIn: ctx.inDays(7), checkOut: ctx.inDays(8), guests: 5 },
  });
  assert.equal(crowded.status, 400);
  const badCoupon = await ctx.request('POST', '/api/bookings/quote', {
    body: { roomId: room.id, checkIn: ctx.inDays(7), checkOut: ctx.inDays(8), guests: 2, couponCode: 'NOPE' },
  });
  assert.equal(badCoupon.status, 400);
  const expired = await ctx.request('POST', '/api/coupons/validate', { body: { code: 'OLDDEAL', subtotal: 10000 } });
  assert.equal(expired.status, 400);
  const valid = await ctx.request('POST', '/api/coupons/validate', { body: { code: 'BEACH500', subtotal: 6000 } });
  assert.equal(valid.json.discount, 500);
});
