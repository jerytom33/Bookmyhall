import { jest } from '@jest/globals';
import request from 'supertest';
import buildApp from '../src/app.js';
import { db } from '../src/db/index.js';
import { users, venues, refreshTokens, venueImages } from '../src/db/schema.js';

describe('Venues API', () => {
  let app;
  let ownerToken;
  let ownerUser;
  let customerToken;
  let customerUser;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await db.delete(venueImages);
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
  });

  const getValidVenue = () => ({
    name: 'Test Venue',
    address: '123 Test St',
    city: 'Test City',
    state: 'TS',
    zipCode: '12345',
    capacity: 100,
    pricePerHour: 50.00,
    amenities: ['WiFi', 'Parking'],
    description: 'A nice venue for testing'
  });

  describe('GET /api/venues', () => {
    it('should return empty list when no venues exist', async () => {
      const response = await request(app.server)
        .get('/api/venues');

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(0);
    });

    it('should return list of active venues', async () => {
      // Create a venue
      await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());

      const response = await request(app.server)
        .get('/api/venues');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].name).toBe('Test Venue');
      expect(response.body.pagination.total).toBe(1);
    });

    it('should filter venues by city', async () => {
      await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());

      const response = await request(app.server)
        .get('/api/venues?city=Test City');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);

      const notFoundResponse = await request(app.server)
        .get('/api/venues?city=Unknown City');

      expect(notFoundResponse.body.data.length).toBe(0);
    });

    it('should filter venues by max price', async () => {
      await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());

      const response = await request(app.server)
        .get('/api/venues?maxPrice=100');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);

      const expensiveResponse = await request(app.server)
        .get('/api/venues?maxPrice=10');

      expect(expensiveResponse.body.data.length).toBe(0);
    });

    it('should search venues by name', async () => {
      await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());

      const response = await request(app.server)
        .get('/api/venues?search=Test Venue');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(1);

      const notFoundResponse = await request(app.server)
        .get('/api/venues?search=NonExistent');

      expect(notFoundResponse.body.data.length).toBe(0);
    });

    it('should paginate results', async () => {
      // Create multiple venues
      for (let i = 0; i < 5; i++) {
        await request(app.server)
          .post('/api/venues')
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({ ...getValidVenue(), name: `Venue ${i}` });
      }

      const response = await request(app.server)
        .get('/api/venues?limit=2&offset=0');

      expect(response.statusCode).toBe(200);
      expect(response.body.data.length).toBe(2);
      expect(response.body.pagination.hasMore).toBe(true);

      const secondPage = await request(app.server)
        .get('/api/venues?limit=2&offset=2');

      expect(secondPage.body.data.length).toBe(2);
    });
  });

  describe('GET /api/venues/:id', () => {
    let venueId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());
      venueId = createRes.body.venue.id;
    });

    it('should return venue by ID', async () => {
      const response = await request(app.server)
        .get(`/api/venues/${venueId}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.name).toBe('Test Venue');
      expect(response.body.amenities).toEqual(['WiFi', 'Parking']);
    });

    it('should return 404 for non-existent venue', async () => {
      const response = await request(app.server)
        .get('/api/venues/00000000-0000-0000-0000-000000000000');

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toBe('Venue not found');
    });
  });

  describe('POST /api/venues', () => {
    it('should create venue with valid data', async () => {
      const response = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());

      expect(response.statusCode).toBe(201);
      expect(response.body.venue.name).toBe('Test Venue');
      expect(response.body.venue.ownerId).toBe(ownerUser.id);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .post('/api/venues')
        .send(getValidVenue());

      expect(response.statusCode).toBe(401);
    });

    it('should fail with missing required fields', async () => {
      const response = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Only Name' });

      expect(response.statusCode).toBe(400);
    });

    it('should fail with negative capacity', async () => {
      const response = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ ...getValidVenue(), capacity: -10 });

      expect(response.statusCode).toBe(400);
    });

    it('should fail with zero price per hour', async () => {
      const response = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ ...getValidVenue(), pricePerHour: 0 });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('PUT /api/venues/:id', () => {
    let venueId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());
      venueId = createRes.body.venue.id;
    });

    it('should update venue as owner', async () => {
      const response = await request(app.server)
        .put(`/api/venues/${venueId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Updated Venue Name' });

      expect(response.statusCode).toBe(200);
      expect(response.body.venue.name).toBe('Updated Venue Name');
    });

    it('should fail to update venue as non-owner', async () => {
      const response = await request(app.server)
        .put(`/api/venues/${venueId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Hacked Venue' });

      expect(response.statusCode).toBe(403);
    });

    it('should allow admin to update any venue', async () => {
      // Create admin user
      const adminRes = await request(app.server)
        .post('/api/auth/register')
        .send({
          email: 'admin@example.com',
          password: 'password123',
          name: 'Admin'
        });
      
      // Update user's role to admin in DB (for testing)
      await db.update(users).set({ role: 'admin' }).where(users.id.equals(adminRes.body.user.id));
      
      const adminToken = adminRes.body.accessToken;

      const response = await request(app.server)
        .put(`/api/venues/${venueId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Admin Updated Venue' });

      expect(response.statusCode).toBe(200);
    });

    it('should fail with invalid venue ID format', async () => {
      const response = await request(app.server)
        .put('/api/venues/invalid-id')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test' });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/venues/:id', () => {
    let venueId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());
      venueId = createRes.body.venue.id;
    });

    it('should delete venue as owner', async () => {
      const response = await request(app.server)
        .delete(`/api/venues/${venueId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(200);

      // Verify venue is deleted
      const getRes = await request(app.server)
        .get(`/api/venues/${venueId}`);
      expect(getRes.statusCode).toBe(404);
    });

    it('should fail to delete venue as non-owner', async () => {
      const response = await request(app.server)
        .delete(`/api/venues/${venueId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(403);
    });

    it('should return 404 for non-existent venue', async () => {
      const response = await request(app.server)
        .delete('/api/venues/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /api/venues/:id/images', () => {
    let venueId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());
      venueId = createRes.body.venue.id;
    });

    it('should return empty images array when no images', async () => {
      const response = await request(app.server)
        .get(`/api/venues/${venueId}/images`);

      expect(response.statusCode).toBe(200);
      expect(response.body.images).toEqual([]);
    });
  });

  describe('POST /api/venues/:id/images', () => {
    let venueId;

    beforeEach(async () => {
      const createRes = await request(app.server)
        .post('/api/venues')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(getValidVenue());
      venueId = createRes.body.venue.id;
    });

    it('should add image to venue as owner', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/images`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ imageUrl: 'http://example.com/image.jpg', isPrimary: true });

      expect(response.statusCode).toBe(201);
      expect(response.body.image.imageUrl).toBe('http://example.com/image.jpg');
      expect(response.body.image.isPrimary).toBe(1);
    });

    it('should fail to add image as non-owner', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/images`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ imageUrl: 'http://example.com/image.jpg' });

      expect(response.statusCode).toBe(403);
    });

    it('should fail without imageUrl', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/images`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({});

      expect(response.statusCode).toBe(400);
    });
  });
});