const auth = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { publicUser } = require('../models/serializers');
function authController(store) {
  return {
    register: (req) => ({ status: 201, body: auth.register(store, req.body) }),
    login: (req) => ({ body: auth.login(store, req.body) }),
    logout: (req) => { requireAuth(req); return { body: auth.logout(store, req) }; },
    me: (req) => { requireAuth(req); return { body: { user: publicUser(req.user) } }; },
    updateProfile: (req) => { requireAuth(req); return { body: auth.updateProfile(store, req, req.body) }; },
  };
}
module.exports = { authController };
