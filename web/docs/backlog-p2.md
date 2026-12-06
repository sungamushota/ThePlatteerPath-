# P2 Backlog — Storefront Improvements

From competitor analysis (May 2026) of The Panini Bar, Cheese Kartel, Guilty Grazing, and The Grazing Cart Co Perth.

## Items

### 1. Menu category grouping with sticky section headers
- Group items by category (Platters / Sides / Desserts / Drinks / Add-ons)
- Add sticky section headers that pin as you scroll
- Requires: `category` column on `menu_items` table (already seeded in data)
- Files: `storefront-client.tsx`

### 2. Show delivery fee upfront in hero area
- Display "Free delivery" or "Delivery from $X" in the hero banner
- Reduces surprise at checkout step
- Files: `storefront-client.tsx` hero section

### 3. "Tag us on Instagram" on confirmation page
- Add Instagram handle and "Share your graze!" CTA on order confirmation
- Drives organic social media engagement
- Requires: `instagram_handle` column on `operators` table
- Files: `order/[slug]/confirmation/[orderId]/page.tsx`

### 4. Reassurance copy under Pay button
- Add "100% secure payment • Full refund if cancelled 48hrs before event"
- Builds trust at the conversion moment
- Files: `storefront-client.tsx` review step

### 5. Full-bleed hero image
- Allow operators to upload a hero/banner image for their storefront
- Show as full-width background behind the hero text
- Requires: `hero_image_url` column on `operators` table
- Files: `storefront-client.tsx`, `settings/page.tsx`
