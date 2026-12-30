// Date helpers. Stay dates are plain YYYY-MM-DD strings (Asia/Dhaka local).
const { badRequest } = require('./errors');
const { MAX_NIGHTS } = require('../config/constants');
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function todayString() { return toDateString(new Date()); }
function parseDate(dateString, field = 'date') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateString || ''));
  if (!m) throw badRequest(`${field} must be in YYYY-MM-DD format`);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (toDateString(d) !== dateString) throw badRequest(`${field} is not a real calendar date`);
  return d;
}
function addDays(dateString, days) {
  const d = parseDate(dateString);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}
function diffDays(from, to) {
  return Math.round((parseDate(to) - parseDate(from)) / 86400000);
}
// Validate a stay window; returns { checkIn, checkOut, nights }.
function requireStay(checkInRaw, checkOutRaw, { allowPast = false } = {}) {
  const checkIn = String(checkInRaw || addDays(todayString(), 1));
  parseDate(checkIn, 'checkIn');
  const checkOut = String(checkOutRaw || addDays(checkIn, 1));
  parseDate(checkOut, 'checkOut');
  if (!allowPast && checkIn < todayString()) throw badRequest('Check-in date cannot be in the past');
  const nights = diffDays(checkIn, checkOut);
  if (nights < 1) throw badRequest('Check-out must be after check-in (at least 1 night)');
  if (nights > MAX_NIGHTS) throw badRequest(`Stay cannot exceed ${MAX_NIGHTS} nights`);
  return { checkIn, checkOut, nights };
}
function nightsBetween(checkIn, checkOut) {
  const list = [];
  let cur = checkIn;
  while (cur < checkOut) { list.push(cur); cur = addDays(cur, 1); }
  return list;
}
function overlaps(aIn, aOut, bIn, bOut) { return aIn < bOut && bIn < aOut; }
module.exports = { toDateString, todayString, parseDate, addDays, diffDays, requireStay, nightsBetween, overlaps };
