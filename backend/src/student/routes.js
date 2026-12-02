import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { requireCustomer } from '../auth/require-customer.js';
import { signupSchema } from '../auth/schemas.js';
import { users } from '../db/core-schema.js';
import { HttpError, validate } from '../errors.js';

const accountFields = { name: users.name, email: users.email, receiveOrderUpdates: users.receiveOrderUpdates };
const profileSchema = z.strictObject({ name: signupSchema.shape.name, receiveOrderUpdates: z.boolean() });

export function createStudentRouter({ db, requireAuth }) {
  const router = Router();

  router.get('/account', requireAuth, requireCustomer, async (request, response) => {
    const [profile] = await db.select(accountFields).from(users).where(eq(users.id, request.user.id));
    if (!profile) throw new HttpError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
    response.json({ profile });
  });

  router.patch('/account', requireAuth, requireCustomer, async (request, response) => {
    const changes = validate(profileSchema, request.body);
    const [profile] = await db.update(users).set(changes).where(eq(users.id, request.user.id)).returning(accountFields);
    if (!profile) throw new HttpError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
    response.json({ profile });
  });

  return router;
}
