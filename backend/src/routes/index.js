const { Router } = require('./router');
const { authController } = require('../controllers/authController');
const { hotelController } = require('../controllers/hotelController');
const { bookingController } = require('../controllers/bookingController');
const { reviewController } = require('../controllers/reviewController');
const { wishlistController } = require('../controllers/wishlistController');
const { statsController } = require('../controllers/statsController');

function buildRouter(store) {
  const r = new Router();
  const auth = authController(store);
  const hotels = hotelController(store);
  const bookings = bookingController(store);
  const reviews = reviewController(store);
  const wishlist = wishlistController(store);
  const stats = statsController(store);

  r.get('/api/health', stats.health);
  r.get('/api/meta', hotels.meta);
  r.get('/api/destinations', hotels.destinations);

  r.post('/api/auth/register', auth.register);
  r.post('/api/auth/login', auth.login);
  r.post('/api/auth/logout', auth.logout);
  r.get('/api/auth/me', auth.me);
  r.patch('/api/auth/profile', auth.updateProfile);

  r.get('/api/hotels/search', hotels.search);
  r.get('/api/hotels', hotels.list);
  r.get('/api/hotels/:id', hotels.get);
  r.get('/api/hotels/:id/rooms', hotels.rooms);
  r.post('/api/hotels', hotels.create);
  r.put('/api/hotels/:id', hotels.update);
  r.delete('/api/hotels/:id', hotels.remove);
  r.post('/api/hotels/:id/rooms', hotels.createRoom);
  r.put('/api/rooms/:id', hotels.updateRoom);
  r.delete('/api/rooms/:id', hotels.removeRoom);

  r.post('/api/bookings/quote', bookings.quote);
  r.post('/api/bookings', bookings.create);
  r.get('/api/bookings/my', bookings.my);
  r.get('/api/bookings/lookup', bookings.lookup);
  r.get('/api/bookings/:id', bookings.get);
  r.post('/api/bookings/:id/cancel', bookings.cancel);

  r.get('/api/coupons', bookings.coupons);
  r.post('/api/coupons/validate', bookings.validateCoupon);
  r.post('/api/coupons', bookings.createCoupon);
  r.put('/api/coupons/:id', bookings.updateCoupon);
  r.delete('/api/coupons/:id', bookings.removeCoupon);

  r.get('/api/reviews', reviews.list);
  r.post('/api/reviews', reviews.create);
  r.delete('/api/reviews/:id', reviews.remove);

  r.get('/api/wishlist', wishlist.list);
  r.post('/api/wishlist/:hotelId', wishlist.add);
  r.delete('/api/wishlist/:hotelId', wishlist.remove);

  r.get('/api/admin/stats', stats.adminStats);
  r.get('/api/admin/users', stats.adminUsers);
  r.get('/api/admin/bookings', bookings.adminList);
  r.patch('/api/admin/bookings/:id/status', bookings.adminStatus);
  return r;
}
module.exports = { buildRouter };
