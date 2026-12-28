-- V6 Migration: attach photos to the real menu
-- Applied 2026-12-28 to project qcnzmklnascmhivsjyqz (AI_DEV).
--
-- NOTE: these are Unsplash stock photographs, NOT Heavenly Kitchen's own
-- food. They were sourced and visually checked per item so the picture at
-- least matches the dish, but a customer ordering from a stock photo is not
-- seeing what they will receive. Replace with the operator's own photography
-- when it is available; photo_path stays NULL because nothing is in storage.

update public.menu_items m
set photo_url = v.url, updated_at = now()
from (values
  ('Jollof Rice', 'https://images.unsplash.com/photo-1665332195309-9d75071138f0?w=800&q=80'),
  ('Fried Rice', 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80'),
  ('Oxtail Stew', 'https://images.unsplash.com/photo-1608500219063-e5164085cd6f?w=800&q=80'),
  ('Lamb Stew', 'https://images.unsplash.com/photo-1608500218987-0f2b3be34b47?w=800&q=80'),
  ('Beef Stew', 'https://images.unsplash.com/photo-1664741662725-bd131742b7b7?w=800&q=80'),
  ('Chicken Curry', 'https://images.unsplash.com/photo-1764304733301-3a9f335f0c67?w=800&q=80'),
  ('Stir-Fry Noodles', 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&q=80'),
  ('Potato Bake', 'https://images.unsplash.com/photo-1645453014403-4ad5170a386c?w=800&q=80'),
  ('Fried Chicken Wings', 'https://images.unsplash.com/photo-1608039755401-742074f0548d?w=800&q=80'),
  ('Sweet Chili Wings', 'https://images.unsplash.com/photo-1780037384670-63862da64775?w=800&q=80'),
  ('BBQ Wings', 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=800&q=80'),
  ('Beef Kebabs', 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&q=80'),
  ('Chicken Kebabs', 'https://images.unsplash.com/photo-1779474989201-fe2d22ff3f79?w=800&q=80'),
  ('Vegetarian Skewers', 'https://images.unsplash.com/photo-1767114915957-2d2e61d59e7f?w=800&q=80'),
  ('Beef Samosas', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&q=80'),
  ('Vegetarian Samosas', 'https://images.unsplash.com/photo-1772729996007-40bad08b3c40?w=800&q=80'),
  ('Spring Rolls', 'https://images.unsplash.com/photo-1768701544400-dfa8ca509d10?w=800&q=80'),
  ('Sausage Rolls', 'https://images.unsplash.com/photo-1743437556923-637a2fbdb6b2?w=800&q=80'),
  ('Sandwiches', 'https://images.unsplash.com/photo-1524062008239-962eb6d3383d?w=800&q=80'),
  ('Wraps', 'https://images.unsplash.com/photo-1646530208887-8a791bff4701?w=800&q=80'),
  ('Bruschetta', 'https://images.unsplash.com/photo-1786918517795-c3abeee741c2?w=800&q=80'),
  ('Mini Antipasto Boards', 'https://images.unsplash.com/photo-1616631124348-c63521eb484c?w=800&q=80'),
  ('Potato Salad', 'https://images.unsplash.com/photo-1757715375767-35ddb5ca9118?w=800&q=80'),
  ('Coleslaw Salad', 'https://images.unsplash.com/photo-1654458804670-2f4f26ab3154?w=800&q=80'),
  ('Garden Salad', 'https://images.unsplash.com/photo-1623489254660-db5b367881d9?w=800&q=80'),
  ('Pasta Salad', 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80'),
  ('Greek Salad', 'https://images.unsplash.com/photo-1769481614068-47cfb4d1f125?w=800&q=80'),
  ('Pumpkin & Feta Salad', 'https://images.unsplash.com/photo-1757449723357-4fa03553b8a0?w=800&q=80'),
  ('Fattoush Salad', 'https://images.unsplash.com/photo-1606757819934-d61a9f7279d5?w=800&q=80'),
  ('Berry Cheesecake', 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800&q=80'),
  ('Black Forest Cake Trifles', 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&q=80'),
  ('Tiramisu Cups', 'https://images.unsplash.com/photo-1766232333746-b0a2697d6d0d?w=800&q=80'),
  ('Fruit Platter', 'https://images.unsplash.com/photo-1785025785021-e54329850346?w=800&q=80'),
  ('Puff Puff / Mikate / Mandazi / Beignet', 'https://images.unsplash.com/photo-1756652242630-5a90c89a99cd?w=800&q=80'),
  ('Meal Prep — 5 Lunches', 'https://images.unsplash.com/photo-1543352632-5a4b24e4d2a6?w=800&q=80'),
  ('Meal Prep — 5 Lunches + 5 Dinners', 'https://images.unsplash.com/photo-1569420077790-afb136b3bb8c?w=800&q=80'),
  ('Celebration Table (per person)', 'https://images.unsplash.com/photo-1576842546422-60562b9242ae?w=800&q=80'),
  ('Event Package One (per person)', 'https://images.unsplash.com/photo-1564638305579-5e395c9b62c7?w=800&q=80'),
  ('Event Package Two (per person)', 'https://images.unsplash.com/photo-1616668856493-9df876327739?w=800&q=80'),
  ('Event Package Three (per person)', 'https://images.unsplash.com/photo-1562571708-527276a391ac?w=800&q=80')
) as v(name, url)
where m.name = v.name
  and m.active
  and m.operator_id = (select id from public.operators where slug = 'heavenly-kitchen');
