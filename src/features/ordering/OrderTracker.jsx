import { Check } from 'lucide-react';
import { formatPrice } from '../../lib/format.js';
import { useOrderStatus } from './useOrderStatus.js';

const statusSteps = [
  { key: 'confirmed', label: 'Received', message: 'Order received' },
  { key: 'preparing', label: 'Preparing', message: 'Preparing your order' },
  { key: 'ready', label: 'Ready', message: 'Ready for pickup' },
];

export default function OrderTracker({ order, trackerRef }) {
  const status = useOrderStatus(order);
  const activeStep = statusSteps.findIndex((step) => step.key === status);

  return (
    <section className="order-tracker" aria-labelledby="tracking-heading" ref={trackerRef} tabIndex={-1}>
      <div className="order-tracker-top">
        <h2 id="tracking-heading">Order tracking</h2>
        <span>{order.id}</span>
      </div>
      <p className="order-status-message" role="status">{statusSteps[activeStep]?.message}</p>
      <ol className="order-timeline" role="list">
        {statusSteps.map(({ key, label }, index) => (
          <li
            key={key}
            className={index < activeStep ? 'is-complete' : undefined}
            aria-current={index === activeStep ? 'step' : undefined}
          >
            <span className="order-step-marker" aria-hidden="true">
              {index < activeStep ? <Check size={14} strokeWidth={3} /> : null}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <p className="order-tracker-note">Demo status updates automatically.</p>
      <details className="order-receipt">
        <summary>Order details</summary>
        <ul role="list">
          {order.items.map((item) => (
            <li key={item.id}>
              <span>{item.quantity}× {item.name}</span>
              <strong>{formatPrice(item.lineTotalCents)}</strong>
            </li>
          ))}
        </ul>
        <dl className="order-total">
          <dt>Order total</dt>
          <dd>{formatPrice(order.totalCents)}</dd>
        </dl>
      </details>
    </section>
  );
}
