import { asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { menuItems } from '../db/schema.js';
import { HttpError, validate } from '../errors.js';
import { MENU_CATEGORIES, MENU_PHOTOS } from './catalog.js';
import { createMenuItemSchema, menuItemIdSchema, updateMenuItemSchema } from './validation.js';

export function createMenuRouter({ db, requireAuth, requireAdmin }) {
  const router = Router();

  router.get('/menu', async (_request, response) => {
    const items = await db.select().from(menuItems)
      .orderBy(asc(menuItems.category), asc(menuItems.name), asc(menuItems.id));
    response.json({ items, categories: MENU_CATEGORIES, photos: MENU_PHOTOS });
  });

  router.post('/admin/menu', requireAuth, requireAdmin, async (request, response) => {
    const input = validate(createMenuItemSchema, request.body);
    const [item] = await db.insert(menuItems).values(input)
      .onConflictDoNothing({ target: menuItems.id }).returning();

    if (!item) throw new HttpError(409, 'MENU_ITEM_EXISTS', 'A menu item already uses this ID.');
    response.status(201).json({ item });
  });

  router.patch('/admin/menu/:id', requireAuth, requireAdmin, async (request, response) => {
    const id = validate(menuItemIdSchema, request.params.id);
    const input = validate(updateMenuItemSchema, request.body);
    const [item] = await db.update(menuItems).set(input).where(eq(menuItems.id, id)).returning();

    if (!item) throw new HttpError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found.');
    response.json({ item });
  });

  router.delete('/admin/menu/:id', requireAuth, requireAdmin, async (request, response) => {
    const id = validate(menuItemIdSchema, request.params.id);
    const [item] = await db.delete(menuItems).where(eq(menuItems.id, id)).returning({ id: menuItems.id });

    if (!item) throw new HttpError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found.');
    response.status(204).end();
  });

  return router;
}
