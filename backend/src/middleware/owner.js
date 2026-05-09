import { db } from '../db/index.js';
import { venues } from '../db/schema.js';

/**
 * Venue owner middleware - verifies user owns the venue
 * Expects venueId in request params
 */
export async function venueOwnerMiddleware(request, reply) {
  const { id: venueId } = request.params;
  const userId = request.user.id;
  
  if (!venueId) {
    return reply.status(400).send({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Venue ID is required'
    });
  }
  
  const venue = await db.select().from(venues).where(eq(venues.id, venueId)).get();
  
  if (!venue) {
    return reply.status(404).send({
      statusCode: 404,
      error: 'Not Found',
      message: 'Venue not found'
    });
  }
  
  if (venue.ownerId !== userId && request.user.role !== 'admin') {
    return reply.status(403).send({
      statusCode: 403,
      error: 'Forbidden',
      message: 'You do not have permission to access this venue'
    });
  }
  
  request.venue = venue;
}

// Import eq for database queries
import { eq } from 'drizzle-orm';

export default venueOwnerMiddleware;
