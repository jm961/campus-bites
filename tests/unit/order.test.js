import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MENU } from '../../src/data/menu.js';
import {
  createOrder,
  getCartSummary,
  getOrderStatus,
  MAX_QUANTITY,
  ORDER_STATUS_TIMES_MS,
  updateCart,
} from '../../src/lib/order.js';

const WRAP = 'chicken-wrap';
const FRIES = 'zaatar-fries';
const PLACED_AT = 1_800_000_000_000;

test('updateCart adds items, clamps quantities, and removes items at zero', () => {
  const initialCart = Object.freeze({ [WRAP]: 2 });
  const withFries = updateCart(initialCart, FRIES, 1);
  const fullCart = updateCart(withFries, WRAP, MAX_QUANTITY + 1);

  assert.deepEqual(initialCart, { [WRAP]: 2 });
  assert.deepEqual(withFries, { [WRAP]: 2, [FRIES]: 1 });
  assert.deepEqual(fullCart, { [WRAP]: MAX_QUANTITY, [FRIES]: 1 });
  assert.deepEqual(updateCart(fullCart, WRAP, -MAX_QUANTITY), { [FRIES]: 1 });
  assert.deepEqual(updateCart({}, WRAP, -1), {});
});

test('updateCart ignores unknown item IDs and invalid quantity changes', () => {
  const cart = { [WRAP]: 2 };

  for (const id of ['unknown', '__proto__']) {
    assert.deepEqual(updateCart(cart, id, 1), cart);
  }

  for (const change of [0, 1.5, '2', Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.deepEqual(updateCart(cart, WRAP, change), cart);
  }
});

test('getCartSummary totals known items in cents and counts all units', () => {
  const wrap = MENU.find(({ id }) => id === WRAP);
  const fries = MENU.find(({ id }) => id === FRIES);
  const summary = getCartSummary({ [WRAP]: 2, [FRIES]: 3, unknown: 2 });

  assert.deepEqual(summary, {
    items: [
      { ...wrap, quantity: 2, lineTotalCents: wrap.priceCents * 2 },
      { ...fries, quantity: 3, lineTotalCents: fries.priceCents * 3 },
    ],
    itemCount: 5,
    totalCents: wrap.priceCents * 2 + fries.priceCents * 3,
  });
  assert.deepEqual(getCartSummary({}), { items: [], itemCount: 0, totalCents: 0 });
});

test('createOrder captures the purchased quantities and totals independently of the cart', () => {
  const cart = { [WRAP]: 2 };
  const { name, priceCents } = MENU.find(({ id }) => id === WRAP);
  const order = createOrder(cart, PLACED_AT);
  cart[WRAP] = 3;

  assert.match(order.id, /^CB-[0-9A-Z]+$/);
  assert.equal(order.placedAt, PLACED_AT);
  assert.deepEqual(order.items, [
    { id: WRAP, name, priceCents, quantity: 2, lineTotalCents: priceCents * 2 },
  ]);
  assert.equal(order.itemCount, 2);
  assert.equal(order.totalCents, priceCents * 2);
  assert.throws(() => { order.items[0].quantity = 4; }, TypeError);
  assert.throws(() => { order.items.pop(); }, TypeError);
  assert.throws(() => { order.totalCents = 0; }, TypeError);
  assert.equal(createOrder({}, PLACED_AT), null);
});

test('getOrderStatus changes at the preparation and pickup boundaries', () => {
  const order = createOrder({ [WRAP]: 1 }, PLACED_AT);
  const { preparing, ready } = ORDER_STATUS_TIMES_MS;

  assert.equal(getOrderStatus(null, PLACED_AT), null);
  assert.equal(getOrderStatus(order, PLACED_AT - 1), 'confirmed');
  assert.equal(getOrderStatus(order, PLACED_AT + preparing - 1), 'confirmed');
  assert.equal(getOrderStatus(order, PLACED_AT + preparing), 'preparing');
  assert.equal(getOrderStatus(order, PLACED_AT + ready - 1), 'preparing');
  assert.equal(getOrderStatus(order, PLACED_AT + ready), 'ready');
  assert.equal(getOrderStatus(order, PLACED_AT + ready + 1), 'ready');
});
