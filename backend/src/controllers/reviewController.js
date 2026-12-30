const reviews = require('../services/reviewService');
const { requireAuth } = require('../middleware/auth');
function reviewController(store) {
  return {
    list: (req) => ({ body: { reviews: reviews.listReviews(store, req.query) } }),
    create: (req) => { requireAuth(req); return { status: 201, body: reviews.createReview(store, req, req.body) }; },
    remove: (req) => { requireAuth(req); return { body: reviews.deleteReview(store, req, req.params.id) }; },
  };
}
module.exports = { reviewController };
