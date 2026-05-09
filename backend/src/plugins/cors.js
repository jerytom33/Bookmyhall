import cors from '@fastify/cors';
import { config } from '../config/index.js';

export default async function corsPlugin(fastify) {
  await fastify.register(cors, {
    origin: config.cors.origin,
    credentials: config.cors.credentials
  });
}
