// Serializers: shape API responses and never leak password hashes.
function publicUser(user) {
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
}
function destinationView(store, dest) {
  return { ...dest, hotelCount: store.hotels.filter((h) => h.destinationId === dest.id && h.active).length };
}
function ratingSummary(store, hotelId) {
  const list = store.reviews.filter((r) => r.hotelId === hotelId);
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
  return { rating: Math.round(avg * 10) / 10, reviewCount: list.length };
}
function hotelView(store, hotel, extra = {}) {
  const dest = store.destinations.find((d) => d.id === hotel.destinationId);
  const hotelRooms = store.rooms.filter((r) => r.hotelId === hotel.id && r.active);
  const minPrice = hotelRooms.length ? Math.min(...hotelRooms.map((r) => r.pricePerNight)) : null;
  return {
    id: hotel.id, name: hotel.name, destinationId: hotel.destinationId,
    destinationName: dest ? dest.name : hotel.destinationId,
    area: hotel.area, address: hotel.address, star: hotel.star,
    description: hotel.description, amenities: hotel.amenities, images: hotel.images,
    featured: hotel.featured, active: hotel.active,
    checkInTime: hotel.checkInTime, checkOutTime: hotel.checkOutTime, policies: hotel.policies,
    minPricePerNight: minPrice, roomTypeCount: hotelRooms.length,
    ...ratingSummary(store, hotel.id), ...extra,
  };
}
function roomView(room, extra = {}) {
  return {
    id: room.id, hotelId: room.hotelId, name: room.name, type: room.type,
    pricePerNight: room.pricePerNight, capacity: room.capacity, beds: room.beds,
    sizeSqft: room.sizeSqft, breakfast: room.breakfast, refundable: room.refundable,
    totalUnits: room.totalUnits, active: room.active, image: room.image, perks: room.perks,
    ...extra,
  };
}
function bookingView(store, booking) {
  const hotel = store.hotels.find((h) => h.id === booking.hotelId);
  const room = store.rooms.find((r) => r.id === booking.roomId);
  return {
    ...booking,
    hotelName: hotel ? hotel.name : booking.hotelId,
    destinationName: hotel ? (store.destinations.find((d) => d.id === hotel.destinationId) || {}).name : null,
    hotelImage: hotel ? hotel.images[0] : null,
    roomName: room ? room.name : booking.roomId,
  };
}
function reviewView(review) { return { ...review }; }
function couponView(coupon) { return { ...coupon }; }
module.exports = { publicUser, destinationView, ratingSummary, hotelView, roomView, bookingView, reviewView, couponView };
