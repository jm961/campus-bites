import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, Minus, Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { useMenu } from '../features/ordering/useMenu.js';
import { usePickupSlots } from '../features/ordering/usePickupSlots.js';
import { apiRequest } from '../lib/api.js';
import { MAX_QUANTITY } from '../lib/cart.js';
import { formatPrice } from '../lib/format.js';
import { isAvailableDish } from '../lib/menu.js';
import { requiresCustomization } from '../lib/modifiers.js';
import { formatPickupAt } from '../lib/pickup.js';
import PageUnavailable from './PageUnavailable.jsx';

const panel = 'min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-5';
const stepper = 'inline-grid size-11 cursor-pointer place-items-center rounded-md hover:bg-paper disabled:cursor-default disabled:opacity-45';
const initialLoad = { group: null, error: null, loading: true };

function InviteLink({ inviteCode }) {
  const [notice, setNotice] = useState('');
  const url = new URL(window.location.href);
  url.hash = `/group-orders/${inviteCode}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice('Invite link copied.');
    } catch {
      setNotice('Select and copy the invite link.');
    }
  }

  return (
    <section className={`${panel} mb-5`} aria-labelledby="group-invite-title">
      <h2 id="group-invite-title" className="font-heading text-3xl font-bold">Invite people</h2>
      <p className="mt-1 text-sm text-muted">Share this link with your group. The invite is valid for 24 hours after creation.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className="min-h-11 min-w-0 grow rounded-md border border-rule bg-paper px-3 text-sm"
          aria-label="Invite link" readOnly value={url.href} onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className="button" onClick={() => void copyLink()}><Copy size={17} aria-hidden="true" /> Copy invite link</button>
      </div>
      {notice && <p role="status" className="mt-2 text-sm text-muted">{notice}</p>}
    </section>
  );
}

function GroupMemberLines({ group, userId, disabled, onChange }) {
  return (
    <section className={panel} aria-labelledby="group-members-title">
      <h2 id="group-members-title" className="font-heading text-3xl font-bold">Group cart</h2>
      <div className="mt-2 divide-y divide-rule">
        {group.members.map((member) => {
          const editable = member.userId === userId && group.status === 'open';
          return (
            <section key={member.userId} className="py-3" aria-label={member.name}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="min-w-0 font-heading text-2xl font-bold [overflow-wrap:anywhere]">{member.name}{member.isHost ? ' · Host' : ''}</h3>
                {member.itemCount > 0 && <p className="text-sm text-muted">Subtotal <strong className="tabular-nums text-ink">{formatPrice(member.totalCents)}</strong></p>}
              </div>
              {!member.lines.length && <p className="mt-1 text-sm text-muted">No dishes added yet.</p>}
              <ul className="list-none" role="list">
                {member.lines.map((line) => (
                  <li key={line.itemId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-words">
                      <strong>{line.quantity}× {line.name}</strong>
                      {!line.available && <span className="ml-2 text-sm text-brand">Unavailable</span>}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold tabular-nums">{formatPrice(line.lineTotalCents)}</span>
                      {editable && (
                        <div className="flex items-center rounded-md border border-rule">
                          <button type="button" className={stepper} aria-label={`Decrease quantity of ${line.name}`} disabled={disabled}
                            onClick={() => onChange(line.itemId, line.quantity - 1)}><Minus size={17} aria-hidden="true" /></button>
                          <button type="button" className={stepper} aria-label={`Increase quantity of ${line.name}`}
                            disabled={disabled || !line.available || group.checkoutItems.find((item) => item.itemId === line.itemId)?.quantity >= MAX_QUANTITY}
                            onClick={() => onChange(line.itemId, line.quantity + 1)}><Plus size={17} aria-hidden="true" /></button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}

function GroupMenu({ menu, group, userId, disabled, onChange }) {
  const items = menu.items.filter((item) => isAvailableDish(item) && !requiresCustomization(item));
  const ownLines = group.members.find((member) => member.userId === userId)?.lines ?? [];

  return (
    <section className={panel} aria-labelledby="group-menu-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="group-menu-title" className="font-heading text-3xl font-bold">Add dishes</h2>
        <button type="button" className="text-link min-h-11 cursor-pointer" onClick={menu.refresh}>Refresh menu</button>
      </div>
      <p className="text-sm text-muted">Choose dishes that are available without customization.</p>
      {menu.status === 'loading' && <p role="status" className="mt-2 text-muted">Loading dishes…</p>}
      {menu.error && <p role="alert" className="mt-2 text-brand">{menu.error}</p>}
      {menu.status === 'ready' && !items.length && <p className="mt-2 text-muted">No group dishes are available now.</p>}
      {menu.status === 'ready' && (
        <ul className="mt-2 list-none divide-y divide-rule" role="list">
          {items.map((item) => {
            const ownQuantity = ownLines.find((line) => line.itemId === item.id)?.quantity ?? 0;
            const groupQuantity = group.checkoutItems.find((entry) => entry.itemId === item.id)?.quantity ?? 0;
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><strong>{item.name}</strong> <span className="ml-1 text-sm text-muted">{formatPrice(item.priceCents)}</span></span>
                <button type="button" className="button" aria-label={`Add ${item.name}`} disabled={disabled || groupQuantity >= MAX_QUANTITY}
                  onClick={() => onChange(item.id, ownQuantity + 1)}><Plus size={16} aria-hidden="true" /> Add</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function GroupCartContents({ inviteCode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const menu = useMenu();
  const [load, setLoad] = useState(initialLoad);
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [pickupAt, setPickupAt] = useState('');
  const checkoutIntent = useRef(null);
  const { group } = load;
  const canHostCheckout = group?.isHost && group.status === 'open';
  const slots = usePickupSlots(Boolean(canHostCheckout));
  const path = `/api/group-orders/${inviteCode}`;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then(({ group: nextGroup }) => {
      if (!controller.signal.aborted) setLoad({ group: nextGroup, loading: false, error: null });
    }).catch((failure) => {
      if (!controller.signal.aborted) setLoad({ group: null, loading: false, error: failure });
    });
    return () => controller.abort();
  }, [path, version]);

  function refresh() {
    setLoad((current) => ({ ...current, loading: true, error: null }));
    setVersion((current) => current + 1);
  }

  async function mutate(name, endpoint, method, body) {
    if (action || load.loading) return;
    setAction(name);
    setActionError(null);
    try {
      const result = await apiRequest(endpoint, { method, body });
      setLoad({ group: result.group, loading: false, error: null });
      return result;
    } catch (error) {
      setActionError(error.message);
      if (['GROUP_CHANGED', 'GROUP_CLOSED', 'GROUP_EXPIRED', 'MENU_CHANGED', 'PRICE_CHANGED'].includes(error.code)) {
        refresh();
        menu.refresh();
      }
      if (error.code === 'PICKUP_SLOT_UNAVAILABLE') slots.refresh();
    } finally {
      setAction(null);
    }
  }

  function changeLine(itemId, quantity) {
    void mutate('line', `${path}/items/${encodeURIComponent(itemId)}`, 'PUT', { quantity });
  }

  async function checkout(event) {
    event.preventDefault();
    if (!canHostCheckout || !slots.slots.includes(pickupAt) || !group.itemCount || group.hasUnavailable) return;
    const key = JSON.stringify([pickupAt, group.checkoutItems]);
    if (checkoutIntent.current?.key !== key) checkoutIntent.current = { key, requestId: crypto.randomUUID() };
    const result = await mutate('checkout', `${path}/checkout`, 'POST', {
      requestId: checkoutIntent.current.requestId, pickupAt, items: group.checkoutItems,
    });
    if (result?.order) navigate(`/my-orders/${result.order.id}`);
  }

  const disabled = Boolean(action) || load.loading;
  const canJoin = load.error?.code === 'GROUP_MEMBERSHIP_REQUIRED';

  return (
    <div className="site-container content-page">
      <Link to="/group-orders" className="text-link mb-3 min-h-11"><ArrowLeft size={17} aria-hidden="true" /> Group orders</Link>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="page-title mb-0 min-w-0 [overflow-wrap:anywhere]">{group?.name ?? 'Group order'}</h1>
        {group && <button type="button" className="text-link min-h-11 cursor-pointer" disabled={disabled} onClick={refresh}>Refresh group</button>}
      </div>
      {load.loading && <p role="status" className="mb-3 text-muted">Loading group order…</p>}
      {actionError && <p role="alert" className="mb-3 text-brand">{actionError}</p>}
      {canJoin && (
        <div className={`${panel} grid max-w-lg justify-items-start gap-3`}>
          <p className="page-copy">Join the shared cart using this invitation.</p>
          <button type="button" className="button" disabled={disabled}
            onClick={() => void mutate('join', '/api/group-orders/join', 'POST', { inviteCode })}>
            {action === 'join' ? 'Joining…' : 'Join this group'}
          </button>
        </div>
      )}
      {load.error && !canJoin && (
        <div className="grid justify-items-start gap-2">
          <p role="alert" className="text-brand">{load.error.message}</p>
          <button type="button" className="text-link min-h-11 cursor-pointer" onClick={refresh}>Retry group</button>
        </div>
      )}
      {group?.status === 'placed' && (
        <div className={`${panel} grid max-w-lg justify-items-start gap-3`}>
          <p className="page-copy">The host placed this group order.</p>
          {group.isHost && <Link className="button" to={`/my-orders/${group.placedOrderId}`}>View receipt <ArrowRight size={17} aria-hidden="true" /></Link>}
        </div>
      )}
      {group?.status === 'expired' && <p className="page-copy mb-4">This invitation has expired. Start a new group to order together.</p>}
      {group?.status === 'open' && <InviteLink inviteCode={inviteCode} />}
      {group && group.status !== 'placed' && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
          <div className="grid gap-5">
            <GroupMemberLines group={group} userId={user.id} disabled={disabled} onChange={changeLine} />
            {group.status === 'open' && <GroupMenu menu={menu} group={group} userId={user.id} disabled={disabled} onChange={changeLine} />}
          </div>
          <section className={panel} aria-labelledby="group-total-title">
            <h2 id="group-total-title" className="font-heading text-3xl font-bold">Group total</h2>
            <div className="my-3 flex items-center justify-between gap-3">
              <span>{group.itemCount} {group.itemCount === 1 ? 'item' : 'items'}</span>
              <strong className="tabular-nums">{formatPrice(group.totalCents)}</strong>
            </div>
            {group.hasUnavailable && <p className="mb-3 text-sm text-brand">Ask members to remove unavailable dishes before checkout.</p>}
            {canHostCheckout && (
              <form className="grid gap-3" onSubmit={checkout}>
                <label className="grid gap-1.5 font-bold">Pickup time
                  <select className="min-h-11 w-full rounded-md border border-rule bg-paper px-3 py-2 font-normal"
                    value={slots.slots.includes(pickupAt) ? pickupAt : ''} onChange={(event) => setPickupAt(event.target.value)} disabled={disabled || slots.status !== 'ready'} required>
                    <option value="">Choose a time</option>
                    {slots.slots.map((slot) => <option key={slot} value={slot}>{formatPickupAt(slot)} Beirut time</option>)}
                  </select>
                </label>
                {slots.status === 'loading' && <p role="status" className="text-sm text-muted">Loading pickup times…</p>}
                {slots.error && <p role="alert" className="text-sm text-brand">{slots.error}</p>}
                {slots.status === 'ready' && !slots.slots.length && <p className="text-sm text-muted">No scheduled times are available.</p>}
                <button type="button" className="text-link min-h-11 cursor-pointer" onClick={slots.refresh} disabled={disabled}>Refresh pickup times</button>
                <button type="submit" className="button justify-between" disabled={disabled || !group.itemCount || group.hasUnavailable || slots.status !== 'ready' || !slots.slots.includes(pickupAt)}>
                  {action === 'checkout' ? 'Placing order…' : 'Place group order'} <ArrowRight size={17} aria-hidden="true" />
                </button>
              </form>
            )}
            {!canHostCheckout && group.status === 'open' && <p className="text-sm text-muted">The host chooses the pickup time and places the order.</p>}
          </section>
        </div>
      )}
    </div>
  );
}

export default function GroupCart() {
  const { inviteCode } = useParams();
  if (!/^[A-Za-z0-9_-]{22}$/.test(inviteCode ?? '')) return <PageUnavailable />;
  return <GroupCartContents key={inviteCode} inviteCode={inviteCode} />;
}
