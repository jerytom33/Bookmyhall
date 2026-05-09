import { jest } from '@jest/globals';
import request from 'supertest';
import buildApp from '../src/app.js';
import { db } from '../src/db/index.js';
import { users, venues, events, bookings, refreshTokens } from '../src/db/schema.js';

describe('Bookings API', () => {
  let app;
  let ownerToken;
  let ownerUser;
  let customerToken;
  let customerUser;
  let customer2Token;
  let customer2User;
  let venueId;
  let eventId;
  const now = Math.floor(Date.now() / 1000);
  const tomorrow = now + 86400;
  const dayAfterTomorrow = now + 172800;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await db.delete(bookings);
    await db.delete(events);
    await db.delete(venues);
    await db.delete(refreshTokens);
    await db.delete(users);

    // Create a venue owner
    const ownerRes = await request(app.server)
      .post('/api/auth/register')
      .send({
        email: 'owner@example.com',
        password: 'password123',
        name: 'Venue Owner'
      });
    ownerToken = ownerRes.body.accessToken;
    ownerUser = ownerRes.body.user;

    // Create first customer
    const customerRes = await request(app.server)
      .post('/api/auth/register')
      .send({
        email: 'customer@example.com',
        password: 'password123',
        name: 'Customer One'
      });
    customerToken = customerRes.body.accessToken;
    customerUser = customerRes.body.user;

    // Create second customer
    const customer2Res = await request(app.server)
      .post('/api/auth/register')
      .send({
        email: 'customer2@example.com',
        password: 'password123',
        name: 'Customer Two'
      });
    customer2Token = customer2Res.body.accessToken;
    customer2User = customer2Res.body.user;

    // Create a venue
    const venueRes = await request(app.server)
      .post('/api/venues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Test Venue',
        address: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        capacity: 200,
        pricePerHour: 50.00
      });
    venueId = venueRes.body.venue.id;

    // Create an event
    const eventRes = await request(app.server)
      .post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        venueId,
        title: 'Test Event',
        description: 'A test event',
        eventType: 'Conference',
        startTime: tomorrow,
        endTime: dayAfterTomorrow,
        expectedAttendees: 100,
        ticketPrice: 25.00,
        maxCapacity: 150,
        isPublic: true
      });
    eventId = eventRes.body.event.id;
  });

  const getValidBooking = (overrides = {}) => ({
    venueId,
    bookingType: 'hourly',
    startTime: tomorrow + 3600, // 1 hour after tomorrow
    endTime: tomorrow + 7200,  // 2 hours after tomorrow
    ...overrides
  });

  describe('GET /api/bookings', () => {
    it('should return empty list when no bookings exist', async () => {
      const response = await request(app.server)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it('should return user bookings', async () => {
      // Create a booking
      await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      const response = await request(app.server)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].venueId).toBe(venueId);
    });

    it('should filter bookings by venue', async () => {
      await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      const response = await request(app.server)
        .get(`/api/bookings?venueId=${venueId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
    });

    it('should filter bookings by status', async () => {
      await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      const response = await request(app.server)
        .get('/api/bookings?status=pending')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);

      const confirmedResponse = await request(app.server)
        .get('/api/bookings?status=confirmed')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(confirmedResponse.body.data.length).toBe(0);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .get('/api/bookings');

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/bookings/:id', () => {
    let bookingId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());
      bookingId = createRes.body.booking.id;
    });

    it('should return booking by ID for booking owner', async () => {
      const response = await request(app.server)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.id).toBe(bookingId);
    });

    it('should return booking by ID for venue owner', async () => {
      const response = await request(app.server)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent booking', async () => {
      const response = await request(app.server)
        .get('/api/bookings/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(404);
    });

    it('should fail for unauthorized user', async () => {
      const response = await request(app.server)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customer2Token}`);

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /api/bookings', () => {
    it('should create booking with valid data', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      expect(response.statusCode).toBe(201);
      expect(response.body.booking.venueId).toBe(venueId);
      expect(response.body.booking.status).toBe('pending');
      expect(response.body.booking.totalAmount).toBe(50 * 1); // 1 hour at $50/hour
    });

    it('should create booking with event', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking({ eventId }));

      expect(response.statusCode).toBe(201);
      expect(response.body.booking.eventId).toBe(eventId);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .send(getValidBooking());

      expect(response.statusCode).toBe(401);
    });

    it('should fail with non-existent venue', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking({ venueId: '00000000-0000-0000-0000-000000000000' }));

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Venue not found');
    });

    it('should fail when end time is before start time', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking({
          startTime: tomorrow + 7200,
          endTime: tomorrow + 3600
        }));

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('End time must be after start time');
    });

    it('should calculate total amount correctly', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking({
          startTime: tomorrow + 3600,
          endTime: tomorrow + 10800 // 2 hours later
        }));

      expect(response.statusCode).toBe(201);
      expect(response.body.booking.totalHours).toBe(2);
      expect(response.body.booking.totalAmount).toBe(100); // 2 hours at $50/hour
      expect(response.body.booking.hourlyRate).toBe(50);
    });

    it('should set payment status to unpaid', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      expect(response.statusCode).toBe(201);
      expect(response.body.booking.paymentStatus).toBe('unpaid');
    });

    it('should allow booking with bookingType full_event', async () => {
      const response = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking({ bookingType: 'full_event' }));

      expect(response.statusCode).toBe(201);
      expect(response.body.booking.bookingType).toBe('full_event');
    });
  });

  describe('PUT /api/bookings/:id', () => {
    let bookingId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());
      bookingId = createRes.body.booking.id;
    });

    it('should update booking times', async () => {
      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          startTime: tomorrow + 7200,
          endTime: tomorrow + 10800
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.totalHours).toBe(1); // 1 hour
    });

    it('should update booking notes', async () => {
      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ notes: 'Updated notes' });

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.notes).toBe('Updated notes');
    });

    it('should fail to update cancelled booking', async () => {
      // Cancel the booking first
      await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ notes: 'New notes' });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Cannot update booking');
    });

    it('should fail to update completed booking', async () => {
      // Confirm and complete the booking
      await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      await request(app.server)
        .post(`/api/bookings/${bookingId}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ notes: 'New notes' });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Cannot update booking');
    });

    it('should fail for unauthorized user', async () => {
      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({ notes: 'Hacked notes' });

      expect(response.statusCode).toBe(403);
    });

    it('should recalculate amount when times change', async () => {
      const response = await request(app.server)
        .put(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          startTime: tomorrow + 3600,
          endTime: tomorrow + 14400 // 3 hours instead of 1
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.totalHours).toBe(3);
      expect(response.body.booking.totalAmount).toBe(150); // 3 hours at $50/hour
    });
  });

  describe('DELETE /api/bookings/:id', () => {
    let bookingId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());
      bookingId = createRes.body.booking.id;
    });

    it('should cancel booking as booking owner', async () => {
      const response = await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Booking cancelled successfully');

      // Verify booking is cancelled
      const getRes = await request(app.server)
        .get(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(getRes.body.booking.status).toBe('cancelled');
    });

    it('should cancel booking as venue owner', async () => {
      const response = await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(200);
    });

    it('should fail for unauthorized user', async () => {
      const response = await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customer2Token}`);

      expect(response.statusCode).toBe(403);
    });

    it('should fail for already cancelled booking', async () => {
      // Cancel first
      await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      // Try to cancel again
      const response = await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Booking is already cancelled');
    });

    it('should fail for completed booking', async () => {
      // Confirm and complete
      await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      await request(app.server)
        .post(`/api/bookings/${bookingId}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      const response = await request(app.server)
        .delete(`/api/bookings/${bookingId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Cannot cancel a completed booking');
    });
  });

  describe('POST /api/bookings/:id/confirm', () => {
    let bookingId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());
      bookingId = createRes.body.booking.id;
    });

    it('should confirm booking as venue owner', async () => {
      const response = await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.status).toBe('confirmed');
    });

    it('should fail to confirm as customer', async () => {
      const response = await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(403);
      expect(response.body.message).toBe('Only venue owner can confirm bookings');
    });

    it('should fail to confirm already confirmed booking', async () => {
      await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      const response = await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Cannot confirm booking');
    });

    it('should fail for non-existent booking', async () => {
      const response = await request(app.server)
        .post('/api/bookings/00000000-0000-0000-0000-000000000000/confirm')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/bookings/:id/complete', () => {
    let bookingId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());
      bookingId = createRes.body.booking.id;

      // Confirm the booking first
      await request(app.server)
        .post(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);
    });

    it('should complete booking as venue owner', async () => {
      const response = await request(app.server)
        .post(`/api/bookings/${bookingId}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.booking.status).toBe('completed');
    });

    it('should fail to complete as customer', async () => {
      const response = await request(app.server)
        .post(`/api/bookings/${bookingId}/complete`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should fail to complete unconfirmed booking', async () => {
      // Create a new unconfirmed booking
      const createRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      const response = await request(app.server)
        .post(`/api/bookings/${createRes.body.booking.id}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Cannot complete booking');
    });
  });

  describe('Double-booking prevention', () => {
    it('should allow overlapping bookings for different venues', async () => {
      // Create another venue
      const venue2Res = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Second Venue',
          address: '456 Test St',
          city: 'Test City',
          state: 'TS',
          zipCode: '12345',
          capacity: 100,
          pricePerHour: 75.00
        });

      const booking1 = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(getValidBooking());

      const booking2 = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customer2Token}`)
        .send(getValidBooking({ venueId: venue2Res.body.venue.id }));

      expect(booking1.statusCode).toBe(201);
      expect(booking2.statusCode).toBe(201);
    });
  });
});