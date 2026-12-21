import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createAdminAccount } from '../src/auth/accounts.js';
import { migrateDatabase } from '../src/db/migrate.js';
import { createMenuItemSchema } from '../src/menu/validation.js';
import { createTestDatabase } from './support/test-database.js';

const frontendOrigin = 'https://campus-bites.example';
const cookieName = '__Host-campus-bites-session';
const testPassword = 'temporary campus bites password';
const wrap = { itemId: 'chicken-wrap', expectedPriceCents: 950, quantity: 1 };
const lemonade = { itemId: 'mint-lemonade', expectedPriceCents: 350, quantity: 1 };

let database;
let server;
let apiUrl;

before(async () => {
  database = await createTestDatabase();
  await migrateDatabase(database.db);
  server = createApp({
    db: database.db,
    allowedOrigins: [frontendOrigin],
    cookieSecure: true,
    rateLimit: false,
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  apiUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  } finally {
    await database?.close();
  }
});

function makeClient() {
  let storedCookie;
  return {
    get cookie() { return storedCookie; },
    async request(path, { method = 'GET', body, origin = frontendOrigin, cookie = storedCookie } = {}) {
      const headers = { Accept: 'application/json' };
      if (origin) headers.Origin = origin;
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined) headers['Content-Type'] = 'application/json';

      const response = await fetch(`${apiUrl}${path}`, { method, headers, body: JSON.stringify(body) });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) {
        const [pair] = setCookie.split(';');
        storedCookie = pair.endsWith('=') ? undefined : pair;
      }
      return { status: response.status, headers: response.headers, body: response.status === 204 ? undefined : await response.json() };
    },
  };
}

function account(name) {
  return { name, email: `${randomUUID()}@example.test`, password: testPassword };
}

async function customer(name = 'Campus Customer') {
  const client = makeClient();
  const credentials = account(name);
  const response = await client.request('/auth/signup', { method: 'POST', body: credentials });
  assert.equal(response.status, 201, response.body.error?.message);
  return { client, credentials, user: response.body.user };
}

async function admin() {
  const client = makeClient();
  const credentials = account('Campus Administrator');
  const user = await createAdminAccount(database.db, credentials);
  assert.equal(user.role, 'admin');
  const { email, password } = credentials;
  const response = await client.request('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(response.status, 200, response.body.error?.message);
  return client;
}

function menuItem(id, name, priceCents = 700) {
  return { id, name, description: 'Campus Bites integration test dish.', category: 'Mains', priceCents };
}

function checkout(...items) {
  return { requestId: randomUUID(), items };
}

function assertError(response, status, code) {
  assert.equal(response.status, status, response.body?.error?.message);
  assert.equal(response.body.error.code, code);
}

function assertHostedSessionCookie(response) {
  const [pair, ...attributes] = response.headers.get('set-cookie').split('; ');
  assert.ok(pair.startsWith(`${cookieName}=`));
  for (const attribute of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=None', 'Partitioned']) {
    assert.ok(attributes.includes(attribute), `Missing session cookie attribute: ${attribute}`);
  }
  assert.ok(!attributes.some((attribute) => /^Domain=/i.test(attribute)));
}

test('a fresh menu exposes all 17 photographed dishes, with unreviewed recipes limited to ingredients', async () => {
  const response = await makeClient().request('/menu', { origin: null });
  assert.equal(response.status, 200);
  const { items, categories, photos } = response.body;
  assert.deepEqual(categories, ['Mains', 'Sides', 'Drinks', 'Desserts']);
  assert.deepEqual(categories.map((category) => items.filter((item) => item.category === category).length), [7, 3, 4, 3]);
  assert.equal(items.length, 17);
  assert.equal(photos.length, items.length);
  const labels = new Map(photos.map(({ key, label }) => [key, label]));
  const { rows: [stored] } = await database.pool.query(`
    SELECT enum_range(NULL::menu_category)::text[] AS categories,
      enum_range(NULL::menu_image_key)::text[] AS keys
  `);
  assert.deepEqual(stored.categories, categories);
  assert.deepEqual(stored.keys, [...labels.keys()]);
  const original = new Set(['chicken-wrap', 'falafel-bowl', 'smash-burger', 'zaatar-fries', 'mint-lemonade']);
  for (const item of items) {
    createMenuItemSchema.parse(item);
    assert.equal(item.imageKey, item.id);
    assert.equal(labels.get(item.id), item.name);
    if (original.has(item.id)) continue;
    assert.equal(item.isAvailable, true);
    assert.equal(item.featuredOrder, null);
    assert.ok(item.modifierGroups.every(({ minSelections }) => minSelections === 0));
    const { ingredients, ...claims } = item.nutrition;
    assert.ok(ingredients.length > 0);
    assert.deepEqual(claims, { serving: null, calories: null, proteinGrams: null, allergens: [], dietaryTags: [] });
  }
  assert.deepEqual(items.find(({ id }) => id === 'chocolate-brownie').modifierGroups, []);
});

test('staff can select and change bundled photos, while unrecognized photos are rejected', async () => {
  const staff = await admin();
  const input = { ...menuItem('photo-test-cookie', 'Photo Test Cookie'), category: 'Desserts', imageKey: 'chocolate-cookie' };
  const path = `/admin/menu/${input.id}`;
  const created = await staff.request('/admin/menu', { method: 'POST', body: input });
  assert.equal(created.status, 201);
  assert.equal(created.body.item.imageKey, 'chocolate-cookie');
  const updated = await staff.request(path, { method: 'PATCH', body: { imageKey: 'pistachio-knefeh' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.item.imageKey, 'pistachio-knefeh');
  assertError(await staff.request(path, { method: 'PATCH', body: { imageKey: 'missing-photo' } }), 400, 'VALIDATION_ERROR');
  const menu = (await makeClient().request('/menu')).body;
  assert.equal(menu.items.find(({ id }) => id === input.id).imageKey, 'pistachio-knefeh');
  assert.equal(menu.photos.length, 17);
  assert.equal((await staff.request(path, { method: 'DELETE' })).status, 204);
});

test('signup normalizes credentials and only creates customers', async () => {
  const client = makeClient();
  const credentials = account('  Campus Student  ');
  const input = { ...credentials, email: `  ${credentials.email.toUpperCase()}  ` };

  const injected = await client.request('/auth/signup', { method: 'POST', body: { ...input, role: 'admin' } });
  assertError(injected, 400, 'VALIDATION_ERROR');
  assert.equal(client.cookie, undefined);

  const response = await client.request('/auth/signup', { method: 'POST', body: input });
  assert.equal(response.status, 201);
  const { user } = response.body;
  assert.deepEqual(user, { id: user.id, name: 'Campus Student', email: credentials.email, role: 'customer' });
  assertHostedSessionCookie(response);
  const token = client.cookie.slice(cookieName.length + 1);
  const { rows: [session] } = await database.pool.query('SELECT token_hash FROM sessions WHERE user_id = $1', [user.id]);
  assert.equal(session.token_hash, createHash('sha256').update(token).digest('hex'));
  assertError(await client.request('/auth/signup', { method: 'POST', body: input }), 409, 'EMAIL_IN_USE');
});

test('checkout stores two configurations of one dish with server prices and retry-safe notes', async () => {
  const { client } = await customer('Configured Lunch');
  const burger = { itemId: 'smash-burger', quantity: 1, expectedPriceCents: 1090 };
  const missing = await client.request('/orders', { method: 'POST', body: checkout(burger) });
  assert.equal(missing.status, 409);

  const extraCheese = {
    ...burger,
    expectedPriceCents: 1190,
    modifiers: [{ groupId: 'sauce', optionId: 'house-sauce' }, { groupId: 'extras', optionId: 'extra-cheese' }],
  };
  const plain = { ...burger, modifiers: [{ groupId: 'sauce', optionId: 'no-sauce' }] };
  const body = { ...checkout(extraCheese, plain), note: 'Two separate bags, please.' };
  const placed = await client.request('/orders', { method: 'POST', body });
  assert.equal(placed.status, 201, placed.body.error?.message);
  const { order } = placed.body;
  assert.equal(order.totalCents, 2280);
  assert.equal(order.note, body.note);
  assert.equal(order.items.length, 2);
  assert.ok(order.items.some(({ modifiers }) => modifiers.some(({ optionLabel }) => optionLabel === 'Extra cheese')));
  const retry = await client.request('/orders', { method: 'POST', body });
  assert.equal(retry.status, 200);
  assert.equal(retry.body.order.id, order.id);
  assertError(await client.request('/orders', { method: 'POST', body: { ...body, note: 'Different notes.' } }), 409, 'REQUEST_CONFLICT');
});

test('pickup codes are scoped to the customer and handoff requires ready status and the correct code', async () => {
  const { client } = await customer('Counter Pickup');
  const visitor = (await customer()).client;
  const staff = await admin();
  const placed = await client.request('/orders', { method: 'POST', body: checkout(wrap) });
  assert.equal(placed.status, 201, placed.body.error?.message);
  const { id } = placed.body.order;
  const path = `/orders/${id}`;
  const status = `/admin${path}/status`;
  const handoff = `/admin${path}/handoff`;

  assertError(await visitor.request(`${path}/pickup-pass`), 404, 'ORDER_NOT_FOUND');
  const { pickupCode } = (await client.request(`${path}/pickup-pass`)).body.pass;
  assert.match(pickupCode, /^[0-9A-F]{6}$/);
  const { pickupSlotAt } = placed.body.order;
  assert.ok(pickupSlotAt);
  const delayed = await staff.request(`/admin${path}/delay`, { method: 'POST', body: { minutes: 10 } });
  assert.equal(delayed.status, 200);
  const expected = new Date(Date.parse(pickupSlotAt) + 10 * 60_000).toISOString();
  const receipt = (await client.request(path)).body.order;
  const history = (await client.request('/orders')).body.orders.find((order) => order.id === id);
  const pass = (await client.request(`${path}/pickup-pass`)).body.pass;
  for (const view of [delayed.body.order, receipt, history, pass]) {
    assert.equal(view.pickupSlotAt, pickupSlotAt);
    assert.equal(view.delayedUntil, expected);
  }
  assertError(await staff.request(handoff, { method: 'POST', body: { code: pickupCode } }), 409, 'ORDER_NOT_READY');
  assert.equal((await staff.request(status, { method: 'PATCH', body: { status: 'preparing' } })).status, 200);
  assert.equal((await staff.request(status, { method: 'PATCH', body: { status: 'ready' } })).status, 200);
  const checkedIn = await client.request(`${path}/check-in`, { method: 'POST' });
  assert.ok(checkedIn.body.pass.checkedInAt);

  const wrongCode = pickupCode === '000000' ? 'FFFFFF' : '000000';
  assertError(await staff.request(handoff, { method: 'POST', body: { code: wrongCode } }), 409, 'PICKUP_CODE_INCORRECT');
  const result = await staff.request(handoff, { method: 'POST', body: { code: pickupCode } });
  assert.equal(result.body.order.status, 'collected');
  assert.ok(result.body.order.collectedAt);
  assertError(await staff.request(handoff, { method: 'POST', body: { code: pickupCode } }), 409, 'ORDER_ALREADY_COLLECTED');

  const inbox = (await client.request('/notifications')).body;
  const ready = inbox.notifications.find((entry) => entry.orderId === id && entry.kind === 'ready');
  assert.ok(ready);
  assertError(await visitor.request(`/notifications/${ready.id}/read`, { method: 'PATCH' }), 404, 'NOTIFICATION_NOT_FOUND');
  const read = await client.request(`/notifications/${ready.id}/read`, { method: 'PATCH' });
  assert.ok(read.body.notification.readAt);
});

test('a customer owns their account preferences and order issues while staff can reply and see reports', async () => {
  const { client } = await customer('Account Owner');
  const other = (await customer()).client;
  const staff = await admin();
  const update = await client.request('/account', { method: 'PATCH', body: { name: 'Updated Student', receiveOrderUpdates: false } });
  assert.equal(update.body.profile.name, 'Updated Student');
  assert.equal((await client.request('/account')).body.profile.receiveOrderUpdates, false);
  assert.equal((await client.request('/auth/session')).body.user.name, 'Updated Student');
  assertError(await client.request('/admin/reports'), 403, 'FORBIDDEN');

  const placed = await client.request('/orders', { method: 'POST', body: checkout(wrap) });
  assert.equal(placed.status, 201, placed.body.error?.message);
  assert.equal((await client.request('/notifications')).body.unreadCount, 0);
  const orderId = placed.body.order.id;
  const issue = { orderId, issue: 'wrong-item', message: 'The order needs a correction.' };
  assertError(await other.request('/support', { method: 'POST', body: issue }), 404, 'ORDER_NOT_FOUND');
  const opened = await client.request('/support', { method: 'POST', body: issue });
  assert.equal(opened.status, 201, opened.body.error?.message);
  assertError(await client.request('/support', { method: 'POST', body: issue }), 409, 'TICKET_EXISTS');
  const resolvePath = `/admin/support/${opened.body.ticket.id}/resolve`;
  const reply = 'The café reviewed the item.';
  assertError(await other.request(resolvePath, { method: 'PATCH', body: { reply } }), 403, 'FORBIDDEN');
  assert.equal((await staff.request(resolvePath, { method: 'PATCH', body: { reply } })).status, 200);
  assert.equal((await client.request('/support')).body.tickets[0].reply, reply);
  assert.deepEqual((await other.request('/support')).body.tickets, []);
  const { stats } = (await staff.request('/admin/reports?days=7')).body;
  assert.ok(stats.orderCount >= 1 && stats.orderedValueCents >= 950);
});

test('the host submits one group receipt from member-owned lines and a scheduled pickup', async () => {
  const host = (await customer('Lunch Host')).client;
  const guest = (await customer('Lunch Guest')).client;
  const created = await host.request('/group-orders', { method: 'POST', body: { name: 'Study lunch' } });
  assert.equal(created.status, 201, created.body.error?.message);
  const { inviteCode } = created.body.group;
  assert.match(inviteCode, /^[A-Za-z0-9_-]{22}$/);
  const path = `/group-orders/${inviteCode}`;
  assertError(await guest.request(path), 403, 'GROUP_MEMBERSHIP_REQUIRED');
  assert.equal((await guest.request('/group-orders/join', { method: 'POST', body: { inviteCode } })).status, 200);
  assert.equal((await host.request(`${path}/items/chicken-wrap`, { method: 'PUT', body: { quantity: 1 } })).status, 200);
  assert.equal((await guest.request(`${path}/items/mint-lemonade`, { method: 'PUT', body: { quantity: 1 } })).status, 200);
  const { group } = (await host.request(path)).body;
  assert.equal(group.memberCount, 2);
  assert.equal(group.totalCents, 1300);

  const { slots } = (await host.request('/pickup-slots')).body;
  const body = { requestId: randomUUID(), pickupAt: slots.at(-2), items: group.checkoutItems };
  assert.equal((await guest.request(`${path}/checkout`, { method: 'POST', body })).status, 403);
  const results = await Promise.all([host, host].map((actor) => actor.request(`${path}/checkout`, { method: 'POST', body })));
  assert.deepEqual(results.map((entry) => entry.status).sort(), [200, 201]);
  assert.equal(results[0].body.order.id, results[1].body.order.id);
  assert.equal(results[0].body.order.pickupAt, body.pickupAt);
  assert.equal((await guest.request(path)).body.group.status, 'placed');
});

test('meal swipes debit once on checkout and refund once on received-order cancellation', async () => {
  const { client } = await customer('Meal Plan Student');
  const before = await client.request('/meal-plan');
  assert.equal(before.body.balance, 5);
  const ineligible = { ...checkout(wrap), paymentMethod: 'meal_swipe' };
  assertError(await client.request('/orders', { method: 'POST', body: ineligible }), 409, 'MEAL_PLAN_INELIGIBLE');
  const body = { ...checkout(wrap, { itemId: 'zaatar-fries', quantity: 1, expectedPriceCents: 390 }, lemonade), paymentMethod: 'meal_swipe' };
  const placed = await client.request('/orders', { method: 'POST', body });
  assert.equal(placed.status, 201, placed.body.error?.message);
  assert.equal((await client.request('/orders', { method: 'POST', body })).body.order.id, placed.body.order.id);
  const debited = (await client.request('/meal-plan')).body;
  assert.equal(debited.balance, 4);
  assert.equal(debited.ledger.length, 1);
  const cancelPath = `/orders/${placed.body.order.id}/cancel`;
  assert.equal((await client.request(cancelPath, { method: 'POST' })).body.pass.status, 'cancelled');
  assert.equal((await client.request(cancelPath, { method: 'POST' })).body.pass.status, 'cancelled');
  const refunded = (await client.request('/meal-plan')).body;
  assert.equal(refunded.balance, 5);
  assert.equal(refunded.ledger.length, 1);
  assert.ok(refunded.ledger[0].refundedAt);
});

test('desserts are available for regular checkout but cannot replace or extend a meal swipe', async () => {
  const { client } = await customer('Dessert Customer');
  const main = { itemId: 'shish-tawook', expectedPriceCents: 1190, quantity: 1 };
  const side = { itemId: 'fattoush', expectedPriceCents: 450, quantity: 1 };
  const drink = { itemId: 'iced-latte', expectedPriceCents: 450, quantity: 1 };
  const extraShot = { ...drink, expectedPriceCents: 525, modifiers: [{ groupId: 'espresso', optionId: 'extra-shot' }] };
  const dessert = { itemId: 'chocolate-brownie', expectedPriceCents: 390, quantity: 1 };
  const swipe = (...items) => client.request('/orders', { method: 'POST', body: { ...checkout(...items), paymentMethod: 'meal_swipe' } });
  const before = (await client.request('/meal-plan')).body;
  assert.deepEqual(before.eligibleCombo, { cost: 1, categories: ['Mains', 'Sides', 'Drinks'] });
  assertError(await swipe(main, side, dessert), 409, 'MEAL_PLAN_INELIGIBLE');
  assertError(await swipe(main, side, drink, dessert), 409, 'MEAL_PLAN_INELIGIBLE');
  assertError(await swipe(main, side, extraShot), 409, 'MEAL_PLAN_INELIGIBLE');
  assert.deepEqual((await client.request('/orders')).body.orders, []);

  const placed = await client.request('/orders', { method: 'POST', body: checkout(dessert, extraShot) });
  assert.equal(placed.status, 201, placed.body.error?.message);
  assert.equal(placed.body.order.paymentMethod, 'demo');
  const { items, totalCents } = placed.body.order;
  assert.equal(items.find(({ itemId }) => itemId === dessert.itemId).name, 'Double Chocolate Brownie');
  assert.equal(items.find(({ itemId }) => itemId === drink.itemId).modifiers[0].priceCents, 75);
  assert.equal(totalCents, 915);
  assert.deepEqual((await client.request('/meal-plan')).body, before);

  const combo = await swipe(main, side, drink);
  assert.equal(combo.status, 201, combo.body.error?.message);
  assert.equal(combo.body.order.paymentMethod, 'meal_swipe');
  const after = (await client.request('/meal-plan')).body;
  assert.equal(after.balance, before.balance - 1);
  assert.deepEqual(after.ledger.map(({ orderId }) => orderId), [combo.body.order.id]);
});

test('rejects invalid credentials and expired or revoked sessions', async () => {
  const { client, credentials, user } = await customer();
  assertError(await client.request('/auth/login', {
    method: 'POST', body: { email: credentials.email, password: 'incorrect' },
  }), 401, 'INVALID_CREDENTIALS');
  assertError(await client.request('/auth/session', {
    cookie: `${cookieName}=${randomBytes(32).toString('base64url')}`,
  }), 401, 'AUTH_REQUIRED');
  assert.deepEqual((await client.request('/auth/session')).body, { user });

  await database.pool.query(`UPDATE sessions SET created_at = now() - interval '1 hour',
    expires_at = now() - interval '1 minute' WHERE user_id = $1`, [user.id]);
  assertError(await client.request('/auth/session'), 401, 'AUTH_REQUIRED');

  const { email, password } = credentials;
  const login = await client.request('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(login.status, 200);
  assert.deepEqual(login.body, { user });
  assertHostedSessionCookie(login);
  const liveCookie = client.cookie;
  const logout = await client.request('/auth/logout', { method: 'POST' });
  assert.equal(logout.status, 204);
  assertHostedSessionCookie(logout);
  assert.equal(client.cookie, undefined);
  assertError(await client.request('/auth/session', { cookie: liveCookie }), 401, 'AUTH_REQUIRED');
});

test('requires an allowed browser origin for writes even with a valid cookie', async () => {
  const { client } = await customer();
  const request = checkout(wrap);
  for (const origin of ['https://wrong.example', null]) {
    const denied = await client.request('/orders', { method: 'POST', body: request, origin });
    assertError(denied, 403, 'ORIGIN_NOT_ALLOWED');
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
  }
  assert.deepEqual((await client.request('/orders')).body, { orders: [] });
  const accepted = await client.request('/orders', { method: 'POST', body: request });
  assert.equal(accepted.status, 201);
  assert.equal(accepted.headers.get('access-control-allow-origin'), frontendOrigin);
  assert.equal(accepted.headers.get('access-control-allow-credentials'), 'true');
});

test('customers cannot access another customer’s order or use staff endpoints', async () => {
  const { client: owner } = await customer('Order Owner');
  const { client: otherCustomer } = await customer('Other Customer');
  const created = await owner.request('/orders', { method: 'POST', body: checkout(lemonade) });
  assert.equal(created.status, 201);
  const { order } = created.body;
  assert.deepEqual((await owner.request(`/orders/${order.id}`)).body, { order });
  assertError(await otherCustomer.request(`/orders/${order.id}`), 404, 'ORDER_NOT_FOUND');
  assert.deepEqual((await otherCustomer.request('/orders')).body, { orders: [] });
  assertError(await owner.request('/admin/orders'), 403, 'FORBIDDEN');
  assertError(await owner.request(`/admin/orders/${order.id}/status`, {
    method: 'PATCH', body: { status: 'preparing' },
  }), 403, 'FORBIDDEN');
  assertError(await owner.request('/admin/menu', {
    method: 'POST', body: menuItem('staff-dish', 'Staff Dish'),
  }), 403, 'FORBIDDEN');
});

test('administrators can create, read, update, and delete menu items', async () => {
  const staff = await admin();
  const publicClient = makeClient();
  const input = menuItem('crud-test-dish', 'Menu CRUD Test Dish');
  const created = await staff.request('/admin/menu', { method: 'POST', body: input });
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.item, { ...input, featuredOrder: null, imageKey: null, isAvailable: true, modifierGroups: [], nutrition: null });
  assertError(await staff.request('/admin/menu', { method: 'POST', body: input }), 409, 'MENU_ITEM_EXISTS');

  const menu = await publicClient.request('/menu', { origin: null });
  assert.equal(menu.status, 200);
  assert.ok(menu.body.items.some(({ id, priceCents }) => id === input.id && priceCents === 700));
  const updated = await staff.request(`/admin/menu/${input.id}`, {
    method: 'PATCH', body: { name: 'Updated Test Dish', priceCents: 825 },
  });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.body.item, { ...created.body.item, name: 'Updated Test Dish', priceCents: 825 });
  assert.ok((await publicClient.request('/menu')).body.items.some(({ id, priceCents }) => id === input.id && priceCents === 825));

  const deleted = await staff.request(`/admin/menu/${input.id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  assert.ok((await publicClient.request('/menu')).body.items.every(({ id }) => id !== input.id));
  assertError(await staff.request(`/admin/menu/${input.id}`, { method: 'DELETE' }), 404, 'MENU_ITEM_NOT_FOUND');
});

test('unavailable menu items and stale prices leave no order', async () => {
  const { client } = await customer();
  const unavailable = await client.request('/orders', {
    method: 'POST', body: checkout(wrap, { itemId: 'missing-test-dish', quantity: 1, expectedPriceCents: 500 }),
  });
  assertError(unavailable, 409, 'MENU_CHANGED');
  assert.deepEqual(unavailable.body.error.details, { itemIds: ['missing-test-dish'] });

  const stale = await client.request('/orders', {
    method: 'POST', body: checkout(wrap, { ...lemonade, expectedPriceCents: 300 }),
  });
  assertError(stale, 409, 'PRICE_CHANGED');
  assert.deepEqual(stale.body.error.details, { itemIds: [lemonade.itemId] });
  assert.deepEqual((await client.request('/orders')).body, { orders: [] });
});

test('a failed receipt insert rolls back its order and leaves the request ID reusable', async () => {
  const staff = await admin();
  const { client } = await customer();
  const item = menuItem('rollback-test-dish', 'Checkout Rollback Test Dish');
  assert.equal((await staff.request('/admin/menu', { method: 'POST', body: item })).status, 201);
  const request = checkout(wrap, { itemId: item.id, quantity: 1, expectedPriceCents: item.priceCents });

  await database.pool.query("ALTER TABLE order_items ADD CONSTRAINT reject_rollback_test CHECK (name <> 'Checkout Rollback Test Dish')");
  try {
    assertError(await client.request('/orders', { method: 'POST', body: request }), 500, 'INTERNAL_ERROR');
    assert.deepEqual((await client.request('/orders')).body, { orders: [] });
    const { rows } = await database.pool.query('SELECT id FROM orders WHERE request_id = $1', [request.requestId]);
    assert.deepEqual(rows, []);
  } finally {
    await database.pool.query('ALTER TABLE order_items DROP CONSTRAINT reject_rollback_test');
  }

  const retried = await client.request('/orders', { method: 'POST', body: request });
  assert.equal(retried.status, 201);
  assert.equal(retried.body.order.items.length, 2);
  assert.equal(retried.body.order.totalCents, 1650);
});

test('concurrent retries return one receipt and reject request ID reuse for different items', async () => {
  const { client } = await customer();
  const input = checkout(wrap, lemonade);
  const responses = await Promise.all([
    client.request('/orders', { method: 'POST', body: input }),
    client.request('/orders', { method: 'POST', body: { ...input, items: [lemonade, wrap] } }),
  ]);
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 201]);
  const { order } = responses[0].body;
  assert.deepEqual(responses[1].body, { order });
  assert.equal(order.totalCents, 1300);
  const listed = await client.request('/orders');
  assert.deepEqual(listed.body.orders.map(({ id }) => id), [order.id]);
  assertError(await client.request('/orders', {
    method: 'POST', body: { ...input, items: [{ ...wrap, quantity: 2 }, lemonade] },
  }), 409, 'REQUEST_CONFLICT');
});

test('receipts survive menu deletion and admins advance pickup status one step at a time', async () => {
  const staff = await admin();
  const { client: owner, user } = await customer('Snapshot Owner');
  const item = menuItem('snapshot-test-dish', 'Snapshot Test Dish', 725);
  assert.equal((await staff.request('/admin/menu', { method: 'POST', body: item })).status, 201);
  const created = await owner.request('/orders', {
    method: 'POST', body: checkout({ itemId: item.id, quantity: 2, expectedPriceCents: item.priceCents }),
  });
  assert.equal(created.status, 201);
  const { order } = created.body;
  assert.equal(order.status, 'received');
  assert.equal(order.totalCents, 1450);
  assert.equal((await staff.request(`/admin/menu/${item.id}`, { method: 'DELETE' })).status, 204);

  const path = `/orders/${order.id}`;
  const expected = { ...order, items: [{ ...order.items[0], itemId: null }] };
  assert.deepEqual((await owner.request(path)).body, { order: expected });
  assert.deepEqual((await staff.request(path)).body, { order: expected });
  assert.ok((await staff.request('/admin/orders')).body.orders.some(({ id, customerName }) => (
    id === order.id && customerName === user.name
  )));

  const statusPath = `/admin${path}/status`;
  const droppedStep = await staff.request(statusPath, { method: 'PATCH', body: { status: 'ready' } });
  assertError(droppedStep, 409, 'INVALID_STATUS_TRANSITION');
  assert.equal((await owner.request(path)).body.order.status, 'received');

  for (const status of ['preparing', 'ready']) {
    const updated = await staff.request(statusPath, { method: 'PATCH', body: { status } });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.order.status, status);
    assert.deepEqual(updated.body.order.items, expected.items);
  }
  assertError(await staff.request(statusPath, {
    method: 'PATCH', body: { status: 'preparing' },
  }), 409, 'INVALID_STATUS_TRANSITION');
  assert.equal((await owner.request(path)).body.order.status, 'ready');
});

test('staff can mark visible dishes sold out and restore them for checkout', async () => {
  const staff = await admin();
  const { client } = await customer();
  const publicClient = makeClient();
  const input = menuItem('availability-test-dish', 'Availability Test Dish');
  const itemPath = `/admin/menu/${input.id}`;
  const created = await staff.request('/admin/menu', { method: 'POST', body: input });
  assert.equal(created.status, 201);
  assert.equal(created.body.item.isAvailable, true);

  async function setStock(actor, isAvailable) {
    return actor.request(itemPath, { method: 'PATCH', body: { isAvailable } });
  }

  assertError(await setStock(client, false), 403, 'FORBIDDEN');
  assertError(await setStock(staff, 'false'), 400, 'VALIDATION_ERROR');
  const soldOut = await setStock(staff, false);
  assert.equal(soldOut.status, 200);
  assert.equal(soldOut.body.item.isAvailable, false);
  const menu = await publicClient.request('/menu', { origin: null });
  assert.equal(menu.body.items.find(({ id }) => id === input.id).isAvailable, false);

  const draft = checkout(wrap, { itemId: input.id, quantity: 1, expectedPriceCents: input.priceCents });
  const rejected = await client.request('/orders', { method: 'POST', body: draft });
  assertError(rejected, 409, 'MENU_CHANGED');
  assert.deepEqual(rejected.body.error.details, { itemIds: [input.id] });
  assert.deepEqual((await client.request('/orders')).body, { orders: [] });

  const restored = await setStock(staff, true);
  assert.equal(restored.status, 200);
  assert.equal(restored.body.item.isAvailable, true);
  const accepted = await client.request('/orders', { method: 'POST', body: draft });
  assert.equal(accepted.status, 201);
  assert.equal(accepted.body.order.totalCents, wrap.expectedPriceCents + input.priceCents);

  assert.equal((await setStock(staff, false)).status, 200);
  const retry = await client.request('/orders', { method: 'POST', body: draft });
  assert.equal(retry.status, 200);
  assert.deepEqual(retry.body, accepted.body);
});

test('a scheduled pickup is saved on receipts and lists and can be retried after expiry', async ({ mock }) => {
  const staff = await admin();
  const { client } = await customer();
  // Earlier checkout tests book relative to the real clock. Use a past week to avoid sharing their slots.
  let currentTime = Date.parse('2026-11-02T08:30:00.000Z');
  mock.method(Date, 'now', () => currentTime);

  const advertised = await makeClient().request('/pickup-slots', { origin: null });
  assert.equal(advertised.status, 200);
  assert.equal(advertised.body.timeZone, 'Asia/Beirut');
  const [pickupAt, nextSlot] = advertised.body.slots;
  assert.equal(pickupAt, '2026-11-02T09:00:00.000Z');
  const draft = { ...checkout(wrap), pickupAt };
  const created = await client.request('/orders', { method: 'POST', body: draft });
  assert.equal(created.status, 201);
  assert.equal(created.body.order.pickupAt, pickupAt);

  const { id } = created.body.order;
  assert.deepEqual((await client.request(`/orders/${id}`)).body, created.body);
  assert.deepEqual((await staff.request(`/orders/${id}`)).body, created.body);
  assert.equal((await client.request('/orders')).body.orders.find((order) => order.id === id).pickupAt, pickupAt);
  assert.equal((await staff.request('/admin/orders')).body.orders.find((order) => order.id === id).pickupAt, pickupAt);
  assertError(await client.request('/orders', {
    method: 'POST', body: { ...draft, pickupAt: nextSlot },
  }), 409, 'REQUEST_CONFLICT');

  currentTime = Date.parse(pickupAt) + 60_000;
  const replay = await client.request('/orders', {
    method: 'POST', body: { ...draft, pickupAt: pickupAt.replace('.000Z', 'Z') },
  });
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.body, created.body);
  assertError(await client.request('/orders', {
    method: 'POST', body: { ...checkout(wrap), pickupAt },
  }), 409, 'PICKUP_SLOT_UNAVAILABLE');
});

test('invalid pickup selections cannot create an order and ASAP preserves the previous retry hash', async ({ mock }) => {
  const { client } = await customer();
  mock.method(Date, 'now', () => Date.parse('2026-12-07T08:30:00.000Z'));

  const draft = checkout(wrap);
  for (const pickupAt of [123, 'invalid', '2026-12-07T09:05:00.000Z', '2026-12-07T13:00:00.000Z',
    '2026-12-12T09:00:00.000Z', '2026-12-14T09:00:00.000Z']) {
    assertError(await client.request('/orders', {
      method: 'POST', body: { ...draft, pickupAt },
    }), 409, 'PICKUP_SLOT_UNAVAILABLE');
  }
  assert.deepEqual((await client.request('/orders')).body, { orders: [] });

  const created = await client.request('/orders', { method: 'POST', body: draft });
  assert.equal(created.status, 201);
  assert.equal(created.body.order.pickupAt, null);
  const { rows: [stored] } = await database.pool.query('SELECT request_hash FROM orders WHERE id = $1', [created.body.order.id]);
  const oldHash = createHash('sha256').update(`${wrap.itemId}:${wrap.quantity}:${wrap.expectedPriceCents}`).digest('hex');
  assert.equal(stored.request_hash, oldHash);

  const replay = await client.request('/orders', { method: 'POST', body: { ...draft, pickupAt: null } });
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.body, created.body);
});

test('pickup capacity is atomic across customers and cancellation releases the slot', async ({ mock }) => {
  const staff = await admin();
  const customers = [(await customer()).client, (await customer()).client];
  const publicClient = makeClient();
  const settingsPath = '/admin/pickup-settings';
  const original = (await staff.request(settingsPath)).body.settings;
  const configure = (patch) => staff.request(settingsPath, { method: 'PATCH', body: patch });
  mock.method(Date, 'now', () => Date.parse('2035-12-03T08:30:00.000Z'));

  try {
    assertError(await customers[0].request(settingsPath, { method: 'PATCH', body: { capacity: 1 } }), 403, 'FORBIDDEN');
    // One opening in the seven-day window makes the last booking observable.
    const weeklyHours = [{ day: 1, opensAt: '11:00', closesAt: '11:15' }];
    const closedDates = ['2035-12-05'];
    assert.equal((await configure({ capacity: 1, weeklyHours, closedDates, leadMinutes: 20 })).body.settings.capacity, 1);
    const slotResponse = await publicClient.request('/pickup-slots', { origin: null });
    const [pickupAt] = slotResponse.body.slots;
    assert.equal(slotResponse.headers.get('cache-control'), 'no-store');
    assert.deepEqual(slotResponse.body, {
      timeZone: 'Asia/Beirut', slots: ['2035-12-03T09:00:00.000Z'], isPaused: false,
      fullyBooked: false, leadMinutes: 20, weeklyHours, closedDates,
    });

    const drafts = customers.map(() => ({ ...checkout(wrap), pickupAt }));
    const orders = await Promise.all(customers.map((client, index) => (
      client.request('/orders', { method: 'POST', body: drafts[index] })
    )));
    assert.deepEqual(orders.map(({ status }) => status).sort(), [201, 409]);
    const successful = orders.findIndex(({ status }) => status === 201);
    const unsuccessful = 1 - successful;
    assertError(orders[unsuccessful], 409, 'PICKUP_SLOT_UNAVAILABLE');
    const full = (await publicClient.request('/pickup-slots')).body;
    assert.deepEqual(full.slots, []);
    assert.equal(full.fullyBooked, true);
    assert.equal(full.isPaused, false);

    assert.equal((await configure({ isPaused: true })).body.settings.isPaused, true);
    const paused = (await publicClient.request('/pickup-slots')).body;
    assert.deepEqual(paused.slots, []);
    assert.equal(paused.isPaused, true);
    assert.equal(paused.fullyBooked, false);
    assertError(await customers[unsuccessful].request('/orders', { method: 'POST', body: checkout(wrap) }), 409, 'ORDERING_PAUSED');
    const retry = await customers[successful].request('/orders', { method: 'POST', body: drafts[successful] });
    assert.equal(retry.status, 200);
    assert.deepEqual(retry.body, orders[successful].body);

    const cancelPath = `/orders/${retry.body.order.id}/cancel`;
    assertError(await customers[unsuccessful].request(cancelPath, { method: 'POST' }), 404, 'ORDER_NOT_FOUND');
    const cancelled = await customers[successful].request(cancelPath, { method: 'POST' });
    assert.equal(cancelled.body.pass.status, 'cancelled');
    assert.equal(cancelled.body.pass.pickupCode, null);
    assert.deepEqual((await customers[successful].request(cancelPath, { method: 'POST' })).body, cancelled.body);

    assert.equal((await configure({ isPaused: false })).body.settings.isPaused, false);
    assert.equal((await publicClient.request('/pickup-slots')).body.slots[0], pickupAt);
    assert.equal((await customers[unsuccessful].request('/orders', { method: 'POST', body: drafts[unsuccessful] })).status, 201);
  } finally {
    assert.equal((await configure(original)).status, 200);
  }
});

test('a replacement recipe drops old claims until staff review and publish them', async () => {
  const staff = await admin();
  const visitor = makeClient();
  const dish = menuItem('recipe-review', 'Recipe Review Bowl');
  const original = {
    ingredients: ['Rice', 'Tahini'], allergens: ['Sesame'], dietaryTags: ['Plant-based'],
    serving: '1 bowl', calories: 510, proteinGrams: 16,
  };
  const update = (body) => staff.request(`/admin/menu/${dish.id}`, { method: 'PATCH', body });
  async function publicNutrition() {
    const menu = await visitor.request('/menu', { origin: null });
    return menu.body.items.find(({ id }) => id === dish.id).nutrition;
  }

  const created = await staff.request('/admin/menu', { method: 'POST', body: { ...dish, nutrition: original } });
  assert.equal(created.status, 201);
  assert.deepEqual((await update({ priceCents: 750 })).body.item.nutrition, original);

  const ingredients = ['Rice', 'Chicken', 'Yogurt'];
  const stale = await update({ nutrition: { ...original, ingredients } });
  const pending = { ingredients, serving: null, calories: null, proteinGrams: null, allergens: [], dietaryTags: [] };
  assert.deepEqual(stale.body.item.nutrition, pending);
  assert.deepEqual(await publicNutrition(), pending);
  assertError(await update({ nutrition: { ...original, reviewed: 'true' } }), 400, 'VALIDATION_ERROR');
  assert.deepEqual(await publicNutrition(), pending);

  const reviewed = { ...pending, serving: '1 portion', calories: 590, proteinGrams: 31, allergens: ['Milk'] };
  const published = await update({ nutrition: { ...reviewed, reviewed: true } });
  assert.deepEqual(published.body.item.nutrition, reviewed);
  assert.deepEqual(await publicNutrition(), reviewed);
  assert.equal((await update({ nutrition: null })).body.item.nutrition, null);
});
