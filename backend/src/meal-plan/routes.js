import { Router } from 'express';
import { requireCustomer } from '../auth/require-customer.js';
import { getMealPlan } from './service.js';

export function createMealPlanRouter({ db, requireAuth }) {
  const router = Router();

  router.get('/meal-plan', requireAuth, requireCustomer, async (request, response) => {
    response.json(await getMealPlan(db, request.user.id));
  });

  return router;
}
