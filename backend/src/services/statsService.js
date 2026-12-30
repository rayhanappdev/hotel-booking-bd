const { addDays, todayString, nightsBetween } = require('../utils/dates');
const { bookingView, publicUser } = require('../models/serializers');
const { availableUnits } = require('./hotelService');

function adminStats(store) {
  const today = todayString();
  const live = store.bookings.filter((b) => b.status !== 'cancelled');
  const revenue7Days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(today, -i);
    const dayBookings = live.filter((b) => b.createdAt.slice(0, 10) === date);
    revenue7Days.push({
      date,
      revenue: dayBookings.reduce((s, b) => s + b.total, 0),
      bookings: dayBookings.length,
    });
  }
  // Occupancy over the next 7 nights: booked units / total units.
  const horizon = { checkIn: today, checkOut: addDays(today, 7) };
  let totalUnitNights = 0; let freeUnitNights = 0;
  for (const room of store.rooms.filter((r) => r.active)) {
    totalUnitNights += room.totalUnits * 7;
    for (const night of nightsBetween(horizon.checkIn, horizon.checkOut)) {
      freeUnitNights += availableUnits(store, room, night, addDays(night, 1));
    }
  }
  const occupancyRate = totalUnitNights
    ? Math.round(((totalUnitNights - freeUnitNights) / totalUnitNights) * 100) : 0;

  const destCounts = new Map();
  for (const b of live) {
    const hotel = store.hotels.find((h) => h.id === b.hotelId);
    if (!hotel) continue;
    const dest = store.destinations.find((d) => d.id === hotel.destinationId);
    const key = dest ? dest.name : hotel.destinationId;
    const row = destCounts.get(key) || { destination: key, bookings: 0, revenue: 0 };
    row.bookings += 1; row.revenue += b.total;
    destCounts.set(key, row);
  }
  const statusCounts = {};
  for (const b of store.bookings) statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
  const avgRating = store.reviews.length
    ? Math.round((store.reviews.reduce((s, r) => s + r.rating, 0) / store.reviews.length) * 10) / 10 : 0;

  return {
    totals: {
      hotels: store.hotels.length,
      activeHotels: store.hotels.filter((h) => h.active).length,
      rooms: store.rooms.length,
      destinations: store.destinations.length,
      users: store.users.length,
      bookings: store.bookings.length,
      reviews: store.reviews.length,
      revenue: live.reduce((s, b) => s + b.total, 0),
      avgRating, occupancyRate,
    },
    revenue7Days, statusCounts,
    popularDestinations: [...destCounts.values()].sort((a, b) => b.bookings - a.bookings).slice(0, 5),
    recentBookings: [...store.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6).map((b) => bookingView(store, b)),
  };
}
function listUsers(store) { return store.users.map(publicUser); }
module.exports = { adminStats, listUsers };
