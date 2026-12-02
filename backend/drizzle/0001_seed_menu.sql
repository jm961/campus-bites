-- Custom SQL migration file, put your code below! --
INSERT INTO "menu_items" ("id", "name", "description", "category", "price_cents", "featured_order", "image_key") VALUES
  ('chicken-wrap', 'Harissa Chicken Wrap', 'Harissa chicken, crunchy greens, and lemon yogurt in a warm flatbread.', 'Mains', 950, 2, 'chicken-wrap'),
  ('falafel-bowl', 'Crispy Falafel Bowl', 'Golden falafel, fresh vegetables, and herby tahini.', 'Mains', 850, 3, 'falafel-bowl'),
  ('smash-burger', 'Campus Smash Burger', 'Smashed beef, melted cheese, pickles, and house sauce on a toasted bun.', 'Mains', 1090, 1, 'smash-burger'),
  ('zaatar-fries', 'Za’atar Fries', 'Crispy fries tossed in za’atar and served with a creamy dip.', 'Sides', 390, NULL, 'zaatar-fries'),
  ('mint-lemonade', 'Mint Lemonade', 'Fresh lemon and mint served over ice.', 'Drinks', 350, NULL, 'mint-lemonade');
