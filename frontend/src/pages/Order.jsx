import { MapPin, Users, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import Menu from '../features/ordering/Menu.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';

export default function Order({ itemActions }) {
  const { menu, cart, submitting, changeQuantity } = useOrderingFlow();

  return (
    <div className="site-container pt-[clamp(2rem,4.5vw,4.5rem)] pb-[clamp(3.5rem,7vw,6rem)] leading-[normal]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-[0.8rem] border-b border-rule pb-[clamp(1.1rem,2.8vw,1.8rem)]">
        <h1 className="font-heading text-[clamp(3.75rem,8.5vw,7rem)] leading-[0.89] font-extrabold tracking-[-0.025em] uppercase">Order lunch</h1>
        <p className="flex items-center gap-[0.45rem] text-[0.9rem] font-semibold text-muted">
          <MapPin size={19} className="shrink-0 text-brand" aria-hidden="true" /> Pickup at the campus café counter
        </p>
      </header>

      <div className="mt-4 flex flex-wrap gap-3">
        <Link className="button" to="/meal-builder"><Utensils size={18} aria-hidden="true" /> Build a lunch</Link>
        <Link className="text-link min-h-11" to="/group-orders"><Users size={17} aria-hidden="true" /> Group lunch</Link>
      </div>

      <div className="mt-[clamp(1.25rem,3vw,2.25rem)]">
        <Menu
          menu={menu}
          cart={cart}
          submitting={submitting}
          onChangeQuantity={changeQuantity}
          itemActions={itemActions}
        />
      </div>
    </div>
  );
}
