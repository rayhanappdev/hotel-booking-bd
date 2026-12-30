const wishlist = require('../services/wishlistService');
const { requireAuth } = require('../middleware/auth');
function wishlistController(store) {
  return {
    list: (req) => { requireAuth(req); return { body: { hotels: wishlist.listWishlist(store, req) } }; },
    add: (req) => { requireAuth(req); return { status: 201, body: wishlist.addToWishlist(store, req, req.params.hotelId) }; },
    remove: (req) => { requireAuth(req); return { body: wishlist.removeFromWishlist(store, req, req.params.hotelId) }; },
  };
}
module.exports = { wishlistController };
