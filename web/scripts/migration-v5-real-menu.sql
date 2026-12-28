-- V5 Migration: Replace the placeholder menu with Heavenly Kitchen's real menu
-- Applied 2026-12-28 to project qcnzmklnascmhivsjyqz (AI_DEV).
--
-- Source: the five "Heavenly Kitchen" menu pages supplied by the operator
-- (Made to Order, Celebration Table, Finger Foods, Meal Preparation,
-- Event Packages).
--
-- The 19 rows that were here before were seeded placeholder data for a
-- grazing/charcuterie business that Heavenly Kitchen is not. They are
-- DEACTIVATED rather than deleted: 17 orders and 26 order_items reference
-- them, and dropping the rows would break that history.
--
-- Deliberate omissions:
--   * serves_min / serves_max are left NULL. The source menu states no
--     serving sizes and guessing them would be inventing business data.
--   * dietary_tags are set only where the menu says so in words. Inferring
--     GF/DF is an allergen claim and is not safe to guess.
--
-- Known limits of the current schema, handled in copy rather than code:
--   * Per-person packages are priced per head but the storefront never
--     renders `unit`, so "(per person)" is in the item NAME.
--   * Packages require choices ("3 meats, 3 carbs") with no selection UI,
--     so the description instructs the customer to list picks in notes.
--   * Meal prep is Sunday-pickup-only; there are no per-item fulfilment
--     rules, so the constraint is stated in the description.

begin;

-- 1. Retire the placeholder grazing menu (keeps order history intact)
update public.menu_items
set active = false, available = false, updated_at = now()
where operator_id = (select id from public.operators where slug = 'heavenly-kitchen');

-- 2. Insert the real menu
insert into public.menu_items
  (operator_id, name, category, default_price, unit, active, available,
   description, dietary_tags, sort_order)
select o.id, v.name, v.category, v.price, v.unit, true, true,
       v.description, v.tags::text[], v.sort_order
from public.operators o
cross join (values
  -- ---------------------------------------------------------------- Mains
  ('Jollof Rice',            'Mains', 65.00, 'tray', 'Classic West African jollof rice.', '{}', 10),
  ('Fried Rice',             'Mains', 65.00, 'tray', 'Seasoned fried rice with mixed vegetables.', '{}', 20),
  ('Oxtail Stew',            'Mains', 88.95, 'tray', 'Slow-cooked oxtail in a rich gravy.', '{}', 30),
  ('Lamb Stew',              'Mains', 85.00, 'tray', 'Slow-cooked lamb stew.', '{}', 40),
  ('Beef Stew',              'Mains', 85.00, 'tray', 'Slow-cooked beef stew.', '{}', 50),
  ('Chicken Curry',          'Mains', 80.00, 'tray', 'Mild chicken curry.', '{}', 60),
  ('Stir-Fry Noodles',       'Mains', 55.00, 'tray', 'Stir-fried noodles with vegetables.', '{}', 70),
  ('Potato Bake',            'Mains', 55.00, 'tray', 'Creamy baked potato.', '{}', 80),

  -- --------------------------------------------------------- Finger Foods
  ('Fried Chicken Wings',    'Finger Foods', 75.00, 'tray', 'Crispy fried chicken wings.', '{}', 110),
  ('Sweet Chili Wings',      'Finger Foods', 75.00, 'tray', 'Chicken wings in sweet chili glaze.', '{}', 120),
  ('BBQ Wings',              'Finger Foods', 75.00, 'tray', 'Chicken wings in barbecue glaze.', '{}', 130),
  ('Beef Kebabs',            'Finger Foods', 80.00, 'tray', 'Skewered marinated beef.', '{}', 140),
  ('Chicken Kebabs',         'Finger Foods', 80.00, 'tray', 'Skewered marinated chicken.', '{}', 150),
  ('Vegetarian Skewers',     'Finger Foods', 80.00, 'tray', 'Skewered seasonal vegetables. Vegan friendly.', '{V}', 160),
  ('Beef Samosas',           'Finger Foods', 60.00, 'tray', 'Pastry parcels with spiced beef.', '{}', 170),
  ('Vegetarian Samosas',     'Finger Foods', 60.00, 'tray', 'Pastry parcels with spiced vegetables.', '{V}', 180),
  ('Spring Rolls',           'Finger Foods', 60.00, 'tray', 'Crisp spring rolls.', '{}', 190),
  ('Sausage Rolls',          'Finger Foods', 60.00, 'tray', 'Flaky pastry sausage rolls.', '{}', 200),
  ('Sandwiches',             'Finger Foods', 55.00, 'tray', 'Choose your filling — tell us what you would like in the order notes.', '{}', 210),
  ('Wraps',                  'Finger Foods', 55.00, 'tray', 'Choose your filling — tell us what you would like in the order notes.', '{}', 220),
  ('Bruschetta',             'Finger Foods', 55.00, 'tray', 'Toasted bread with fresh tomato topping.', '{}', 230),
  ('Mini Antipasto Boards',  'Finger Foods', 110.00, 'each', 'Individual antipasto boards.', '{}', 240),

  -- --------------------------------------------------------------- Salads
  ('Potato Salad',           'Salads', 50.00, 'bowl', 'Creamy potato salad.', '{}', 310),
  ('Coleslaw Salad',         'Salads', 50.00, 'bowl', 'Fresh cabbage coleslaw.', '{}', 320),
  ('Garden Salad',           'Salads', 50.00, 'bowl', 'Mixed leaf garden salad.', '{}', 330),
  ('Pasta Salad',            'Salads', 50.00, 'bowl', 'Pasta salad with dressing.', '{}', 340),
  ('Greek Salad',            'Salads', 50.00, 'bowl', 'Tomato, cucumber, olives and feta.', '{}', 350),
  ('Pumpkin & Feta Salad',   'Salads', 50.00, 'bowl', 'Roast pumpkin with feta.', '{}', 360),
  ('Fattoush Salad',         'Salads', 50.00, 'bowl', 'Levantine salad with crisp bread.', '{}', 370),

  -- ------------------------------------------------------------- Desserts
  ('Berry Cheesecake',       'Desserts', 56.00, 'dozen', 'Twelve individual berry cheesecakes.', '{}', 410),
  ('Black Forest Cake Trifles', 'Desserts', 56.00, 'dozen', 'Twelve black forest trifles.', '{}', 420),
  ('Tiramisu Cups',          'Desserts', 56.00, 'dozen', 'Twelve individual tiramisu cups.', '{}', 430),
  ('Fruit Platter',          'Desserts', 75.00, 'platter', 'Seasonal fresh fruit platter.', '{}', 440),
  ('Puff Puff / Mikate / Mandazi / Beignet', 'Desserts', 35.00, 'tray', 'African fried dough, lightly sweetened.', '{}', 450),

  -- ------------------------------------------------------ Meal Preparation
  ('Meal Prep — 5 Lunches',  'Meal Preparation', 85.00, 'bundle',
   'Five prepared lunches. Choose from baked salmon with mashed potato and steamed broccoli; beef and noodle stir-fry; chicken curry with fried rice and steamed vegetables; chickpea and potato curry with rice; vegetable noodle stir-fry. List your choices in the order notes. Pick-up only, Sundays from 5pm.', '{}', 510),
  ('Meal Prep — 5 Lunches + 5 Dinners', 'Meal Preparation', 125.00, 'bundle',
   'Five lunches plus five dinners. Dinner options: chicken curry with fried rice and steamed vegetables; honey soy glazed chicken with roast vegetables; beef lasagna; noodle stir-fry with garlic prawns. List your choices in the order notes. Pick-up only, Sundays from 5pm.', '{}', 520),

  -- ------------------------------------------------------------- Packages
  ('Celebration Table (per person)', 'Packages', 37.00, 'per person',
   'Priced per person — set the quantity to your guest count. Includes a selection of 5 finger foods or canapés plus 2 salads. Tell us your choices in the order notes. Additions or customisation incur extra cost.', '{}', 610),
  ('Event Package One (per person)', 'Packages', 35.00, 'per person',
   'Priced per person — set the quantity to your guest count. Includes 2 meats, 2 carbs and 2 salads. Tell us your choices in the order notes.', '{}', 620),
  ('Event Package Two (per person)', 'Packages', 47.00, 'per person',
   'Priced per person — set the quantity to your guest count. Includes 3 meats, 3 carbs, 3 salads and 2 desserts. Tell us your choices in the order notes.', '{}', 630),
  ('Event Package Three (per person)', 'Packages', 58.00, 'per person',
   'Priced per person — set the quantity to your guest count. Includes 4 meats, 4 carbs, 4 salads and 3 desserts. Tell us your choices in the order notes.', '{}', 640)
) as v(name, category, price, unit, description, tags, sort_order)
where o.slug = 'heavenly-kitchen';

commit;
