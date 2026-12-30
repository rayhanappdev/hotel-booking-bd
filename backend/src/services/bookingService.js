const { badRequest, notFound, conflict, forbidden } = require('../utils/errors');
const { requireFields, cleanString, isEmail, requireBdPhone, oneOf } = require('../utils/validate');
const { createId, createBookingCode } = require('../utils/security');
const { requireStay, diffDays, todayString } = require('../utils/dates');
const { TAX_RATE, SERVICE_RATE, MAX_ROOMS_PER_BOOKING, MAX_GUESTS, PAYMENT_METHODS, BOOKING_STATUSES, REFUND_POLICY } = require('../config/constants');
const { bookingView } = require('../models/serializers');
const { getHotelOr404, getRoomOr404, availableUnits } = require('./hotelService');
const { applyCoupon } = require('./couponService');

function quote(store, body) {
  requireFields(body, ['roomId']);
  const room = getRoomOr404(store, body.roomId);
  const hotel = getHotelOr404(store, room.hotelId);
  const stay = requireStay(body.checkIn, body.checkOut);
  const roomsCount = Number(body.roomsCount ?? 1);
  if (!Number.isInteger(roomsCount) || roomsCount < 1 || roomsCount > MAX_ROOMS_PER_BOOKING) {
    throw badRequest(`roomsCount must be an integer 1-${MAX_ROOMS_PER_BOOKING}`);
  }
  const guests = Number(body.guests ?? 1);
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) throw badRequest(`guests must be an integer 1-${MAX_GUESTS}`);
  if (guests > room.capacity * roomsCount) {
    throw badRequest(`This room sleeps ${room.capacity} per room — ${guests} guests need more rooms`);
  }
  const subtotal = room.pricePerNight * stay.nights * roomsCount;
  const taxes = Math.round(subtotal * TAX_RATE);
  const serviceCharge = Math.round(subtotal * SERVICE_RATE);
  let discount = 0; let couponCode = null;
  if (body.couponCode) {
    const applied = applyCoupon(store, body.couponCode, subtotal);
    discount = applied.discount; couponCode = applied.coupon.code;
  }
  const free = availableUnits(store, room, stay.checkIn, stay.checkOut);
  return {
    hotelId: hotel.id, hotelName: hotel.name, roomId: room.id, roomName: room.name,
    ...stay, roomsCount, guests, pricePerNight: room.pricePerNight,
    subtotal, taxes, serviceCharge, discount, couponCode,
    total: subtotal + taxes + serviceCharge - discount,
    availableUnits: free, available: free >= roomsCount,
    refundable: room.refundable, breakfast: room.breakfast,
  };
}

function createBooking(store, req, body) {
  requireFields(body, ['roomId', 'guestName', 'guestPhone', 'paymentMethod']);
  const q = quote(store, body);
  if (!q.available) {
    throw conflict(`Only ${q.availableUnits} unit(s) of this room are free for those dates`);
  }
  const guestEmail = body.guestEmail ? cleanString(body.guestEmail, 'guestEmail', { max: 120 }).toLowerCase() : req.user.email;
  if (!isEmail(guestEmail)) throw badRequest('guestEmail must be a valid email address');
  const booking = {
    id: createId('booking'), code: createBookingCode(), userId: req.user.id,
    hotelId: q.hotelId, roomId: q.roomId,
    guestName: cleanString(body.guestName, 'guestName', { min: 2, max: 80 }),
    guestPhone: requireBdPhone(body.guestPhone, 'guestPhone'), guestEmail,
    checkIn: q.checkIn, checkOut: q.checkOut, nights: q.nights,
    guests: q.guests, roomsCount: q.roomsCount,
    paymentMethod: oneOf(body.paymentMethod, PAYMENT_METHODS, 'paymentMethod'),
    status: body.paymentMethod === 'Cash on Arrival' ? 'pending' : 'confirmed',
    couponCode: q.couponCode, subtotal: q.subtotal, taxes: q.taxes,
    serviceCharge: q.serviceCharge, discount: q.discount, total: q.total,
    refundAmount: null,
    specialRequests: cleanString(body.specialRequests ?? '', 'specialRequests', { min: 0, max: 300 }),
    createdAt: new Date().toISOString(),
  };
  store.bookings.push(booking);
  return bookingView(store, booking);
}
function myBookings(store, req) {
  return store.bookings.filter((b) => b.userId === req.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => bookingView(store, b));
}
function getBooking(store, req, id) {
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) throw notFound('Booking not found');
  if (req.user.role !== 'admin' && booking.userId !== req.user.id) throw forbidden('This booking belongs to another guest');
  return bookingView(store, booking);
}
function lookupBooking(store, query) {
  const code = String(query.code || '').trim().toUpperCase();
  const phone = requireBdPhone(query.phone || '');
  if (!code) throw badRequest('code is required');
  const booking = store.bookings.find((b) => b.code === code && b.guestPhone === phone);
  if (!booking) throw notFound('No booking found for that code and phone number');
  return bookingView(store, booking);
}
function refundPercentFor(room, checkIn) {
  if (!room.refundable) return 0;
  const days = diffDays(todayString(), checkIn);
  if (days < 0) return 0;
  for (const [minDays, pct] of REFUND_POLICY) if (days >= minDays) return pct;
  return 0;
}
function cancelBooking(store, req, id) {
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) throw notFound('Booking not found');
  if (req.user.role !== 'admin' && booking.userId !== req.user.id) throw forbidden('This booking belongs to another guest');
  if (booking.status === 'cancelled') throw conflict('Booking is already cancelled');
  if (booking.status === 'completed' || booking.status === 'checked-in') {
    throw conflict(`A ${booking.status} booking cannot be cancelled`);
  }
  const room = getRoomOr404(store, booking.roomId);
  const pct = refundPercentFor(room, booking.checkIn);
  booking.status = 'cancelled';
  booking.refundPercent = pct;
  booking.refundAmount = Math.round((booking.total * pct) / 100);
  booking.cancelledAt = new Date().toISOString();
  return bookingView(store, booking);
}
function adminListBookings(store, query) {
  let list = [...store.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (query.status) list = list.filter((b) => b.status === query.status);
  if (query.hotelId) list = list.filter((b) => b.hotelId === query.hotelId);
  if (query.q) {
    const q = String(query.q).toLowerCase();
    list = list.filter((b) => `${b.code} ${b.guestName} ${b.guestPhone}`.toLowerCase().includes(q));
  }
  return list.map((b) => bookingView(store, b));
}
function adminSetStatus(store, id, body) {
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) throw notFound('Booking not found');
  booking.status = oneOf(body.status, BOOKING_STATUSES, 'status');
  return bookingView(store, booking);
}
module.exports = { quote, createBooking, myBookings, getBooking, lookupBooking, cancelBooking, adminListBookings, adminSetStatus, refundPercentFor };
