import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import MenuImage from '../features/ordering/MenuImage.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { isItemId, makeCartLineKey, MAX_CART_LINES, MAX_CONFIGURED_PRICE_CENTS, MAX_QUANTITY, parseCartLineKey } from '../lib/cart.js';
import { formatPrice } from '../lib/format.js';
import { dishPath, isAvailableDish } from '../lib/menu.js';
import { configuredModifiers } from '../lib/modifiers.js';
import PageUnavailable from './PageUnavailable.jsx';

function currentSelections(item, existing) {
  return item.modifierGroups.flatMap((group) => existing
    .filter(({ groupId, optionId }) => groupId === group.id && group.options.some(({ id }) => id === optionId))
    .slice(0, group.maxSelections));
}

function OptionsForm({ item, editKey, existing = [] }) {
  const [selections, setSelections] = useState(() => currentSelections(item, existing));
  const { menu, cart, submitting, changeConfiguration, changeQuantity } = useOrderingFlow();
  const navigate = useNavigate();
  const key = makeCartLineKey(item.id, selections);
  const modifiers = configuredModifiers(item, selections);
  const price = selections.reduce((total, { groupId, optionId }) => {
    const group = item.modifierGroups.find(({ id }) => id === groupId);
    const option = group?.options.find(({ id }) => id === optionId);
    return total + (option?.priceCents ?? 0);
  }, item.priceCents);
  const quantity = cart[key] ?? 0;
  const editQuantity = cart[editKey] ?? 0;
  const limited = editKey ? key !== editKey && editQuantity + quantity > MAX_QUANTITY
    : quantity >= MAX_QUANTITY || (!quantity && Object.keys(cart).length >= MAX_CART_LINES);
  const available = isAvailableDish(item);
  const disabled = menu.status !== 'ready' || !available || !modifiers || !key || limited || submitting || price > MAX_CONFIGURED_PRICE_CENTS;

  function selectOption(group, optionId, checked) {
    setSelections((current) => {
      const next = current.filter((choice) => choice.groupId !== group.id || (
        group.maxSelections !== 1 && choice.optionId !== optionId
      ));
      return checked ? [...next, { groupId: group.id, optionId }] : next;
    });
  }

  function addToCart(event) {
    event.preventDefault();
    if (disabled) return;
    if (editKey) {
      if (!changeConfiguration(editKey, key)) return;
    } else {
      changeQuantity(key, 1);
    }
    navigate('/cart');
  }

  return (
    <form className="grid min-w-0 gap-4 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-6" onSubmit={addToCart}>
      {item.modifierGroups.map((group) => {
        const selected = selections.filter(({ groupId }) => groupId === group.id);
        const mandatorySingle = group.minSelections === 1 && group.maxSelections === 1;
        const hint = mandatorySingle ? 'Choose one' : `${group.minSelections ? `Choose at least ${group.minSelections} and up to` : 'Optional · Choose up to'} ${group.maxSelections}`;

        return (
          <fieldset className="grid min-w-0 gap-2 border-t border-rule pt-2" key={group.id} disabled={!available || submitting}>
            <legend className="pr-2 font-heading text-2xl font-bold">{group.label}</legend>
            <p className="text-sm text-muted">{hint}</p>
            {group.options.map((option) => {
              const checked = selected.some(({ optionId }) => optionId === option.id);
              return (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-rule px-3 py-2 has-checked:border-brand has-checked:bg-paper has-disabled:opacity-55" key={option.id}>
                  <input className="accent-brand" type={mandatorySingle ? 'radio' : 'checkbox'} name={`modifier-${group.id}`}
                    checked={checked} disabled={!checked && group.maxSelections > 1 && selected.length >= group.maxSelections}
                    onChange={(event) => selectOption(group, option.id, event.target.checked)} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{option.label}</span>
                  {option.priceCents > 0 && <span className="ml-auto shrink-0 text-sm text-muted">+{formatPrice(option.priceCents)}</span>}
                </label>
              );
            })}
          </fieldset>
        );
      })}
      {menu.error && <p className="text-sm text-brand" role="alert">{menu.error} <button type="button" className="text-link" onClick={menu.refresh}>Retry menu</button></p>}
      {editKey && <p className="text-sm text-muted">Editing {editQuantity} {editQuantity === 1 ? 'item' : 'items'}.</p>}
      {!available && <p className="text-sm font-bold text-brand">Sold out</p>}
      {limited && <p className="text-sm text-muted">Cart limit reached for this selection.</p>}
      {price > MAX_CONFIGURED_PRICE_CENTS && <p className="text-sm text-brand">Choose fewer add-ons to place this order.</p>}
      <button type="submit" aria-label={editKey ? 'Save options' : 'Add to cart'} className="button min-h-13 w-full justify-between" disabled={disabled}>
        <span className="flex items-center gap-2"><ShoppingBag size={18} aria-hidden="true" /> {editKey ? 'Save options' : 'Add to cart'}</span>
        <span aria-live="polite">{formatPrice(price * (editKey ? editQuantity : 1))}</span>
      </button>
    </form>
  );
}

export default function CustomizeDish() {
  const { itemId } = useParams();
  const { state } = useLocation();
  const { menu, cart } = useOrderingFlow();
  const editKey = state?.editKey;
  const existing = parseCartLineKey(editKey);
  const invalidEdit = !!editKey && (existing?.itemId !== itemId || !Object.hasOwn(cart, editKey));
  const item = menu.items.find(({ id }) => id === itemId);
  if (!isItemId(itemId) || (menu.status === 'ready' && !item?.modifierGroups?.length)) return <PageUnavailable />;

  return (
    <section className="site-container content-page">
      <Link className="text-link mb-4 min-h-11" to={editKey ? '/cart' : dishPath(itemId)} state={editKey ? undefined : state}><ArrowLeft size={17} aria-hidden="true" /> {editKey ? 'Back to cart' : 'Back to dish'}</Link>
      {invalidEdit && <p className="text-brand" role="alert">This cart line changed. Return to your cart to review the current items.</p>}
      {!item && (menu.error ? <p role="alert" className="text-brand">{menu.error} <button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button></p>
        : <p role="status" className="text-muted">Loading dish…</p>)}
      {!invalidEdit && item?.modifierGroups?.length > 0 && (
        <>
          <h1 className="page-title">Customize {item.name}</h1>
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="grid gap-4">
              <MenuImage item={item} prioritizeImage className="aspect-[4/3] h-auto w-full rounded-xl bg-[#eae2d1] object-cover" />
              <p className="page-copy">{item.description}</p>
            </div>
            <OptionsForm key={editKey ?? item.id} item={item} editKey={editKey} existing={existing?.modifiers} />
          </div>
        </>
      )}
    </section>
  );
}
