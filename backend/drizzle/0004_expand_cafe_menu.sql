-- Drizzle runs pending migrations in one transaction. PostgreSQL cannot insert
-- an enum value added by ALTER TYPE until commit, so replace both types together.
ALTER TYPE "public"."menu_category" RENAME TO "previous_menu_category";--> statement-breakpoint
ALTER TYPE "public"."menu_image_key" RENAME TO "previous_menu_image_key";--> statement-breakpoint
CREATE TYPE "public"."menu_category" AS ENUM ('Mains', 'Sides', 'Drinks', 'Desserts');--> statement-breakpoint
CREATE TYPE "public"."menu_image_key" AS ENUM (
  'chicken-wrap', 'falafel-bowl', 'smash-burger', 'zaatar-fries', 'mint-lemonade',
  'shish-tawook', 'halloumi-sandwich', 'pesto-pasta', 'beef-shawarma', 'fattoush', 'hummus-pita',
  'iced-latte', 'berry-smoothie', 'peach-tea', 'pistachio-knefeh', 'chocolate-brownie', 'chocolate-cookie'
);--> statement-breakpoint
ALTER TABLE "menu_items"
  ALTER COLUMN "category" TYPE "public"."menu_category" USING "category"::text::"public"."menu_category",
  ALTER COLUMN "image_key" TYPE "public"."menu_image_key" USING "image_key"::text::"public"."menu_image_key";--> statement-breakpoint
DROP TYPE "public"."previous_menu_category", "public"."previous_menu_image_key";--> statement-breakpoint

-- Only ingredient lists are supplied. Staff can review and publish nutrition facts later.
INSERT INTO menu_items (id, name, category, price_cents, description, image_key, nutrition, modifier_groups)
SELECT id, name, category::menu_category, price_cents, description, id::menu_image_key,
  jsonb_build_object(
    'ingredients', ingredients::jsonb,
    'serving', null, 'calories', null, 'proteinGrams', null,
    'allergens', '[]'::jsonb, 'dietaryTags', '[]'::jsonb
  ),
  coalesce(modifiers::jsonb, '[]'::jsonb)
FROM (VALUES
  ('shish-tawook', 'Shish Tawook Plate', 'Mains', 1190,
    'Grilled chicken skewers over vermicelli rice with a charred tomato, toum and pickles.',
    '["Chicken", "Vermicelli rice", "Grilled tomato", "Toum", "Pickles"]',
    '[{"id":"toum","label":"Garlic sauce","minSelections":0,"maxSelections":1,"options":[
      {"id":"extra-toum","label":"Extra toum","priceCents":50},
      {"id":"no-toum","label":"No toum","priceCents":0}
    ]}]'),
  ('halloumi-sandwich', 'Grilled Halloumi Sandwich', 'Mains', 790,
    'Grilled halloumi, tomato, mint and olive tapenade on toasted sesame ciabatta.',
    '["Sesame ciabatta", "Halloumi", "Tomato", "Mint", "Olive tapenade"]', null),
  ('pesto-pasta', 'Chicken Pesto Pasta', 'Mains', 1050,
    'Fusilli tossed with basil pesto, chicken and cherry tomatoes, finished with Parmesan.',
    '["Fusilli", "Chicken", "Basil pesto", "Cherry tomatoes", "Parmesan"]', null),
  ('beef-shawarma', 'Beef Shawarma Wrap', 'Mains', 990,
    'Shaved beef and tahini in warm pita with pickled turnips, tomato, parsley and onion.',
    '["Pita", "Beef", "Tahini", "Pickled turnips", "Tomato", "Parsley", "Onion"]',
    '[{"id":"onion","label":"Onion","minSelections":0,"maxSelections":1,"options":[
      {"id":"no-onion","label":"No onion","priceCents":0}
    ]}]'),
  ('fattoush', 'Fattoush', 'Sides', 450,
    'Crisp romaine, cucumber, tomatoes, radish and mint with toasted pita and a lemon-sumac dressing.',
    '["Romaine", "Cucumber", "Tomatoes", "Radish", "Mint", "Toasted pita", "Sumac", "Lemon dressing"]',
    '[{"id":"dressing","label":"Dressing","minSelections":0,"maxSelections":1,"options":[
      {"id":"on-the-side","label":"Dressing on the side","priceCents":0}
    ]}]'),
  ('hummus-pita', 'Hummus & Pita', 'Sides', 490,
    'Smooth hummus topped with olive oil, chickpeas, paprika and parsley, served with warm pita.',
    '["Hummus", "Olive oil", "Chickpeas", "Paprika", "Parsley", "Pita"]', null),
  ('iced-latte', 'Iced Spanish Latte', 'Drinks', 450,
    'Espresso poured over ice with cold milk and a swirl of sweetened condensed milk.',
    '["Espresso", "Milk", "Sweetened condensed milk", "Ice"]',
    '[{"id":"espresso","label":"Espresso","minSelections":0,"maxSelections":1,"options":[
      {"id":"extra-shot","label":"Extra espresso shot","priceCents":75}
    ]}]'),
  ('berry-smoothie', 'Berry Smoothie', 'Drinks', 490,
    'Strawberries and blueberries blended with tangy yogurt.',
    '["Strawberries", "Blueberries", "Yogurt"]', null),
  ('peach-tea', 'Peach Iced Tea', 'Drinks', 350,
    'Chilled peach tea over ice with fresh mint.',
    '["Tea", "Peach", "Ice", "Mint"]', null),
  ('pistachio-knefeh', 'Pistachio Knefeh', 'Desserts', 550,
    'Warm Lebanese cheese knefeh with a golden semolina crust, syrup and crushed pistachios.',
    '["Cheese", "Semolina", "Syrup", "Pistachios"]', null),
  ('chocolate-brownie', 'Double Chocolate Brownie', 'Desserts', 390,
    'A fudgy dark chocolate brownie studded with chunks of chocolate.',
    '["Dark chocolate brownie", "Chocolate chunks"]', null),
  ('chocolate-cookie', 'Chocolate Chip Cookie', 'Desserts', 250,
    'A bakery-style cookie with crisp edges, a soft center and plenty of chocolate chips.',
    '["Cookie dough", "Chocolate chips"]', null)
) AS dishes(id, name, category, price_cents, description, ingredients, modifiers)
ON CONFLICT (id) DO NOTHING;
