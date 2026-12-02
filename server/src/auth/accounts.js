import { users } from '../db/schema.js';
import { HttpError, validate } from '../errors.js';
import { hashPassword } from './passwords.js';
import { signupSchema } from './schemas.js';

export const publicUser = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
};

export async function insertUser(db, { name, email, passwordHash, role = 'customer' }) {
  const [user] = await db.insert(users)
    .values({ name, email, passwordHash, role })
    .onConflictDoNothing({ target: users.email })
    .returning(publicUser);
  if (!user) throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  return user;
}

export async function createAdminAccount(db, input) {
  const { name, email, password } = validate(signupSchema, input);
  const passwordHash = await hashPassword(password);
  return insertUser(db, { name, email, passwordHash, role: 'admin' });
}
