import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  role: text('role').notNull().default('customer'), // customer, venue_owner, admin
  avatarUrl: text('avatar_url'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

// Venues table
export const venues = sqliteTable('venues', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  description: text('description'),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  zipCode: text('zip_code').notNull(),
  latitude: real('latitude'),
  longitude: real('longitude'),
  capacity: integer('capacity').notNull(),
  pricePerHour: real('price_per_hour').notNull(),
  amenities: text('amenities'), // JSON array
  rules: text('rules'),
  venueType: text('venue_type'),
  isActive: integer('is_active').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

// Events table
export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  venueId: text('venue_id').notNull().references(() => venues.id),
  organizerId: text('organizer_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  description: text('description'),
  eventType: text('event_type').notNull(),
  startTime: integer('start_time').notNull(),
  endTime: integer('end_time').notNull(),
  expectedAttendees: integer('expected_attendees').notNull(),
  ticketPrice: real('ticket_price').notNull().default(0),
  maxCapacity: integer('max_capacity').notNull(),
  isPublic: integer('is_public').notNull().default(1),
  status: text('status').notNull().default('draft'), // draft, published, cancelled, completed
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

// Bookings table
export const bookings = sqliteTable('bookings', {
  id: text('id').primaryKey(),
  eventId: text('event_id').references(() => events.id),
  userId: text('user_id').notNull().references(() => users.id),
  venueId: text('venue_id').notNull().references(() => venues.id),
  bookingType: text('booking_type').notNull(), // hourly, full_event
  startTime: integer('start_time').notNull(),
  endTime: integer('end_time').notNull(),
  totalHours: real('total_hours').notNull(),
  hourlyRate: real('hourly_rate').notNull(),
  totalAmount: real('total_amount').notNull(),
  status: text('status').notNull().default('pending'), // pending, confirmed, cancelled, completed
  paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid, paid, refunded
  notes: text('notes'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

// Reviews table
export const reviews = sqliteTable('reviews', {
  id: text('id').primaryKey(),
  venueId: text('venue_id').notNull().references(() => venues.id),
  userId: text('user_id').notNull().references(() => users.id),
  bookingId: text('booking_id').references(() => bookings.id),
  rating: integer('rating').notNull(), // 1-5
  comment: text('comment'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

// Venue Images table
export const venueImages = sqliteTable('venue_images', {
  id: text('id').primaryKey(),
  venueId: text('venue_id').notNull().references(() => venues.id),
  imageUrl: text('image_url').notNull(),
  isPrimary: integer('is_primary').notNull().default(0),
  createdAt: integer('created_at').notNull()
});

// Refresh Tokens table (for JWT refresh token management)
export const refreshTokens = sqliteTable('refresh_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  token: text('token').notNull().unique(),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull()
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  venues: many(venues),
  events: many(events),
  bookings: many(bookings),
  reviews: many(reviews),
  refreshTokens: many(refreshTokens)
}));

export const venuesRelations = relations(venues, ({ one, many }) => ({
  owner: one(users, {
    fields: [venues.ownerId],
    references: [users.id]
  }),
  events: many(events),
  bookings: many(bookings),
  reviews: many(reviews),
  images: many(venueImages)
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  venue: one(venues, {
    fields: [events.venueId],
    references: [venues.id]
  }),
  organizer: one(users, {
    fields: [events.organizerId],
    references: [users.id]
  }),
  bookings: many(bookings)
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  event: one(events, {
    fields: [bookings.eventId],
    references: [events.id]
  }),
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id]
  }),
  venue: one(venues, {
    fields: [bookings.venueId],
    references: [venues.id]
  }),
  review: one(reviews, {
    fields: [bookings.id],
    references: [reviews.bookingId]
  })
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  venue: one(venues, {
    fields: [reviews.venueId],
    references: [venues.id]
  }),
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id]
  }),
  booking: one(bookings, {
    fields: [reviews.bookingId],
    references: [bookings.id]
  })
}));

export const venueImagesRelations = relations(venueImages, ({ one }) => ({
  venue: one(venues, {
    fields: [venueImages.venueId],
    references: [venues.id]
  })
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, {
    fields: [refreshTokens.userId],
    references: [users.id]
  })
}));
