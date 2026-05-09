import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';

import { config } from './config/index.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import venueRoutes from './routes/venues.js';
import eventRoutes from './routes/events.js';
import bookingRoutes from './routes/bookings.js';
import reviewRoutes from './routes/reviews.js';

/**
 * Build and configure the Fastify application
 */
export async function buildApp() {
  const fastify = Fastify({
    logger: true
  });

  // Register CORS
  await fastify.register(cors, {
    origin: config.cors.origin,
    credentials: config.cors.credentials
  });

  // Register JWT
  await fastify.register(jwt, {
    secret: config.jwt.accessSecret
  });

  // Add authenticate decorator
  fastify.decorate('authenticate', async function (request, reply) {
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

  // Global error handler
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error);
    
    // Handle validation errors
    if (error.validation) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        details: error.validation
      });
    }
    
    // Handle JWT errors
    if (error.code === 'FST_JWT_NO_AUTHORIZATION_IN_HEADER') {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Authorization header required'
      });
    }
    
    // Generic error response
    const statusCode = error.statusCode || 500;
    reply.status(statusCode).send({
      statusCode,
      error: error.name || 'Error',
      message: error.message || 'Internal server error'
    });
  });

  // Register routes
  await fastify.register(healthRoutes);
  await fastify.register(authRoutes);
  await fastify.register(userRoutes);
  await fastify.register(venueRoutes);
  await fastify.register(eventRoutes);
  await fastify.register(bookingRoutes);
  await fastify.register(reviewRoutes);

  return fastify;
}

export default buildApp;
