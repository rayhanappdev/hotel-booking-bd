// Seed data for ThakunBD. All hotels, prices and payments are DEMO data.
// Images are stable Unsplash photo URLs used as demo placeholders only.
const { hashPassword } = require('../utils/security');
const { addDays, todayString } = require('../utils/dates');

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;
const HOTEL_IMGS = [
  'photo-1566073771259-6a8506099945', 'photo-1582719508461-905c673771fd',
  'photo-1571896349842-33c89424de2d', 'photo-1520250497591-112f2f40a3f4',
  'photo-1551882547-ff40c63fe5fa', 'photo-1542314831-068cd1dbfeeb',
  'photo-1445019980597-93fa8acb246c', 'photo-1578683010236-d716f9a3f461',
  'photo-1590490360182-c33d57733427', 'photo-1611892440504-42a792e24d32',
  'photo-1596394516093-501ba68a0ba6', 'photo-1568084680786-a84f91d1153c',
  'photo-1517840901100-8179e982acb7', 'photo-1455587734955-081b22074882',
  'photo-1584132967334-10e028bd69f7', 'photo-1571003123894-1f0594d2b5d9',
];
const ROOM_IMGS = [
  'photo-1611892440504-42a792e24d32', 'photo-1590490360182-c33d57733427',
  'photo-1631049307264-da0ec9d70304', 'photo-1598928506311-c55ded91a20c',
  'photo-1582719478250-c89cae4dc85b', 'photo-1591088398332-8a7791972843',
];

function buildSeed() {
  const today = todayString();
  const destinations = [
    ['dhaka', 'Dhaka', 'Dhaka Division', 'Capital city stays — Gulshan, Banani, Dhanmondi & Old Dhaka', 0],
    ['coxs-bazar', "Cox's Bazar", 'Chattogram Division', 'World\'s longest sea beach — Marine Drive & Kolatoli hotels', 2],
    ['sylhet', 'Sylhet', 'Sylhet Division', 'Tea gardens, Ratargul swamp forest & Jaflong day trips', 6],
    ['chattogram', 'Chattogram', 'Chattogram Division', 'Port city comfort near Agrabad, GEC & Patenga beach', 4],
    ['khulna', 'Khulna', 'Khulna Division', 'Gateway to the Sundarbans mangrove forest', 8],
    ['rajshahi', 'Rajshahi', 'Rajshahi Division', 'Silk city on the Padma — mango season specials', 10],
    ['barishal', 'Barishal', 'Barishal Division', 'River city — floating guava markets & Kuakata route', 12],
    ['rangamati', 'Rangamati', 'Chattogram Division', 'Kaptai Lake hill-tract resorts & houseboats', 3],
    ['saint-martin', 'Saint Martin', 'Chattogram Division', 'Coral island escapes — book early in season', 7],
    ['kuakata', 'Kuakata', 'Barishal Division', 'Sunrise AND sunset over the Bay of Bengal', 9],
  ].map(([id, name, division, tagline, i]) => ({
    id, name, division, tagline, image: img(HOTEL_IMGS[i % HOTEL_IMGS.length]), demo: true,
  }));

  // [id, name, destinationId, area, star, featured, amenities, basePrice]
  const hotelRows = [
    ['hotel-dhaka-grand', 'Dhaka Grand Palace', 'dhaka', 'Gulshan-1', 5, true,
      ['Free Wi-Fi', 'Breakfast', 'Swimming Pool', 'Gym', 'Spa', 'Restaurant', 'Room Service', 'Parking', 'Airport Shuttle', 'Air Conditioning', 'Business Centre'], 8500],
    ['hotel-banani-suites', 'Banani Lake View Suites', 'dhaka', 'Banani', 4, true,
      ['Free Wi-Fi', 'Breakfast', 'Restaurant', 'Parking', 'Air Conditioning', 'Business Centre', 'Laundry'], 5200],
    ['hotel-dhanmondi-inn', 'Dhanmondi Comfort Inn', 'dhaka', 'Dhanmondi 27', 3, false,
      ['Free Wi-Fi', 'Breakfast', 'Family Rooms', 'Air Conditioning', 'Laundry'], 3400],
    ['hotel-cox-sea-pearl', 'Sea Pearl Beach Resort', 'coxs-bazar', 'Marine Drive', 5, true,
      ['Free Wi-Fi', 'Breakfast', 'Swimming Pool', 'Spa', 'Restaurant', 'Room Service', 'Beach Access', 'Sea View', 'Family Rooms', 'Air Conditioning'], 9800],
    ['hotel-cox-kolatoli', 'Kolatoli Beach Hotel', 'coxs-bazar', 'Kolatoli', 3, false,
      ['Free Wi-Fi', 'Restaurant', 'Beach Access', 'Family Rooms', 'Air Conditioning', 'Parking'], 3200],
    ['hotel-sylhet-tea', 'Tea Garden Resort Sylhet', 'sylhet', 'Malnichhara', 4, true,
      ['Free Wi-Fi', 'Breakfast', 'Swimming Pool', 'Restaurant', 'Parking', 'Family Rooms', 'Air Conditioning'], 5600],
    ['hotel-sylhet-city', 'Sylhet City Inn', 'sylhet', 'Zindabazar', 3, false,
      ['Free Wi-Fi', 'Breakfast', 'Air Conditioning', 'Laundry', 'Room Service'], 2900],
    ['hotel-ctg-port', 'Port City Grand Hotel', 'chattogram', 'Agrabad', 4, false,
      ['Free Wi-Fi', 'Breakfast', 'Gym', 'Restaurant', 'Parking', 'Air Conditioning', 'Business Centre'], 4800],
    ['hotel-ctg-patenga', 'Patenga Sea Breeze Hotel', 'chattogram', 'Patenga', 3, false,
      ['Free Wi-Fi', 'Restaurant', 'Sea View', 'Family Rooms', 'Parking'], 2600],
    ['hotel-khulna-river', 'Khulna River View Hotel', 'khulna', 'Sonadanga', 3, false,
      ['Free Wi-Fi', 'Breakfast', 'Restaurant', 'River View', 'Air Conditioning', 'Parking'], 2800],
    ['hotel-rajshahi-padma', 'Padma Riverside Hotel', 'rajshahi', 'Shaheb Bazar', 4, false,
      ['Free Wi-Fi', 'Breakfast', 'Restaurant', 'River View', 'Air Conditioning', 'Business Centre'], 3900],
    ['hotel-barishal-grand', 'Barishal Grand Hotel', 'barishal', 'Sadar Road', 3, false,
      ['Free Wi-Fi', 'Breakfast', 'Family Rooms', 'Air Conditioning', 'Parking'], 2400],
    ['hotel-rangamati-lake', 'Kaptai Lake Resort', 'rangamati', 'Reserve Bazar', 4, true,
      ['Free Wi-Fi', 'Breakfast', 'Restaurant', 'Family Rooms', 'Parking', 'River View'], 4500],
    ['hotel-martin-coral', 'Coral Island Beach Resort', 'saint-martin', 'West Beach', 4, true,
      ['Breakfast', 'Restaurant', 'Beach Access', 'Sea View', 'Family Rooms'], 6200],
    ['hotel-kuakata-sun', 'Kuakata Sunrise Hotel', 'kuakata', 'Sea Beach Road', 3, false,
      ['Free Wi-Fi', 'Restaurant', 'Beach Access', 'Sea View', 'Family Rooms', 'Parking'], 2700],
  ];
  const hotels = hotelRows.map(([id, name, destinationId, area, star, featured, amenities, base], idx) => {
    const dest = destinations.find((d) => d.id === destinationId);
    return {
      id, name, destinationId, area, star, featured, amenities, active: true, demo: true,
      address: `${area}, ${dest.name}, Bangladesh`,
      description: `${name} is a demo ${star}-star property in ${area}, ${dest.name}. ` +
        'Comfortable rooms, friendly local hospitality and easy access to nearby attractions. ' +
        'Listing, prices and photos are demo data for this open-source project.',
      images: [0, 1, 2].map((k) => img(HOTEL_IMGS[(idx + k * 5) % HOTEL_IMGS.length])),
      checkInTime: '14:00', checkOutTime: '12:00',
      policies: ['Check-in from 2:00 PM, check-out by 12:00 PM',
        'Valid NID or passport required at check-in',
        'Free cancellation per the refund policy on refundable rooms'],
      basePrice: base,
    };
  });

  // Three room types per hotel, priced off the hotel base price.
  const roomTemplates = [
    ['Deluxe King Room', 1.0, 2, '1 King Bed', 320, true, true, 8],
    ['Family Twin Room', 1.35, 4, '2 Queen Beds', 450, true, true, 6],
    ['Executive Suite', 1.9, 3, '1 King Bed + Sofa Bed', 620, true, false, 4],
  ];
  const rooms = [];
  hotels.forEach((hotel, hi) => {
    roomTemplates.forEach(([name, mult, capacity, beds, size, breakfast, refundable, units], ri) => {
      rooms.push({
        id: `room-${hotel.id.replace('hotel-', '')}-${ri + 1}`,
        hotelId: hotel.id, name, type: name.split(' ').slice(-1)[0] === 'Suite' ? 'Suite' : 'Room',
        pricePerNight: Math.round((hotel.basePrice * mult) / 100) * 100,
        capacity, beds, sizeSqft: size + hi * 5, breakfast, refundable,
        totalUnits: units, active: true, demoOccupancy: true,
        image: img(ROOM_IMGS[(hi + ri) % ROOM_IMGS.length]),
        perks: [breakfast ? 'Breakfast included' : 'Room only',
          refundable ? 'Free cancellation (policy applies)' : 'Non-refundable rate',
          'Free Wi-Fi', 'Air conditioning', 'Hot shower'],
      });
    });
  });
  hotels.forEach((h) => delete h.basePrice);

  const users = [
    { id: 'user-admin', name: 'ThakunBD Admin', email: 'admin@thakunbd.demo', phone: '01710000001', role: 'admin', passwordHash: hashPassword('admin123') },
    { id: 'user-guest', name: 'Demo Guest', email: 'guest@thakunbd.demo', phone: '01810000002', role: 'guest', passwordHash: hashPassword('guest123') },
    { id: 'user-rahim', name: 'Rahim Uddin', email: 'rahim@example.com', phone: '01910000003', role: 'guest', passwordHash: hashPassword('guest123') },
    { id: 'user-nusrat', name: 'Nusrat Jahan', email: 'nusrat@example.com', phone: '01610000004', role: 'guest', passwordHash: hashPassword('guest123') },
  ];

  const coupons = [
    { id: 'coupon-welcome', code: 'WELCOME10', description: '10% off your first stay (max ৳1,500)', discountType: 'percent', value: 10, minSpend: 2000, maxDiscount: 1500, active: true, expiresAt: addDays(today, 90) },
    { id: 'coupon-beach', code: 'BEACH500', description: 'Flat ৳500 off stays of ৳5,000+', discountType: 'fixed', value: 500, minSpend: 5000, maxDiscount: 500, active: true, expiresAt: addDays(today, 60) },
    { id: 'coupon-family', code: 'FAMILY15', description: '15% off family trips (max ৳2,500)', discountType: 'percent', value: 15, minSpend: 8000, maxDiscount: 2500, active: true, expiresAt: addDays(today, 45) },
    { id: 'coupon-expired', code: 'OLDDEAL', description: 'Expired demo coupon', discountType: 'percent', value: 20, minSpend: 1000, maxDiscount: 1000, active: true, expiresAt: addDays(today, -1) },
  ];

  // Sample bookings spread over the past week (createdAt) with upcoming stays.
  const bookingRows = [
    ['user-guest', 'hotel-cox-sea-pearl', 1, 3, 2, 2, 'bKash', 'confirmed', 0],
    ['user-rahim', 'hotel-dhaka-grand', 1, 5, 2, 2, 'Card', 'confirmed', 1],
    ['user-nusrat', 'hotel-sylhet-tea', 2, 7, 3, 4, 'Nagad', 'confirmed', 2],
    ['user-guest', 'hotel-martin-coral', 1, 10, 2, 2, 'bKash', 'pending', 3],
    ['user-rahim', 'hotel-rangamati-lake', 2, 4, 2, 3, 'Cash on Arrival', 'confirmed', 4],
    ['user-nusrat', 'hotel-banani-suites', 1, -2, 2, 2, 'Card', 'completed', 5],
    ['user-guest', 'hotel-kuakata-sun', 2, 6, 1, 2, 'Nagad', 'confirmed', 6],
    ['user-rahim', 'hotel-ctg-port', 1, 2, 1, 1, 'bKash', 'cancelled', 2],
  ];
  const bookings = bookingRows.map(([userId, hotelId, roomIdx, inOffset, nights, guests, paymentMethod, status, createdAgo], i) => {
    const room = rooms.find((r) => r.hotelId === hotelId && r.id.endsWith(`-${roomIdx}`));
    const user = users.find((u) => u.id === userId);
    const subtotal = room.pricePerNight * nights;
    const taxes = Math.round(subtotal * 0.10);
    const serviceCharge = Math.round(subtotal * 0.05);
    return {
      id: `booking-seed-${i + 1}`, code: `TBDSEED${i + 1}`, userId, hotelId, roomId: room.id,
      guestName: user.name, guestPhone: user.phone, guestEmail: user.email,
      checkIn: addDays(today, inOffset), checkOut: addDays(today, inOffset + nights),
      nights, guests, roomsCount: 1, paymentMethod, status,
      couponCode: null, subtotal, taxes, serviceCharge, discount: 0,
      total: subtotal + taxes + serviceCharge,
      refundAmount: status === 'cancelled' ? Math.round((subtotal + taxes + serviceCharge) * 0.75) : null,
      specialRequests: '', createdAt: `${addDays(today, -createdAgo)}T10:00:00.000Z`,
    };
  });

  const reviewRows = [
    ['hotel-cox-sea-pearl', 'user-guest', 5, 'Beach at your doorstep', 'Woke up to the sea view, breakfast was fresh and staff helped arrange a boat trip. Best stay in Cox\'s Bazar so far.'],
    ['hotel-cox-sea-pearl', 'user-nusrat', 4, 'Great family resort', 'Pool and beach access kept the kids busy all day. Rooms were clean, Wi-Fi a bit slow in the evening.'],
    ['hotel-dhaka-grand', 'user-rahim', 5, 'Perfect for business trips', 'Quiet rooms in Gulshan, fast check-in and the gym is well equipped. Airport shuttle was on time.'],
    ['hotel-sylhet-tea', 'user-nusrat', 5, 'Tea garden mornings', 'Beautiful green surroundings and very polite staff. Ratargul trip arranged from the front desk.'],
    ['hotel-martin-coral', 'user-guest', 4, 'Island vibes', 'Simple but charming. Seafood dinner on the beach was unforgettable. Book early in season!'],
    ['hotel-rangamati-lake', 'user-rahim', 4, 'Lake view serenity', 'Kaptai Lake sunset from the balcony is something else. Rooms are spacious for families.'],
    ['hotel-banani-suites', 'user-nusrat', 4, 'Comfortable city stay', 'Good location, tasty breakfast, easy parking. Would stay again for Dhaka visits.'],
    ['hotel-kuakata-sun', 'user-guest', 4, 'Sunrise and sunset both!', 'Kuakata is special and this hotel is two minutes from the beach. Friendly manager.'],
    ['hotel-dhanmondi-inn', 'user-rahim', 3, 'Decent budget option', 'Clean and quiet near Dhanmondi Lake. Breakfast is basic but the price is fair.'],
    ['hotel-ctg-port', 'user-nusrat', 4, 'Solid Chattogram base', 'Near Agrabad offices, good restaurant. Check-in took a few minutes but staff were helpful.'],
  ];
  const reviews = reviewRows.map(([hotelId, userId, rating, title, comment], i) => ({
    id: `review-seed-${i + 1}`, hotelId, userId,
    userName: users.find((u) => u.id === userId).name,
    rating, title, comment, stayType: i % 3 === 0 ? 'Family' : i % 3 === 1 ? 'Couple' : 'Business',
    createdAt: `${addDays(today, -(i + 2))}T09:00:00.000Z`,
  }));

  const wishlist = [
    { userId: 'user-guest', hotelId: 'hotel-martin-coral' },
    { userId: 'user-guest', hotelId: 'hotel-sylhet-tea' },
  ];

  return { destinations, hotels, rooms, users, coupons, bookings, reviews, wishlist };
}
module.exports = { buildSeed };
