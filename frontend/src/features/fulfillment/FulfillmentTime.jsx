import PickupTime from '../ordering/PickupTime.jsx';
import { formatPickupAt } from '../../lib/pickup.js';

export default function FulfillmentTime({ order }) {
  const estimate = order.delayedUntil ?? (!order.pickupAt ? order.pickupSlotAt : null);
  return (
    <div className="rounded-lg bg-paper p-3 text-sm leading-relaxed text-muted">
      <PickupTime pickupAt={order.pickupAt} />
      {estimate && (
        <p className="mt-1">{order.delayedUntil ? 'Updated estimate' : 'Estimated pickup'} <time dateTime={estimate}>{formatPickupAt(estimate)} Beirut time</time></p>
      )}
    </div>
  );
}
