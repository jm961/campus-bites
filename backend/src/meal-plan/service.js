import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { MENU_CATEGORIES } from '../db/core-schema.js';
import { HttpError } from '../errors.js';
import { mealPlanAccounts, mealPlanLedger } from './schema.js';

const eligibleCombo = { cost: 1, categories: [...MENU_CATEGORIES] };

async function ensureAccount(db, userId) {
  await db.insert(mealPlanAccounts).values({ userId }).onConflictDoNothing({ target: mealPlanAccounts.userId });
}

export async function getMealPlan(db, userId) {
  return db.transaction(async (tx) => {
    await ensureAccount(tx, userId);
    const [{ balance }] = await tx.select({ balance: mealPlanAccounts.balance }).from(mealPlanAccounts)
      .where(eq(mealPlanAccounts.userId, userId)).for('share');
    const ledger = await tx.select({
      orderId: mealPlanLedger.orderId,
      swipes: mealPlanLedger.swipes,
      createdAt: mealPlanLedger.createdAt,
      refundedAt: mealPlanLedger.refundedAt,
    }).from(mealPlanLedger).where(eq(mealPlanLedger.userId, userId)).orderBy(desc(mealPlanLedger.createdAt));

    return { balance, ledger, eligibleCombo };
  });
}

export async function redeemMealSwipe(tx, userId, order, lines) {
  const categories = new Set(lines.map(({ category }) => category));
  if (lines.length !== eligibleCombo.categories.length
    || !eligibleCombo.categories.every((category) => categories.has(category))
    || lines.some(({ quantity, modifiers }) => quantity !== 1 || modifiers?.length)) {
    throw new HttpError(409, 'MEAL_PLAN_INELIGIBLE', 'One meal swipe covers one main, one side, and one drink without extras.');
  }

  await ensureAccount(tx, userId);
  const [debit] = await tx.insert(mealPlanLedger).values({ userId, orderId: order.id, swipes: eligibleCombo.cost })
    .onConflictDoNothing({ target: mealPlanLedger.orderId }).returning({ id: mealPlanLedger.id });
  if (!debit) return;

  const [account] = await tx.update(mealPlanAccounts).set({ balance: sql`${mealPlanAccounts.balance} - 1` })
    .where(and(eq(mealPlanAccounts.userId, userId), gt(mealPlanAccounts.balance, 0)))
    .returning({ balance: mealPlanAccounts.balance });
  if (!account) throw new HttpError(409, 'MEAL_PLAN_EXHAUSTED', 'There are no demo swipes left on this meal plan.');
}

export async function refundMealSwipe(tx, userId, orderId) {
  const [entry] = await tx.update(mealPlanLedger).set({ refundedAt: sql`statement_timestamp()` })
    .where(and(eq(mealPlanLedger.userId, userId), eq(mealPlanLedger.orderId, orderId), isNull(mealPlanLedger.refundedAt)))
    .returning({ swipes: mealPlanLedger.swipes });
  if (!entry) return false;

  await tx.update(mealPlanAccounts).set({ balance: sql`${mealPlanAccounts.balance} + ${entry.swipes}` })
    .where(eq(mealPlanAccounts.userId, userId));
  return true;
}
