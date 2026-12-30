const { badRequest, notFound, conflict } = require('../utils/errors');
const { requireFields, cleanString, positiveNumber, boolOr } = require('../utils/validate');
const { createId } = require('../utils/security');
const { requireStay, nightsBetween, overlaps } = require('../utils/dates');
const { AMENITIES } = require('../config/constants');
const { destinationView, hotelView, roomView } = require('../models/serializers');

// Deterministic pseudo-occupancy so demo availability feels alive but stable:
// a hash of room+night decides how many units are "already booked" (never all).
function hashCode(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function demoBookedUnits(room, night) {
  if (!room.demoOccupancy) return 0;
  const cap = Math.max(0, Math.floor(room.totalUnits * 0.6));
  return cap ? hashCode(`${room.id}:${night}`) % (cap + 1) : 0;
}
function realBookedUnits(store, room, night) {
  return store.bookings
    .filter((b) => b.roomId === room.id && b.status !== 'cancelled' && b.checkIn <= night && night < b.checkOut)
    .reduce((s, b) => s + (b.roomsCount || 1), 0);
}
// Minimum free units across every night of the stay.
function availableUnits(store, room, checkIn, checkOut) {
  let min = room.totalUnits;
  for (const night of nightsBetween(checkIn, checkOut)) {
    const free = room.totalUnits - demoBookedUnits(room, night) - realBookedUnits(store, room, night);
    min = Math.min(min, free);
  }
  return Math.max(0, min);
}
function getHotelOr404(store, id) {
  const hotel = store.hotels.find((h) => h.id === id);
  if (!hotel) throw notFound('Hotel not found');
  return hotel;
}
function getRoomOr404(store, id) {
  const room = store.rooms.find((r) => r.id === id);
  if (!room) throw notFound('Room not found');
  return room;
}
function roomsOf(store, hotelId) { return store.rooms.filter((r) => r.hotelId === hotelId && r.active); }

function listDestinations(store) { return store.destinations.map((d) => destinationView(store, d)); }

function searchHotels(store, query) {
  const stay = (query.checkIn || query.checkOut) ? requireStay(query.checkIn, query.checkOut) : null;
  const guests = Math.max(1, Number.parseInt(query.guests, 10) || 1);
  const minPrice = Number(query.minPrice) || 0;
  const maxPrice = Number(query.maxPrice) || Infinity;
  const minStar = Number(query.minStar) || 0;
  const wantedAmenities = String(query.amenities || '').split(',').map((s) => s.trim()).filter(Boolean);
  const q = String(query.q || '').trim().toLowerCase();
  const dest = String(query.destination || '').trim().toLowerCase();

  let results = store.hotels.filter((h) => h.active).map((hotel) => {
    const rooms = roomsOf(store, hotel.id);
    const view = hotelView(store, hotel);
    const fitting = rooms.filter((r) => r.capacity >= guests);
    const cheapestFitting = fitting.length ? Math.min(...fitting.map((r) => r.pricePerNight)) : null;
    let available = null;
    if (stay) {
      available = fitting.some((r) => availableUnits(store, r, stay.checkIn, stay.checkOut) >= 1);
    }
    return { hotel, view, fitting, cheapestFitting, available };
  }).filter(({ hotel, view, fitting, cheapestFitting, available }) => {
    if (dest && hotel.destinationId !== dest && view.destinationName.toLowerCase() !== dest) return false;
    if (q && !`${hotel.name} ${hotel.area} ${view.destinationName}`.toLowerCase().includes(q)) return false;
    if (hotel.star < minStar) return false;
    if (!fitting.length) return false;
    if (cheapestFitting < minPrice || cheapestFitting > maxPrice) return false;
    if (wantedAmenities.some((a) => !hotel.amenities.includes(a))) return false;
    if (stay && query.onlyAvailable === 'true' && !available) return false;
    return true;
  });

  const sort = query.sort || 'recommended';
  const by = {
    'price-asc': (a, b) => a.cheapestFitting - b.cheapestFitting,
    'price-desc': (a, b) => b.cheapestFitting - a.cheapestFitting,
    rating: (a, b) => b.view.rating - a.view.rating || b.view.reviewCount - a.view.reviewCount,
    stars: (a, b) => b.hotel.star - a.hotel.star || b.view.rating - a.view.rating,
    recommended: (a, b) => (b.hotel.featured - a.hotel.featured) || b.view.rating - a.view.rating || a.cheapestFitting - b.cheapestFitting,
  }[sort] || (() => 0);
  results.sort(by);
  return {
    stay, guests,
    hotels: results.map(({ view, cheapestFitting, available }) => ({
      ...view, priceForGuests: cheapestFitting, available,
    })),
  };
}

function hotelDetail(store, id, query = {}) {
  const hotel = getHotelOr404(store, id);
  const stay = requireStay(query.checkIn, query.checkOut);
  const rooms = roomsOf(store, hotel.id)
    .sort((a, b) => a.pricePerNight - b.pricePerNight)
    .map((room) => roomView(room, {
      availableUnits: availableUnits(store, room, stay.checkIn, stay.checkOut),
      nights: stay.nights,
      stayTotal: room.pricePerNight * stay.nights,
    }));
  return { hotel: hotelView(store, hotel), stay, rooms };
}
function hotelRooms(store, id, query = {}) {
  const hotel = getHotelOr404(store, id);
  const stay = requireStay(query.checkIn, query.checkOut);
  return {
    stay,
    rooms: roomsOf(store, hotel.id).map((room) => roomView(room, {
      availableUnits: availableUnits(store, room, stay.checkIn, stay.checkOut),
    })),
  };
}

// ---- Admin CRUD -----------------------------------------------------------
function cleanAmenities(value, fallback) {
  if (value === undefined) return fallback;
  const list = Array.isArray(value) ? value : String(value).split(',');
  const cleaned = list.map((s) => String(s).trim()).filter(Boolean);
  const unknown = cleaned.filter((a) => !AMENITIES.includes(a));
  if (unknown.length) throw badRequest(`Unknown amenities: ${unknown.join(', ')}`);
  return cleaned;
}
function cleanHotel(store, body, existing = {}) {
  const destinationId = String(body.destinationId ?? existing.destinationId ?? '');
  if (!store.destinations.some((d) => d.id === destinationId)) throw badRequest('destinationId must be a known destination');
  const star = Number(body.star ?? existing.star ?? 3);
  if (!Number.isInteger(star) || star < 1 || star > 5) throw badRequest('star must be an integer 1-5');
  const images = body.images !== undefined
    ? (Array.isArray(body.images) ? body.images : String(body.images).split(',')).map((s) => String(s).trim()).filter(Boolean)
    : existing.images;
  return {
    name: cleanString(body.name ?? existing.name, 'name', { min: 3, max: 100 }),
    destinationId, star,
    area: cleanString(body.area ?? existing.area, 'area', { max: 80 }),
    address: cleanString(body.address ?? existing.address ?? '', 'address', { min: 0, max: 160 }),
    description: cleanString(body.description ?? existing.description ?? '', 'description', { min: 0, max: 1000 }),
    amenities: cleanAmenities(body.amenities, existing.amenities || ['Free Wi-Fi']),
    images: images && images.length ? images : existing.images || [],
    featured: boolOr(body.featured, existing.featured ?? false),
    active: boolOr(body.active, existing.active ?? true),
    checkInTime: cleanString(body.checkInTime ?? existing.checkInTime ?? '14:00', 'checkInTime', { max: 5 }),
    checkOutTime: cleanString(body.checkOutTime ?? existing.checkOutTime ?? '12:00', 'checkOutTime', { max: 5 }),
    policies: existing.policies || ['Valid NID or passport required at check-in'],
  };
}
function createHotel(store, body) {
  requireFields(body, ['name', 'destinationId', 'area']);
  const hotel = { id: createId('hotel'), demo: false, ...cleanHotel(store, body) };
  if (!hotel.images.length) hotel.images = [store.hotels[0].images[0]];
  store.hotels.push(hotel);
  return hotelView(store, hotel);
}
function updateHotel(store, id, body) {
  const hotel = getHotelOr404(store, id);
  Object.assign(hotel, cleanHotel(store, body, hotel));
  return hotelView(store, hotel);
}
function deleteHotel(store, id) {
  const hotel = getHotelOr404(store, id);
  const active = store.bookings.some((b) => b.hotelId === id && ['confirmed', 'pending', 'checked-in'].includes(b.status));
  if (active) throw conflict('Hotel has active bookings — deactivate it instead of deleting');
  store.hotels = store.hotels.filter((h) => h.id !== id);
  store.rooms = store.rooms.filter((r) => r.hotelId !== id);
  store.wishlist = store.wishlist.filter((w) => w.hotelId !== id);
  return { ok: true, deleted: hotel.id };
}
function cleanRoom(body, existing = {}) {
  const capacity = Number(body.capacity ?? existing.capacity ?? 2);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 12) throw badRequest('capacity must be an integer 1-12');
  const totalUnits = Number(body.totalUnits ?? existing.totalUnits ?? 1);
  if (!Number.isInteger(totalUnits) || totalUnits < 1 || totalUnits > 200) throw badRequest('totalUnits must be an integer 1-200');
  return {
    name: cleanString(body.name ?? existing.name, 'name', { min: 3, max: 80 }),
    type: cleanString(body.type ?? existing.type ?? 'Room', 'type', { max: 30 }),
    pricePerNight: Math.round(positiveNumber(body.pricePerNight ?? existing.pricePerNight, 'pricePerNight')),
    capacity, totalUnits,
    beds: cleanString(body.beds ?? existing.beds ?? '1 King Bed', 'beds', { max: 60 }),
    sizeSqft: Math.round(positiveNumber(body.sizeSqft ?? existing.sizeSqft ?? 300, 'sizeSqft')),
    breakfast: boolOr(body.breakfast, existing.breakfast ?? false),
    refundable: boolOr(body.refundable, existing.refundable ?? true),
    active: boolOr(body.active, existing.active ?? true),
    image: cleanString(body.image ?? existing.image ?? '', 'image', { min: 0, max: 300 }),
    perks: existing.perks || ['Free Wi-Fi', 'Air conditioning'],
  };
}
function createRoom(store, hotelId, body) {
  const hotel = getHotelOr404(store, hotelId);
  requireFields(body, ['name', 'pricePerNight']);
  const room = { id: createId('room'), hotelId: hotel.id, demoOccupancy: false, ...cleanRoom(body) };
  if (!room.image) room.image = hotel.images[0];
  store.rooms.push(room);
  return roomView(room);
}
function updateRoom(store, id, body) {
  const room = getRoomOr404(store, id);
  Object.assign(room, cleanRoom(body, room));
  return roomView(room);
}
function deleteRoom(store, id) {
  const room = getRoomOr404(store, id);
  const active = store.bookings.some((b) => b.roomId === id && ['confirmed', 'pending', 'checked-in'].includes(b.status));
  if (active) throw conflict('Room has active bookings — deactivate it instead of deleting');
  store.rooms = store.rooms.filter((r) => r.id !== id);
  return { ok: true, deleted: room.id };
}
module.exports = {
  listDestinations, searchHotels, hotelDetail, hotelRooms,
  createHotel, updateHotel, deleteHotel, createRoom, updateRoom, deleteRoom,
  getHotelOr404, getRoomOr404, availableUnits, roomsOf,
};
