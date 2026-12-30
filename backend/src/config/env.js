// Environment configuration with safe local defaults (demo-friendly).
const path = require('node:path');
function intFromEnv(name, fallback) {
  const v = Number.parseInt(process.env[name] || '', 10);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}
module.exports = {
  port: intFromEnv('PORT', 4200),
  host: process.env.HOST || '127.0.0.1',
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendDir: process.env.FRONTEND_DIR || path.join(__dirname, '..', '..', '..', 'frontend'),
  sessionTtlMs: intFromEnv('SESSION_TTL_HOURS', 72) * 60 * 60 * 1000,
};
