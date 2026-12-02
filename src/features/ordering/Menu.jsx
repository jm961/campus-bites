import { useState } from 'react';
import { ArrowDown, Plus, ShoppingBag, Utensils } from 'lucide-react';
import { MENU_CATEGORIES } from '../../data/menu.js';
import { formatPrice } from '../../lib/format.js';
import { MAX_QUANTITY } from '../../lib/cart.js';

const categories = ['All', ...MENU_CATEGORIES];
const menuButton = 'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full border bg-transparent px-[0.8rem] py-[0.35rem] text-[0.88rem] font-bold transition-colors duration-[160ms] ease-[ease] motion-reduce:transition-none';

const photoClasses = 'aspect-[4/5] h-auto w-full rounded-[0.55rem] bg-[#eae2d1] object-cover min-[541px]:aspect-[4/3]';

function MenuItem({ item, quantity, onChangeQuantity, prioritizeImage, submitting }) {
  return (
    <li className="grid min-w-0 grid-cols-[minmax(5rem,34%)_minmax(0,1fr)] items-start gap-3 border-b border-rule pb-[0.85rem] min-[541px]:flex min-[541px]:flex-col min-[541px]:items-stretch">
      {item.imageKey ? (
        <img className={photoClasses} src={`${import.meta.env.BASE_URL}images/${item.imageKey}.webp`} alt=""
          width="640" height="480" loading={prioritizeImage ? 'eager' : 'lazy'} decoding="async" />
      ) : (
        <div className={`${photoClasses} grid place-items-center text-brand`} aria-hidden="true"><Utensils size={30} /></div>
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.55rem]">
        <div>
          <h3 className="font-heading text-[clamp(1.5rem,2.55vw,2.12rem)] leading-[1.03] font-bold">{item.name}</h3>
          <p className="mt-[0.3rem] text-[0.9rem] leading-[1.46] text-muted">{item.description}</p>
        </div>
        <div className="flex items-center justify-between gap-[0.35rem] font-[750] tabular-nums">
          <span>{formatPrice(item.priceCents)}</span>
          <button
            type="button"
            className={`${menuButton} border-brand text-brand enabled:hover:bg-brand enabled:hover:text-white disabled:cursor-default disabled:opacity-[0.55]`}
            aria-label={`Add ${item.name}`}
            disabled={submitting || quantity >= MAX_QUANTITY}
            onClick={() => onChangeQuantity(item.id, 1)}
          >
            <Plus size={16} aria-hidden="true" /> Add
          </button>
        </div>
      </div>
    </li>
  );
}

export default function Menu({ menu, cart, itemCount, submitting, onChangeQuantity, onViewCart }) {
  const [category, setCategory] = useState('All');
  const visibleMenu = category === 'All' ? menu.items : menu.items.filter((item) => item.category === category);

  return (
    <section aria-labelledby="menu-heading">
      <div className="mb-[1.15rem] flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="menu-heading" className="font-heading text-[clamp(2.1rem,4.5vw,3.25rem)] leading-none font-[750]">Menu</h2>
        <div className="flex flex-wrap gap-[0.4rem]" role="group" aria-label="Filter menu by category">
          {categories.map((filter) => (
            <button
              key={filter}
              className={`${menuButton} border-rule text-ink hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-[#fffdf7]`}
              type="button"
              aria-pressed={category === filter}
              onClick={() => setCategory(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {menu.status === 'loading' && <p className="mb-4 text-muted" role="status">Loading menu…</p>}
      {menu.error && <div className="mb-4 flex flex-wrap items-center gap-3" role="alert">
        <p>{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button>
      </div>}
      {menu.status === 'ready' && !visibleMenu.length && <p className="text-muted">No dishes in this category.</p>}
      <ul className="grid grid-cols-1 list-none gap-[clamp(0.85rem,2.2vw,1.6rem)] min-[541px]:grid-cols-2" role="list">
        {visibleMenu.map((item, index) => (
          <MenuItem
            key={item.id}
            item={item}
            quantity={Object.hasOwn(cart, item.id) ? cart[item.id] : 0}
            onChangeQuantity={onChangeQuantity}
            prioritizeImage={index < 2}
            submitting={submitting}
          />
        ))}
      </ul>

      {itemCount > 0 && (
        <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[2] flex justify-center pt-3 min-[821px]:hidden">
          <button className="button w-[min(100%,26rem)] shadow-[0_0.25rem_1rem_rgb(34_39_25_/_0.18)]" type="button" onClick={onViewCart}>
            <ShoppingBag size={18} aria-hidden="true" />
            View cart ({itemCount})
            <ArrowDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
