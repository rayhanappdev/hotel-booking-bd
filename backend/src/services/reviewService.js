const { badRequest, notFound, forbidden } = require('../utils/errors');
const { requireFields, cleanString } = require('../utils/validate');
const { createId } = require('../utils/security');
const { reviewView, ratingSummary } = require('../models/serializers');
const { getHotelOr404 } = require('./hotelService');

function listReviews(store, query) {
  let list = [...store.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (query.hotelId) list = list.filter((r) => r.hotelId === query.hotelId);
  if (query.minRating) list = list.filter((r) => r.rating >= Number(query.minRating));
  return list.map((r) => ({
    ...reviewView(r),
    hotelName: (store.hotels.find((h) => h.id === r.hotelId) || {}).name || r.hotelId,
  }));
}
function createReview(store, req, body) {
  requireFields(body, ['hotelId', 'rating', 'comment']);
  const hotel = getHotelOr404(store, body.hotelId);
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('rating must be an integer 1-5');
  const review = {
    id: createId('review'), hotelId: hotel.id, userId: req.user.id, userName: req.user.name,
    rating,
    title: cleanString(body.title ?? 'Guest review', 'title', { min: 0, max: 100 }),
    comment: cleanString(body.comment, 'comment', { min: 5, max: 800 }),
    stayType: cleanString(body.stayType ?? 'Leisure', 'stayType', { max: 30 }),
    createdAt: new Date().toISOString(),
  };
  store.reviews.push(review);
  return { review: reviewView(review), ...ratingSummary(store, hotel.id) };
}
function deleteReview(store, req, id) {
  const idx = store.reviews.findIndex((r) => r.id === id);
  if (idx === -1) throw notFound('Review not found');
  const review = store.reviews[idx];
  if (req.user.role !== 'admin' && review.userId !== req.user.id) throw forbidden('You can only delete your own reviews');
  store.reviews.splice(idx, 1);
  return { ok: true };
}
module.exports = { listReviews, createReview, deleteReview };
