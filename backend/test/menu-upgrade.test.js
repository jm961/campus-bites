import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { migrateDatabase } from '../src/db/migrate.js';
import { createTestDatabase } from './support/test-database.js';

// Drizzle reads the whole journal. Give it only the production migrations through 0003.
async function migrateOriginalMenu(db) {
  const source = fileURLToPath(new URL('../drizzle/', import.meta.url));
  const migrationsFolder = await mkdtemp(join(tmpdir(), 'campus-bites-menu-'));
  try {
    const journal = JSON.parse(await readFile(join(source, 'meta/_journal.json'), 'utf8'));
    journal.entries = journal.entries.filter(({ idx }) => idx <= 3);
    await mkdir(join(migrationsFolder, 'meta'));
    await writeFile(join(migrationsFolder, 'meta/_journal.json'), JSON.stringify(journal));
    for (const { tag } of journal.entries) {
      await copyFile(join(source, `${tag}.sql`), join(migrationsFolder, `${tag}.sql`));
    }
    await migrate(db, { migrationsFolder });
  } finally {
    await rm(migrationsFolder, { recursive: true, force: true });
  }
}

test('upgrading the five-dish menu preserves staff edits, deletions and occupied IDs', async (t) => {
  const { db, pool, close } = await createTestDatabase();
  t.after(close);
  await migrateOriginalMenu(db);
  assert.equal((await pool.query('SELECT id FROM menu_items')).rowCount, 5);
  await pool.query(`
    UPDATE menu_items SET name = 'Our wrap', price_cents = 895, is_available = false,
      image_key = NULL, featured_order = 9 WHERE id = 'chicken-wrap';
    DELETE FROM menu_items WHERE id = 'mint-lemonade';
    INSERT INTO menu_items (id, name, description, category, price_cents, image_key)
      VALUES ('peach-tea', 'Our own tea', 'Staff recipe', 'Drinks', 325, 'mint-lemonade');
  `);
  const before = await pool.query('SELECT * FROM menu_items ORDER BY id');
  await migrateDatabase(db);
  const after = await pool.query('SELECT * FROM menu_items ORDER BY id');
  assert.equal(after.rowCount, 16);
  const originalIds = new Set(before.rows.map(({ id }) => id));
  assert.deepEqual(after.rows.filter(({ id }) => originalIds.has(id)), before.rows);
  assert.ok(!after.rows.some(({ id }) => id === 'mint-lemonade'));
  assert.ok(after.rows.some(({ id, category }) => id === 'pistachio-knefeh' && category === 'Desserts'));

  await pool.query("DELETE FROM menu_items WHERE id = 'pistachio-knefeh'");
  await migrateDatabase(db);
  assert.equal((await pool.query("SELECT id FROM menu_items WHERE id = 'pistachio-knefeh'")).rowCount, 0);
});
