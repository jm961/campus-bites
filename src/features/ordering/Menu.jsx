import { useState } from 'react';
import { ArrowDown, Plus, ShoppingBag } from 'lucide-react';
import { MENU, MENU_CATEGORIES } from '../../data/menu.js';
import { formatPrice } from '../../lib/format.js';
import { MAX_QUANTITY } from '../../lib/order.js';

const categories = ['All', ...MENU_CATEGORIES];

function MenuItem({ item, quantity, onChangeQuantity, prioritizeImage }) {
  return (
    <li className="order-menu-item">
      <img
        className="order-menu-image"
        src={`${import.meta.env.BASE_URL}images/${item.id}.webp`}
        alt=""
        width="640"
        height="480"
        loading={prioritizeImage ? 'eager' : 'lazy'}
        decoding="async"
      />
      <div className="order-menu-details">
        <div>
          <h3>{item.name}</h3>
          <p>{item.description}</p>
        </div>
        <div className="order-menu-price">
          <span>{formatPrice(item.priceCents)}</span>
          <button
            type="button"
            className="order-add"
            aria-label={`Add ${item.name}`}
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => onChangeQuantity(item.id, 1)}
          >
            <Plus size={16} aria-hidden="true" /> Add
          </button>
        </div>
      </div>
    </li>
  );
}

export default function Menu({ cart, itemCount, onChangeQuantity, onViewCart }) {
  const [category, setCategory] = useState('All');
  const visibleMenu = category === 'All' ? MENU : MENU.filter((item) => item.category === category);

  return (
    <section className="order-menu" aria-labelledby="menu-heading">
      <div className="order-menu-top">
        <h2 id="menu-heading">Menu</h2>
        <div className="order-filters" role="group" aria-label="Filter menu by category">
          {categories.map((filter) => (
            <button
              key={filter}
              className="order-filter"
              type="button"
              aria-pressed={category === filter}
              onClick={() => setCategory(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <ul className="order-menu-list" role="list">
        {visibleMenu.map((item, index) => (
          <MenuItem
            key={item.id}
            item={item}
            quantity={cart[item.id] ?? 0}
            onChangeQuantity={onChangeQuantity}
            prioritizeImage={index < 2}
          />
        ))}
      </ul>

      {itemCount > 0 && (
        <div className="order-cart-jump">
          <button className="button" type="button" onClick={onViewCart}>
            <ShoppingBag size={18} aria-hidden="true" />
            View cart ({itemCount})
            <ArrowDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
