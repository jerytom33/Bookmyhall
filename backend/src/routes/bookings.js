import { db } from '../db/index.js';
import { bookings, venues, events, users } from '../db/schema.js';
import { eq, and, or } from 'drizzle-orm';
import { z } from 'zod';
import { generateId, now } from '../utils/jwt.js';
import { authMiddleware } from '../middleware/auth.js';

// Validation schemas
const createBookingSchema = z.object({
  venueId: z.string().uuid(),
  eventId: z.string().uuid().optional(),
  bookingType: z.enum(['hourly', 'full_event']),
  startTime: z.number().int().positive(),
  endTime: z.number().int().positive(),
  notes: z.string().optional()
});

const updateBookingSchema = z.object({
  startTime: z.number().int().positive().optional(),
  endTime: z.number().int().positive().optional(),
  notes: z.string().optional()
});

const querySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  venueId: z.string().uuid().optional(),
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']).optional()
});

/**
 * Booking routes
 */
export default async function bookingRoutes(fastify) {
  // All booking routes require authentication
  fastify.addHook('preHandler', authMiddleware);

  // List user's bookings
  fastify.get('/api/bookings', async (request, reply) => {
    try {
      const query = querySchema.parse(request.query);
      
      let whereConditions = [eq(bookings.userId, request.user.id)];
      
      if (query.venueId) {
        whereConditions.push(eq(bookings.venueId, query.venueId));
      }
      if (query.status) {
        whereConditions.push(eq(bookings.status, query.status));
      }
      
      const results = await db.select({
        booking: bookings,
        venue: {
          id: venues.id,
          name: venues.name,
          address: venues.address,
          city: venues.city,
          state: venues.state
        }
      })
        .from(bookings)
        .leftJoin(venues, eq(bookings.venueId, venues.id))
        .where(and(...whereConditions))
        .limit(query.limit)
        .offset(query.offset);
      
      return {
        data: results.map(r => ({
          ...r.booking,
          venue: r.venue
        })),
        pagination: {
          limit: query.limit,
          offset: query.offset
        }
      };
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
  
  // Get booking by ID
  fastify.get('/api/bookings/:id', async (request, reply) => {
    const { id } = request.params;
    
    const result = await db.select({
      booking: bookings,
      venue: venues,
      event: events,
      user: {
        id: users.id,
        name: users.name,
        email: users.email
      }
    })
      .from(bookings)
      .leftJoin(venues, eq(bookings.venueId, venues.id))
      .leftJoin(events, eq(bookings.eventId, events.id))
      .leftJoin(users, eq(bookings.userId, users.id))
      .where(eq(bookings.id, id))
      .get();
    
    if (!result) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Booking not found'
      });
    }
    
    // Check authorization - user is booking owner, venue owner, event organizer, or admin
    const isBookingOwner = result.booking.userId === request.user.id;
    const isVenueOwner = result.venue?.ownerId === request.user.id;
    const isEventOrganizer = result.event?.organizerId === request.user.id;
    const isAdmin = request.user.role === 'admin';
    
    if (!isBookingOwner && !isVenueOwner && !isEventOrganizer && !isAdmin) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to view this booking'
      });
    }
    
    return result;
  });
  
  // Create booking
  fastify.post('/api/bookings', async (request, reply) => {
    try {
      const data = createBookingSchema.parse(request.body);
      const timestamp = now();
      
      // Verify venue exists and is active
      const venue = await db.select().from(venues).where(eq(venues.id, data.venueId)).get();
      if (!venue) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Venue not found'
        });
      }
      if (!venue.isActive) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Venue is not available for booking'
        });
      }
      
      // Validate times
      if (data.endTime <= data.startTime) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'End time must be after start time'
        });
      }
      
      // Calculate total hours and amount
      const totalHours = (data.endTime - data.startTime) / 3600; // Convert seconds to hours
      const totalAmount = totalHours * venue.pricePerHour;
      
      // If eventId provided, verify it exists and get event details
      let maxCapacity = venue.capacity;
      if (data.eventId) {
        const event = await db.select().from(events).where(eq(events.id, data.eventId)).get();
        if (event) {
          maxCapacity = Math.min(maxCapacity, event.maxCapacity);
        }
      }
      
      const bookingId = generateId();
      await db.insert(bookings).values({
        id: bookingId,
        eventId: data.eventId || null,
        userId: request.user.id,
        venueId: data.venueId,
        bookingType: data.bookingType,
        startTime: data.startTime,
        endTime: data.endTime,
        totalHours,
        hourlyRate: venue.pricePerHour,
        totalAmount,
        status: 'pending',
        paymentStatus: 'unpaid',
        notes: data.notes || null,
        createdAt: timestamp,
        updatedAt: timestamp
      });
      
      const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
      
      return reply.status(201).send({ booking });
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
  
  // Update booking
  fastify.put('/api/bookings/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      const data = updateBookingSchema.parse(request.body);
      
      // Check booking exists and ownership
      const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
      if (!booking) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Booking not found'
        });
      }
      
      if (booking.userId !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You do not have permission to update this booking'
        });
      }
      
      // Cannot update if already cancelled or completed
      if (booking.status === 'cancelled' || booking.status === 'completed') {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: `Cannot update booking with status: ${booking.status}`
        });
      }
      
      // Get venue for recalculating price
      const venue = await db.select().from(venues).where(eq(venues.id, booking.venueId)).get();
      
      let updateData = { updatedAt: now() };
      
      if (data.startTime || data.endTime) {
        const newStartTime = data.startTime || booking.startTime;
        const newEndTime = data.endTime || booking.endTime;
        
        if (newEndTime <= newStartTime) {
          return reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'End time must be after start time'
          });
        }
        
        const totalHours = (newEndTime - newStartTime) / 3600;
        updateData.startTime = newStartTime;
        updateData.endTime = newEndTime;
        updateData.totalHours = totalHours;
        updateData.totalAmount = totalHours * venue.pricePerHour;
      }
      
      if (data.notes !== undefined) {
        updateData.notes = data.notes;
      }
      
      await db.update(bookings).set(updateData).where(eq(bookings.id, id));
      
      const updatedBooking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
      
      return { booking: updatedBooking };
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
  
  // Cancel booking
  fastify.delete('/api/bookings/:id', async (request, reply) => {
    const { id } = request.params;
    
    // Check booking exists
    const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
    if (!booking) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Booking not found'
      });
    }
    
    // Check authorization
    const isBookingOwner = booking.userId === request.user.id;
    const isVenueOwner = (await db.select().from(venues).where(eq(venues.id, booking.venueId)).get())?.ownerId === request.user.id;
    const isAdmin = request.user.role === 'admin';
    
    if (!isBookingOwner && !isVenueOwner && !isAdmin) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to cancel this booking'
      });
    }
    
    // Cannot cancel if already cancelled or completed
    if (booking.status === 'cancelled') {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Booking is already cancelled'
      });
    }
    if (booking.status === 'completed') {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Cannot cancel a completed booking'
      });
    }
    
    await db.update(bookings).set({ status: 'cancelled', updatedAt: now() }).where(eq(bookings.id, id));
    
    return { message: 'Booking cancelled successfully' };
  });
  
  // Confirm booking (venue owner)
  fastify.post('/api/bookings/:id/confirm', async (request, reply) => {
    const { id } = request.params;
    
    // Check booking exists
    const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
    if (!booking) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Booking not found'
      });
    }
    
    // Check if user is venue owner
    const venue = await db.select().from(venues).where(eq(venues.id, booking.venueId)).get();
    if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Only venue owner can confirm bookings'
      });
    }
    
    if (booking.status !== 'pending') {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: `Cannot confirm booking with status: ${booking.status}`
      });
    }
    
    await db.update(bookings).set({ status: 'confirmed', updatedAt: now() }).where(eq(bookings.id, id));
    
    const updatedBooking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
    
    return { booking: updatedBooking };
  });
  
  // Complete booking
  fastify.post('/api/bookings/:id/complete', async (request, reply) => {
    const { id } = request.params;
    
    // Check booking exists
    const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
    if (!booking) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Booking not found'
      });
    }
    
    // Check if user is venue owner or admin
    const venue = await db.select().from(venues).where(eq(venues.id, booking.venueId)).get();
    if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Only venue owner can complete bookings'
      });
    }
    
    if (booking.status !== 'confirmed') {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: `Cannot complete booking with status: ${booking.status}`
      });
    }
    
    await db.update(bookings).set({ status: 'completed', updatedAt: now() }).where(eq(bookings.id, id));
    
    const updatedBooking = await db.select().from(bookings).where(eq(bookings.id, id)).get();
    
    return { booking: updatedBooking };
  });
}
