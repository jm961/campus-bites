import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import Cart from '../features/ordering/Cart.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';

export default function CartPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { menu, summary, storageAvailable, submitting, retryUserId, changeQuantity } = useOrderingFlow();
  const canRetry = !!user && retryUserId === user.id;
  const reorder = state?.reorder;
  const checkoutDisabled = submitting || user?.role === 'admin'
    || (!canRetry && (menu.status !== 'ready' || !summary.itemCount || summary.unavailableItems.length > 0));

  return (
    <div className="site-container pt-[clamp(2rem,4.5vw,4.5rem)] pb-[clamp(3.5rem,7vw,6rem)] leading-[normal]">
      <div className="mx-auto max-w-2xl">
        <header className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h1 id="cart-heading" className="font-heading text-[clamp(3.75rem,8.5vw,7rem)] leading-[0.89] font-extrabold tracking-[-0.025em] uppercase">Your cart</h1>
          <Link className="text-link" to="/order"><ArrowLeft size={17} aria-hidden="true" /> Browse the menu</Link>
        </header>

        {reorder && (
          <div className="mb-4 rounded-lg border border-rule bg-[#fffdf7] p-4 text-sm" role="status">
            <p>{reorder.addedCount > 0
              ? `${reorder.addedCount} ${reorder.addedCount === 1 ? 'item' : 'items'} added at current menu prices.`
              : 'No items were added from this order.'}</p>
            {reorder.skippedCount > 0 && <p className="mt-1 text-muted">{reorder.skippedCount} {reorder.skippedCount === 1 ? 'item was' : 'items were'} skipped because of availability or the cart quantity limit.</p>}
          </div>
        )}

        <Cart
          summary={summary}
          menu={menu}
          canRetry={canRetry}
          onChange={changeQuantity}
          storageAvailable={storageAvailable}
          submitting={submitting}
        >
          <button className="button w-full justify-between disabled:opacity-[0.55]" type="button" disabled={checkoutDisabled} onClick={() => navigate('/checkout')}>
            Continue to checkout <ArrowRight size={17} aria-hidden="true" />
          </button>
        </Cart>
      </div>
    </div>
  );
}
