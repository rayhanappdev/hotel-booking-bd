# ThakunBD — Hotel Booking System for Bangladesh

Search hotels across Bangladesh, compare rooms with live availability, book with a
voucher code, and manage everything from a separate admin console.
**Zero-dependency** Node.js backend + vanilla JS SPA frontend — no `npm install` needed.

> Demo project: hotel listings, prices, photos (Unsplash placeholders) and payments
> (bKash / Nagad / Card / Cash on Arrival) are simulated. Data is in-memory and
> resets on server restart.

## Features

**Guests**
- 10 destinations (Dhaka, Cox's Bazar, Sylhet, Chattogram, Khulna, Rajshahi,
  Barishal, Rangamati, Saint Martin, Kuakata) and 15 demo hotels with 45 room types
- Search with filters: destination, check-in/out dates, guests, price range,
  star rating, amenities, keyword — plus sorting (price, rating, stars, recommended)
- Hotel pages with gallery, amenities, policies, room availability per stay
  (deterministic demo occupancy + real booking conflicts), and guest reviews
- Transparent price quote: nights × rate + 10% VAT + 5% service charge − coupon
- Booking with instant voucher code (`TBDxxxxxx`), my-bookings, code + phone
  lookup, printable voucher, cancellation with refund policy bands
  (90% at 7+ days, 75% at 3+, 50% at 1+, 25% same day; non-refundable rooms 0%)
- Wishlist, reviews with rating aggregation, register/login (scrypt-hashed
  passwords, BD phone validation), dark/light theme

**Admin console** (separate sidebar UI)
- Dashboard: revenue, bookings, occupancy for the next 7 nights, average rating,
  7-day revenue SVG chart, popular destinations, recent bookings
- Hotels & rooms CRUD (modal forms, amenity picker, delete guards for active bookings)
- Booking management with status workflow and search/filter
- Coupon CRUD (percent/fixed, min spend, max discount, expiry)

## Tech stack

- **Backend:** Node.js ≥ 18, built-in `http` only — layered
  `config / utils / data / models / middleware / services / controllers / routes`
- **Frontend:** Vanilla JS ES modules, hash router, CSS design system (dark/light)
- **Tests:** `node:test` over real HTTP (34 tests)
- **Auth:** scrypt password hashing + opaque bearer session tokens

## Folder structure

```
hotel-booking-bd/
├── package.json                  # start / test scripts
├── .env.example
├── backend/
│   ├── server.js                 # API + static frontend server
│   ├── package.json
│   ├── src/
│   │   ├── config/               # env, constants (tax, refund policy, amenities)
│   │   ├── utils/                # errors, http, validate (BD phone), security, dates
│   │   ├── data/seed.js          # destinations, hotels, rooms, users, bookings, reviews
│   │   ├── models/               # in-memory store + serializers
│   │   ├── middleware/           # auth (roles), CORS, error handler
│   │   ├── services/             # auth, hotels/availability, bookings, coupons,
│   │   │                         # reviews, wishlist, stats
│   │   ├── controllers/          # thin HTTP layer per resource
│   │   └── routes/               # tiny :param router + route table (39 endpoints)
│   └── tests/                    # node:test suites (auth, hotels, bookings, admin)
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── app.js                # shell + hash router
        ├── components/           # icons, UI states, hotel card, SVG chart
        ├── pages/                # home, search, hotel, bookings, wishlist, auth, admin
        ├── services/             # API client, session/theme state
        ├── utils/                # DOM helpers, formatting (৳, dates)
        └── styles/               # base, layout, components, pages, console
```

## How to run

```bash
node backend/server.js        # or: npm start
# open http://127.0.0.1:4200
npm test                      # 34 backend tests
```

Optional environment variables (see `.env.example`): `PORT`, `HOST`,
`SESSION_TTL_HOURS`, `FRONTEND_DIR`.

### Demo accounts

| Role  | Email                | Password  |
|-------|----------------------|-----------|
| Admin | `admin@thakunbd.demo` | `admin123` |
| Guest | `guest@thakunbd.demo` | `guest123` |

Demo coupons: `WELCOME10` (10% off, max ৳1,500), `BEACH500` (৳500 off ৳5,000+),
`FAMILY15` (15% off, max ৳2,500).

## API overview (39 endpoints)

```
GET    /api/health                     GET    /api/meta
GET    /api/destinations
POST   /api/auth/register|login|logout GET    /api/auth/me
PATCH  /api/auth/profile
GET    /api/hotels/search              GET    /api/hotels
GET    /api/hotels/:id                 GET    /api/hotels/:id/rooms
POST   /api/hotels            (admin)  PUT    /api/hotels/:id        (admin)
DELETE /api/hotels/:id        (admin)  POST   /api/hotels/:id/rooms  (admin)
PUT    /api/rooms/:id         (admin)  DELETE /api/rooms/:id         (admin)
POST   /api/bookings/quote             POST   /api/bookings
GET    /api/bookings/my                GET    /api/bookings/lookup?code=&phone=
GET    /api/bookings/:id               POST   /api/bookings/:id/cancel
GET    /api/coupons                    POST   /api/coupons/validate
POST   /api/coupons           (admin)  PUT    /api/coupons/:id       (admin)
DELETE /api/coupons/:id       (admin)
GET    /api/reviews                    POST   /api/reviews
DELETE /api/reviews/:id
GET    /api/wishlist                   POST   /api/wishlist/:hotelId
DELETE /api/wishlist/:hotelId
GET    /api/admin/stats       (admin)  GET    /api/admin/users       (admin)
GET    /api/admin/bookings    (admin)  PATCH  /api/admin/bookings/:id/status (admin)
```

## Screenshots

Run the app and open the home page, a hotel page (e.g. Sea Pearl Beach Resort),
My bookings, and the admin console (`#/admin`) — screenshots welcome in PRs.

## Author

**Md Rabbi Rayhan** — MIT License.
