// Bearer-token auth against the in-memory session store.
const { unauthorized, forbidden } = require('../utils/errors');
function attachUser(store, req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  req.token = token; req.user = null;
  if (token) {
    const session = store.sessions.get(token);
    if (session && session.expiresAt > Date.now()) req.user = store.users.find((u) => u.id === session.userId) || null;
  }
  return req.user;
}
function requireAuth(req) { if (!req.user) throw unauthorized(); return req.user; }
function requireAdmin(req) {
  requireAuth(req);
  if (req.user.role !== 'admin') throw forbidden('Admin access required');
  return req.user;
}
module.exports = { attachUser, requireAuth, requireAdmin };
