import { db } from '../db/index.js';
import { users, refreshTokens } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateId, now, getExpiry } from '../utils/jwt.js';

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(255)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1)
});

/**
 * Auth routes
 */
export default async function authRoutes(fastify) {
  // Register
  fastify.post('/api/auth/register', async (request, reply) => {
    try {
      const data = registerSchema.parse(request.body);
      
      // Check if user exists
      const existing = await db.select().from(users).where(eq(users.email, data.email)).get();
      if (existing) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Email already registered'
        });
      }
      
      // Hash password
      const passwordHash = await hashPassword(data.password);
      const timestamp = now();
      
      // Create user
      const userId = generateId();
      await db.insert(users).values({
        id: userId,
        email: data.email,
        passwordHash,
        name: data.name,
        role: 'customer',
        createdAt: timestamp,
        updatedAt: timestamp
      });
      
      // Generate tokens
      const accessToken = fastify.jwt.sign(
        { id: userId, email: data.email, role: 'customer' },
        { expiresIn: '15m' }
      );
      
      const refreshToken = generateId();
      const refreshExpiry = getExpiry('7d');
      
      await db.insert(refreshTokens).values({
        id: generateId(),
        userId,
        token: refreshToken,
        expiresAt: refreshExpiry,
        createdAt: timestamp
      });
      
      return reply.status(201).send({
        user: { id: userId, email: data.email, name: data.name, role: 'customer' },
        accessToken,
        refreshToken
      });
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
  
  // Login
  fastify.post('/api/auth/login', async (request, reply) => {
    try {
      const data = loginSchema.parse(request.body);
      
      // Find user
      const user = await db.select().from(users).where(eq(users.email, data.email)).get();
      if (!user) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid credentials'
        });
      }
      
      // Verify password
      const valid = await verifyPassword(data.password, user.passwordHash);
      if (!valid) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid credentials'
        });
      }
      
      // Generate tokens
      const accessToken = fastify.jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        { expiresIn: '15m' }
      );
      
      const refreshTokenValue = generateId();
      const refreshExpiry = getExpiry('7d');
      
      await db.insert(refreshTokens).values({
        id: generateId(),
        userId: user.id,
        token: refreshTokenValue,
        expiresAt: refreshExpiry,
        createdAt: now()
      });
      
      return {
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        accessToken,
        refreshToken: refreshTokenValue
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
  
  // Refresh token
  fastify.post('/api/auth/refresh', async (request, reply) => {
    try {
      const data = refreshSchema.parse(request.body);
      
      // Find refresh token
      const tokenRecord = await db.select().from(refreshTokens).where(eq(refreshTokens.token, data.refreshToken)).get();
      if (!tokenRecord) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid refresh token'
        });
      }
      
      // Check expiry
      if (tokenRecord.expiresAt < now()) {
        await db.delete(refreshTokens).where(eq(refreshTokens.id, tokenRecord.id));
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Refresh token expired'
        });
      }
      
      // Get user
      const user = await db.select().from(users).where(eq(users.id, tokenRecord.userId)).get();
      if (!user) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'User not found'
        });
      }
      
      // Delete old token
      await db.delete(refreshTokens).where(eq(refreshTokens.id, tokenRecord.id));
      
      // Generate new tokens
      const accessToken = fastify.jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        { expiresIn: '15m' }
      );
      
      const newRefreshToken = generateId();
      const refreshExpiry = getExpiry('7d');
      
      await db.insert(refreshTokens).values({
        id: generateId(),
        userId: user.id,
        token: newRefreshToken,
        expiresAt: refreshExpiry,
        createdAt: now()
      });
      
      return {
        accessToken,
        refreshToken: newRefreshToken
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
  
  // Logout
  fastify.post('/api/auth/logout', async (request, reply) => {
    try {
      const data = refreshSchema.parse(request.body);
      
      // Delete refresh token
      await db.delete(refreshTokens).where(eq(refreshTokens.token, data.refreshToken));
      
      return { message: 'Logged out successfully' };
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
  
  // Get current user
  fastify.get('/api/auth/me', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    const user = await db.select({
      id: users.id,
      email: users.email,
      name: users.name,
      phone: users.phone,
      role: users.role,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt
    }).from(users).where(eq(users.id, request.user.id)).get();
    
    if (!user) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'User not found'
      });
    }
    
    return { user };
  });
}
