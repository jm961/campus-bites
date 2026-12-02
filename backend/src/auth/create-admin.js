import { loadDatabaseUrl } from '../config.js';
import { createDatabase } from '../db/client.js';
import { HttpError } from '../errors.js';
import { createAdminAccount } from './accounts.js';

let pool;
try {
  const database = createDatabase(loadDatabaseUrl());
  pool = database.pool;
  await createAdminAccount(database.db, {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log('Administrator account created.');
} catch (error) {
  if (error instanceof HttpError && error.code === 'VALIDATION_ERROR') {
    for (const { path, message } of error.details) console.error(`ADMIN_${path.toUpperCase()} — ${message}`);
  } else if (error instanceof HttpError) {
    console.error(error.message);
  } else {
    console.error('Administrator creation failed. Check DATABASE_URL and pending migrations.');
  }
  process.exitCode = 1;
} finally {
  await pool?.end();
}
