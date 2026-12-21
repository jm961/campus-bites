export function isAvailableDish(item) {
  return item.isAvailable !== false;
}

export function dishPath(itemId) {
  return `/order/${itemId}`;
}

export function categoryCover(items, category) {
  return items.findLast((item) => item.category === category && item.imageKey && isAvailableDish(item));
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

export function createSearchMatcher(query) {
  const terms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
  return (text) => {
    if (!terms.length) return true;
    const searchable = normalizeSearch(text);
    return terms.every((term) => searchable.includes(term));
  };
}

export function selectMenuItems(items, { category, query, sort, availableOnly }) {
  const matches = createSearchMatcher(query);
  const filtered = items.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (availableOnly && !isAvailableDish(item)) return false;
    return matches(`${item.name} ${item.category} ${item.description}`);
  });

  return Object.hasOwn(sortMenu, sort) ? filtered.sort(sortMenu[sort]) : filtered;
}
