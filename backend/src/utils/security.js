// Password hashing (scrypt) + opaque session tokens. Demo-grade but never plaintext.
const crypto = require('node:crypto');
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}
function createToken() { return crypto.randomBytes(32).toString('hex'); }
function createBookingCode() {
  // Human-friendly voucher code, e.g. TBD7K2QX9 (avoids ambiguous 0/O/1/I).
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) code += alphabet[crypto.randomInt(alphabet.length)];
  return `TBD${code}`;
}
function createId(prefix) { return `${prefix}-${crypto.randomBytes(5).toString('hex')}`; }
module.exports = { hashPassword, verifyPassword, createToken, createBookingCode, createId };
