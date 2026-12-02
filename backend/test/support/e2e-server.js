import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';
import { createAdminAccount } from '../../src/auth/accounts.js';
import { createDatabase } from '../../src/db/client.js';
import { migrateDatabase } from '../../src/db/migrate.js';

function requireEnvironment(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for browser tests.`);
  return value;
}

function readLocalOrigin(name) {
  const value = requireEnvironment(name);
  const url = URL.parse(value);
  if (!url || url.protocol !== 'http:' || url.hostname !== 'localhost' || !url.port || url.origin !== value) {
    throw new Error(`${name} must be an HTTP localhost origin with an explicit port.`);
  }
  return url;
}

const connectionString = requireEnvironment('TEST_DATABASE_URL');
const apiUrl = readLocalOrigin('CAMPUS_BITES_E2E_API_ORIGIN');
const frontendUrl = readLocalOrigin('CAMPUS_BITES_E2E_FRONTEND_ORIGIN');
const staff = {
  name: requireEnvironment('CAMPUS_BITES_E2E_STAFF_NAME'),
  email: requireEnvironment('CAMPUS_BITES_E2E_STAFF_EMAIL'),
  password: requireEnvironment('CAMPUS_BITES_E2E_STAFF_PASSWORD'),
};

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
    allowedOrigins: [frontendUrl.origin],
    cookieSecure: false,
    rateLimit: false,
  });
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
    } finally {
      try {
        await fixture?.pool.end();
        if (databaseCreated) await control.pool.query(`DROP DATABASE "${databaseName}"`);
      } finally {
        await control.pool.end();
      }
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
