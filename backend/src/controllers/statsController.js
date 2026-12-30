const stats = require('../services/statsService');
const { requireAdmin } = require('../middleware/auth');
function statsController(store) {
  return {
    health: () => ({ body: { ok: true, app: 'ThakunBD', demo: true, time: new Date().toISOString() } }),
    adminStats: (req) => { requireAdmin(req); return { body: stats.adminStats(store) }; },
    adminUsers: (req) => { requireAdmin(req); return { body: { users: stats.listUsers(store) } }; },
  };
}
module.exports = { statsController };
