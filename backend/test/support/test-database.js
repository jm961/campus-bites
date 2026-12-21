import { randomUUID } from 'node:crypto';
import { createDatabase } from '../../src/db/client.js';

export async function createTestDatabase() {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) throw new Error('Set TEST_DATABASE_URL to a PostgreSQL URL whose user can create a temporary database.');

  const name = `campus_bites_test_${randomUUID().replaceAll('-', '')}`;
  const testUrl = new URL(connectionString);
  testUrl.pathname = `/${name}`;
  const control = createDatabase(connectionString);
  const fixture = createDatabase(testUrl.href);
  try {
    await control.pool.query(`CREATE DATABASE "${name}"`);
  } catch (error) {
    await Promise.all([fixture.pool.end(), control.pool.end()]);
    throw error;
  }

  return {
    ...fixture,
    async close() {
      try {
        await fixture.pool.end();
        await control.pool.query(`DROP DATABASE "${name}"`);
      } finally {
        await control.pool.end();
      }
    },
  };
}
