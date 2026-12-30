const bookings = require('../services/bookingService');
const coupons = require('../services/couponService');
const { requireAuth, requireAdmin } = require('../middleware/auth');
function bookingController(store) {
  return {
    quote: (req) => ({ body: { quote: bookings.quote(store, req.body) } }),
    create: (req) => { requireAuth(req); return { status: 201, body: { booking: bookings.createBooking(store, req, req.body) } }; },
    my: (req) => { requireAuth(req); return { body: { bookings: bookings.myBookings(store, req) } }; },
    lookup: (req) => ({ body: { booking: bookings.lookupBooking(store, req.query) } }),
    get: (req) => { requireAuth(req); return { body: { booking: bookings.getBooking(store, req, req.params.id) } }; },
    cancel: (req) => { requireAuth(req); return { body: { booking: bookings.cancelBooking(store, req, req.params.id) } }; },
    coupons: (req) => ({ body: { coupons: coupons.listCoupons(store, { includeInactive: !!(req.user && req.user.role === 'admin' && req.query.all === 'true') }) } }),
    validateCoupon: (req) => ({ body: coupons.validateCoupon(store, req.body) }),
    createCoupon: (req) => { requireAdmin(req); return { status: 201, body: { coupon: coupons.createCoupon(store, req.body) } }; },
    updateCoupon: (req) => { requireAdmin(req); return { body: { coupon: coupons.updateCoupon(store, req.params.id, req.body) } }; },
    removeCoupon: (req) => { requireAdmin(req); return { body: coupons.deleteCoupon(store, req.params.id) }; },
    adminList: (req) => { requireAdmin(req); return { body: { bookings: bookings.adminListBookings(store, req.query) } }; },
    adminStatus: (req) => { requireAdmin(req); return { body: { booking: bookings.adminSetStatus(store, req.params.id, req.body) } }; },
  };
}
module.exports = { bookingController };
