import { jest } from '@jest/globals';
import request from 'supertest';
import buildApp from '../src/app.js';
import { db } from '../src/db/index.js';
import { users, refreshTokens } from '../src/db/schema.js';

describe('Authentication API', () => {
  let app;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await db.delete(refreshTokens);
    await db.delete(users);
  });

  const getTestUser = (suffix = '') => ({
    email: `test${suffix}@example.com`,
    password: 'password123',
    name: `Test User ${suffix}`
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const user = getTestUser('reg');
      const response = await request(app.server)
        .post('/api/auth/register')
        .send(user);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user.name).toBe(user.name);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should fail if email is already registered', async () => {
      const user = getTestUser('dup');
      // First registration
      await request(app.server)
        .post('/api/auth/register')
        .send(user);

      // Duplicate registration
      const response = await request(app.server)
        .post('/api/auth/register')
        .send(user);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Email already registered');
    });

    it('should fail if password is too short', async () => {
      const user = getTestUser('short');
      const invalidUser = { ...user, password: '123' };
      const response = await request(app.server)
        .post('/api/auth/register')
        .send(invalidUser);

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Validation failed');
    });

    it('should fail if email is invalid', async () => {
      const user = getTestUser('inv');
      const invalidUser = { ...user, email: 'not-an-email' };
      const response = await request(app.server)
        .post('/api/auth/register')
        .send(invalidUser);

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    const user = getTestUser('login');

    beforeEach(async () => {
      await request(app.server)
        .post('/api/auth/register')
        .send(user);
    });

    it('should login successfully with correct credentials', async () => {
      const response = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: user.password
        });

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(user.email);
    });

    it('should fail with incorrect password', async () => {
      const response = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: 'wrongpassword'
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Invalid credentials');
    });

    it('should fail with non-existent email', async () => {
      const response = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: user.password
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Invalid credentials');
    });
  });

  describe('GET /api/auth/me', () => {
    let accessToken;
    const user = getTestUser('me');

    beforeEach(async () => {
      const registerRes = await request(app.server)
        .post('/api/auth/register')
        .send(user);
      accessToken = registerRes.body.accessToken;
    });

    it('should return current user profile with valid token', async () => {
      const response = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user.name).toBe(user.name);
    });

    it('should fail without authorization header', async () => {
      const response = await request(app.server)
        .get('/api/auth/me');

      expect(response.statusCode).toBe(401);
    });

    it('should fail with invalid token', async () => {
      const response = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    let refreshToken;
    const user = getTestUser('refresh');

    beforeEach(async () => {
      const registerRes = await request(app.server)
        .post('/api/auth/register')
        .send(user);
      refreshToken = registerRes.body.refreshToken;
    });

    it('should return new tokens with valid refresh token', async () => {
      const response = await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.refreshToken).not.toBe(refreshToken);
    });

    it('should fail with invalid refresh token', async () => {
      const response = await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-refresh-token' });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Invalid refresh token');
    });
  });

  describe('POST /api/auth/logout', () => {
    let refreshToken;
    const user = getTestUser('logout');

    beforeEach(async () => {
      const registerRes = await request(app.server)
        .post('/api/auth/register')
        .send(user);
      refreshToken = registerRes.body.refreshToken;
    });

    it('should logout successfully by invalidating refresh token', async () => {
      const response = await request(app.server)
        .post('/api/auth/logout')
        .send({ refreshToken });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Logged out successfully');

      // Subsequent refresh should fail
      const refreshRes = await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken });
      
      expect(refreshRes.statusCode).toBe(401);
    });
  });

  describe('PUT /api/users/:id/password', () => {
    let accessToken;
    let userId;
    const user = getTestUser('pass');

    beforeEach(async () => {
      const registerRes = await request(app.server)
        .post('/api/auth/register')
        .send(user);
      accessToken = registerRes.body.accessToken;
      userId = registerRes.body.user.id;
    });

    it('should change password successfully with correct current password', async () => {
      const response = await request(app.server)
        .put(`/api/users/${userId}/password`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: user.password,
          newPassword: 'newpassword123'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Password changed successfully');

      // Login with new password should work
      const loginRes = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: 'newpassword123'
        });
      expect(loginRes.statusCode).toBe(200);
    });

    it('should fail with incorrect current password', async () => {
      const response = await request(app.server)
        .put(`/api/users/${userId}/password`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'wrongpassword',
          newPassword: 'newpassword123'
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Current password is incorrect');
    });

    it('should fail with too short new password', async () => {
      const response = await request(app.server)
        .put(`/api/users/${userId}/password`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: user.password,
          newPassword: 'short'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Validation failed');
    });

    it('should fail when trying to change another user\'s password', async () => {
      const response = await request(app.server)
        .put('/api/users/another-user-id/password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: user.password,
          newPassword: 'newpassword123'
        });

      expect(response.statusCode).toBe(403);
    });
  });
});
