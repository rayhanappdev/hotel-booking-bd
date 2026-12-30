const hotels = require('../services/hotelService');
const { requireAdmin } = require('../middleware/auth');
const { paginate } = require('../utils/http');
const { AMENITIES, PAYMENT_METHODS, REFUND_POLICY, TAX_RATE, SERVICE_RATE, APP_NAME } = require('../config/constants');
function hotelController(store) {
  return {
    meta: () => ({ body: {
      app: APP_NAME, demo: true, amenities: AMENITIES, paymentMethods: PAYMENT_METHODS,
      taxRate: TAX_RATE, serviceRate: SERVICE_RATE,
      refundPolicy: REFUND_POLICY.map(([minDays, pct]) => ({ minDaysBeforeCheckIn: minDays, refundPercent: pct })),
      demoAccounts: [
        { role: 'admin', email: 'admin@thakunbd.demo', password: 'admin123' },
        { role: 'guest', email: 'guest@thakunbd.demo', password: 'guest123' },
      ],
    } }),
    destinations: () => ({ body: { destinations: hotels.listDestinations(store) } }),
    search: (req) => {
      const result = hotels.searchHotels(store, req.query);
      const page = paginate(result.hotels, req.query);
      return { body: { stay: result.stay, guests: result.guests, hotels: page.items, pagination: page.pagination } };
    },
    list: (req) => {
      // Admin sees inactive hotels too; guests get the public search view.
      if (req.user && req.user.role === 'admin' && req.query.all === 'true') {
        const { hotelView } = require('../models/serializers');
        return { body: { hotels: store.hotels.map((h) => hotelView(store, h)) } };
      }
      const result = hotels.searchHotels(store, req.query);
      return { body: { hotels: result.hotels } };
    },
    get: (req) => ({ body: hotels.hotelDetail(store, req.params.id, req.query) }),
    rooms: (req) => ({ body: hotels.hotelRooms(store, req.params.id, req.query) }),
    create: (req) => { requireAdmin(req); return { status: 201, body: { hotel: hotels.createHotel(store, req.body) } }; },
    update: (req) => { requireAdmin(req); return { body: { hotel: hotels.updateHotel(store, req.params.id, req.body) } }; },
    remove: (req) => { requireAdmin(req); return { body: hotels.deleteHotel(store, req.params.id) }; },
    createRoom: (req) => { requireAdmin(req); return { status: 201, body: { room: hotels.createRoom(store, req.params.id, req.body) } }; },
    updateRoom: (req) => { requireAdmin(req); return { body: { room: hotels.updateRoom(store, req.params.id, req.body) } }; },
    removeRoom: (req) => { requireAdmin(req); return { body: hotels.deleteRoom(store, req.params.id) }; },
  };
}
module.exports = { hotelController };
