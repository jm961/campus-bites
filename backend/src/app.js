import cookieParser from 'cookie-parser';
import cors from 'cors';
import { sql } from 'drizzle-orm';
import express from 'express';
import { rateLimit as createRateLimiter } from 'express-rate-limit';
import helmet from 'helmet';
import { createAuth } from './auth/index.js';
import { handleError, HttpError } from './errors.js';
import { createFulfillmentRouter } from './fulfillment/routes.js';
import { createGroupsRouter } from './groups/routes.js';
import { createMealPlanRouter } from './meal-plan/routes.js';
import { createMenuRouter } from './menu/routes.js';
import { createOrdersRouter } from './orders/routes.js';
import { createReportsRouter } from './reports/routes.js';
import { createStudentRouter } from './student/routes.js';
import { createSupportRouter } from './support/routes.js';

const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createApp({ db, allowedOrigins, cookieSecure, trustProxy = false, rateLimit = true }) {
  const app = express();
  const origins = new Set(allowedOrigins);
  app.set('trust proxy', trustProxy);

  app.use(helmet());
  app.use(cors({
    origin: (origin, callback) => callback(null, origins.has(origin)),
    credentials: true,
  }));
  app.use((request, _response, next) => {
    if (!readMethods.has(request.method) && !origins.has(request.get('Origin'))) {
      throw new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This request did not come from an allowed origin.');
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_request, response) => {
    try {
      await db.execute(sql`SELECT 1`);
    } catch {
      throw new HttpError(503, 'DATABASE_UNAVAILABLE', 'The database is temporarily unavailable.');
    }
    response.set('Cache-Control', 'no-store').json({ status: 'ok' });
  });

  const credentialLimiter = rateLimit ? createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Too many sign-in attempts. Try again later.'));
    },
  }) : null;
  const { router, requireAuth, requireAdmin } = createAuth({ db, cookieSecure, credentialLimiter });
  app.use('/api/auth', router);
  const services = { db, requireAuth, requireAdmin };
  const featureRouters = [createMenuRouter, createOrdersRouter, createFulfillmentRouter, createGroupsRouter,
    createMealPlanRouter, createReportsRouter, createStudentRouter, createSupportRouter];
  app.use('/api', ...featureRouters.map((createRouter) => createRouter(services)));
  app.use((_request, _response, next) => next(new HttpError(404, 'NOT_FOUND', 'API route not found.')));
  app.use(handleError);

  return app;
}
