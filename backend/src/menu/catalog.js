export const MEAL_CATEGORIES = ['Mains', 'Sides', 'Drinks'];
export const MENU_CATEGORIES = [...MEAL_CATEGORIES, 'Desserts'];

// Staff can reuse a bundled photo even after the original dish has been removed.
export const MENU_PHOTOS = [
  { key: 'chicken-wrap', label: 'Harissa Chicken Wrap' },
  { key: 'falafel-bowl', label: 'Crispy Falafel Bowl' },
  { key: 'smash-burger', label: 'Campus Smash Burger' },
  { key: 'zaatar-fries', label: 'Za’atar Fries' },
  { key: 'mint-lemonade', label: 'Mint Lemonade' },
  { key: 'shish-tawook', label: 'Shish Tawook Plate' },
  { key: 'halloumi-sandwich', label: 'Grilled Halloumi Sandwich' },
  { key: 'pesto-pasta', label: 'Chicken Pesto Pasta' },
  { key: 'beef-shawarma', label: 'Beef Shawarma Wrap' },
  { key: 'fattoush', label: 'Fattoush' },
  { key: 'hummus-pita', label: 'Hummus & Pita' },
  { key: 'iced-latte', label: 'Iced Spanish Latte' },
  { key: 'berry-smoothie', label: 'Berry Smoothie' },
  { key: 'peach-tea', label: 'Peach Iced Tea' },
  { key: 'pistachio-knefeh', label: 'Pistachio Knefeh' },
  { key: 'chocolate-brownie', label: 'Double Chocolate Brownie' },
  { key: 'chocolate-cookie', label: 'Chocolate Chip Cookie' },
];

export const MENU_IMAGE_KEYS = MENU_PHOTOS.map(({ key }) => key);
