const { notFound } = require('../utils/errors');
const { hotelView } = require('../models/serializers');
const { getHotelOr404 } = require('./hotelService');

function listWishlist(store, req) {
  return store.wishlist.filter((w) => w.userId === req.user.id)
    .map((w) => store.hotels.find((h) => h.id === w.hotelId))
    .filter(Boolean)
    .map((h) => hotelView(store, h, { wishlisted: true }));
}
function addToWishlist(store, req, hotelId) {
  const hotel = getHotelOr404(store, hotelId);
  if (!store.wishlist.some((w) => w.userId === req.user.id && w.hotelId === hotel.id)) {
    store.wishlist.push({ userId: req.user.id, hotelId: hotel.id });
  }
  return { ok: true, wishlisted: true, hotelId: hotel.id };
}
function removeFromWishlist(store, req, hotelId) {
  const before = store.wishlist.length;
  store.wishlist = store.wishlist.filter((w) => !(w.userId === req.user.id && w.hotelId === hotelId));
  if (store.wishlist.length === before) throw notFound('Hotel is not in your wishlist');
  return { ok: true, wishlisted: false, hotelId };
}
module.exports = { listWishlist, addToWishlist, removeFromWishlist };
