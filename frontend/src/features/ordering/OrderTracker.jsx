import { Check } from 'lucide-react';
import { orderStatusSteps } from './orderStatus.js';

const markerClasses = {
  complete: 'border border-ink bg-ink text-[#fffdf7]',
  current: 'border-[0.34rem] border-brand bg-[#fffdf7]',
  pending: 'border border-rule bg-[#fffdf7]',
};

export default function OrderTracker({ order, error, refresh }) {
  const activeStep = orderStatusSteps.findIndex((step) => step.key === order?.status);

  return (
    <section className="min-w-0 rounded-xl border-x border-t-4 border-b border-x-rule border-t-gold border-b-rule bg-[#fffdf7] p-[clamp(1rem,2.2vw,1.5rem)]" aria-labelledby="tracking-heading">
      <h2 id="tracking-heading" className="font-heading text-[clamp(1.9rem,3vw,2.4rem)] leading-none font-bold">Order tracking</h2>
      {error && <p className="mt-3 text-sm text-brand" role="alert">{error}</p>}
      {!order && !error && <p className="mt-3 text-sm text-muted" role="status">Loading order…</p>}
      {order && <>
      <p className="my-[0.85rem] text-[1rem] font-[750] text-brand" role="status">
        {order.status === 'cancelled' ? 'Order cancelled' : orderStatusSteps[activeStep]?.message}
      </p>
      {activeStep >= 0 && <ol className="relative grid grid-cols-4 list-none before:absolute before:inset-x-[12.5%] before:top-[0.77rem] before:border-t before:border-rule before:content-['']" role="list">
        {orderStatusSteps.map(({ key, label }, index) => {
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
      </ol>}
      </>}
      <button className="text-link mt-3 min-h-11 text-sm" type="button" onClick={refresh}>Refresh status</button>
    </section>
  );
}
