-- P1 Migration: Add serves & dietary tags to menu_items
-- Run this in Supabase SQL Editor

-- Serving size range (e.g., serves 2-4, serves 10-15)
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS serves_min integer;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS serves_max integer;

-- Dietary tags as a text array (e.g., ['GF', 'V', 'DF'])
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS dietary_tags text[] DEFAULT '{}';

-- Seed serving sizes for existing Heavenly Kitchen items
UPDATE menu_items SET serves_min = 8, serves_max = 10 WHERE name = 'Classic Charcuterie Board';
UPDATE menu_items SET serves_min = 25, serves_max = 50 WHERE name = 'Grand Grazing Table';
UPDATE menu_items SET serves_min = 15, serves_max = 30 WHERE name = 'Bougie Graze Platter';
UPDATE menu_items SET serves_min = 2, serves_max = 4 WHERE name = 'Petite Grazing Board';
UPDATE menu_items SET serves_min = 10, serves_max = 15 WHERE name = 'Crudité & Hummus Platter';
UPDATE menu_items SET serves_min = 10, serves_max = 15 WHERE name = 'Fruit Paradise Platter';
UPDATE menu_items SET serves_min = 1, serves_max = 2 WHERE name = 'Individual Graze Box';
UPDATE menu_items SET serves_min = 1, serves_max = 1 WHERE name = 'Charcuterie Cup';
UPDATE menu_items SET serves_min = 8, serves_max = 12 WHERE name = 'Caprese Skewers';
UPDATE menu_items SET serves_min = 1, serves_max = 1 WHERE name = 'Beef Tenderloin Bites';
UPDATE menu_items SET serves_min = 8, serves_max = 12 WHERE name = 'Stuffed Mini Peppers';
UPDATE menu_items SET serves_min = 10, serves_max = 15 WHERE name = 'Dessert Grazing Board';
UPDATE menu_items SET serves_min = 8, serves_max = 12 WHERE name = 'Mini Cupcake Platter';
UPDATE menu_items SET serves_min = 4, serves_max = 6 WHERE name = 'Cookie & Brownie Box';
UPDATE menu_items SET serves_min = 20, serves_max = 40 WHERE name = 'Mimosa Bar Package';
UPDATE menu_items SET serves_min = 20, serves_max = 40 WHERE name = 'Infused Water Station';
UPDATE menu_items SET serves_min = 15, serves_max = 25 WHERE name = 'Fresh Lemonade Dispenser';

-- Seed dietary tags for existing items
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Classic Charcuterie Board';
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Grand Grazing Table';
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Bougie Graze Platter';
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Petite Grazing Board';
UPDATE menu_items SET dietary_tags = '{GF,V,DF}' WHERE name = 'Crudité & Hummus Platter';
UPDATE menu_items SET dietary_tags = '{GF,V,DF}' WHERE name = 'Fruit Paradise Platter';
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Individual Graze Box';
UPDATE menu_items SET dietary_tags = '{GF}' WHERE name = 'Charcuterie Cup';
UPDATE menu_items SET dietary_tags = '{GF,V}' WHERE name = 'Caprese Skewers';
UPDATE menu_items SET dietary_tags = '{GF,DF}' WHERE name = 'Beef Tenderloin Bites';
UPDATE menu_items SET dietary_tags = '{GF,V}' WHERE name = 'Stuffed Mini Peppers';
UPDATE menu_items SET dietary_tags = '{}' WHERE name = 'Dessert Grazing Board';
UPDATE menu_items SET dietary_tags = '{}' WHERE name = 'Mini Cupcake Platter';
UPDATE menu_items SET dietary_tags = '{}' WHERE name = 'Cookie & Brownie Box';
UPDATE menu_items SET dietary_tags = '{GF,V,DF}' WHERE name = 'Mimosa Bar Package';
UPDATE menu_items SET dietary_tags = '{GF,V,DF}' WHERE name = 'Infused Water Station';
UPDATE menu_items SET dietary_tags = '{GF,V,DF}' WHERE name = 'Fresh Lemonade Dispenser';
