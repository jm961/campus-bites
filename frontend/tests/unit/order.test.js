import assert from 'node:assert/strict';
import test from 'node:test';
import { checkoutItems, getCartSummary, MAX_QUANTITY, sanitizeCart, updateCart } from '../../src/lib/cart.js';

const menu = [
  { id: 'wrap', name: 'Wrap', priceCents: 950 },
  { id: 'lemonade', name: 'Lemonade', priceCents: 350 },
];

test('cart adds, caps, and removes a line while keeping the previous cart immutable', () => {
  const cart = { wrap: 1 };
  const capped = updateCart(cart, 'wrap', 15);
  assert.deepEqual(cart, { wrap: 1 });
  assert.deepEqual(capped, { wrap: MAX_QUANTITY });
  assert.deepEqual(updateCart(capped, 'wrap', -MAX_QUANTITY), {});
});

test('invalid or no-op cart changes retain the prior object', () => {
  const cart = { wrap: MAX_QUANTITY };
  for (const [itemId, delta] of [[null, 1], ['bad ID', 1], ['wrap', 0.5], ['wrap', 1], ['other', -1]]) {
    assert.equal(updateCart(cart, itemId, delta), cart);
  }
});

test('sanitization drops invalid entries and accepts items added to the live catalog', () => {
  assert.deepEqual(sanitizeCart({ 'new-dish': 3, wrap: 90, 'bad ID': 1, empty: 0, wrong: '2' }), {
    'new-dish': 3, wrap: MAX_QUANTITY,
  });
  assert.deepEqual(sanitizeCart(['wrap']), {});
});

test('a summary uses current catalog prices and excludes unavailable items', () => {
  const summary = getCartSummary({ wrap: 2, lemonade: 1, removed: 9 }, menu);
  assert.equal(summary.itemCount, 3);
  assert.equal(summary.totalCents, 2250);
  assert.deepEqual(summary.items.map(({ id, lineTotalCents }) => [id, lineTotalCents]), [['wrap', 1900], ['lemonade', 350]]);
});

test('checkout sends identifiers, quantities, and the displayed unit prices in stable order', () => {
  const summary = getCartSummary({ wrap: 2, lemonade: 1 }, menu);
  assert.deepEqual(checkoutItems(summary), [
    { itemId: 'lemonade', quantity: 1, expectedPriceCents: 350 },
    { itemId: 'wrap', quantity: 2, expectedPriceCents: 950 },
  ]);
});
