import { and, count, eq, gte, lte, ne } from 'drizzle-orm';
import { orders } from '../db/core-schema.js';
import { HttpError } from '../errors.js';
import { getPickupSlots } from '../orders/pickup-slots.js';
import { pickupSettings } from './schema.js';
import { defaultPickupSettings } from './settings.js';

const settingsRow = 1;
const settingFields = {
  isPaused: pickupSettings.isPaused,
  leadMinutes: pickupSettings.leadMinutes,
  capacity: pickupSettings.capacity,
  weeklyHours: pickupSettings.weeklyHours,
  closedDates: pickupSettings.closedDates,
};

export async function readPickupSettings(db) {
  const [settings] = await db.select(settingFields).from(pickupSettings).where(eq(pickupSettings.id, settingsRow));
  return settings ?? defaultPickupSettings;
}

async function lockPickupSettings(tx) {
  await tx.insert(pickupSettings).values({ id: settingsRow }).onConflictDoNothing();
  const [settings] = await tx.select(settingFields).from(pickupSettings)
    .where(eq(pickupSettings.id, settingsRow)).for('update');
  return settings;
}

export async function updatePickupSettings(db, changes) {
  return db.transaction(async (tx) => {
    await lockPickupSettings(tx);
    const [updated] = await tx.update(pickupSettings).set(changes)
      .where(eq(pickupSettings.id, settingsRow)).returning(settingFields);
    return updated;
  });
}

async function bookableSlots(db, settings) {
  const schedule = getPickupSlots(Date.now(), settings);
  if (!schedule.slots.length) return { ...schedule, fullyBooked: false };

  const taken = await db.select({ slot: orders.pickupSlotAt, total: count() }).from(orders)
    .where(and(
      gte(orders.pickupSlotAt, new Date(schedule.slots[0])),
      lte(orders.pickupSlotAt, new Date(schedule.slots.at(-1))),
      ne(orders.status, 'cancelled'),
    )).groupBy(orders.pickupSlotAt);
  const booked = new Map(taken.map(({ slot, total }) => [slot.toISOString(), total]));
  const slots = schedule.slots.filter((slot) => (booked.get(slot) ?? 0) < settings.capacity);
  return { ...schedule, slots, fullyBooked: slots.length === 0 };
}

export async function listBookablePickupSlots(db) {
  const settings = await readPickupSettings(db);
  const { isPaused, leadMinutes, weeklyHours, closedDates } = settings;
  const schedule = await bookableSlots(db, settings);
  return { ...schedule, isPaused, leadMinutes, weeklyHours, closedDates };
}

// Call inside the checkout transaction. The same lock covers settings changes and all new bookings.
export async function assertPickupAvailable(tx, pickupAt) {
  const settings = await lockPickupSettings(tx);
  if (settings.isPaused) throw new HttpError(409, 'ORDERING_PAUSED', 'Campus Bites has paused new orders. Please check back soon.');

  const { slots } = await bookableSlots(tx, settings);
  const selected = pickupAt ?? slots[0];
  if (!selected || !slots.includes(selected)) {
    throw new HttpError(409, 'PICKUP_SLOT_UNAVAILABLE', 'This pickup time is unavailable. Choose another time or try again later.');
  }
  return new Date(selected);
}
