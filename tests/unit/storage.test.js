import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOrder, MAX_QUANTITY } from '../../src/lib/order.js';
import { loadOrderingState, saveOrderingState } from '../../src/lib/storage.js';

const EMPTY_STATE = { cart: {}, latestOrder: null };
const PLACED_AT = 1_800_000_000_000;

function makeStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}

test('ordering state restores the in-progress cart and latest order together', () => {
  const storage = makeStorage();
  const state = {
    cart: { 'mint-lemonade': 2 },
    latestOrder: createOrder({ 'falafel-bowl': 1, 'zaatar-fries': 1 }, PLACED_AT),
  };

  assert.deepEqual(loadOrderingState(storage), EMPTY_STATE);
  assert.equal(saveOrderingState(state, storage), true);
  assert.deepEqual(loadOrderingState(storage), state);
});

test('loadOrderingState recovers from malformed JSON and filters invalid cart entries', () => {
  assert.deepEqual(loadOrderingState({ getItem: () => '[' }), EMPTY_STATE);
  assert.deepEqual(loadOrderingState({ getItem: () => 'true' }), EMPTY_STATE);

  const stored = {
    cart: JSON.parse('{"chicken-wrap":2,"falafel-bowl":"3","smash-burger":-1,"zaatar-fries":1000,"mint-lemonade":0.5,"unknown":2,"__proto__":1}'),
    latestOrder: { id: 'bad-order', placedAt: 'yesterday', items: [] },
  };

  assert.deepEqual(loadOrderingState({ getItem: () => JSON.stringify(stored) }), {
    cart: { 'chicken-wrap': 2, 'zaatar-fries': MAX_QUANTITY },
    latestOrder: null,
  });
});

test('loadOrderingState keeps purchased item prices and recomputes receipt totals', () => {
  const previousOrder = {
    id: 'CB-PREVIOUS',
    placedAt: PLACED_AT,
    items: [{ id: 'old-sandwich', name: 'Old Sandwich', priceCents: 123, quantity: 2, lineTotalCents: 1 }],
    itemCount: 900,
    totalCents: 900,
  };
  const storage = { getItem: () => JSON.stringify({ latestOrder: previousOrder }) };

  assert.deepEqual(loadOrderingState(storage).latestOrder, {
    ...previousOrder,
    items: [{ ...previousOrder.items[0], lineTotalCents: 246 }],
    itemCount: 2,
    totalCents: 246,
  });
});

test('loadOrderingState drops an invalid receipt without dropping a valid cart', () => {
  const cart = { 'chicken-wrap': 2 };
  const order = createOrder(cart, PLACED_AT);
  const invalidReceipts = [
    { ...order, placedAt: Infinity },
    { ...order, items: [] },
    { ...order, items: [...order.items, order.items[0]] },
    { ...order, items: [{ ...order.items[0], priceCents: -1 }] },
    { ...order, items: [{ ...order.items[0], quantity: MAX_QUANTITY + 1 }] },
  ];

  for (const latestOrder of invalidReceipts) {
    const storage = { getItem: () => JSON.stringify({ cart, latestOrder }) };
    assert.deepEqual(loadOrderingState(storage), { cart, latestOrder: null });
  }
});

test('storage access failures allow ordering to continue in memory', () => {
  const blockedStorage = {
    getItem() { throw new Error('Access denied'); },
    setItem() { throw new Error('Quota exceeded'); },
  };
  const state = { cart: { 'mint-lemonade': 1 }, latestOrder: null };

  assert.deepEqual(loadOrderingState(null), EMPTY_STATE);
  assert.equal(saveOrderingState(state, null), false);
  assert.deepEqual(loadOrderingState(blockedStorage), EMPTY_STATE);
  assert.equal(saveOrderingState(state, blockedStorage), false);
  assert.deepEqual(state.cart, { 'mint-lemonade': 1 });
});
