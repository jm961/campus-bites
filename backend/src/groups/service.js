import { randomBytes } from 'node:crypto';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { MAX_ITEM_QUANTITY, MAX_ORDER_LINES, menuItems, orders, users } from '../db/core-schema.js';
import { HttpError } from '../errors.js';
import { snapshotModifiers } from '../menu/modifiers.js';
import { placeOrderInTransaction } from '../orders/service.js';
import { groupLines, groupMembers, groupOrders } from './schema.js';

const maxMembers = 4;
const inviteLifetimeMs = 24 * 60 * 60 * 1000;
const groupListLimit = 50;

function toSummary(group, userId, memberCount) {
  const { inviteCode, name, createdAt, expiresAt, placedOrderId, hostUserId } = group;
  const status = placedOrderId ? 'placed' : expiresAt.getTime() <= Date.now() ? 'expired' : 'open';
  return { inviteCode, name, createdAt, expiresAt, placedOrderId, memberCount, status, isHost: hostUserId === userId };
}

function requireOpen(group) {
  if (group.placedOrderId) throw new HttpError(409, 'GROUP_CLOSED', 'This group order has already been placed.');
  if (group.expiresAt.getTime() <= Date.now()) throw new HttpError(409, 'GROUP_EXPIRED', 'This group invitation has expired.');
}

async function findGroup(db, inviteCode, lock = 'update') {
  const [group] = await db.select().from(groupOrders).where(eq(groupOrders.inviteCode, inviteCode)).for(lock);
  if (!group) throw new HttpError(404, 'GROUP_NOT_FOUND', 'This group invitation could not be found.');
  return group;
}

function memberCondition(groupId, userId) {
  return and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId));
}

async function findMembership(db, groupId, userId) {
  const [member] = await db.select({ userId: groupMembers.userId }).from(groupMembers)
    .where(memberCondition(groupId, userId));
  return member;
}

async function requireMembership(db, groupId, userId) {
  if (!await findMembership(db, groupId, userId)) {
    throw new HttpError(403, 'GROUP_MEMBERSHIP_REQUIRED', 'Join this group to view its cart.');
  }
}

function allowsBaseItem(item) {
  return item.isAvailable === true && snapshotModifiers(item.modifierGroups ?? [], []) !== null;
}

async function readLines(db, groupId) {
  return db.select({
    userId: groupLines.userId,
    itemId: groupLines.menuItemId,
    quantity: groupLines.quantity,
    name: menuItems.name,
    priceCents: menuItems.priceCents,
    isAvailable: menuItems.isAvailable,
    modifierGroups: menuItems.modifierGroups,
  }).from(groupLines).leftJoin(menuItems, eq(menuItems.id, groupLines.menuItemId))
    .where(eq(groupLines.groupId, groupId)).orderBy(asc(menuItems.name), asc(groupLines.menuItemId));
}

function combineLines(lines) {
  const totals = new Map();
  for (const { itemId, quantity, priceCents } of lines) {
    const item = totals.get(itemId);
    if (item) {
      item.quantity += quantity;
    } else {
      totals.set(itemId, { itemId, quantity, expectedPriceCents: priceCents ?? 0 });
    }
  }
  return totals;
}

async function toDetail(db, group, userId) {
  const members = await db.select({ userId: groupMembers.userId, name: users.name })
    .from(groupMembers).innerJoin(users, eq(groupMembers.userId, users.id))
    .where(eq(groupMembers.groupId, group.id)).orderBy(asc(groupMembers.joinedAt), asc(groupMembers.userId));
  const rows = await readLines(db, group.id);
  const cartsByUser = new Map(members.map(({ userId: memberId }) => [memberId, { lines: [], itemCount: 0, totalCents: 0 }]));
  let itemCount = 0;
  let totalCents = 0;
  let hasUnavailable = false;

  for (const row of rows) {
    const priceCents = row.priceCents ?? 0;
    const lineTotalCents = priceCents * row.quantity;
    const available = allowsBaseItem(row);
    itemCount += row.quantity;
    totalCents += lineTotalCents;
    if (!available) hasUnavailable = true;
    const cart = cartsByUser.get(row.userId);
    cart.itemCount += row.quantity;
    cart.totalCents += lineTotalCents;
    cart.lines.push({
      itemId: row.itemId, name: row.name ?? row.itemId,
      priceCents, quantity: row.quantity, lineTotalCents, available,
    });
  }

  return {
    ...toSummary(group, userId, members.length),
    members: members.map((member) => ({
      ...member,
      isHost: member.userId === group.hostUserId,
      ...cartsByUser.get(member.userId),
    })),
    itemCount,
    totalCents,
    hasUnavailable,
    checkoutItems: [...combineLines(rows).values()],
  };
}

export async function listGroups(db, userId) {
  const rows = await db.select({
    name: groupOrders.name,
    inviteCode: groupOrders.inviteCode,
    hostUserId: groupOrders.hostUserId,
    createdAt: groupOrders.createdAt,
    expiresAt: groupOrders.expiresAt,
    placedOrderId: groupOrders.placedOrderId,
    memberCount: sql`(select count(*) from ${groupMembers} as member where member.group_id = ${groupOrders.id})`.mapWith(Number),
  }).from(groupMembers).innerJoin(groupOrders, eq(groupMembers.groupId, groupOrders.id))
    .where(eq(groupMembers.userId, userId)).orderBy(desc(groupOrders.createdAt), desc(groupOrders.id)).limit(groupListLimit);
  return rows.map((group) => toSummary(group, userId, group.memberCount));
}

export async function createGroup(db, userId, name) {
  return db.transaction(async (tx) => {
    const [group] = await tx.insert(groupOrders).values({
      hostUserId: userId, name,
      inviteCode: randomBytes(16).toString('base64url'),
      expiresAt: new Date(Date.now() + inviteLifetimeMs),
    }).returning();
    await tx.insert(groupMembers).values({ groupId: group.id, userId });
    return toDetail(tx, group, userId);
  });
}

export async function joinGroup(db, userId, inviteCode) {
  return db.transaction(async (tx) => {
    const group = await findGroup(tx, inviteCode);
    const member = await findMembership(tx, group.id, userId);
    if (member) return toDetail(tx, group, userId);

    requireOpen(group);
    const members = await tx.select({ userId: groupMembers.userId }).from(groupMembers).where(eq(groupMembers.groupId, group.id));
    if (members.length >= maxMembers) throw new HttpError(409, 'GROUP_FULL', 'This group already has four members.');
    await tx.insert(groupMembers).values({ groupId: group.id, userId });
    return toDetail(tx, group, userId);
  });
}

export async function getGroup(db, userId, inviteCode) {
  return db.transaction(async (tx) => {
    const group = await findGroup(tx, inviteCode, 'share');
    await requireMembership(tx, group.id, userId);
    return toDetail(tx, group, userId);
  });
}

export async function setGroupLine(db, userId, inviteCode, itemId, quantity) {
  return db.transaction(async (tx) => {
    const group = await findGroup(tx, inviteCode);
    await requireMembership(tx, group.id, userId);
    requireOpen(group);

    const lineKey = { groupId: group.id, userId, menuItemId: itemId };
    if (quantity === 0) {
      await tx.delete(groupLines).where(and(
        eq(groupLines.groupId, group.id), eq(groupLines.userId, userId), eq(groupLines.menuItemId, itemId),
      ));
    } else {
      const rows = await readLines(tx, group.id);
      const ownLine = rows.find((row) => row.userId === userId && row.itemId === itemId);
      if (quantity > (ownLine?.quantity ?? 0)) {
        const [item] = await tx.select().from(menuItems).where(eq(menuItems.id, itemId));
        if (!item || !allowsBaseItem(item)) {
          throw new HttpError(409, 'MENU_CHANGED', 'This dish is unavailable for group orders.');
        }
      }

      const otherQuantity = rows.reduce((total, row) => total + (row.itemId === itemId && row.userId !== userId ? row.quantity : 0), 0);
      const distinctItems = new Set(rows.map((row) => row.itemId));
      distinctItems.add(itemId);
      if (otherQuantity + quantity > MAX_ITEM_QUANTITY || distinctItems.size > MAX_ORDER_LINES) {
        throw new HttpError(409, 'GROUP_CART_LIMIT', 'This group cart has reached its quantity limit for the dish or number of dishes.');
      }
      await tx.insert(groupLines).values({ ...lineKey, quantity }).onConflictDoUpdate({
        target: [groupLines.groupId, groupLines.userId, groupLines.menuItemId], set: { quantity },
      });
    }

    return toDetail(tx, group, userId);
  });
}

export async function checkoutGroup(db, userId, inviteCode, input) {
  return db.transaction(async (tx) => {
    const group = await findGroup(tx, inviteCode);
    if (group.hostUserId !== userId) {
      throw new HttpError(403, 'GROUP_HOST_REQUIRED', 'Only the group host can place this order.');
    }

    const checkout = { ...input, paymentMethod: 'demo' };
    if (group.placedOrderId) {
      const [placed] = await tx.select({ requestId: orders.requestId }).from(orders).where(eq(orders.id, group.placedOrderId));
      if (placed?.requestId !== input.requestId) requireOpen(group);
      const result = await placeOrderInTransaction(tx, userId, checkout);
      return { ...result, group: await toDetail(tx, group, userId) };
    }

    requireOpen(group);
    const rows = await readLines(tx, group.id);
    if (rows.some((line) => !allowsBaseItem(line))) {
      throw new HttpError(409, 'MENU_CHANGED', 'Remove unavailable dishes before placing this group order.');
    }
    const current = combineLines(rows);
    if (input.items.length !== current.size || input.items.some(({ itemId, quantity }) => current.get(itemId)?.quantity !== quantity)) {
      throw new HttpError(409, 'GROUP_CHANGED', 'The group cart changed. Refresh it before placing the order.');
    }
    const result = await placeOrderInTransaction(tx, userId, checkout);
    if (!result.created) throw new HttpError(409, 'REQUEST_CONFLICT', 'This checkout request belongs to another order.');

    const [closed] = await tx.update(groupOrders).set({ placedOrderId: result.order.id })
      .where(eq(groupOrders.id, group.id)).returning();
    return { ...result, group: await toDetail(tx, closed, userId) };
  });
}
