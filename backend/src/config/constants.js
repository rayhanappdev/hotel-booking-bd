// Shared domain constants for ThakunBD.
module.exports = {
  APP_NAME: 'ThakunBD',
  CURRENCY: 'BDT',
  TAX_RATE: 0.10,          // 10% VAT on the room subtotal
  SERVICE_RATE: 0.05,      // 5% service charge on the room subtotal
  MAX_ROOMS_PER_BOOKING: 5,
  MAX_GUESTS: 12,
  MAX_NIGHTS: 30,
  AMENITIES: ['Free Wi-Fi', 'Breakfast', 'Swimming Pool', 'Gym', 'Spa', 'Restaurant',
    'Room Service', 'Parking', 'Airport Shuttle', 'Beach Access', 'Family Rooms',
    'Air Conditioning', 'Business Centre', 'Laundry', 'Sea View', 'River View'],
  PAYMENT_METHODS: ['bKash', 'Nagad', 'Card', 'Cash on Arrival'],
  BOOKING_STATUSES: ['confirmed', 'pending', 'cancelled', 'completed', 'checked-in'],
  // Refund policy: [minimum whole days before check-in, refund % of amount paid]
  REFUND_POLICY: [[7, 90], [3, 75], [1, 50], [0, 25]],
};
