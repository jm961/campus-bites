import { Check } from 'lucide-react';
import { formatPrice, orderReference } from '../../lib/format.js';
import { useTrackedOrder } from './useTrackedOrder.js';

const statusSteps = [
  { key: 'received', label: 'Received', message: 'Order received' },
  { key: 'preparing', label: 'Preparing', message: 'Preparing your order' },
  { key: 'ready', label: 'Ready', message: 'Ready for pickup' },
];

const markerClasses = {
  complete: 'border border-ink bg-ink text-[#fffdf7]',
  current: 'border-[0.34rem] border-brand bg-[#fffdf7]',
  pending: 'border border-rule bg-[#fffdf7]',
};

export default function OrderTracker({ orderId, initialOrder, trackerRef }) {
  const { order, error, refresh } = useTrackedOrder(orderId, initialOrder);
  const activeStep = statusSteps.findIndex((step) => step.key === order?.status);

  return (
    <section className="min-w-0 scroll-mt-4 rounded-xl border-x border-t-4 border-b border-x-rule border-t-gold border-b-rule bg-[#fffdf7] p-[clamp(1rem,2.2vw,1.5rem)] focus-visible:outline-offset-[-4px]" aria-labelledby="tracking-heading" ref={trackerRef} tabIndex={-1}>
      <div className="flex flex-wrap items-center justify-between gap-[0.4rem]">
        <h2 id="tracking-heading" className="font-heading text-[clamp(1.9rem,3vw,2.4rem)] leading-none font-bold">Order tracking</h2>
        <span className="min-w-0 text-[0.82rem] font-bold text-muted tabular-nums [overflow-wrap:anywhere]">{orderReference(orderId)}</span>
      </div>
      {error && <p className="mt-3 text-sm text-brand" role="alert">{error}</p>}
      {!order && !error && <p className="mt-3 text-sm text-muted" role="status">Loading order…</p>}
      {order && <>
      <p className="my-[0.85rem] text-[1rem] font-[750] text-brand" role="status">{statusSteps[activeStep]?.message}</p>
      <ol className="relative grid grid-cols-3 list-none before:absolute before:inset-x-[16%] before:top-[0.77rem] before:border-t before:border-rule before:content-['']" role="list">
        {statusSteps.map(({ key, label }, index) => {
          const isCurrent = index === activeStep;
          const isComplete = index < activeStep;
          const marker = isCurrent ? 'current' : isComplete ? 'complete' : 'pending';

          return (
            <li
              key={key}
              className="relative grid justify-items-center gap-[0.35rem] text-[0.75rem] text-muted aria-[current=step]:font-extrabold aria-[current=step]:text-ink"
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className={`grid size-[1.6rem] place-items-center rounded-full ${markerClasses[marker]}`} aria-hidden="true">
                {isComplete && <Check size={14} strokeWidth={3} />}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
      <details className="mt-[0.7rem] border-t border-rule text-[0.85rem]">
        <summary className="min-h-[44px] cursor-pointer content-center font-bold text-brand">Order details</summary>
        <ul className="mb-[0.65rem] grid list-none gap-[0.4rem]" role="list">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-2 tabular-nums [overflow-wrap:anywhere]">
              <span>{item.quantity}× {item.name}</span>
              <strong>{formatPrice(item.lineTotalCents)}</strong>
            </li>
          ))}
        </ul>
        <dl className="flex justify-between gap-3 border-t border-rule pt-[0.95rem] font-extrabold tabular-nums">
          <dt>Order total</dt>
          <dd>{formatPrice(order.totalCents)}</dd>
        </dl>
      </details>
      </>}
      <button className="text-link mt-2 text-sm" type="button" onClick={refresh}>Refresh status</button>
    </section>
  );
}
