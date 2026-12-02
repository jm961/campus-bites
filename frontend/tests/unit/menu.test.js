import assert from 'node:assert/strict';
import test from 'node:test';
import { getCartSummary } from '../../src/lib/cart.js';
import { selectMenuItems } from '../../src/lib/menu.js';
import { planReorder } from '../../src/lib/reorder.js';

const menu = [
  { id: 'zaatar-fries', name: 'Za’atar Fries', description: 'Crisp potatoes', category: 'Sides', priceCents: 425, isAvailable: false },
  { id: 'mint-lemonade', name: 'Mint Lemonade', description: 'Lemon and fresh mint', category: 'Drinks', priceCents: 350 },
  { id: 'falafel-bowl', name: 'Falafel Bowl', description: 'Chickpeas and tahini', category: 'Mains', priceCents: 850, isAvailable: true },
];
const defaults = { query: '', category: 'All', sort: 'menu', availableOnly: false };

test('search uses dish details, ignores case and apostrophes, and combines with category', () => {
  assert.deepEqual(selectMenuItems(menu, { ...defaults, query: 'ZAATAR potatoes' }), [menu[0]]);
  assert.deepEqual(selectMenuItems(menu, { ...defaults, query: 'mint', category: 'Mains' }), []);
  assert.deepEqual(selectMenuItems(menu, { ...defaults, query: 'tahini', category: 'Mains' }), [menu[2]]);
});

test('price sorting and availability filtering leave the original menu order intact', () => {
  assert.deepEqual(selectMenuItems(menu, { ...defaults, sort: 'priceHigh', availableOnly: true }), [menu[2], menu[1]]);
  assert.deepEqual(selectMenuItems(menu, { ...defaults, sort: 'priceLow' }), [menu[1], menu[0], menu[2]]);
  assert.equal(menu[0].name, 'Za’atar Fries');
});

test('sold-out dishes are skipped in checkout totals and reorder while older items stay purchasable', () => {
  const cart = { 'zaatar-fries': 2, 'mint-lemonade': 1 };
  assert.equal(getCartSummary(cart, menu).totalCents, 350);
  const receipt = [{ itemId: 'zaatar-fries', quantity: 2 }, { itemId: 'mint-lemonade', quantity: 1 }];
  assert.deepEqual(planReorder(receipt, cart, menu), {
    additions: [{ itemId: 'mint-lemonade', quantity: 1 }], addedCount: 1, skippedCount: 2,
  });
});
