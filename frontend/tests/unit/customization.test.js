import assert from 'node:assert/strict';
import test from 'node:test';
import { addMealToCart, checkoutItems, getCartSummary, makeCartLineKey, replaceCartLine } from '../../src/lib/cart.js';
import { planReorder } from '../../src/lib/reorder.js';
import { loadDraft, saveDraft } from '../../src/lib/storage.js';

const noSauce = { groupId: 'sauce', optionId: 'no-sauce' };
const houseSauce = { groupId: 'sauce', optionId: 'house' };
const cheese = { groupId: 'extras', optionId: 'cheese' };
const burger = {
  id: 'burger', name: 'Burger', priceCents: 1_000, modifierGroups: [
    { id: 'sauce', label: 'Sauce', minSelections: 1, maxSelections: 1, options: [
      { id: 'no-sauce', label: 'No sauce', priceCents: 0 }, { id: 'house', label: 'House sauce', priceCents: 0 },
    ] },
    { id: 'extras', label: 'Extras', minSelections: 0, maxSelections: 1, options: [{ id: 'cheese', label: 'Cheese', priceCents: 100 }] },
  ],
};

test('cart keys are independent of option order and price each configuration separately', () => {
  const plain = makeCartLineKey('burger', [noSauce]);
  const extra = makeCartLineKey('burger', [houseSauce, cheese]);
  assert.equal(extra, makeCartLineKey('burger', [cheese, houseSauce]));
  const summary = getCartSummary({ [plain]: 2, [extra]: 1, burger: 1 }, [burger]);
  assert.equal(summary.totalCents, 3100);
  assert.equal(summary.itemCount, 3);
  assert.equal(summary.unavailableItems[0].reason, 'Options have changed');
  assert.deepEqual(checkoutItems(summary).map(({ expectedPriceCents, modifiers }) => [expectedPriceCents, modifiers]), [
    [1100, [cheese, houseSauce]], [1000, [noSauce]],
  ]);
});

test('an edit preserves quantity and merges identical configurations without overflowing the line', () => {
  const initial = makeCartLineKey('burger', [noSauce]);
  const afterEdit = makeCartLineKey('burger', [houseSauce, cheese]);
  const initialCart = { [initial]: 2, [afterEdit]: 6, wrap: 1 };
  assert.deepEqual(replaceCartLine(initialCart, initial, afterEdit), { [afterEdit]: 8, wrap: 1 });
  assert.equal(initialCart[initial], 2);
  assert.equal(replaceCartLine(initialCart, initial, 'wrap'), initialCart);

  const capped = { ...initialCart, [afterEdit]: 8 };
  assert.equal(replaceCartLine(capped, initial, afterEdit), capped);
});

test('adding a lunch is atomic if an existing line is at its quantity limit', () => {
  const cart = { fries: 9 };
  assert.equal(addMealToCart(cart, ['wrap', 'fries', 'lemonade']), cart);
  assert.deepEqual(addMealToCart({}, ['wrap', 'fries', 'lemonade']), { wrap: 1, fries: 1, lemonade: 1 });
});

test('a saved checkout attempt retains selections, note, payment and the request ID', () => {
  const lineKey = makeCartLineKey('burger', [houseSauce, cheese]);
  const draft = {
    cart: { [lineKey]: 2 }, pickupAt: null, note: 'Pickup with my class', paymentMethod: 'meal_swipe',
    attempt: {
      userId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d8', requestId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d9',
      pickupAt: null, note: 'Pickup with my class', paymentMethod: 'meal_swipe',
      items: [{ itemId: 'burger', quantity: 2, expectedPriceCents: 1100, modifiers: [cheese, houseSauce] }],
    },
  };
  let value;
  const storage = { setItem(_key, data) { value = data; }, getItem() { return value; } };
  assert.equal(saveDraft(draft.attempt.userId, draft, storage), true);
  assert.deepEqual(loadDraft(draft.attempt.userId, storage), draft);
});

test('reorder retains a still-valid configuration and skips a removed option', () => {
  const result = planReorder([
    { itemId: 'burger', quantity: 2, modifiers: [houseSauce, cheese] },
    { itemId: 'burger', quantity: 1, modifiers: [houseSauce, { groupId: 'extras', optionId: 'removed' }] },
  ], {}, [burger]);
  assert.deepEqual(result, { additions: [{ itemId: 'burger', quantity: 2, lineKey: makeCartLineKey('burger', [houseSauce, cheese]) }], addedCount: 2, skippedCount: 1 });
});
