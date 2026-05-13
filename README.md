# Zvenue - Event & Venue Booking Platform

A comprehensive event and venue booking platform with a mobile app for customers and venue owners, an admin panel for platform management, and a robust backend API.

## 📁 Project Structure

```
BookingHallApp/
├── backend/          # Node.js + Fastify REST API
├── mobile/            # React Native mobile application
└── admin/             # React admin dashboard
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Git
- SQLite (included via Turso for local dev)

---

## ⚙️ Backend Setup

**Location:** `/backend`

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Run the server
npm run dev

# The API will be available at http://localhost:3000
# Health check: http://localhost:3000/api/health
```

**API Endpoints:**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/venues` - List venues
- `POST /api/venues` - Create venue (auth required)
- `GET /api/events` - List events
- `POST /api/bookings` - Create booking (auth required)

See `/backend/src/routes/` for all available endpoints.

---

## 📱 Mobile App Setup

**Location:** `/mobile`

```bash
# Navigate to mobile app
cd mobile

# Install dependencies
npm install

# Start Metro bundler
npx react-native start

# In a new terminal, run on iOS
npx react-native run-ios

# Or run on Android
npx react-native run-android
```

**Features:**
- User authentication (Login/Signup)
- Venue discovery with category filtering
- Venue details with image gallery
- Multi-step booking flow
- User profile and booking history

---

## 🖥️ Admin Panel Setup

**Location:** `/admin`

```bash
# Navigate to admin panel
cd admin

# Install dependencies
npm install

# Start the development server
npm run dev

# Access at http://localhost:5173/admin
# Admin login: /admin/login
```

**Admin Features:**
- Dashboard with platform stats
- Venue management (CRUD)
- Booking management (view, confirm, cancel)
- User management (view, change roles)

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Node.js, Fastify, Drizzle ORM, SQLite/Turso |
| Mobile | React Native, NativeWind, TanStack Query, Zustand |
| Admin | React, Vite, Tailwind CSS, React Router |
| Auth | JWT (access + refresh tokens), Argon2 |

---

## 🔑 Environment Variables

**Backend (`/backend/.env`):**
```env
PORT=3000
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
DATABASE_URL=file:./zvenue.db
```

---

## 📂 Database Schema

- **users** - User accounts with roles (customer, venue_owner, admin)
- **venues** - Venue listings with type, capacity, pricing
- **events** - Events organized at venues
- **bookings** - Reservations with status tracking
- **reviews** - User reviews for venues
- **venue_images** - Venue image gallery
- **refresh_tokens** - JWT refresh token storage

---

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm test

# Tests include:
# - Auth API tests (17 passing)
# - Health check tests
# - Venue CRUD tests
# - Booking tests (with double-booking prevention)
```

---

## 📄 License

MIT License - See LICENSE file for details.

---

Built with ❤️ by the Zvenue Team
