import { ArrowUpRight, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { MENU_CATEGORIES } from '../../data/menu.js';
import { MAX_QUANTITY } from '../../lib/cart.js';
import { formatPrice } from '../../lib/format.js';
import { dishPath, isAvailableDish, menuSortOptions, selectMenuItems } from '../../lib/menu.js';
import { requiresCustomization } from '../../lib/modifiers.js';
import MenuImage from './MenuImage.jsx';

const categories = ['All', ...MENU_CATEGORIES];
const menuButton = 'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full border bg-transparent px-[0.8rem] py-[0.35rem] text-[0.88rem] font-bold transition-colors duration-[160ms] ease-[ease] motion-reduce:transition-none';

const photoClasses = 'aspect-[4/5] h-auto w-full rounded-[0.55rem] bg-[#eae2d1] object-cover min-[541px]:aspect-[4/3]';

function MenuItem({ item, quantity, onChangeQuantity, prioritizeImage, submitting, actions, detailState }) {
  const available = isAvailableDish(item);
  const canCustomize = available && item.modifierGroups?.length > 0;

  return (
    <li className="grid min-w-0 grid-cols-[minmax(5rem,34%)_minmax(0,1fr)] items-start gap-3 border-b border-rule pb-[0.85rem] min-[541px]:flex min-[541px]:flex-col min-[541px]:items-stretch">
      <MenuImage item={item} className={photoClasses} prioritizeImage={prioritizeImage} />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-[0.55rem]">
        <div>
          <h3 className="font-heading text-[clamp(1.5rem,2.55vw,2.12rem)] leading-[1.03] font-bold">
            <Link className="group inline-flex items-start gap-1.5 no-underline hover:text-brand hover:underline" to={dishPath(item.id)} state={detailState}>
              {item.name}<ArrowUpRight className="mt-0.5 shrink-0 text-brand" size={15} aria-hidden="true" />
            </Link>
          </h3>
          <p className="mt-[0.3rem] text-[0.9rem] leading-[1.46] text-muted">{item.description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-[0.35rem] font-[750] tabular-nums">
          <span>{formatPrice(item.priceCents)}</span>
          <div className="flex flex-wrap items-center gap-1">
            {actions}
            {canCustomize && <Link className={`${menuButton} border-brand text-brand no-underline hover:bg-brand hover:text-white`} to={`${dishPath(item.id)}/customize`} state={detailState} aria-label={`Customize ${item.name}`}>
              Customize
            </Link>}
            {!requiresCustomization(item) || !available ? <button
              type="button"
              className={`${menuButton} border-brand text-brand enabled:hover:bg-brand enabled:hover:text-white disabled:cursor-default disabled:opacity-[0.55]`}
              aria-label={`Add ${item.name}`}
              disabled={!available || submitting || quantity >= MAX_QUANTITY}
              onClick={() => onChangeQuantity(item.id, 1)}
            >
              {available ? <><Plus size={16} aria-hidden="true" /> Add</> : 'Sold out'}
            </button> : null}
          </div>
        </div>
      </div>
    </li>
  );
}

export function MenuGrid({ items, cart, submitting, onChangeQuantity, itemActions, menuSearch }) {
  const { pathname, state } = useLocation();
  const detailState = pathname === '/favorites'
    ? { fromFavorites: true }
    : pathname === '/order' ? { menuSearch } : state;

  return (
    <ul className="grid grid-cols-1 list-none gap-[clamp(0.85rem,2.2vw,1.6rem)] min-[541px]:grid-cols-2 min-[960px]:grid-cols-3" role="list">
      {items.map((item, index) => (
        <MenuItem
          key={item.id}
          item={item}
          quantity={Object.hasOwn(cart, item.id) ? cart[item.id] : 0}
          onChangeQuantity={onChangeQuantity}
          prioritizeImage={index < 2}
          submitting={submitting}
          actions={itemActions?.(item)}
          detailState={detailState}
        />
      ))}
    </ul>
  );
}

export default function Menu({ menu, cart, submitting, onChangeQuantity, itemActions }) {
  const [urlFilters, setUrlFilters] = useSearchParams();
  const navigationType = useNavigationType();
  const [filters, setFilters] = useState(urlFilters);
  const searchCategory = filters.get('category');
  const searchSort = filters.get('sort');
  const category = categories.includes(searchCategory) ? searchCategory : 'All';
  const query = (filters.get('q') ?? '').slice(0, 80);
  const sort = Object.hasOwn(menuSortOptions, searchSort) ? searchSort : 'menu';
  const availableOnly = filters.get('available') === '1';
  const visibleMenu = selectMenuItems(menu.items, { category, query, sort, availableOnly });
  const hasFilters = category !== 'All' || !!query || sort !== 'menu' || availableOnly;
  const filterQuery = filters.toString();

  useEffect(() => {
    // Filter edits replace the URL. New visits and browser history restore their own filters.
    if (navigationType !== 'REPLACE') setFilters(urlFilters);
  }, [navigationType, urlFilters]);

  function applyFilters(next) {
    setFilters(next);
    setUrlFilters(next, { replace: true });
  }

  function updateFilter(key, value, defaultValue = '') {
    const next = new URLSearchParams(filters);
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    applyFilters(next);
  }

  return (
    <section aria-labelledby="menu-heading">
      <h2 id="menu-heading" className="mb-4 font-heading text-[clamp(2.1rem,4.5vw,3.25rem)] leading-none font-[750]">Menu</h2>
      <div className="mb-5 grid gap-4 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(0.85rem,2.6vw,1.5rem)]">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(11rem,1fr)]">
          <label className="grid gap-1.5 text-sm font-bold">
            Search menu
            <span className="relative block">
              <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" className="min-h-11 w-full rounded-md border border-rule bg-paper py-2 pr-3 pl-10 font-normal text-ink"
                value={query} maxLength={80} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Chicken wrap, fries, lemonade…" />
            </span>
          </label>
          <label className="grid gap-1.5 text-sm font-bold">
            Sort dishes
            <select className="min-h-11 w-full rounded-md border border-rule bg-paper px-3 py-2 font-normal text-ink" value={sort}
              onChange={(event) => updateFilter('sort', event.target.value, 'menu')}>
              {Object.entries(menuSortOptions).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-[0.4rem]" role="group" aria-label="Filter menu by category">
          {categories.map((filter) => (
            <button
              key={filter}
              className={`${menuButton} border-rule text-ink hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-[#fffdf7]`}
              type="button"
              aria-pressed={category === filter}
              onClick={() => updateFilter('category', filter, 'All')}
            >
              {filter}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-rule pt-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
            <input className="size-4 accent-brand" type="checkbox" checked={availableOnly}
              onChange={(event) => updateFilter('available', event.target.checked ? '1' : '')} /> Available only
          </label>
          {hasFilters && <button className="text-link min-h-11 text-sm" type="button" onClick={() => applyFilters(new URLSearchParams())}>Clear filters</button>}
        </div>
      </div>

      {menu.status === 'loading' && !menu.items.length && <p className="mb-4 text-muted" role="status">Loading menu…</p>}
      {menu.error && <div className="mb-4 flex flex-wrap items-center gap-3" role="alert">
        <p>{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button>
      </div>}
      {menu.status === 'ready' && (
        <p className="mb-4 text-sm text-muted" role="status">
          {visibleMenu.length ? `${visibleMenu.length} ${visibleMenu.length === 1 ? 'dish' : 'dishes'}` : 'No dishes match these filters.'}
        </p>
      )}
      <MenuGrid
        items={visibleMenu}
        cart={cart}
        submitting={submitting}
        onChangeQuantity={onChangeQuantity}
        itemActions={itemActions}
        menuSearch={filterQuery ? `?${filterQuery}` : ''}
      />
    </section>
  );
}
