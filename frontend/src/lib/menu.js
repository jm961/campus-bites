export function isAvailableDish(item) {
  return item.isAvailable !== false;
}

export function dishPath(itemId) {
  return `/order/${itemId}`;
}

export const menuSortOptions = {
  menu: 'Menu order',
  priceLow: 'Price: low to high',
  priceHigh: 'Price: high to low',
  name: 'Name: A to Z',
};

const sortMenu = {
  priceLow: (first, second) => first.priceCents - second.priceCents,
  priceHigh: (first, second) => second.priceCents - first.priceCents,
  name: (first, second) => first.name.localeCompare(second.name),
};

function normalizeSearch(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/['’]/g, '');
}

export function selectMenuItems(items, { category, query, sort, availableOnly }) {
  const terms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
  const filtered = items.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (availableOnly && !isAvailableDish(item)) return false;
    if (!terms.length) return true;

    const searchable = normalizeSearch(`${item.name} ${item.category} ${item.description}`);
    return terms.every((term) => searchable.includes(term));
  });

  return Object.hasOwn(sortMenu, sort) ? filtered.sort(sortMenu[sort]) : filtered;
}
