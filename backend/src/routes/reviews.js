import { db } from '../db/index.js';
import { reviews, venues, bookings } from '../db/schema.js';
import { eq, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import { generateId, now } from '../utils/jwt.js';
import { authMiddleware } from '../middleware/auth.js';

// Validation schemas
const createReviewSchema = z.object({
  bookingId: z.string().uuid().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional()
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().optional()
});

/**
 * Review routes
 */
export default async function reviewRoutes(fastify) {
  // Add authenticate decorator
  fastify.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }
  });

  // Get venue reviews
  fastify.get('/api/venues/:venueId/reviews', async (request, reply) => {
    const { venueId } = request.params;
    
    // Verify venue exists
    const venue = await db.select().from(venues).where(eq(venues.id, venueId)).get();
    if (!venue) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Venue not found'
      });
    }
    
    const venueReviews = await db.select({
      review: reviews,
      user: {
        id: sql`${reviews.userId}`,
        name: sql`(
          SELECT name FROM users WHERE id = ${reviews.userId}
        )`
      }
    })
      .from(reviews)
      .where(eq(reviews.venueId, venueId));
    
    // Get average rating
    const avgResult = await db.select({
      avgRating: sql<number>`avg(${reviews.rating})`,
      count: sql<number>`count(*)`
    }).from(reviews).where(eq(reviews.venueId, venueId));
    
    return {
      reviews: venueReviews.map(r => ({
        ...r.review,
        user: r.user
      })),
      averageRating: avgResult[0]?.avgRating || null,
      totalReviews: avgResult[0]?.count || 0
    };
  });
  
  // Create review
  fastify.post('/api/venues/:venueId/reviews', async (request, reply) => {
    try {
      const { venueId } = request.params;
      const data = createReviewSchema.parse(request.body);
      
      // Verify venue exists
      const venue = await db.select().from(venues).where(eq(venues.id, venueId)).get();
      if (!venue) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Venue not found'
        });
      }
      
      // If bookingId provided, verify it exists and user completed the booking
      if (data.bookingId) {
        const booking = await db.select().from(bookings)
          .where(and(
            eq(bookings.id, data.bookingId),
            eq(bookings.userId, request.user.id),
            eq(bookings.venueId, venueId)
          ))
          .get();
        
        if (!booking) {
          return reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Invalid booking ID or you did not book this venue'
          });
        }
        
        if (booking.status !== 'completed') {
          return reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'You can only review venues after your booking is completed'
          });
        }
      }
      
      // Check if user already reviewed this venue (optionally with same booking)
      const existingReview = await db.select().from(reviews)
        .where(and(
          eq(reviews.venueId, venueId),
          eq(reviews.userId, request.user.id),
          data.bookingId ? eq(reviews.bookingId, data.bookingId) : sql`1=1`
        ))
        .get();
      
      if (existingReview) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'You have already reviewed this venue'
        });
      }
      
      const reviewId = generateId();
      const timestamp = now();
      
      await db.insert(reviews).values({
        id: reviewId,
        venueId,
        userId: request.user.id,
        bookingId: data.bookingId || null,
        rating: data.rating,
        comment: data.comment || null,
        createdAt: timestamp,
        updatedAt: timestamp
      });
      
      const review = await db.select().from(reviews).where(eq(reviews.id, reviewId)).get();
      
      return reply.status(201).send({ review });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Validation failed',
          details: err.errors
        });
      }
      throw err;
    }
  });
  
  // Update review
  fastify.put('/api/reviews/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      const data = updateReviewSchema.parse(request.body);
      
      // Check review exists and ownership
      const review = await db.select().from(reviews).where(eq(reviews.id, id)).get();
      if (!review) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Review not found'
        });
      }
      
      if (review.userId !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You can only update your own reviews'
        });
      }
      
      const updateData = {
        ...data,
        updatedAt: now()
      };
      
      await db.update(reviews).set(updateData).where(eq(reviews.id, id));
      
      const updatedReview = await db.select().from(reviews).where(eq(reviews.id, id)).get();
      
      return { review: updatedReview };
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Validation failed',
          details: err.errors
        });
      }
      throw err;
    }
  });
  
  // Delete review
  fastify.delete('/api/reviews/:id', async (request, reply) => {
    const { id } = request.params;
    
    // Check review exists and ownership
    const review = await db.select().from(reviews).where(eq(reviews.id, id)).get();
    if (!review) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Review not found'
      });
    }
    
    if (review.userId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You can only delete your own reviews'
      });
    }
    
    await db.delete(reviews).where(eq(reviews.id, id));
    
    return { message: 'Review deleted successfully' };
  });
}
