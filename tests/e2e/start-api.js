import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../server/src/app.js';
import { createAdminAccount } from '../../server/src/auth/accounts.js';
import { createDatabase } from '../../server/src/db/client.js';
import { migrateDatabase } from '../../server/src/db/migrate.js';
import { apiOrigin, frontendOrigin, staff } from './fixtures.js';

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) throw new Error('TEST_DATABASE_URL is required for browser tests.');

const databaseName = `campus_bites_e2e_${randomUUID().replaceAll('-', '')}`;
const control = createDatabase(connectionString);
const databaseUrl = new URL(connectionString);
databaseUrl.pathname = `/${databaseName}`;

let databaseCreated = false;
let fixture;
let server;
let cleanup;

async function start() {
  await control.pool.query(`CREATE DATABASE "${databaseName}"`);
  databaseCreated = true;
  fixture = createDatabase(databaseUrl.toString());
  await migrateDatabase(fixture.db);
  await createAdminAccount(fixture.db, staff);

  const app = createApp({
    db: fixture.db,
    allowedOrigins: [frontendOrigin],
    cookieSecure: false,
    rateLimit: false,
  });
  const apiUrl = new URL(apiOrigin);
  server = app.listen(Number(apiUrl.port), apiUrl.hostname);
  await once(server, 'listening');
}

const started = start();

function stop() {
  cleanup ??= (async () => {
    await started.catch(() => {});
    try {
      if (server?.listening) {
        await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      }
      await fixture?.pool.end();
      if (databaseCreated) await control.pool.query(`DROP DATABASE "${databaseName}"`);
    } finally {
      await control.pool.end();
    }
  })();
  return cleanup;
}

async function stopAfterSignal() {
  try {
    await stop();
  } catch (error) {
    console.error('Browser test database cleanup failed:', error.message);
    process.exitCode = 1;
  }
}

process.once('SIGTERM', stopAfterSignal);
process.once('SIGINT', stopAfterSignal);

try {
  await started;
} catch (error) {
  console.error('Browser test API startup failed:', error.message);
  process.exitCode = 1;
  await stopAfterSignal();
}
