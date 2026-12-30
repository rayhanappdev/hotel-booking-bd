// In-memory store seeded with demo data. Restarting resets everything (demo).
const { buildSeed } = require('../data/seed');
function createStore(seed = buildSeed()) {
  return {
    destinations: seed.destinations,
    hotels: seed.hotels,
    rooms: seed.rooms,
    users: seed.users,
    coupons: seed.coupons,
    bookings: seed.bookings,
    reviews: seed.reviews,
    wishlist: seed.wishlist,
    sessions: new Map(),
  };
}
module.exports = { createStore };
