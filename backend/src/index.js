import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db/client.js';

const { databaseUrl, host, port, ...options } = loadConfig();
const { db, pool } = createDatabase(databaseUrl);
const server = createApp({ db, ...options }).listen(port, host);

server.once('listening', () => console.log(`Campus Bites API listening on ${host}:${port}`));
pool.on('error', (error) => console.error('Database connection error', error.code ?? error.name));

let closing = false;
function closePool() {
  if (closing) return;
  closing = true;
  void pool.end().catch(() => {
    console.error('Could not close database connections.');
    process.exitCode = 1;
  });
}

server.once('error', (error) => {
  console.error('API listener error', error.code ?? error.name);
  process.exitCode = 1;
  closePool();
});

process.once('SIGINT', () => server.close(closePool));
process.once('SIGTERM', () => server.close(closePool));
