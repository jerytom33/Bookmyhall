import { db } from '../db/index.js';
import { venues, venueImages } from '../db/schema.js';
import { eq, like, or, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import { generateId, now } from '../utils/jwt.js';
import { authMiddleware } from '../middleware/auth.js';

// Validation schemas
const createVenueSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  zipCode: z.string().min(1),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  capacity: z.number().int().positive(),
  pricePerHour: z.number().positive(),
  amenities: z.array(z.string()).optional(),
  rules: z.string().optional(),
  venueType: z.enum(["Ballroom", "Rooftop", "Garden", "Hall", "Saloon", "Terrace", "Lounge", "Banquet Hall", "Conference Room", "Private Room"]).optional()
});

const updateVenueSchema = createVenueSchema.partial();

const querySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  city: z.string().optional(),
  state: z.string().optional(),
  venueType: z.string().optional(),
  minCapacity: z.coerce.number().int().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  search: z.string().optional()
});

/**
 * Venue routes
 */
export default async function venueRoutes(fastify) {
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

  // List/search venues
  fastify.get('/api/venues', async (request, reply) => {
    try {
      const query = querySchema.parse(request.query);
      
      let whereConditions = [eq(venues.isActive, 1)];
      
      if (query.city) {
        whereConditions.push(like(venues.city, `%${query.city}%`));
      }
      if (query.state) {
        whereConditions.push(like(venues.state, `%${query.state}%`));
      }
      if (query.venueType) {
        whereConditions.push(eq(venues.venueType, query.venueType));
      }
      if (query.minCapacity) {
        whereConditions.push(sql`${venues.capacity} >= ${query.minCapacity}`);
      }
      if (query.maxPrice) {
        whereConditions.push(sql`${venues.pricePerHour} <= ${query.maxPrice}`);
      }
      if (query.search) {
        whereConditions.push(
          or(
            like(venues.name, `%${query.search}%`),
            like(venues.description, `%${query.search}%`),
            like(venues.city, `%${query.search}%`),
            like(venues.venueType, `%${query.search}%`)
          )
        );
      }
      
      const results = await db.select().from(venues)
        .where(and(...whereConditions))
        .limit(query.limit)
        .offset(query.offset);
      
      // Get total count
      const countResult = await db.select({ count: sql`count(*)` }).from(venues)
        .where(and(...whereConditions));
      const total = countResult[0]?.count || 0;
      
      // Parse amenities JSON
      const venuesWithParsedAmenities = results.map(v => ({
        ...v,
        amenities: v.amenities ? JSON.parse(v.amenities) : []
      }));
      
      return {
        data: venuesWithParsedAmenities,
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
  
  // Get venue by ID
  fastify.get('/api/venues/:id', async (request, reply) => {
    const { id } = request.params;
    
    const venue = await db.select().from(venues).where(eq(venues.id, id)).get();
    
    if (!venue) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Venue not found'
      });
    }
    
    // Get images
    const images = await db.select().from(venueImages)
      .where(eq(venueImages.venueId, id))
      .orderBy(venueImages.isPrimary);
    
    return {
      ...venue,
      amenities: venue.amenities ? JSON.parse(venue.amenities) : [],
      images
    };
  });
  
  // Create venue
  fastify.post('/api/venues', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    try {
      const data = createVenueSchema.parse(request.body);
      const timestamp = now();
      
      const venueId = generateId();
      await db.insert(venues).values({
        id: venueId,
        ownerId: request.user.id,
        name: data.name,
        description: data.description || null,
        address: data.address,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        capacity: data.capacity,
        pricePerHour: data.pricePerHour,
        venueType: data.venueType || null,
        amenities: data.amenities ? JSON.stringify(data.amenities) : null,
        rules: data.rules || null,
        isActive: 1,
        createdAt: timestamp,
        updatedAt: timestamp
      });
      
      const venue = await db.select().from(venues).where(eq(venues.id, venueId)).get();
      
      return reply.status(201).send({ venue });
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
  
  // Update venue
  fastify.put('/api/venues/:id', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const data = updateVenueSchema.parse(request.body);
      
      // Check ownership
      const venue = await db.select().from(venues).where(eq(venues.id, id)).get();
      if (!venue) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Venue not found'
        });
      }
      
      if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You do not have permission to update this venue'
        });
      }
      
      const updateData = {
        ...data,
        updatedAt: now()
      };
      
      if (data.amenities) {
        updateData.amenities = JSON.stringify(data.amenities);
      }
      
      await db.update(venues).set(updateData).where(eq(venues.id, id));
      
      const updatedVenue = await db.select().from(venues).where(eq(venues.id, id)).get();
      
      return { venue: updatedVenue };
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
  
  // Delete venue
  fastify.delete('/api/venues/:id', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    const { id } = request.params;
    
    // Check ownership
    const venue = await db.select().from(venues).where(eq(venues.id, id)).get();
    if (!venue) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Venue not found'
      });
    }
    
    if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to delete this venue'
      });
    }
    
    await db.delete(venues).where(eq(venues.id, id));
    
    return { message: 'Venue deleted successfully' };
  });
  
  // Get venue images
  fastify.get('/api/venues/:id/images', async (request, reply) => {
    const { id } = request.params;
    
    const images = await db.select().from(venueImages)
      .where(eq(venueImages.venueId, id))
      .orderBy(venueImages.isPrimary);
    
    return { images };
  });
  
  // Upload venue image (placeholder - actual file upload would need multer/fastify-multipart)
  fastify.post('/api/venues/:id/images', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    const { id } = request.params;
    
    // Check ownership
    const venue = await db.select().from(venues).where(eq(venues.id, id)).get();
    if (!venue) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Venue not found'
      });
    }
    
    if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to add images to this venue'
      });
    }
    
    // In production, this would handle file upload
    // For now, accept a URL directly
    const { imageUrl, isPrimary } = request.body || {};
    
    if (!imageUrl) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'imageUrl is required'
      });
    }
    
    const imageId = generateId();
    const timestamp = now();
    
    // If setting as primary, unset other primary images
    if (isPrimary) {
      await db.update(venueImages)
        .set({ isPrimary: 0 })
        .where(eq(venueImages.venueId, id));
    }
    
    await db.insert(venueImages).values({
      id: imageId,
      venueId: id,
      imageUrl,
      isPrimary: isPrimary ? 1 : 0,
      createdAt: timestamp
    });
    
    const image = await db.select().from(venueImages).where(eq(venueImages.id, imageId)).get();
    
    return reply.status(201).send({ image });
  });
  
  // Delete venue image
  fastify.delete('/api/venues/:id/images/:imageId', {
    preHandler: [authMiddleware]
  }, async (request, reply) => {
    const { id, imageId } = request.params;
    
    // Check ownership
    const venue = await db.select().from(venues).where(eq(venues.id, id)).get();
    if (!venue) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Venue not found'
      });
    }
    
    if (venue.ownerId !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You do not have permission to delete images from this venue'
      });
    }
    
    await db.delete(venueImages).where(eq(venueImages.id, imageId));
    
    return { message: 'Image deleted successfully' };
  });
}
