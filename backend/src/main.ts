import { Pool } from 'pg';
import { createApp, initialize } from './app.js';

async function start() {
  if (!['gk99_staging', 'gk99_local'].includes(process.env.PGDATABASE || '') ||
      !process.env.PGHOST || !process.env.PGPASSWORD) throw new Error('Game DB configuration required');
  const db = new Pool({ max: 5, connectionTimeoutMillis: 3000, query_timeout: 5000 });
  db.on('error', () => console.error('Idle database connection lost'));
  const app = await createApp(db, process.env.PREVIEW_PASSWORD);
  await initialize(db);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 8080), '0.0.0.0');
  console.log('Glimmerkeep preview ready');
}

start().catch((e: unknown) => {
  console.error('Preview startup failed', (e as { code?: string })?.code || 'CONFIG');
  process.exit(1);
});
