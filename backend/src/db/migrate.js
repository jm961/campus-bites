import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDatabase } from './client.js';

const migrationsFolder = fileURLToPath(new URL('../../drizzle/', import.meta.url));

export async function migrateDatabase(db) {
  await migrate(db, { migrationsFolder });
}

async function runMigrations() {
  const { db, pool } = createDatabase(process.env.DATABASE_URL);

  try {
    await migrateDatabase(db);
    console.log('Database migrations are up to date.');
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await runMigrations();
  } catch (error) {
    console.error('Database migration failed:', error.message);
    process.exitCode = 1;
  }
}
