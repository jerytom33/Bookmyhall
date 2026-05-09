import request from 'supertest';
import buildApp from '../src/app.js';

describe('Health API', () => {
  let app;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/health', () => {
    it('should return 200 and status ok', async () => {
      const response = await request(app.server).get('/api/health');
      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('GET /api/info', () => {
    it('should return API information', async () => {
      const response = await request(app.server).get('/api/info');
      expect(response.statusCode).toBe(200);
      expect(response.body.name).toBe('Zvenue API');
      expect(response.body.version).toBe('1.0.0');
    });
  });
});
