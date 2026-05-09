import { db } from '../db/index.js';
import { events, venues, bookings } from '../db/schema.js';
import { eq, and, or, like, sql } from 'drizzle-orm';
import { z } from 'zod';
import { generateId, now } from '../utils/jwt.js';
import { authMiddleware } from '../middleware/auth.js';

// Validation schemas
const createEventSchema = z.object({
  venueId: z.string().uuid(),
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  eventType: z.string().min(1),
  startTime: z.number().int().positive(),
  endTime: z.number().int().positive(),
  expectedAttendees: z.number().int().positive(),
  ticketPrice: z.number().min(0).default(0),
  maxCapacity: z.number().int().positive(),
  isPublic: z.boolean().default(true)
});

const updateEventSchema = createEventSchema.partial();
updateEventSchema.omit({ venueId: true }).extend({
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).optional()
});

const querySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  venueId: z.string().uuid().optional(),
  organizerId: z.string().uuid().optional(),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).optional(),
  search: z.string().optional()
});

/**
 * Event routes
 */
export default async function eventRoutes(fastify) {
  // Add authenticate decorator
  fastify.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      // Allow unauthenticated access for GET requests
      if (request.method === 'GET') return;
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }
  });

  // List/search events
  fastify.get('/api/events', async (request, reply) => {
    try {
      const query = querySchema.parse(request.query);
      
      let whereConditions = [];
      
      // Only show published events to unauthenticated users
      if (!request.user) {
        whereConditions.push(eq(events.status, 'published'));
      } else if (query.status) {
        whereConditions.push(eq(events.status, query.status));
      }
      
      if (query.venueId) {
        whereConditions.push(eq(events.venueId, query.venueId));
      }
      if (query.organizerId) {
        whereConditions.push(eq(events.organizerId, query.organizerId));
      }
      if (query.search) {
        whereConditions.push(
          or(
            like(events.title, `%${query.search}%`),
            like(events.description, `%${query.search}%`)
          )
        );
      }
      
      const results = await db.select({
        event: events,
        venue: {
          id: venues.id,
          name: venues.name,
          city: venues.city,
          state: venues.state
        }
      })
        .from(events)
        .leftJoin(venues, eq(events.venueId, venues.id))
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
        .limit(query.limit)
        .offset(query.offset);
      
      // Get total count
      const countResult = await db.select({ count: sql<number>`count(*)` }).from(events)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined);
      const total = countResult[0]?.count || 0;
      
      return {
        data: results.map(r => ({
          ...r.event,
          venue: r.venue
        })),
        pagination: {
          total,
          limit: query.limit,
          offset: query.offset,
          hasMore: query.offset + results.length < total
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
  
  // Get event by ID
  fastify.get('/api/events/:id', async (request, reply) => {
    const { id } = request.params;
    
    const result = await db.select({
      event: events,
      venue: venues
    })
      .from(events)
      .leftJoin(venues, eq(events.venueId, venues.id))
      .where(eq(events.id, id))
      .get();
    
    if (!result) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Event not found'
      });
    }
    
    // Check if user can view non-published events
    if (result.event.status !== 'published') {
      if (!request.user || (result.event.organizerId !== request.user.id && request.user.role !== 'admin')) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Event not found'
        });
      }
    }
    
    return {
      ...result.event,
      venue: result.venue
    };
  });
  
  // Create event
  fastify.post('/api/events', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    try {
      const data = createEventSchema.parse(request.body);
      const timestamp = now();
      
      // Verify venue exists
      const venue = await db.select().from(venues).where(eq(venues.id, data.venueId)).get();
      if (!venue) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Venue not found'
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
      
      // Validate capacity
      if (data.maxCapacity > venue.capacity) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: `Max capacity cannot exceed venue capacity (${venue.capacity})`
        });
      }
      
      const eventId = generateId();
      await db.insert(events).values({
        id: eventId,
        venueId: data.venueId,
        organizerId: request.user.id,
        title: data.title,
        description: data.description || null,
        eventType: data.eventType,
        startTime: data.startTime,
        endTime: data.endTime,
        expectedAttendees: data.expectedAttendees,
        ticketPrice: data.ticketPrice,
        maxCapacity: data.maxCapacity,
        isPublic: data.isPublic ? 1 : 0,
        status: 'draft',
        createdAt: timestamp,
        updatedAt: timestamp
      });
      
      const event = await db.select().from(events).where(eq(events.id, eventId)).get();
      
      return reply.status(201).send({ event });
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
  
  // Update event
  fastify.put('/api/events/:id', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const data = updateEventSchema.parse(request.body);
      
      // Check event exists and ownership
      const event = await db.select().from(events).where(eq(events.id, id)).get();
      if (!event) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Event not found'
        });
      }
      
      if (event.organizerId !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You do not have permission to update this event'
        });
      }
      
      const updateData = {
        ...data,
        updatedAt: now()
      };
      
      if (data.isPublic !== undefined) {
        updateData.isPublic = data.isPublic ? 1 : 0;
      }
      
      await db.update(events).set(updateData).where(eq(events.id, id));
      
      const updatedEvent = await db.select().from(events).where(eq(events.id, id)).get();
      
      return { event: updatedEvent };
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
  
  // Cancel event
  fastify.delete('/api/events/:id', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    const { id } = request.params;
    
    // Check event exists and ownership
    const event = await db.select().from(events).where(eq(events.id, id)).get();
    if (!event) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Event not found'
      });
    }
    
    if (event.organizerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to cancel this event'
      });
    }
    
    await db.update(events).set({ status: 'cancelled', updatedAt: now() }).where(eq(events.id, id));
    
    return { message: 'Event cancelled successfully' };
  });
  
  // Get event bookings
  fastify.get('/api/events/:id/bookings', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    const { id } = request.params;
    
    // Check event exists
    const event = await db.select().from(events).where(eq(events.id, id)).get();
    if (!event) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Event not found'
      });
    }
    
    // Only organizer or admin can view bookings
    if (event.organizerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to view bookings for this event'
      });
    }
    
    const eventBookings = await db.select().from(bookings)
      .where(eq(bookings.eventId, id));
    
    return { bookings: eventBookings };
  });
}
