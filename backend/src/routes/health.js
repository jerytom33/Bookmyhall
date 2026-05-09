/**
 * Health check routes
 */

export default async function healthRoutes(fastify) {
  // Basic health check
  fastify.get('/api/health', async (request, reply) => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    };
  });
  
  // API info
  fastify.get('/api/info', async (request, reply) => {
    return {
      name: 'Zvenue API',
      version: '1.0.0',
      description: 'Event & Venue Booking Platform API'
    };
  });
}
