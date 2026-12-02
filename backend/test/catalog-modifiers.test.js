import assert from 'node:assert/strict';
import test from 'node:test';
import { snapshotModifiers } from '../src/menu/modifiers.js';
import { updateMenuItemSchema } from '../src/menu/validation.js';
import { placeOrderSchema } from '../src/orders/validation.js';

const sauce = {
  id: 'sauce', label: 'Sauce', minSelections: 1, maxSelections: 1,
  options: [{ id: 'house', label: 'House sauce', priceCents: 100 }, { id: 'none', label: 'No sauce', priceCents: 0 }],
};
const house = { groupId: 'sauce', optionId: 'house' };
const none = { groupId: 'sauce', optionId: 'none' };

test('authoritative modifier snapshots enforce required groups and keep historical labels and prices', () => {
  assert.equal(snapshotModifiers([sauce], []), null);
  assert.equal(snapshotModifiers([sauce], [house, none]), null);
  assert.equal(snapshotModifiers([sauce], [{ groupId: 'sauce', optionId: 'unknown' }]), null);
  assert.deepEqual(snapshotModifiers([sauce], [house]), [{
    groupId: 'sauce', groupLabel: 'Sauce', optionId: 'house', optionLabel: 'House sauce', priceCents: 100,
  }]);
});

test('staff modifier rules require unique options and reasonable limits', () => {
  assert.equal(updateMenuItemSchema.safeParse({ modifierGroups: [sauce] }).success, true);
  assert.equal(updateMenuItemSchema.safeParse({ modifierGroups: [{ ...sauce, maxSelections: 4 }] }).success, false);
  assert.equal(updateMenuItemSchema.safeParse({ modifierGroups: [{ ...sauce, options: [sauce.options[0], sauce.options[0]] }] }).success, false);
});

test('checkout accepts distinct configurations of one item and rejects duplicate configurations', () => {
  const input = { requestId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d9', items: [
    { itemId: 'burger', quantity: 1, expectedPriceCents: 1050, modifiers: [house] },
    { itemId: 'burger', quantity: 1, expectedPriceCents: 950, modifiers: [none] },
  ] };
  assert.equal(placeOrderSchema.safeParse(input).success, true);
  assert.equal(placeOrderSchema.safeParse({ ...input, items: [input.items[0], input.items[0]] }).success, false);
});
