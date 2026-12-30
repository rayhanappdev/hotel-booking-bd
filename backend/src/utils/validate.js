// Tiny validation helpers that throw 400s with field-level details.
const { badRequest } = require('./errors');
function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw badRequest(`Missing required field(s): ${missing.join(', ')}`, { fields: missing });
}
function cleanString(value, field, { min = 1, max = 200 } = {}) {
  const v = String(value ?? '').trim();
  if (v.length < min || v.length > max) throw badRequest(`${field} must be ${min}-${max} characters`);
  return v;
}
function isEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '')); }
// Bangladeshi mobile: 01[3-9] followed by 8 digits, optional +880 prefix.
function normalizeBdPhone(value) {
  const digits = String(value || '').replace(/[\s-]/g, '');
  const local = digits.match(/^(01[3-9]\d{8})$/);
  if (local) return local[1];
  const intl = digits.match(/^\+?880(1[3-9]\d{8})$/);
  return intl ? `0${intl[1]}` : null;
}
function requireBdPhone(value, field = 'phone') {
  const phone = normalizeBdPhone(value);
  if (!phone) throw badRequest(`${field} must be a valid Bangladeshi mobile number (01XXXXXXXXX)`);
  return phone;
}
function positiveNumber(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw badRequest(`${field} must be a positive number`);
  return n;
}
function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw badRequest(`${field} must be one of: ${allowed.join(', ')}`);
  return value;
}
function boolOr(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return Boolean(value);
}
module.exports = { requireFields, cleanString, isEmail, normalizeBdPhone, requireBdPhone, positiveNumber, oneOf, boolOr };
