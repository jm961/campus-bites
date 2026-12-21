import { MapPin, Users, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import Menu from '../features/ordering/Menu.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';

export default function Order({ itemActions }) {
  const { menu, cart, submitting, changeQuantity } = useOrderingFlow();

  return (
    <div className="site-container pt-[clamp(1.4rem,3vw,2.75rem)] pb-[clamp(3.5rem,7vw,6rem)]">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mb-6">
        <div>
          <h1 className="font-heading text-[clamp(3.2rem,6vw,5.25rem)] leading-[0.92] font-extrabold tracking-tight uppercase">Order lunch</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-muted">
            <MapPin size={16} className="shrink-0 text-brand" aria-hidden="true" /> Pickup at the campus café counter
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:gap-x-6 sm:text-base">
          <Link className="button" to="/meal-builder"><Utensils size={17} aria-hidden="true" /> Build a lunch</Link>
          <Link className="text-link min-h-11" to="/group-orders"><Users size={17} aria-hidden="true" /> Group lunch</Link>
        </div>
      </header>

      <Menu menu={menu} cart={cart} submitting={submitting} onChangeQuantity={changeQuantity} itemActions={itemActions} />
    </div>
  );
}
