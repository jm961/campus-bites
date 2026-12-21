import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { Router } from 'express';
import { sessions, users } from '../db/schema.js';
import { HttpError, validate } from '../errors.js';
import { insertUser, publicUser } from './accounts.js';
import { dummyPasswordHash, hashPassword, verifyPassword } from './passwords.js';
import { loginSchema, signupSchema } from './schemas.js';

const sessionLifetimeMs = 24 * 60 * 60 * 1000;
const sessionTokenPattern = /^[A-Za-z0-9_-]{43}$/;

function hashToken(token) {
  if (typeof token !== 'string' || !sessionTokenPattern.test(token)) return null;
  return createHash('sha256').update(token).digest('hex');
}

async function revokeSession(db, token) {
  const tokenHash = hashToken(token);
  if (tokenHash) await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

async function replaceSession(db, userId, currentToken) {
  await revokeSession(db, currentToken);
  const token = randomBytes(32).toString('base64url');
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + sessionLifetimeMs),
  });
  return token;
}

function authenticationRequired() {
  return new HttpError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
}

export function createAuth({ db, cookieSecure, credentialLimiter }) {
  const router = Router();
  const cookieName = `${cookieSecure ? '__Host-' : ''}campus-bites-session`;
  // GitHub Pages and Railway are cross-site. Local development uses same-site HTTP.
  const cookieOptions = {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'strict',
    partitioned: cookieSecure,
    path: '/',
  };
  const credentialMiddleware = credentialLimiter ? [credentialLimiter] : [];

  async function requireAuth(request, response, next) {
    response.set('Cache-Control', 'no-store');
    const tokenHash = hashToken(request.cookies[cookieName]);
    if (!tokenHash) throw authenticationRequired();

    const [user] = await db.select(publicUser).from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);
    if (!user) throw authenticationRequired();

    request.user = user;
    next();
  }

  function requireAdmin(request, _response, next) {
    if (!request.user) throw authenticationRequired();
    if (request.user.role !== 'admin') {
      throw new HttpError(403, 'FORBIDDEN', 'Administrator access is required.');
    }
    next();
  }

  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  router.post('/signup', ...credentialMiddleware, async (request, response) => {
    const { name, email, password } = validate(signupSchema, request.body);
    const passwordHash = await hashPassword(password);
    const { user, token } = await db.transaction(async (tx) => {
      const user = await insertUser(tx, { name, email, passwordHash });
      const token = await replaceSession(tx, user.id, request.cookies[cookieName]);
      return { user, token };
    });

    response.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLifetimeMs });
    response.status(201).json({ user });
  });

  router.post('/login', ...credentialMiddleware, async (request, response) => {
    const { email, password } = validate(loginSchema, request.body);
    const [record] = await db.select({ ...publicUser, passwordHash: users.passwordHash })
      .from(users).where(eq(users.email, email)).limit(1);
    const { passwordHash = dummyPasswordHash, ...user } = record ?? {};
    const valid = await verifyPassword(password, passwordHash);
    if (!record || !valid) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    const token = await db.transaction((tx) => replaceSession(tx, user.id, request.cookies[cookieName]));
    response.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLifetimeMs });
    response.json({ user });
  });

  router.get('/session', requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  router.post('/logout', async (request, response) => {
    await revokeSession(db, request.cookies[cookieName]);
    response.clearCookie(cookieName, cookieOptions).status(204).end();
  });

  return { router, requireAuth, requireAdmin };
}
