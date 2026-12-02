import { formatPickupAt } from '../../lib/pickup.js';

export default function PickupTime({ pickupAt }) {
  if (!pickupAt) return <span>As soon as possible</span>;

  return (
    <>
      <span className="block font-bold text-ink">Scheduled pickup</span>
      <time dateTime={pickupAt}>{formatPickupAt(pickupAt)} Beirut time</time>
    </>
  );
}
