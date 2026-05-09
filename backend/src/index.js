import { buildApp } from './app.js';
import { config } from './config/index.js';

const app = await buildApp();

try {
  await app.listen({
    host: config.host,
    port: config.port
  });
  console.log(`Server running at http://${config.host}:${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
