import { getCartSummary } from '../../lib/cart.js';

function CartOption({ draft, menu, label, onSelect }) {
  const { items, unavailableItems } = getCartSummary(draft.cart, menu);
  return (
    <div className="grid content-between gap-4 rounded-xl border border-rule bg-[#fffdf7] p-5">
      <ul className="grid gap-1 text-sm text-muted [overflow-wrap:anywhere]">
        {[...items, ...unavailableItems].map((item) => (
          <li key={item.lineKey}>{item.quantity}× {item.name}</li>
        ))}
      </ul>
      <button type="button" className="button justify-center" onClick={() => onSelect(draft)}>{label}</button>
    </div>
  );
}

export default function CartChoice({ saved, guest, menu, onSelect }) {
  return (
    <main className="site-container content-page">
      <div className="mx-auto grid max-w-2xl gap-5">
        <h1 className="page-title">{saved.attempt ? 'Checkout pending' : 'Choose your cart'}</h1>
        {saved.attempt ? (
          <>
            <p className="page-copy">Your previous order may have gone through. Keep your saved cart to check it before ordering again. This discards your guest cart.</p>
            <CartOption draft={saved} menu={menu} label="Keep saved cart" onSelect={onSelect} />
          </>
        ) : (
          <>
            <p className="page-copy">You already have a saved cart. Pick one to keep with its pickup details. The other cart will be discarded.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <CartOption draft={saved} menu={menu} label="Keep saved cart" onSelect={onSelect} />
              <CartOption draft={guest} menu={menu} label="Use guest cart" onSelect={onSelect} />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
