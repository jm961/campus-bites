import assert from 'node:assert/strict';
import test from 'node:test';
import { loadDraft, saveDraft } from '../../src/lib/storage.js';

const draftKey = 'campus-bites:cart:v2';
const legacyKey = 'campus-bites:ordering:v1';
const attempt = {
  userId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d8',
  requestId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d9',
  items: [{ itemId: 'wrap', quantity: 1, expectedPriceCents: 950 }],
};

function memoryStorage(initial = {}) {
  const records = new Map(Object.entries(initial));
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

test('legacy data keeps the draft cart and discards simulated receipts', () => {
  const storage = memoryStorage({ [legacyKey]: JSON.stringify({ cart: { wrap: 1 }, latestOrder: { id: 'fake' } }) });
  assert.deepEqual(loadDraft(storage), { cart: { wrap: 1 }, attempt: null });
});

test('a checkout retry survives a reload with the original request body and account ID', () => {
  const storage = memoryStorage();
  const draft = { cart: { wrap: 1 }, attempt };
  assert.equal(saveDraft(draft, storage), true);
  assert.deepEqual(loadDraft(storage), draft);
});

test('invalid saved attempts are ignored without deleting a valid cart', () => {
  const storage = memoryStorage({ [draftKey]: JSON.stringify({ cart: { wrap: 1 }, attempt: {
    ...attempt, items: [{ itemId: 'wrap', quantity: -1, expectedPriceCents: 950 }],
  } }) });
  assert.deepEqual(loadDraft(storage), { cart: { wrap: 1 }, attempt: null });
});

test('malformed or blocked browser storage falls back to an empty in-memory draft', () => {
  const blocked = { getItem() { throw Error('Blocked'); }, setItem() { throw Error('Blocked'); } };
  assert.deepEqual(loadDraft(memoryStorage({ [draftKey]: '{invalid' })), { cart: {}, attempt: null });
  assert.deepEqual(loadDraft(blocked), { cart: {}, attempt: null });
  assert.equal(saveDraft({ cart: { wrap: 1 }, attempt: null }, blocked), false);
});
