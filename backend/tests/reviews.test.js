import { jest } from '@jest/globals';
import request from 'supertest';
import buildApp from '../src/app.js';
import { db } from '../src/db/index.js';
import { users, venues, events, bookings, reviews, refreshTokens } from '../src/db/schema.js';

describe('Reviews API', () => {
  let app;
  let ownerToken;
  let ownerUser;
  let customerToken;
  let customerUser;
  let customer2Token;
  let customer2User;
  let venueId;
  let bookingId;
  const now = Math.floor(Date.now() / 1000);
  const tomorrow = now + 86400;
  const nextWeek = now + 604800;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await db.delete(reviews);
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

    // Create a booking and complete it
    const bookingRes = await request(app.server)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        venueId,
        bookingType: 'hourly',
        startTime: tomorrow,
        endTime: tomorrow + 3600
      });
    bookingId = bookingRes.body.booking.id;

    // Confirm and complete the booking
    await request(app.server)
      .post(`/api/bookings/${bookingId}/confirm`)
      .set('Authorization', `Bearer ${ownerToken}`);

    await request(app.server)
      .post(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`);
  });

  describe('GET /api/venues/:venueId/reviews', () => {
    it('should return empty list when no reviews exist', async () => {
      const response = await request(app.server)
        .get(`/api/venues/${venueId}/reviews`);

      expect(response.statusCode).toBe(200);
      expect(response.body.reviews).toEqual([]);
      expect(response.body.averageRating).toBeNull();
      expect(response.body.totalReviews).toBe(0);
    });

    it('should return reviews with user names', async () => {
      // Create a review
      await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 5,
          comment: 'Great venue!'
        });

      const response = await request(app.server)
        .get(`/api/venues/${venueId}/reviews`);

      expect(response.statusCode).toBe(200);
      expect(response.body.reviews.length).toBe(1);
      expect(response.body.reviews[0].rating).toBe(5);
      expect(response.body.averageRating).toBe(5);
      expect(response.body.totalReviews).toBe(1);
    });

    it('should calculate average rating correctly', async () => {
      // Create first review
      await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 4,
          comment: 'Good venue'
        });

      // Create another completed booking for customer 2
      const booking2Res = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({
          venueId,
          bookingType: 'hourly',
          startTime: nextWeek,
          endTime: nextWeek + 3600
        });

      await request(app.server)
        .post(`/api/bookings/${booking2Res.body.booking.id}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      await request(app.server)
        .post(`/api/bookings/${booking2Res.body.booking.id}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({
          bookingId: booking2Res.body.booking.id,
          rating: 5,
          comment: 'Excellent!'
        });

      const response = await request(app.server)
        .get(`/api/venues/${venueId}/reviews`);

      expect(response.statusCode).toBe(200);
      expect(response.body.totalReviews).toBe(2);
      expect(response.body.averageRating).toBe(4.5);
    });

    it('should return 404 for non-existent venue', async () => {
      const response = await request(app.server)
        .get('/api/venues/00000000-0000-0000-0000-000000000000/reviews');

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toBe('Venue not found');
    });
  });

  describe('POST /api/venues/:venueId/reviews', () => {
    it('should create review with valid booking', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 5,
          comment: 'Amazing venue!'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.review.rating).toBe(5);
      expect(response.body.review.comment).toBe('Amazing venue!');
    });

    it('should create review without booking ID', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 4,
          comment: 'Nice place'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.review.rating).toBe(4);
    });

    it('should fail without authentication', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .send({
          rating: 5,
          comment: 'Great!'
        });

      expect(response.statusCode).toBe(401);
    });

    it('should fail with invalid booking ID', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId: '00000000-0000-0000-0000-000000000000',
          rating: 5
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Invalid booking ID or you did not book this venue');
    });

    it('should fail for non-completed booking', async () => {
      // Create a new pending booking
      const newBookingRes = await request(app.server)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({
          venueId,
          bookingType: 'hourly',
          startTime: nextWeek,
          endTime: nextWeek + 3600
        });

      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({
          bookingId: newBookingRes.body.booking.id,
          rating: 5
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('You can only review venues after your booking is completed');
    });

    it('should fail with rating below 1', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 0,
          comment: 'Bad'
        });

      expect(response.statusCode).toBe(400);
    });

    it('should fail with rating above 5', async () => {
      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 6,
          comment: 'Too good'
        });

      expect(response.statusCode).toBe(400);
    });

    it('should fail for duplicate review with same booking', async () => {
      await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 5,
          comment: 'First review'
        });

      const response = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 4,
          comment: 'Second review'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('You have already reviewed this venue');
    });

    it('should fail for non-existent venue', async () => {
      const response = await request(app.server)
        .post('/api/venues/00000000-0000-0000-0000-000000000000/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 5,
          comment: 'Great!'
        });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PUT /api/reviews/:id', () => {
    let reviewId;

    beforeEach(async () => {
      const reviewRes = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 4,
          comment: 'Good venue'
        });
      reviewId = reviewRes.body.review.id;
    });

    it('should update own review', async () => {
      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 5,
          comment: 'Updated to excellent!'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.review.rating).toBe(5);
      expect(response.body.review.comment).toBe('Updated to excellent!');
    });

    it('should update only rating', async () => {
      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 3 });

      expect(response.statusCode).toBe(200);
      expect(response.body.review.rating).toBe(3);
      expect(response.body.review.comment).toBe('Good venue'); // Unchanged
    });

    it('should update only comment', async () => {
      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ comment: 'Just a comment change' });

      expect(response.statusCode).toBe(200);
      expect(response.body.review.rating).toBe(4); // Unchanged
      expect(response.body.review.comment).toBe('Just a comment change');
    });

    it('should fail to update another user\'s review', async () => {
      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({
          rating: 1,
          comment: 'Hacked review'
        });

      expect(response.statusCode).toBe(403);
      expect(response.body.message).toBe('You can only update your own reviews');
    });

    it('should allow admin to update any review', async () => {
      // Update customer user to admin in DB
      await db.update(users).set({ role: 'admin' }).where(users.id.equals(customerUser.id));

      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 1,
          comment: 'Admin updated'
        });

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent review', async () => {
      const response = await request(app.server)
        .put('/api/reviews/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 5 });

      expect(response.statusCode).toBe(404);
    });

    it('should fail with invalid rating', async () => {
      const response = await request(app.server)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 10 });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /api/reviews/:id', () => {
    let reviewId;

    beforeEach(async () => {
      const reviewRes = await request(app.server)
        .post(`/api/venues/${venueId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          bookingId,
          rating: 4,
          comment: 'Good venue'
        });
      reviewId = reviewRes.body.review.id;
    });

    it('should delete own review', async () => {
      const response = await request(app.server)
        .delete(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Review deleted successfully');

      // Verify review is deleted
      const getRes = await request(app.server)
        .get(`/api/venues/${venueId}/reviews`);
      expect(getRes.body.reviews.length).toBe(0);
    });

    it('should fail to delete another user\'s review', async () => {
      const response = await request(app.server)
        .delete(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customer2Token}`);

      expect(response.statusCode).toBe(403);
      expect(response.body.message).toBe('You can only delete your own reviews');
    });

    it('should allow admin to delete any review', async () => {
      // Update customer user to admin in DB
      await db.update(users).set({ role: 'admin' }).where(users.id.equals(customerUser.id));

      const response = await request(app.server)
        .delete(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent review', async () => {
      const response = await request(app.server)
        .delete('/api/reviews/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.statusCode).toBe(404);
    });
  });
});