import PickupTime from '../ordering/PickupTime.jsx';
import { formatPickupAt } from '../../lib/pickup.js';

export function PickupEstimate({ at, delayed = false }) {
  return (
    <span className="mt-1 block">
      {delayed ? 'Updated estimate' : 'Estimated pickup'} <time dateTime={at}>{formatPickupAt(at)} Beirut time</time>
    </span>
  );
}

export default function FulfillmentTime({ order, compact = false }) {
  const estimate = order.delayedUntil ?? (!order.pickupAt ? order.pickupSlotAt : null);
  return (
    <span className={compact ? 'block text-xs leading-normal text-muted' : 'block rounded-lg bg-paper p-3 text-sm leading-relaxed text-muted'}>
      <PickupTime pickupAt={order.pickupAt} />
      {estimate && <PickupEstimate at={estimate} delayed={Boolean(order.delayedUntil)} />}
    </span>
  );
}
