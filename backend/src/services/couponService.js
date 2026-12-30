const { badRequest, notFound, conflict } = require('../utils/errors');
const { requireFields, cleanString, positiveNumber, oneOf, boolOr } = require('../utils/validate');
const { createId } = require('../utils/security');
const { todayString, parseDate } = require('../utils/dates');
const { couponView } = require('../models/serializers');

function findCoupon(store, code) {
  return store.coupons.find((c) => c.code === String(code || '').trim().toUpperCase());
}
// Returns discount amount for a subtotal; throws when the coupon cannot apply.
function applyCoupon(store, code, subtotal) {
  const coupon = findCoupon(store, code);
  if (!coupon) throw badRequest(`Coupon "${code}" was not found`);
  if (!coupon.active) throw badRequest(`Coupon ${coupon.code} is not active`);
  if (coupon.expiresAt < todayString()) throw badRequest(`Coupon ${coupon.code} has expired`);
  if (subtotal < coupon.minSpend) throw badRequest(`Coupon ${coupon.code} needs a minimum spend of ৳${coupon.minSpend}`);
  let discount = coupon.discountType === 'percent'
    ? Math.round((subtotal * coupon.value) / 100)
    : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return { coupon, discount: Math.min(discount, subtotal) };
}
function validateCoupon(store, body) {
  requireFields(body, ['code']);
  const subtotal = positiveNumber(body.subtotal ?? body.amount ?? 0, 'subtotal');
  const { coupon, discount } = applyCoupon(store, body.code, subtotal);
  return { valid: true, code: coupon.code, description: coupon.description, discount };
}
function listCoupons(store, { includeInactive = false } = {}) {
  return store.coupons
    .filter((c) => includeInactive || (c.active && c.expiresAt >= todayString()))
    .map(couponView);
}
function cleanCoupon(body, existing = {}) {
  const code = cleanString(body.code ?? existing.code, 'code', { min: 3, max: 24 }).toUpperCase().replace(/\s+/g, '');
  const discountType = oneOf(body.discountType ?? existing.discountType ?? 'percent', ['percent', 'fixed'], 'discountType');
  const value = positiveNumber(body.value ?? existing.value, 'value');
  if (discountType === 'percent' && value > 90) throw badRequest('Percent discount cannot exceed 90');
  const expiresAt = String(body.expiresAt ?? existing.expiresAt ?? '');
  parseDate(expiresAt, 'expiresAt');
  return {
    code, discountType, value, expiresAt,
    description: cleanString(body.description ?? existing.description ?? code, 'description', { max: 160 }),
    minSpend: Math.max(0, Number(body.minSpend ?? existing.minSpend ?? 0) || 0),
    maxDiscount: Math.max(0, Number(body.maxDiscount ?? existing.maxDiscount ?? 0) || 0),
    active: boolOr(body.active, existing.active ?? true),
  };
}
function createCoupon(store, body) {
  requireFields(body, ['code', 'value', 'expiresAt']);
  const data = cleanCoupon(body);
  if (findCoupon(store, data.code)) throw conflict(`Coupon ${data.code} already exists`);
  const coupon = { id: createId('coupon'), ...data };
  store.coupons.push(coupon);
  return couponView(coupon);
}
function updateCoupon(store, id, body) {
  const coupon = store.coupons.find((c) => c.id === id);
  if (!coupon) throw notFound('Coupon not found');
  const data = cleanCoupon(body, coupon);
  if (store.coupons.some((c) => c.id !== id && c.code === data.code)) throw conflict(`Coupon ${data.code} already exists`);
  Object.assign(coupon, data);
  return couponView(coupon);
}
function deleteCoupon(store, id) {
  const idx = store.coupons.findIndex((c) => c.id === id);
  if (idx === -1) throw notFound('Coupon not found');
  store.coupons.splice(idx, 1);
  return { ok: true };
}
module.exports = { applyCoupon, validateCoupon, listCoupons, createCoupon, updateCoupon, deleteCoupon };
