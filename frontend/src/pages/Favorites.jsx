import { ArrowRight, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import FavoriteButton from '../features/favorites/FavoriteButton.jsx';
import { MenuGrid } from '../features/ordering/Menu.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';

export default function Favorites({ favorites }) {
  const { menu, cart, submitting, changeQuantity } = useOrderingFlow();
  const items = menu.items.filter(({ id }) => favorites.ids.has(id));
  const unavailable = menu.status === 'ready' ? favorites.ids.size - items.length : 0;

  return (
    <section className="site-container content-page">
      <header className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-3 border-b border-rule pb-5">
        <div>
          <h1 className="page-title mb-2">Favorites</h1>
          <p className="page-copy">Your saved dishes, ready for your next lunch.</p>
        </div>
        <Link className="text-link min-h-11" to="/cart">View cart <ArrowRight size={16} aria-hidden="true" /></Link>
      </header>
      {!favorites.storageAvailable && <p className="mt-4 text-sm text-muted" role="status">Favorites are available for this visit. Browser storage is blocked.</p>}
      {favorites.ids.size === 0 ? (
        <div className="mt-6 grid max-w-xl justify-items-start gap-4 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,4vw,2rem)]">
          <Heart className="text-brand" size={26} aria-hidden="true" />
          <h2 className="font-heading text-3xl font-bold">No favorites yet</h2>
          <p className="page-copy">Tap the heart on a dish to save it here.</p>
          <Link className="button" to="/order">Browse the menu</Link>
        </div>
      ) : (
        <section className="mt-6" aria-labelledby="saved-dishes-heading">
          <h2 id="saved-dishes-heading" className="mb-4 font-heading text-3xl font-bold">Saved dishes</h2>
          {menu.status === 'loading' && <p className="mb-4 text-muted" role="status">Loading saved dishes…</p>}
          {menu.error && (
            <div className="mb-4 flex flex-wrap items-center gap-3" role="alert">
              <p>{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button>
            </div>
          )}
          {unavailable > 0 && <p className="mb-4 text-sm text-muted">{unavailable === 1 ? 'One saved dish is' : `${unavailable} saved dishes are`} currently unavailable.</p>}
          {items.length > 0 && (
            <MenuGrid items={items} cart={cart} submitting={submitting} onChangeQuantity={changeQuantity}
              itemActions={(item) => <FavoriteButton item={item} favorites={favorites} />} />
          )}
        </section>
      )}
    </section>
  );
}
