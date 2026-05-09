import { jest } from '@jest/globals';
import request from 'supertest';
import buildApp from '../src/app.js';
import { db } from '../src/db/index.js';
import { users, venues, events, bookings, refreshTokens } from '../src/db/schema.js';

describe('Events API', () => {
  let app;
  let ownerToken;
  let ownerUser;
  let organizerToken;
  let organizerUser;
  let customerToken;
  let customerUser;
  let venueId;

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

    // Create an event organizer
    const organizerRes = await request(app.server)
      .post('/api/auth/register')
      .send({
        email: 'organizer@example.com',
        password: 'password123',
        name: 'Event Organizer'
      });
    organizerToken = organizerRes.body.accessToken;
    organizerUser = organizerRes.body.user;

    // Create a customer
    const customerRes = await request(app.server)
      .post('/api/auth/register')
      .send({
        email: 'customer@example.com',
        password: 'password123',
        name: 'Customer'
      });
    customerToken = customerRes.body.accessToken;
    customerUser = customerRes.body.user;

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
  });

  const getValidEvent = () => ({
    venueId,
    title: 'Test Event',
    description: 'A test event description',
    eventType: 'Conference',
    startTime: Math.floor(Date.now() / 1000) + 86400, // Tomorrow
    endTime: Math.floor(Date.now() / 1000) + 86400 + 7200, // Tomorrow + 2 hours
    expectedAttendees: 100,
    ticketPrice: 25.00,
    maxCapacity: 150,
    isPublic: true
  });

  describe('GET /api/events', () => {
    it('should return empty list when no events exist', async () => {
      const response = await request(app.server)
        .get('/api/events');

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it('should return list of published events for unauthenticated user', async () => {
      // Create and publish event
      const createRes = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());

      await request(app.server)
        .put(`/api/events/${createRes.body.event.id}`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ status: 'published' });

      const response = await request(app.server)
        .get('/api/events');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].title).toBe('Test Event');
    });

    it('should return all events for authenticated user', async () => {
      // Create draft event
      await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());

      const response = await request(app.server)
        .get('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
    });

    it('should filter events by venue', async () => {
      await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());

      const response = await request(app.server)
        .get(`/api/events?venueId=${venueId}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
    });

    it('should search events by title', async () => {
      await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());

      const response = await request(app.server)
        .get('/api/events?search=Test Event');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);

      const notFoundResponse = await request(app.server)
        .get('/api/events?search=NonExistent');

      expect(notFoundResponse.body.data.length).toBe(0);
    });
  });

  describe('GET /api/events/:id', () => {
    let eventId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());
      eventId = createRes.body.event.id;
    });

    it('should return event by ID for organizer', async () => {
      const response = await request(app.server)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.title).toBe('Test Event');
    });

    it('should return 404 for unpublished event to non-organizer', async () => {
      const response = await request(app.server)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(404);
    });

    it('should return 404 for non-existent event', async () => {
      const response = await request(app.server)
        .get('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/events', () => {
    it('should create event with valid data', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());

      expect(response.statusCode).toBe(201);
      expect(response.body.event.title).toBe('Test Event');
      expect(response.body.event.status).toBe('draft');
      expect(response.body.event.organizerId).toBe(organizerUser.id);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .send(getValidEvent());

      expect(response.statusCode).toBe(401);
    });

    it('should fail with missing required fields', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ title: 'Only Title' });

      expect(response.statusCode).toBe(400);
    });

    it('should fail when end time is before start time', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          ...getValidEvent(),
          endTime: getValidEvent().startTime - 3600
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('End time must be after start time');
    });

    it('should fail when max capacity exceeds venue capacity', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          ...getValidEvent(),
          maxCapacity: 500 // Venue capacity is 200
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('cannot exceed venue capacity');
    });

    it('should fail with non-existent venue', async () => {
      const response = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({
          ...getValidEvent(),
          venueId: '00000000-0000-0000-0000-000000000000'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Venue not found');
    });
  });

  describe('PUT /api/events/:id', () => {
    let eventId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());
      eventId = createRes.body.event.id;
    });

    it('should update event as organizer', async () => {
      const response = await request(app.server)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ title: 'Updated Event Title' });

      expect(response.statusCode).toBe(200);
      expect(response.body.event.title).toBe('Updated Event Title');
    });

    it('should publish event', async () => {
      const response = await request(app.server)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ status: 'published' });

      expect(response.statusCode).toBe(200);
      expect(response.body.event.status).toBe('published');
    });

    it('should fail to update event as non-organizer', async () => {
      const response = await request(app.server)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ title: 'Hacked Event' });

      expect(response.statusCode).toBe(403);
    });

    it('should fail with invalid status', async () => {
      const response = await request(app.server)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`)
        .send({ status: 'invalid_status' });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    let eventId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());
      eventId = createRes.body.event.id;
    });

    it('should cancel event as organizer', async () => {
      const response = await request(app.server)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Event cancelled successfully');

      // Verify event is cancelled
      const getRes = await request(app.server)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${organizerToken}`);
      expect(getRes.body.status).toBe('cancelled');
    });

    it('should fail to cancel event as non-organizer', async () => {
      const response = await request(app.server)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should return 404 for non-existent event', async () => {
      const response = await request(app.server)
        .delete('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /api/events/:id/bookings', () => {
    let eventId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizerToken}`)
        .send(getValidEvent());
      eventId = createRes.body.event.id;
    });

    it('should return bookings for event organizer', async () => {
      const response = await request(app.server)
        .get(`/api/events/${eventId}/bookings`)
        .set('Authorization', `Bearer ${organizerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.bookings).toBeInstanceOf(Array);
    });

    it('should fail for non-organizer', async () => {
      const response = await request(app.server)
        .get(`/api/events/${eventId}/bookings`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .get(`/api/events/${eventId}/bookings`);

      expect(response.statusCode).toBe(401);
    });
  });
});