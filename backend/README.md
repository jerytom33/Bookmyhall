# Zvenue Backend

Event & Venue Booking Platform - Backend API

## Quick Start

### Prerequisites
- Node.js 20+

### Installation

```bash
npm install
```

### Database Setup

The backend uses SQLite via Turso. Initialize the database with:

```bash
# Push schema to database
npm run db:push
```

### Running the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server runs on `http://localhost:3000` by default.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | Server port |
| `HOST` | 0.0.0.0 | Server host |
| `DATABASE_URL` | file:./zvenue.db | SQLite database URL |
| `JWT_ACCESS_SECRET` | (dev secret) | JWT access token secret |
| `JWT_REFRESH_SECRET` | (dev secret) | JWT refresh token secret |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/:id` - Update profile
- `PUT /api/users/:id/password` - Change password

### Venues
- `GET /api/venues` - List/search venues
- `GET /api/venues/:id` - Get venue details
- `POST /api/venues` - Create venue
- `PUT /api/venues/:id` - Update venue
- `DELETE /api/venues/:id` - Delete venue
- `GET /api/venues/:id/images` - Get venue images
- `POST /api/venues/:id/images` - Add venue image
- `DELETE /api/venues/:id/images/:imageId` - Delete venue image

### Events
- `GET /api/events` - List/search events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create event
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Cancel event
- `GET /api/events/:id/bookings` - Get event bookings

### Bookings
- `GET /api/bookings` - List user's bookings
- `GET /api/bookings/:id` - Get booking details
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/:id` - Update booking
- `DELETE /api/bookings/:id` - Cancel booking
- `POST /api/bookings/:id/confirm` - Confirm booking (venue owner)
- `POST /api/bookings/:id/complete` - Complete booking

### Reviews
- `GET /api/venues/:venueId/reviews` - Get venue reviews
- `POST /api/venues/:venueId/reviews` - Create review
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review

### Health
- `GET /api/health` - Health check
- `GET /api/info` - API info

## Authentication

The API uses JWT for authentication. Include the access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

Access tokens expire in 15 minutes. Use the refresh endpoint to get new tokens.

## API Response Format

All responses follow this format:

### Success
```json
{
  "data": { ... }
}
```

### List with pagination
```json
{
  "data": [...],
  "pagination": {
    "total": 100,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### Error
```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [...]
}
```

## Testing

```bash
npm test
```

## Project Structure

```
zvenue-backend/
├── src/
│   ├── index.js           # Entry point
│   ├── app.js             # Fastify app setup
│   ├── config/            # Configuration
│   ├── db/                # Database schema & connection
│   ├── routes/            # API routes
│   ├── services/          # Business logic (TODO)
│   ├── middleware/        # Auth middleware
│   ├── utils/             # Helpers (password, jwt)
│   └── plugins/           # Fastify plugins
├── uploads/               # Uploaded files
├── tests/                 # Tests
├── drizzle.config.js      # Drizzle config
└── package.json
```

## Database Schema

See [backend_design.md](../shared/backend_design.md) for full schema details.
