export const MENU_CATEGORIES = Object.freeze(['Mains', 'Sides', 'Drinks']);

export const MENU = Object.freeze([
  {
    id: 'chicken-wrap',
    name: 'Harissa Chicken Wrap',
    description: 'Harissa chicken, crunchy greens, and lemon yogurt in a warm flatbread.',
    category: 'Mains',
    priceCents: 950,
    featuredOrder: 2,
  },
  {
    id: 'falafel-bowl',
    name: 'Crispy Falafel Bowl',
    description: 'Golden falafel, fresh vegetables, and herby tahini.',
    category: 'Mains',
    priceCents: 850,
    featuredOrder: 3,
  },
  {
    id: 'smash-burger',
    name: 'Campus Smash Burger',
    description: 'Smashed beef, melted cheese, pickles, and house sauce on a toasted bun.',
    category: 'Mains',
    priceCents: 1090,
    featuredOrder: 1,
  },
  {
    id: 'zaatar-fries',
    name: 'Za’atar Fries',
    description: 'Crispy fries tossed in za’atar and served with a creamy dip.',
    category: 'Sides',
    priceCents: 390,
  },
  {
    id: 'mint-lemonade',
    name: 'Mint Lemonade',
    description: 'Fresh lemon and mint served over ice.',
    category: 'Drinks',
    priceCents: 350,
  },
].map((item) => Object.freeze(item)));
