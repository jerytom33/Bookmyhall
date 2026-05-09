import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { now } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { authMiddleware } from '../middleware/auth.js';

// Validation schemas
const updateProfileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url().optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8)
});

/**
 * User routes
 */
export default async function userRoutes(fastify) {
  // All user routes require authentication
  fastify.addHook('preHandler', authMiddleware);

  // Get user profile
  fastify.get('/api/users/:id', async (request, reply) => {
    const { id } = request.params;
    
    // Users can only view their own profile unless admin
    if (id !== request.user.id && request.user.role !== 'admin') {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'You can only view your own profile'
      });
    }
    
    const user = await db.select({
      id: users.id,
      email: users.email,
      name: users.name,
      phone: users.phone,
      role: users.role,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt
    }).from(users).where(eq(users.id, id)).get();
    
    if (!user) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'User not found'
      });
    }
    
    return { user };
  });
  
  // Update user profile
  fastify.put('/api/users/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      const data = updateProfileSchema.parse(request.body);
      
      // Users can only update their own profile unless admin
      if (id !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You can only update your own profile'
        });
      }
      
      const user = await db.select().from(users).where(eq(users.id, id)).get();
      if (!user) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'User not found'
        });
      }
      
      const updateData = {
        ...data,
        updatedAt: now()
      };
      
      await db.update(users).set(updateData).where(eq(users.id, id));
      
      const updatedUser = await db.select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        role: users.role,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt
      }).from(users).where(eq(users.id, id)).get();
      
      return { user: updatedUser };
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
  
  // Change password
  fastify.put('/api/users/:id/password', async (request, reply) => {
    try {
      const { id } = request.params;
      const data = changePasswordSchema.parse(request.body);
      
      // Users can only change their own password unless admin
      if (id !== request.user.id && request.user.role !== 'admin') {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'You can only change your own password'
        });
      }
      
      const user = await db.select().from(users).where(eq(users.id, id)).get();
      if (!user) {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'User not found'
        });
      }
      
      // Verify current password
      const valid = await verifyPassword(data.currentPassword, user.passwordHash);
      if (!valid) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Current password is incorrect'
        });
      }
      
      // Hash and update new password
      const newPasswordHash = await hashPassword(data.newPassword);
      await db.update(users).set({
        passwordHash: newPasswordHash,
        updatedAt: now()
      }).where(eq(users.id, id));
      
      return { message: 'Password changed successfully' };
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
}
