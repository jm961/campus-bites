import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthDestination } from '../../src/features/auth/authDestination.js';
import { planReorder } from '../../src/lib/reorder.js';

test('reorder keeps the existing cart and counts deleted and capped quantities', () => {
  const cart = { wrap: 8, fries: 1 };
  const receipt = [
    { itemId: 'wrap', quantity: 3 },
    { itemId: 'lemonade', quantity: 2 },
    { itemId: null, quantity: 1 },
  ];

  assert.deepEqual(planReorder(receipt, cart, [{ id: 'wrap' }, { id: 'lemonade' }]), {
    additions: [{ itemId: 'wrap', quantity: 1 }, { itemId: 'lemonade', quantity: 2 }],
    addedCount: 3,
    skippedCount: 3,
  });
  assert.deepEqual(cart, { wrap: 8, fries: 1 });
});

test('reorder allows additions to existing lines when the cart is at the line limit', () => {
  const ids = Array.from({ length: 51 }, (_, index) => `dish-${index}`);
  const menu = ids.map((id) => ({ id }));
  const cart = Object.fromEntries(ids.slice(0, 50).map((id) => [id, 1]));

  assert.deepEqual(planReorder([{ itemId: 'dish-50', quantity: 1 }, { itemId: 'dish-0', quantity: 2 }], cart, menu), {
    additions: [{ itemId: 'dish-0', quantity: 2 }], addedCount: 2, skippedCount: 1,
  });
});

test('sign-in returns customers to cart and valid receipts while keeping destination role boundaries', () => {
  const receipt = '/my-orders/1a02fbdd-de87-4951-8810-e065c488d95c';

  assert.equal(getAuthDestination('customer', '/cart'), '/cart');
  assert.equal(getAuthDestination('customer', receipt), receipt);
  assert.equal(getAuthDestination('customer', '/my-orders/not-a-receipt'), '/my-orders');
  assert.equal(getAuthDestination('customer', '/admin'), '/my-orders');
  assert.equal(getAuthDestination('admin', receipt), '/admin');
});
