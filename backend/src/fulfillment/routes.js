import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../errors.js';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from './notifications.js';
import { cancelPickup, checkIn, delayPickup, getPickupPass, handOffPickup, listFulfillmentOrders } from './orders.js';
import { readPickupSettings, updatePickupSettings } from './service.js';

const uuid = z.uuid();
const codeInput = z.strictObject({ code: z.string().trim().toUpperCase().regex(/^[A-F0-9]{6}$/) });
const delayInput = z.strictObject({ minutes: z.number().int().min(5).max(120) });
const quarterHour = z.string().regex(/^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/);
const weekdayHours = z.strictObject({
  day: z.number().int().min(0).max(6), opensAt: quarterHour, closesAt: quarterHour,
}).refine(({ opensAt, closesAt }) => opensAt < closesAt, { path: ['closesAt'], message: 'Closing time must be after opening time.' });
const settingsInput = z.strictObject({
  isPaused: z.boolean(),
  leadMinutes: z.number().int().min(0).max(1440),
  capacity: z.number().int().min(1).max(100),
  weeklyHours: z.array(weekdayHours).max(7).refine((hours) => new Set(hours.map(({ day }) => day)).size === hours.length, 'Set one opening period per day.'),
  closedDates: z.array(z.iso.date()).max(366).transform((dates) => [...new Set(dates)].sort()),
}).partial().refine((settings) => Object.keys(settings).length > 0, 'Provide at least one setting.');

export function createFulfillmentRouter({ db, requireAuth, requireAdmin }) {
  const router = Router();

  router.get('/orders/:id/pickup-pass', requireAuth, async (request, response) => {
    const pass = await getPickupPass(db, request.user.id, validate(uuid, request.params.id));
    response.json({ pass });
  });
  router.post('/orders/:id/check-in', requireAuth, async (request, response) => {
    const pass = await checkIn(db, request.user.id, validate(uuid, request.params.id));
    response.json({ pass });
  });
  router.post('/orders/:id/cancel', requireAuth, async (request, response) => {
    const pass = await cancelPickup(db, request.user.id, validate(uuid, request.params.id));
    response.json({ pass });
  });

  router.get('/notifications', requireAuth, async (request, response) => {
    response.json(await listNotifications(db, request.user.id));
  });
  router.patch('/notifications/read-all', requireAuth, async (request, response) => {
    response.json({ updatedCount: await markAllNotificationsRead(db, request.user.id) });
  });
  router.patch('/notifications/:id/read', requireAuth, async (request, response) => {
    const notification = await markNotificationRead(db, request.user.id, validate(uuid, request.params.id));
    response.json({ notification });
  });

  router.get('/admin/kitchen', requireAuth, requireAdmin, async (_request, response) => {
    response.json({ orders: await listFulfillmentOrders(db, true) });
  });
  router.get('/admin/pickups', requireAuth, requireAdmin, async (_request, response) => {
    response.json({ orders: await listFulfillmentOrders(db, false) });
  });
  router.post('/admin/orders/:id/handoff', requireAuth, requireAdmin, async (request, response) => {
    const { code } = validate(codeInput, request.body);
    const order = await handOffPickup(db, validate(uuid, request.params.id), code);
    response.json({ order });
  });
  router.post('/admin/orders/:id/delay', requireAuth, requireAdmin, async (request, response) => {
    const { minutes } = validate(delayInput, request.body);
    const order = await delayPickup(db, validate(uuid, request.params.id), minutes);
    response.json({ order });
  });
  router.get('/admin/pickup-settings', requireAuth, requireAdmin, async (_request, response) => {
    response.json({ settings: await readPickupSettings(db) });
  });
  router.patch('/admin/pickup-settings', requireAuth, requireAdmin, async (request, response) => {
    response.json({ settings: await updatePickupSettings(db, validate(settingsInput, request.body)) });
  });

  return router;
}
