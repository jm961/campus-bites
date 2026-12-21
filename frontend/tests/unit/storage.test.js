import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftStore, draftKey, loadDraft, saveDraft } from '../../src/lib/storage.js';

const attempt = {
  userId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d8',
  requestId: '84502e7a-9fd5-4c2c-9dc7-2c85f09642d9',
  pickupAt: null,
  items: [{ itemId: 'wrap', quantity: 1, expectedPriceCents: 950 }],
};

const owner = { id: attempt.userId, role: 'customer' };
const other = { id: '2555836a-34a6-46fa-89ce-017df1938270', role: 'customer' };
const empty = { cart: {}, pickupAt: null, attempt: null };
const guest = { ...empty, cart: { fries: 1 }, note: 'No salt' };
const saved = { ...empty, cart: { wrap: 2 }, note: 'No sauce' };

function memoryStorage(initial = {}) {
  const records = new Map(Object.entries(initial));
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  };
}

test('old unowned carts, notes and simulated receipts cannot become another user’s draft', () => {
  const storage = memoryStorage({
    'campus-bites:ordering:v1': JSON.stringify({ cart: { wrap: 1 }, latestOrder: { id: 'fake' } }),
    'campus-bites:cart:v2': JSON.stringify(saved),
  });
  assert.deepEqual(loadDraft(null, storage), empty);
  assert.deepEqual(loadDraft(owner.id, storage), empty);
});

test('a checkout retry survives a reload with the original request body and account ID', () => {
  const storage = memoryStorage();
  const draft = { cart: { wrap: 1 }, pickupAt: null, attempt };
  assert.equal(saveDraft(owner.id, draft, storage), true);
  assert.deepEqual(loadDraft(owner.id, storage), draft);
  assert.equal(saveDraft(other.id, draft, storage), false);
  assert.deepEqual(loadDraft(other.id, storage), empty);
});

test('invalid saved attempts are ignored without deleting a valid cart', () => {
  const storage = memoryStorage({ [draftKey(owner.id)]: JSON.stringify({ cart: { wrap: 1 }, attempt: {
    ...attempt, items: [{ itemId: 'wrap', quantity: -1, expectedPriceCents: 950 }],
  } }) });
  assert.deepEqual(loadDraft(owner.id, storage), { cart: { wrap: 1 }, pickupAt: null, attempt: null });
});

test('a scheduled pickup selection survives both guest checkout and an idempotent retry', () => {
  const storage = memoryStorage();
  const pickupAt = '2026-12-02T10:30:00.000Z';
  const draft = { cart: { wrap: 1 }, pickupAt, attempt: null };
  assert.equal(saveDraft(null, draft, storage), true);
  assert.deepEqual(loadDraft(null, storage), draft);

  const pending = { ...draft, attempt: { ...attempt, pickupAt } };
  assert.equal(saveDraft(owner.id, pending, storage), true);
  assert.deepEqual(loadDraft(owner.id, storage), pending);
});

test('an invalid saved pickup time does not reuse the pending request ID for a different order', () => {
  const storage = memoryStorage({ [draftKey(owner.id)]: JSON.stringify({
    cart: { wrap: 1 },
    pickupAt: '2026-02-30T10:30:00.000Z',
    attempt: { ...attempt, pickupAt: '2026-02-30T10:30:00.000Z' },
  }) });
  assert.deepEqual(loadDraft(owner.id, storage), { cart: { wrap: 1 }, pickupAt: null, attempt: null });
});

test('only the matching account can recover an old pending checkout', () => {
  const { pickupAt, ...legacyAttempt } = attempt;
  const storage = memoryStorage({ 'campus-bites:cart:v2': JSON.stringify({ cart: { wrap: 1 }, attempt: legacyAttempt }) });
  assert.deepEqual(loadDraft(owner.id, storage), { cart: { wrap: 1 }, pickupAt, attempt });
  assert.deepEqual(loadDraft(null, storage), empty);
  assert.deepEqual(loadDraft(other.id, storage), empty);
  saveDraft(owner.id, empty, storage);
  assert.deepEqual(loadDraft(owner.id, storage), empty);
});

test('malformed or blocked browser storage falls back to an empty in-memory draft', () => {
  const blocked = { getItem() { throw Error('Blocked'); }, setItem() { throw Error('Blocked'); } };
  assert.deepEqual(loadDraft(null, memoryStorage({ [draftKey(null)]: '{invalid' })), empty);
  assert.deepEqual(loadDraft(null, blocked), empty);
  const store = createDraftStore(blocked);
  assert.equal(store.save(null, guest), false);
  assert.deepEqual(store.open(owner), { draft: guest });
  store.clearGuest();
  assert.deepEqual(store.open(other), { draft: empty });
});

test('only two nonempty customer carts trigger a choice, and edits stay with their account', () => {
  const store = createDraftStore(memoryStorage());
  store.save(owner.id, saved);
  assert.deepEqual(store.open(owner), { draft: saved });
  assert.deepEqual(store.open(null), { draft: empty });
  store.save(null, guest);
  assert.deepEqual(store.open(owner), { draft: saved, alternative: guest });
  assert.deepEqual(store.open(other), { draft: guest });
  assert.deepEqual(store.open({ role: 'admin', id: other.id }), { draft: empty });
  store.save(other.id, guest);
  store.clearGuest();
  assert.deepEqual(store.open(other), { draft: guest });
  assert.deepEqual(store.open(owner), { draft: saved });
  assert.deepEqual(store.open(null), { draft: empty });
});

test('a guest cart cannot replace a saved checkout retry', () => {
  const store = createDraftStore(memoryStorage());
  const pending = { cart: { wrap: 1 }, pickupAt: null, attempt };
  store.save(owner.id, pending);
  store.save(null, guest);
  assert.deepEqual(store.open(owner), { draft: pending, pendingRetry: true });
});
