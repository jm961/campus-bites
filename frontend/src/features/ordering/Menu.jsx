import { ArrowUpRight, LayoutGrid, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import Select from '../../components/Select.jsx';
import { MAX_QUANTITY } from '../../lib/cart.js';
import { formatPrice } from '../../lib/format.js';
import { categoryCover, dishPath, isAvailableDish, menuSortOptions, selectMenuItems } from '../../lib/menu.js';
import { requiresCustomization } from '../../lib/modifiers.js';
import MenuImage from './MenuImage.jsx';

const menuButton = 'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full border bg-transparent px-2 min-[1060px]:px-[0.8rem] py-[0.35rem] text-[0.88rem] font-bold transition-colors duration-[160ms] ease-[ease] motion-reduce:transition-none';

const photoClasses = 'aspect-square h-auto w-full rounded-[0.55rem] bg-[#eae2d1] object-cover min-[620px]:aspect-[4/3]';

function MenuItem({ item, quantity, onChangeQuantity, prioritizeImage, submitting, actions, detailState }) {
  const available = isAvailableDish(item);
  const canCustomize = available && item.modifierGroups?.length > 0;

  return (
    <li className="grid min-w-0 grid-cols-[minmax(5rem,36%)_minmax(0,1fr)] items-center gap-3 border-b border-rule pb-[0.85rem] min-[620px]:flex min-[620px]:flex-col min-[620px]:items-stretch">
      <Link to={dishPath(item.id)} state={detailState} aria-label={`View ${item.name}`} className="group block overflow-hidden rounded-[0.55rem]">
        <MenuImage item={item} className={`${photoClasses} motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.035]`} prioritizeImage={prioritizeImage} />
      </Link>
      <div className="contents min-w-0 flex-1 flex-col justify-between gap-[0.55rem] min-[620px]:flex">
        <div>
          <h3 className="font-heading text-[clamp(1.5rem,2.55vw,2.12rem)] leading-[1.03] font-bold">
            <Link className="group inline-flex items-start gap-1.5 no-underline hover:text-brand hover:underline" to={dishPath(item.id)} state={detailState}>
              {item.name}<ArrowUpRight className="mt-0.5 shrink-0 text-brand" size={15} aria-hidden="true" />
            </Link>
          </h3>
          <p className="mt-[0.3rem] text-[0.9rem] leading-[1.46] text-muted">{item.description}</p>
        </div>
        <div className="col-span-full flex flex-wrap items-center justify-between gap-[0.35rem] font-[750] tabular-nums">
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
    <ul className="grid grid-cols-1 list-none gap-[clamp(0.85rem,2.2vw,1.6rem)] min-[620px]:grid-cols-2 min-[960px]:grid-cols-3" role="list">
      {items.map((item, index) => (
        <MenuItem
          key={item.id}
          item={item}
          quantity={Object.hasOwn(cart, item.id) ? cart[item.id] : 0}
          onChangeQuantity={onChangeQuantity}
          prioritizeImage={index < 3}
          submitting={submitting}
          actions={itemActions?.(item)}
          detailState={detailState}
        />
      ))}
    </ul>
  );
}

function CategoryFilters({ menu, selected, onSelect }) {
  const thumbnail = 'size-10 shrink-0 rounded-full bg-[#eae2d1] object-cover sm:size-12';
  return (
    <div className="mb-4 flex justify-between gap-1 border-y border-rule sm:gap-3 lg:gap-6" role="group" aria-label="Filter menu by category">
      {['All', ...menu.categories].map((category) => (
        <button
          key={category}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-[3px] border-transparent py-2 text-[clamp(0.72rem,3.1vw,0.94rem)] font-bold hover:text-brand aria-pressed:border-brand aria-pressed:text-brand md:flex-row md:gap-2 md:py-3 md:text-base lg:gap-3 lg:text-lg"
          type="button"
          aria-pressed={selected === category}
          onClick={() => onSelect(category)}
        >
          {category === 'All'
            ? <span className={`${thumbnail} grid place-items-center`}><LayoutGrid size={21} aria-hidden="true" /></span>
            : <MenuImage item={categoryCover(menu.items, category)} className={thumbnail} />}
          {category}
        </button>
      ))}
    </div>
  );
}

export default function Menu({ menu, cart, submitting, onChangeQuantity, itemActions }) {
  const [urlFilters, setUrlFilters] = useSearchParams();
  const navigationType = useNavigationType();
  const [filters, setFilters] = useState(urlFilters);
  const searchCategory = filters.get('category');
  const searchSort = filters.get('sort');
  const category = menu.categories.includes(searchCategory) ? searchCategory : 'All';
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
      <h2 id="menu-heading" className="sr-only">Menu</h2>
      <CategoryFilters menu={menu} selected={category} onSelect={(value) => updateFilter('category', value, 'All')} />
      <div className="grid grid-cols-2 items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:gap-x-5">
        <label className="relative col-span-full sm:col-span-1">
          <span className="sr-only">Search menu</span>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" className="min-h-11 w-full rounded-lg border border-rule bg-[#fffdf7] py-2 pr-3 pl-10"
            value={query} maxLength={80} onChange={(event) => updateFilter('q', event.target.value)} placeholder="Search the menu…" />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Sort dishes</span>
          <Select className="bg-[#fffdf7] text-sm font-bold text-ink"
            value={sort} onChange={(event) => updateFilter('sort', event.target.value, 'menu')}>
            {Object.entries(menuSortOptions).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </Select>
        </label>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-end gap-2 text-sm font-bold">
          <input className="size-4 accent-brand" type="checkbox" checked={availableOnly}
            onChange={(event) => updateFilter('available', event.target.checked ? '1' : '')} /> Available only
        </label>
      </div>
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 text-sm">
        {menu.status === 'loading' && !menu.items.length && <p className="text-muted" role="status">Loading menu…</p>}
        {menu.error && <div className="flex flex-wrap items-center gap-3" role="alert">
          <p>{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button>
        </div>}
        {menu.status === 'ready' && (
          <p className="text-muted" role="status">
            {visibleMenu.length ? `${visibleMenu.length} ${visibleMenu.length === 1 ? 'dish' : 'dishes'}` : 'No dishes match these filters.'}
          </p>
        )}
        {hasFilters && <button className="text-link min-h-11" type="button" onClick={() => applyFilters(new URLSearchParams())}>Clear filters</button>}
      </div>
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
