const env = require('../config/env');
const { badRequest, unauthorized, conflict } = require('../utils/errors');
const { requireFields, cleanString, isEmail, requireBdPhone } = require('../utils/validate');
const { hashPassword, verifyPassword, createToken, createId } = require('../utils/security');
const { publicUser } = require('../models/serializers');

function startSession(store, user) {
  const token = createToken();
  store.sessions.set(token, { userId: user.id, expiresAt: Date.now() + env.sessionTtlMs });
  return { token, user: publicUser(user) };
}
function register(store, body) {
  requireFields(body, ['name', 'email', 'phone', 'password']);
  const name = cleanString(body.name, 'name', { min: 2, max: 80 });
  const email = cleanString(body.email, 'email', { max: 120 }).toLowerCase();
  if (!isEmail(email)) throw badRequest('email must be a valid email address');
  const phone = requireBdPhone(body.phone);
  if (String(body.password).length < 6) throw badRequest('password must be at least 6 characters');
  if (store.users.some((u) => u.email === email)) throw conflict('An account with this email already exists');
  if (store.users.some((u) => u.phone === phone)) throw conflict('An account with this phone number already exists');
  const user = { id: createId('user'), name, email, phone, role: 'guest', passwordHash: hashPassword(body.password) };
  store.users.push(user);
  return startSession(store, user);
}
function login(store, body) {
  requireFields(body, ['email', 'password']);
  const email = String(body.email).trim().toLowerCase();
  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPassword(body.password, user.passwordHash)) throw unauthorized('Invalid email or password');
  return startSession(store, user);
}
function logout(store, req) { if (req.token) store.sessions.delete(req.token); return { ok: true }; }
function updateProfile(store, req, body) {
  const user = req.user;
  if (body.name !== undefined) user.name = cleanString(body.name, 'name', { min: 2, max: 80 });
  if (body.phone !== undefined) {
    const phone = requireBdPhone(body.phone);
    if (store.users.some((u) => u.id !== user.id && u.phone === phone)) throw conflict('That phone number is already in use');
    user.phone = phone;
  }
  return { user: publicUser(user) };
}
module.exports = { register, login, logout, updateProfile };
