# v2 MVP Plan — Menu & Ordering System
## ThePlatterPath for Heavenly Kitchen

**Date:** 2026-05-01
**Phase:** 6 of 6 — MVP STRATEGY
**Build estimate:** 12 working days
**Operator:** Heavenly Kitchen (@heav.enly_kitchen), mobile grazing cart, 15-20 orders/week via Instagram DMs

---

## 1. The Answer (State It First)

She stops taking orders in DMs the first Saturday morning she wakes up to three paid orders she did not have to manage.

Not when she adds the link. Not when the first order comes through. The moment she sees three notification emails in her inbox — each one with the customer's name, what they ordered, when they need it, and "PAID" — and realizes she was asleep when all three came in, that is when the DMs are over.

Everything in this document is in service of making that happen on her first Saturday after go-live.

**The exact event that triggers the switch:**

She posts a reel on a Friday night. She puts `theplatterpath.com/order/heavenly-kitchen` in her bio link. She goes to sleep. She wakes up Saturday to emails from ThePlatterPath with subject lines like "New order HK-0003 from Destiny Williams." She screenshots the inbox and posts it to Instagram Stories. That post acquires the next five operators.

**What has to be true for that morning to happen:**

1. The storefront is live at `/order/heavenly-kitchen` with photos and prices.
2. She has added at least one item (the Large Grazing Platter) with a photo before she posts the reel.
3. The checkout works end-to-end on an iPhone without her doing anything.
4. Stripe is connected, so payment is collected automatically.
5. The notification email reaches her inbox (not spam) and contains enough information to fulfill the order without a follow-up DM.

---

## 2. What Ships

This is the exhaustive list. Everything below ships. Nothing else ships. If a feature is not listed here by name, it does not exist in this build.

### 2.1 Database Migration (Day 1)

Four SQL changes applied to the existing Supabase project:

**New columns on `operators` table:**
- `ordering_enabled` — boolean, default false
- `delivery_enabled` — boolean, default false
- `delivery_fee` — numeric(10,2), default 0.00
- `pickup_enabled` — boolean, default true
- `minimum_lead_time_hours` — integer, default 24
- `order_notes_placeholder` — text, default 'Any allergies or special requests?'

**New columns on `menu_items` table:**
- `description` — text, nullable
- `photo_url` — text, nullable (public CDN URL for display)
- `photo_path` — text, nullable (storage path for deletion)
- `sort_order` — integer, default 0
- `available` — boolean, default true

**New table: `orders`**
```
id, operator_id, client_id, order_number (UNIQUE per operator),
status (enum: pending_payment / confirmed / fulfilled / cancelled),
fulfillment_method (enum: pickup / delivery),
fulfillment_date (date),
delivery_address (text, nullable),
customer_name, customer_email, customer_phone,
subtotal, delivery_fee, total,
stripe_checkout_session_id, stripe_payment_intent_id,
notes, cancelled_at, cancelled_reason,
created_at, updated_at
```

**New table: `order_items`**
```
id, order_id, menu_item_id,
name (snapshot from menu_items at order time),
unit_price (snapshot), quantity, line_total
```

**New enum: `order_status`** — values: `pending_payment`, `confirmed`, `fulfilled`, `cancelled`

**New enum: `fulfillment_method`** — values: `pickup`, `delivery`

**New Supabase Storage bucket: `menu-photos`**
- Public bucket
- Max file size: 2MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
- RLS: authenticated users can insert/update/delete within `menu-photos/{their-operator-id}/`
- Public read for all

**New Postgres function: `generate_order_number`**
- Takes `p_operator_id` and `p_prefix`
- Uses `FOR UPDATE` lock to prevent race conditions
- Returns `{PREFIX}-{NNNN}` (e.g., `HK-0001`)
- UNIQUE constraint on `(operator_id, order_number)` as safety net

**New RLS policies:**
- `orders` — operators can SELECT/UPDATE only their own rows
- `order_items` — operators can SELECT only order_items for their own orders
- No anon INSERT on `order_items` — inserts happen via service role in the API route

---

### 2.2 Public Storefront: `/order/[slug]`

The page a customer sees after tapping Heavenly Kitchen's Instagram bio link.

**What loads on the page:**
- Operator business name at the top (no logo required; logo appears if one has been uploaded)
- Every menu item with `active = true` and `available = true`, ordered by `sort_order`
- Each menu item shows: photo (or a neutral placeholder SVG if no photo), name, description (if set), price
- "Add to Cart" button on each item
- If `delivery_enabled = true` on the operator: a delivery option exists in checkout
- A fixed cart indicator (item count + subtotal) that is always visible once at least one item is in the cart
- At the bottom of the page, below all menu items: a single line of secondary text — "Need something custom? Request a catering quote." — that links to `/book/[slug]`. This is the only reference to the inquiry flow on this page.

**What does not appear on this page:**
- Login or account creation prompts
- Any reference to ThePlatterPath branding (this is the operator's page)
- Price listed as "starting at" or "contact for pricing" — every item has a visible numeric price
- Out-of-stock items (items with `available = false` are hidden, not shown as unavailable)

**Cart behavior:**
- Cart lives in `localStorage` under the key `cart-{slug}`
- Adding an item: item appears in cart with quantity = 1. Tapping again increments quantity.
- Cart contains: `{slug}`, `createdAt` timestamp, array of `{menuItemId, name, price, quantity}`
- On page load: if the cart timestamp is older than 24 hours, clear the cart
- Cart is visible as a slide-out or bottom sheet — one tap opens it, showing all items, quantities, line totals, subtotal, and a "Checkout" button

**URL structure:** `/order/[slug]` — example: `/order/heavenly-kitchen`

---

### 2.3 Checkout Flow (3 screens)

**Screen 1 — Your Information:**
- First name (required)
- Last name (required)
- Phone number (required)
- Email address (required)
- "Continue to Fulfillment" button

**Screen 2 — Fulfillment:**
- Pickup or Delivery radio/toggle (if only pickup is enabled on the operator, this screen shows pickup details only)
- Fulfillment date: a date picker. The earliest selectable date is `today + minimum_lead_time_hours` (rounded up to the next day). No times. Heavenly Kitchen coordinates pickup/delivery time directly with the customer via phone after the order is placed.
- If Delivery is selected: delivery address text field (required)
- Order notes field (optional, labeled with operator's `order_notes_placeholder` text, e.g., "Any allergies or special requests?")
- Delivery fee shown if applicable (added to total)
- "Continue to Payment" button

**Screen 3 — Order Review:**
- All items with quantities and line totals
- Subtotal
- Delivery fee (if applicable)
- Total
- If any prices have changed since the customer added items to the cart (stale cart): a warning message lists the affected items and shows old vs. new price. Customer must acknowledge before proceeding.
- If any items are now unavailable (operator toggled `available = false` between cart creation and checkout): those items are removed from the order and a message explains which ones were removed. If all items are unavailable, the checkout cannot proceed.
- "Pay ${total}" button — this calls `POST /api/orders` to create the order record, then calls `POST /api/orders/checkout` to create a Stripe Checkout session, then redirects the customer to Stripe

**Stripe Checkout:**
- Stripe-hosted page (not embedded). Operator's business name is visible on the Stripe Checkout page because it is set on their Stripe Express account.
- Line items: each menu item as a separate line item. Delivery fee as a line item if applicable. No tax line item.
- `customer_email` set on the session so Stripe sends its own receipt email.
- `success_url`: `/order/[slug]/confirmation/[orderId]`
- `cancel_url`: `/order/[slug]?cancelled=true` — returns to the storefront with a "Your order was not completed" notice and the cart still intact

**No account creation, no login, no password, no phone verification.** The customer provides their name, phone, and email once.

---

### 2.4 Order Confirmation Page: `/order/[slug]/confirmation/[orderId]`

Shown after Stripe Checkout succeeds (success_url).

**Contents:**
- "Order confirmed" heading
- Order number (e.g., HK-0003)
- Summary: items ordered, total paid, fulfillment method, fulfillment date
- "A confirmation has been sent to {customer_email}"
- Operator's phone number or contact info (so the customer can reach Heavenly Kitchen if needed)

This page is accessible without authentication. The `orderId` in the URL is a UUID — not guessable in practice. The page does not show payment details beyond the total.

---

### 2.5 API Routes

**`POST /api/orders`**

Called from the checkout flow's "Pay" button.

Accepts: `{cart, customer {name, email, phone}, fulfillment {method, date, address}, notes, operatorSlug}`

Does:
1. Fetches operator record by slug. Validates `ordering_enabled = true` and `stripe_account_id` is present and `charges_enabled`.
2. Fetches all menu items for the operator in a single query.
3. Validates each cart item: item exists, `active = true`, `available = true`.
4. Computes prices from the database (not from the cart). Builds `warnings` array for any price differences.
5. If all items are unavailable: returns 422.
6. Deduplicates client: looks up existing client by email, then by phone. Creates new client if no match.
7. Generates order number via `generate_order_number()` RPC. If the Postgres function returns a duplicate (race condition on very first order for a new operator), catches the unique constraint violation and retries once.
8. Creates `orders` record with status `pending_payment`.
9. Creates `order_items` records using service role client.
10. Returns: `{orderId, orderNumber, subtotal, deliveryFee, total, items, warnings}`

**`POST /api/orders/checkout`**

Called immediately after `POST /api/orders` succeeds.

Accepts: `{orderId}`

Does:
1. Fetches order record. Validates status is `pending_payment`.
2. Fetches operator's `stripe_account_id`.
3. Builds `line_items` array from order_items (no spread, no tax line item).
4. Adds delivery fee line item if `delivery_fee > 0`.
5. Creates Stripe Checkout session with `transfer_data.destination` = operator's Stripe account, `application_fee_amount = 0`, `customer_email` = order's customer email.
6. Returns: `{checkoutUrl}`

The checkout form client-side redirects to `checkoutUrl`.

**`POST /api/webhooks/stripe`** (existing route, extended)

Adds two new event handlers:

`checkout.session.completed` (new branch for orders, separate from existing quote deposit branch):
- Checks `metadata.type === 'order'`
- Updates `orders.status` to `confirmed`
- Records payment in `payments` table
- Updates `clients.event_count` and `clients.total_revenue`
- Sends customer confirmation email
- Sends operator notification email
- Both emails use Resend. If `RESEND_API_KEY` is not set, skip gracefully (existing pattern).

`checkout.session.expired` (new):
- Checks `metadata.type === 'order'`
- Updates `orders.status` to `cancelled`, sets `cancelled_at`, sets `cancelled_reason = 'Payment session expired'`
- Only updates if status is still `pending_payment` (prevents race with completed webhook)

---

### 2.6 Operator Dashboard: Menu Management

**Page: `/menu`**

Lists all of the operator's menu items (all items with `active = true` or `active = false` — includes soft-deleted items from the quote builder). Available items are shown differently from unavailable items.

Each item in the list shows:
- Photo thumbnail (or placeholder if no photo)
- Name
- Price
- Available toggle (on/off — controls whether the item appears on the storefront right now)
- "Edit" button
- "Add photo" badge on items that have no photo

At the top: a setup progress indicator showing "X of Y items have photos." This is the primary prompt to complete setup.

"Add Item" button navigates to `/menu/new`.

**Page: `/menu/new`**

Form fields:
- Name (required)
- Description (optional, multi-line, max 300 characters)
- Price (required, number field, dollar amount)
- Photo (optional, file input — triggers the upload flow described below)
- Available (toggle, default on)
- Sort order is set automatically (new items go to the end of the list, drag-to-reorder is post-launch — manual sort_order editing is available on the edit page as a number field fallback)

On save: inserts into `menu_items` with the operator's ID.

**Page: `/menu/[id]/edit`**

Same fields as `/menu/new`, pre-filled with existing values. Plus a delete button that sets `active = false` (soft delete, does not break existing order records that reference the item).

**Photo upload component (used in both new and edit forms):**

1. Operator taps the photo field. File picker opens. iOS and Android both surface the camera roll and camera.
2. On file select: checks if `OffscreenCanvas` is available.
   - If yes: resizes to max 1500px on the longest side, converts to JPEG at quality 0.8, producing a file under ~400KB.
   - If no and file is under 2MB: uploads original.
   - If no and file is over 2MB: shows error — "This photo is too large. Try a smaller photo, or open this page in Chrome and try again."
3. Uploads directly from browser to Supabase Storage using the authenticated Supabase JS client. Path: `menu-photos/{operator_id}/{item_id}.jpg`
4. On success: calls `getPublicUrl()` and updates the form preview and saves `photo_url` and `photo_path` to the menu item.
5. Shows a crop preview of how the photo will appear on the storefront (square crop at the center, roughly 400x400px equivalent). No manual crop tool — the preview is informational.
6. No server-side image upload API route. The `POST /api/menu/upload-image` route from the original architecture was eliminated in Phase 4.

---

### 2.7 Operator Dashboard: Orders

**Page: `/orders`**

Default view shows orders with status `confirmed` and `fulfilled`. Does not show `pending_payment` or `cancelled` by default (avoids cluttering the view with abandoned checkouts).

A filter control allows: "Active" (confirmed), "Fulfilled", "All".

**Desktop layout (640px+):** Table with columns: Order #, Customer, Items (truncated), Total, Fulfillment Date, Fulfillment Method, Status.

**Mobile layout (< 640px):** One card per order. Each card shows:
- Line 1: Order number + status badge
- Line 2: Customer name
- Line 3: Total + fulfillment date

Tapping any order navigates to `/orders/[id]`.

**Page: `/orders/[id]`**

Shows the full order detail:
- Order number and status
- Customer: name, phone, email
- Fulfillment: method (Pickup/Delivery), date, delivery address if applicable
- Items: each item with quantity, unit price, line total
- Subtotal, delivery fee, total
- Customer notes
- Payment reference (Stripe Payment Intent ID, shown as reference only)
- "Mark as Fulfilled" button — changes status from `confirmed` to `fulfilled`. This is the only status action available. No confirmation dialog (one tap). No notification sent to customer (she contacts the customer herself — this is her existing workflow).
- If status is `cancelled`: shows cancellation reason and timestamp.

---

### 2.8 Operator Dashboard: Settings (Ordering Section)

A new section on the existing `/settings` page, below the existing settings blocks.

**Section: Ordering**

- "Enable ordering" toggle — off by default
  - If `stripe_account_id` is not set or `charges_enabled = false`: toggle is disabled with text "Connect your Stripe account first to enable ordering."
  - If Stripe is connected: toggle works. When enabled, the storefront at `/order/[slug]` becomes live and shows the menu.
- Pickup: always enabled, not configurable in MVP (Heavenly Kitchen does pickup)
- Delivery: toggle (default off). When enabled: delivery fee field appears (dollar amount, default $0).
- Lead time: dropdown or number field — "How many hours in advance must customers order?" Options: 24 hours (default), 48 hours, 72 hours, 1 week. This controls which dates are selectable in the checkout date picker.
- Custom order notes prompt: text field, default "Any allergies or special requests?" — whatever text is here appears as the label on the notes field in checkout.

**Storefront link:** When ordering is enabled, a prominent display shows the operator's storefront URL (`theplatterpath.com/order/[slug]`) with a "Copy link" button and a "Preview storefront" link.

---

### 2.9 Confirmation Emails

Both emails are sent from `orders@theplatterpath.com` via Resend. Plain text, no HTML. If `RESEND_API_KEY` is missing, the send is skipped silently (existing pattern for this codebase).

**Customer confirmation email:**

```
Subject: Order #HK-0003 confirmed - Heavenly Kitchen

Hi Destiny,

Your order has been confirmed!

ORDER #HK-0003
Placed: Saturday, May 2, 2026
Fulfillment: Pickup on Monday, May 4, 2026

ITEMS:
1x Large Grazing Platter -- $145.00

Subtotal: $145.00
Total: $145.00

View your order: https://theplatterpath.com/order/heavenly-kitchen/confirmation/{orderId}

Questions? Contact Heavenly Kitchen:
Instagram: @heav.enly_kitchen

Thank you for your order!
```

**Operator notification email:**

```
Subject: New order #HK-0003 from Destiny Williams

New order!

ORDER #HK-0003
Customer: Destiny Williams
Phone: 832-555-0147
Email: destiny@example.com

ITEMS:
1x Large Grazing Platter -- $145.00

Total: $145.00
Fulfillment: Pickup on Monday, May 4, 2026

View order: https://theplatterpath.com/orders/{orderId}
```

The operator's phone is pulled from the operator record if set. If not set, their Instagram handle is used as contact info.

---

### 2.10 Development Seed Script

Location: `scripts/seed-menu.ts`

Inserts 6 test menu items for a development operator. Placeholder photo URLs point to a public food photo CDN (Unsplash or similar). This script enables storefront development without requiring the operator dashboard to be complete first.

Items seeded: Large Grazing Platter ($145), Mini Grazing Box ($65), Sandwich Platter ($85), Jollof Rice Tray ($60), Chicken Suya Skewers ($75), Dessert Box ($45).

This script is not deployed. It lives in `scripts/` and is run manually during development.

---

## 3. What Does Not Ship

This section is the kill list. Every item here was considered and cut. None of these items appear anywhere in the codebase, the UI, or any email in this build.

| Feature | Why it is cut |
|---------|---------------|
| Menu categories | Heavenly Kitchen has 5-8 items. A flat list is better than categories that create an extra navigation layer. Add when an operator has 10+ items. |
| Portfolio/display-only mode | Operator C (event caterer who wants a menu as marketing, not a cart) does not exist yet as a real customer. Build it when she shows up. |
| Tax handling | Heavenly Kitchen does not charge tax. When tax is needed, the right solution is Stripe Tax, not a percentage field. Removed from the data model entirely. |
| Tipping | Adds Stripe session complexity. Not what makes her cancel DMs. |
| Discount codes | A conversion optimization. The conversion problem (no cart at all) is more urgent. |
| Inventory management / stock levels | She knows what she can make. An on/off availability toggle per item is the full solution. |
| Delivery zone mapping / geocoding | A flat delivery fee and a text address field is sufficient. She knows her own delivery area. |
| Lead time calendar / availability scheduling | She picks her own days. Minimum lead time (hours) is the only constraint needed. She manages her schedule on her phone calendar. |
| Timed fulfillment slots | Orders come in for a date. Time is coordinated by phone/text afterward. Same as her current process. |
| Subscription / recurring orders | A different business model. Not what she does. |
| Custom item builder / configurator | An entirely different product surface. Out of scope permanently. |
| Reorder flow | Post-launch. The confirmation page could eventually have a "Reorder" button. Not needed for her to stop using DMs. |
| Customer order history page / account | Post-launch. The confirmation email links to the order page — that is sufficient. |
| HTML email templates | Plain text emails send faster and have better deliverability. She does not need a branded email template to know she has an order. |
| Status change emails to customer | She contacts the customer directly when the order is ready. This is her current process. Not changing it. |
| Order rating / review request | A retention feature. Not a launch feature. |
| Multi-user / staff access | She works alone. |
| Custom domain for storefront | The link in her bio is `theplatterpath.com/order/heavenly-kitchen`. That is enough. |
| Full website builder / about page / gallery | She has Instagram for this. |
| Loyalty program | Not what makes her cancel DMs. Requires a foundation of order history first. |
| Payroll / time tracking | Entirely out of scope for a solo operator. |
| Platform fee / commission at launch | Zero fee at launch to remove all adoption friction. Subscription billing is a separate build after validation. |
| Rate limiting at the application level | Cloudflare handles volumetric attacks. At 15-20 orders/week, application-level rate limiting is premature. |
| Marketplace / operator directory | ThePlatterPath is not a marketplace. Each operator gets a page. Nobody browses ThePlatterPath to find a caterer. |

---

## 4. Day-by-Day Build Plan

**Team:** 1 builder (the current codebase was built by one person). These estimates reflect solo work. If a second builder joins, the parallel tracks in Days 3-8 can be worked simultaneously.

**Before Day 1:** Stripe Connect is already live in the codebase (from v1). The Resend integration is live. Supabase is on the Pro plan. Auth, middleware, and the existing RLS pattern are all working. These are not prerequisites to install — they already exist.

---

### Day 1 — Schema and Foundation

**Goal:** The database is ready. Nothing crashes. The seed script runs.

**Tasks:**
1. Write the Supabase migration file. All DDL in one migration: new `operators` columns, new `menu_items` columns, new `order_status` enum, new `fulfillment_method` enum, `orders` table, `order_items` table, `generate_order_number` Postgres function, UNIQUE constraint on `(operator_id, order_number)`.
2. Create the `menu-photos` storage bucket via Supabase dashboard or migration. Set public read, 2MB limit, allowed MIME types.
3. Write RLS policies for `orders`, `order_items`, and the storage bucket. Apply all policies in the Supabase SQL editor (per existing project pattern — RLS policies are run manually, not in code).
4. Write `scripts/seed-menu.ts`. Run it against the development database. Verify 6 items appear in the `menu_items` table.
5. Add a stub email function: `sendOrderConfirmationEmail()` and `sendOperatorNotificationEmail()` — both return early if no `RESEND_API_KEY`, exactly like the existing email functions.

**Block on:** Nothing. This is Day 1.

**Milestone check:** Open Supabase Table Editor. `orders` table exists with all columns. `order_items` table exists. Six rows in `menu_items` for the dev operator. No errors in the migration log.

---

### Day 2 — Menu CRUD (Add and Edit)

**Goal:** The operator can add a menu item with a description, price, and availability toggle from the dashboard. Photo upload comes Day 3.

**Tasks:**
1. Extend the existing menu items table/forms in the dashboard to include the new columns: `description`, `available`, `sort_order`.
2. Build `/menu` list page. Show all items for the authenticated operator. Show name, price, available toggle (on/off). "Add Item" button navigates to `/menu/new`. "Edit" button per row navigates to `/menu/[id]/edit`.
3. Build `/menu/new` form. Fields: name, description (optional, textarea, 300 char limit with counter), price, available toggle. On submit: inserts into `menu_items`. On success: redirects to `/menu`.
4. Build `/menu/[id]/edit` form. Pre-fills from existing item. On submit: updates the item. Soft-delete button sets `active = false`.

**Block on:** Day 1 migration must be applied.

**Milestone check:** Add a new item called "Test Platter" at $50. See it on the `/menu` list. Toggle availability off. See it disappear from the list's "available" count. Edit it to $55. Price updates correctly. Delete it (soft delete — `active = false`). Verify it disappears from the list.

---

### Day 3 — Photo Upload Component

**Goal:** The operator can add a photo to a menu item from her phone.

**Tasks:**
1. Build the photo upload component inside the existing `/menu/new` and `/menu/[id]/edit` forms.
2. File input triggers native browser file picker on mobile (camera roll + camera).
3. On file select: check for `OffscreenCanvas`. If available, resize to max 1500px / JPEG 0.8. If not available and file < 2MB, upload raw. If not available and file > 2MB, show the error message.
4. Upload directly to Supabase Storage using the authenticated Supabase JS client (`supabase.storage.from('menu-photos').upload(path, blob)`). The path is `{operator_id}/{item_id}.jpg`. If the item is new (not yet saved to the database), generate a temporary UUID for the file path and then update `photo_path` after the item is created.
5. On success: call `getPublicUrl()`. Update the form to show a preview of the uploaded photo (square crop center preview). Save `photo_url` and `photo_path` to the item.
6. Add the "X of Y items have photos" progress indicator to the top of the `/menu` list page.

**Block on:** Day 2 menu CRUD must be working. Storage bucket must exist (Day 1).

**Milestone check:** On a real iPhone (not desktop), open `/menu/new`. Take a photo with the camera. See the preview appear in the form. Save the item. See the photo thumbnail appear on the `/menu` list page.

---

### Day 4 — Public Storefront: Menu Display

**Goal:** The public storefront page loads and shows menu items with photos and prices. No cart yet.

**Tasks:**
1. Create the route `/order/[slug]` as a public page (no auth required). Add the slug to the existing middleware auth exemption list alongside `/book/[slug]` and `/quotes/[id]`.
2. Fetch the operator by slug. If `ordering_enabled = false`: show a page that says "[Business Name] is not currently accepting online orders. DM them on Instagram for inquiries." (Stops the page from being a dead end when she has not yet enabled ordering.)
3. Fetch all menu items for that operator where `active = true` and `available = true`, ordered by `sort_order`.
4. Render each item: photo (with Next.js `<Image>` using the Supabase public URL), name, description, price, "Add to Cart" button.
5. Items without a photo show a neutral placeholder SVG (a simple plate or food icon — not broken image).
6. At the bottom of the page: "Need something custom? Request a catering quote." linking to `/book/[slug]`.
7. Page metadata: `<title>{business_name} — Order Online</title>`. No ThePlatterPath branding on this page.

**Block on:** Day 1 seed script must have run (items in the database). Day 3 photos must be uploadable (though the storefront works fine with placeholder photos if no photos are uploaded yet).

**Milestone check:** Open `localhost:3000/order/heavenly-kitchen` (using seeded dev data) on a mobile browser emulator. See 6 items with placeholder photos, names, and prices. See the "Request a catering quote" link at the bottom. No auth prompt.

---

### Day 5 — Cart Component

**Goal:** The customer can add items to a cart and see a running total.

**Tasks:**
1. Build the cart as a React context or Zustand store (whichever pattern is already used in the codebase — follow existing patterns). Cart state lives in `localStorage` under `cart-{slug}`.
2. On page load: read cart from localStorage. If `createdAt` is older than 24 hours, clear it. Otherwise, restore it (customer may have browsed, left, and returned).
3. "Add to Cart" button on each item: adds item to cart with quantity 1. If item already in cart: increments quantity.
4. Cart indicator: a floating element (or sticky header element) that shows item count and subtotal. Always visible once the cart has at least one item. Tapping opens the cart.
5. Cart panel (slide-out on desktop, bottom sheet on mobile): shows each item with quantity controls (+ and -), line total, subtotal, and a "Checkout" button. Removing all of an item removes it from the cart.
6. Cart is scoped per operator slug so different storefronts do not share a cart.

**Block on:** Day 4 storefront page must exist.

**Milestone check:** Add two "Large Grazing Platter" items to the cart. See the counter update. Open the cart. See: 2x Large Grazing Platter, $290.00 subtotal. Reduce quantity to 1. See $145.00. Remove all. Cart disappears.

---

### Day 6 — Checkout Form (Screens 1 and 2)

**Goal:** The customer can enter their information and fulfillment details.

**Tasks:**
1. Build the checkout flow as a multi-step form within the `/order/[slug]` route (no page navigation — all client-side state, or use a URL param like `?step=fulfillment`).
2. Screen 1 — Your Information: First name, last name, phone, email. All required. Email validated as a valid email format. Phone accepts any format (no masking required — she does not need machine-readable phone numbers). "Continue" validates and advances to Screen 2.
3. Screen 2 — Fulfillment: Pickup/Delivery toggle. If `delivery_enabled = false` on the operator, show pickup details only with no toggle. Date picker: a simple calendar or date input. The minimum selectable date is today + `minimum_lead_time_hours` rounded up to the next calendar day. If today is Friday and lead time is 48 hours, the earliest date is Sunday. If delivery is selected: delivery address textarea appears (required). Notes field (optional). Label uses operator's `order_notes_placeholder`.

**Block on:** Day 5 cart must be working.

**Milestone check:** Add an item to the cart. Tap "Checkout." Fill in name, phone, email. Tap "Continue." See the fulfillment screen. If today is Thursday and lead time is 24 hours, verify Friday is not selectable but Saturday is. Enter a delivery address. Tap "Continue to Payment." See Screen 3.

---

### Day 7 — Order Review, Price Validation, and `POST /api/orders`

**Goal:** The "Pay" button creates an order record in the database with all items and customer info.

**Tasks:**
1. Build Screen 3 (Order Review): renders items, quantities, line totals, subtotal, delivery fee, total. "Pay $X" button.
2. Build `POST /api/orders` API route. Full implementation as specified in Section 2.5:
   - Fetch operator by slug
   - Validate ordering is enabled and Stripe is connected
   - Fetch menu items from DB, compute prices server-side
   - Check availability, build warnings array
   - Deduplicate client (existing dedup logic: email first, then phone — same pattern as the existing intake API)
   - Generate order number via RPC (with retry on unique constraint violation)
   - Insert `orders` record with `pending_payment`
   - Insert `order_items` records via service role client
   - Return `{orderId, orderNumber, subtotal, deliveryFee, total, items, warnings}`
3. On Screen 3, if warnings exist: show warning dialog before the "Pay" button is active. Dialog lists: "The following prices have been updated: Large Grazing Platter was $140, now $145." Customer taps "Confirm updated prices" to proceed.

**Block on:** Day 6 checkout form must pass customer and fulfillment data. Day 1 schema must include the `generate_order_number` function.

**Milestone check:** Fill out checkout with test data. Tap "Pay." Check Supabase Table Editor. An `orders` row exists with status `pending_payment`, correct customer name, correct items in `order_items`. A `clients` row exists (or was matched to an existing client).

---

### Day 8 — Stripe Checkout Session and Webhook

**Goal:** The customer pays and the order is confirmed automatically.

**Tasks:**
1. Build `POST /api/orders/checkout` API route:
   - Fetch order (must be `pending_payment`)
   - Build Stripe `line_items` array from `order_items` (no spread, no tax)
   - Add delivery fee line item if applicable
   - Set `customer_email` on the session
   - Set `metadata: {type: 'order', orderId, operatorId}`
   - Set `transfer_data.destination` = operator's `stripe_account_id`
   - Return `{checkoutUrl}`
2. On the checkout form client: after `POST /api/orders` succeeds, immediately call `POST /api/orders/checkout` with the returned `orderId`. Redirect to the returned `checkoutUrl`.
3. Extend the existing webhook handler (`POST /api/webhooks/stripe`) with two new branches:
   - `checkout.session.completed` where `metadata.type === 'order'`: update order status to `confirmed`, insert payment record, update `clients.event_count` and `clients.total_revenue`, send both confirmation emails.
   - `checkout.session.expired`: update matching `pending_payment` order to `cancelled`.
4. Build the order confirmation page at `/order/[slug]/confirmation/[orderId]`: shows order number, items, total, fulfillment date, "A confirmation has been sent to {email}," operator contact info.

**Block on:** Day 7 `POST /api/orders` must return a valid `orderId`. Stripe test mode credentials must be in `.env`.

**Milestone check (in Stripe test mode):** Complete a full checkout using Stripe's test card 4242424242424242. Verify:
- Stripe dashboard shows a completed payment
- `orders` row status changed from `pending_payment` to `confirmed`
- Confirmation page loads and shows correct order details
- Operator notification email arrives in the dev inbox within 60 seconds
- Customer confirmation email arrives within 60 seconds
- Abandon a separate checkout (close the browser tab). Wait for the Stripe session to expire (or use Stripe's test tools to trigger session expiry). Verify the `orders` row updates to `cancelled`.

---

### Day 9 — Orders Dashboard

**Goal:** The operator can see all confirmed orders on her phone, open any order, and mark it fulfilled.

**Tasks:**
1. Build `/orders` list page. Default filter: `status IN ('confirmed', 'fulfilled')`. Filter control for All/Active/Fulfilled.
2. Desktop: table layout. Mobile (< 640px): card layout per specification in Section 2.7.
3. Build `/orders/[id]` detail page. All fields as specified. "Mark as Fulfilled" button calls `PATCH /api/orders/[id]` to set status to `fulfilled`. No confirmation dialog. Button disappears after marking (or changes to "Fulfilled" text).
4. Build `PATCH /api/orders/[id]` API route: validates operator owns the order, validates status transition is legal (`confirmed` → `fulfilled` only via this endpoint), updates the record.
5. Navigation: add "Orders" link to the main dashboard nav alongside existing "Inquiries" and "Clients" links.

**Block on:** Day 8 webhook must be creating `confirmed` orders.

**Milestone check:** Open the orders dashboard on an iPhone (screen width 390px). See the card layout. Tap an order. See full detail. Tap "Mark as Fulfilled." Status updates. Go back to the list. Order shows "Fulfilled" badge.

---

### Day 10 — Settings (Ordering Section) and Stripe Gate

**Goal:** The operator can enable ordering from the settings page, configure delivery, and see her storefront link.

**Tasks:**
1. Add the Ordering section to the existing `/settings` page.
2. "Enable ordering" toggle: check for `stripe_account_id` and `charges_enabled`. Show the error message if Stripe is not connected. If connected: toggle updates `operators.ordering_enabled`.
3. Delivery toggle: updates `operators.delivery_enabled`. When turned on: delivery fee field appears.
4. Lead time dropdown: updates `operators.minimum_lead_time_hours`. Options: 24h (default), 48h, 72h, 1 week (168h).
5. Order notes prompt: text input, updates `operators.order_notes_placeholder`.
6. Storefront link display: when `ordering_enabled = true`, show the URL with "Copy Link" button and "Preview" link.

**Block on:** Day 9 (can be worked in parallel with Day 9 in a solo workflow — no actual code dependency between the orders dashboard and settings).

**Milestone check:** Open settings on a dev account with Stripe connected. Toggle ordering on. See the storefront link appear. Copy it. Open it in a new tab. See the storefront with items. Go back. Turn on delivery. Set delivery fee to $15. Open the storefront. Add an item to cart. Proceed to checkout. See "Delivery" as an option with $15 fee.

---

### Day 11 — Mobile Polish and Edge Cases

**Goal:** The entire flow works flawlessly on a real iPhone SE (375px). All identified edge cases handled.

**Tasks:**

**Mobile pass (every screen at 375px width):**
- Storefront: items render correctly, photos are not too tall, "Add to Cart" buttons are minimum 44px touch target
- Cart panel: scrollable if many items, checkout button always reachable without scrolling
- Checkout Screen 1: form fields do not zoom on focus (font-size minimum 16px on inputs, already the iOS threshold)
- Checkout Screen 2: date picker is usable on mobile (use `<input type="date">` — it triggers the native iOS/Android date picker, which is the most reliable mobile experience)
- Order Review Screen: full item list visible with scroll
- Stripe Checkout: Stripe's hosted page is already mobile-optimized — no work here
- Confirmation page: readable on small screen
- Orders dashboard: card layout at 375px (Day 9)
- Menu management: photo upload button is large enough to tap; form fields are usable without zooming

**Edge cases to test and handle:**
- Customer adds item, operator marks item unavailable before customer reaches checkout: warning shows on Order Review screen, item removed, checkout proceeds with remaining items
- Customer submits the same email twice in 10 minutes (double-tap "Pay" button): the "Pay" button is disabled after first tap and shows a spinner. The button re-enables only if the API returns an error.
- Operator has no items with `available = true` and `ordering_enabled = true`: storefront shows "We're not currently accepting orders. Check back soon." instead of an empty item list.
- Stripe payment fails (card declined by test): Stripe Checkout handles the error message and retry. The order stays `pending_payment`. The customer can retry or return to the storefront (cancel_url).
- Stripe session expires (customer left Stripe Checkout open for 24 hours): webhook handles it (Day 8). No zombie `pending_payment` orders in the operator's view.

**Block on:** Days 1-10 must be complete.

---

### Day 12 — End-to-End Test and Go-Live Prep

**Goal:** A complete real order flows from Instagram bio tap to operator notification without any intervention. The system is ready for Heavenly Kitchen.

**Tasks:**

1. Full end-to-end test using Stripe live mode (not test mode). Required steps:
   - On the dev account, switch `STRIPE_SECRET_KEY` and webhook signing secret to live mode credentials
   - Complete one real order with a real card (charge $1.00 for a test item, refund immediately via Stripe dashboard)
   - Verify operator notification email is received within 60 seconds
   - Verify customer confirmation email is received within 60 seconds and contains all correct information
   - Verify `orders` row status is `confirmed`
   - Verify `payments` row exists with the correct Stripe payment intent ID
   - Switch back to test mode for remaining dev testing

2. Email deliverability check:
   - Send both confirmation emails to a Gmail address, an Outlook address, and an iCloud address
   - Verify all land in inbox, not spam
   - If any land in spam: check SPF/DKIM records on the sending domain in Resend

3. Heavenly Kitchen account setup (do this on a staging/production environment, not dev):
   - Create her account (she already has one — she is the first paying customer)
   - Enable ordering on her account
   - Verify her Stripe Connect account is `charges_enabled = true`
   - Set `minimum_lead_time_hours = 48` (she needs 2 days to prepare)
   - Set `order_notes_placeholder = 'Any allergies or dietary restrictions? Delivery address?'`
   - Her existing menu items from the quote builder are already in `menu_items` — they appear on `/menu` immediately
   - Walk through the menu management page with her: she adds photos to each existing item

4. Onboarding call with Heavenly Kitchen (30 minutes):
   - First 5 minutes: show her the finished storefront at her URL. Let her react.
   - Next 10 minutes: walk through menu management. She adds photos to her items from her phone while on the call. This is the critical setup step — if she does not add photos today, the storefront is not ready to go live.
   - Next 10 minutes: settings — confirm delivery settings, lead time, order notes prompt.
   - Last 5 minutes: the Instagram update. She changes her bio link from the current inquiry form URL to `/order/heavenly-kitchen`. She does this on the call, not later.

5. Post-call verification:
   - Tap her Instagram bio link from a separate phone. Confirm the storefront loads with her photos and prices.
   - Place a test order using Stripe test mode. She sees the notification email on her phone.
   - She confirms the notification has everything she needs to make the order.

**Milestone check (the real one):** A complete stranger can tap Heavenly Kitchen's Instagram bio link, see her menu, order a Large Grazing Platter, pay with a card, and receive a confirmation email — without any involvement from Heavenly Kitchen or from the person who built this system.

---

## 5. The Demo Scenario

This is the end-to-end walkthrough of Heavenly Kitchen's first real order. Use this scenario for the onboarding call and for any sales or investor conversations.

**The setup:**
- Heavenly Kitchen's storefront is live at `theplatterpath.com/order/heavenly-kitchen`
- She has 6 items with photos: Large Grazing Platter ($145), Mini Grazing Box ($65), Sandwich Platter ($85), Jollof Rice Tray ($60), Chicken Suya Skewers ($75), Dessert Box ($45)
- Delivery is enabled at $15. Lead time is 48 hours. Order notes prompt: "Any allergies or dietary restrictions?"
- She has Stripe connected and ordering enabled
- It is Thursday evening, 9:47pm

**Step 1 — Discovery (0:00)**

Heavenly Kitchen posts a Reel on Instagram. A beautiful overhead shot of a large grazing platter. Caption: "Saturday pickup available — link in bio to order."

Destiny Williams, 27, sees the Reel on her lunch break on Friday. She taps the bio link.

**Step 2 — Storefront loads (0:01)**

Destiny's iPhone opens `theplatterpath.com/order/heavenly-kitchen`. The page loads immediately. She sees:

"Heavenly Kitchen"

Six items with food photos. No login prompt. No form asking about events. Just food, prices, and "Add to Cart" buttons.

She sees the Large Grazing Platter for $145. She taps "Add to Cart."

**Step 3 — Cart and checkout (0:45)**

The cart indicator appears: "1 item — $145." Destiny taps it. The cart panel slides open. She sees: 1x Large Grazing Platter — $145.00. Subtotal: $145.00. A "Checkout" button.

She taps "Checkout."

**Screen 1 — Your Information:**
She enters: Destiny, Williams, 832-555-0147, destiny@example.com. Taps "Continue."

**Screen 2 — Fulfillment:**
The toggle shows Pickup / Delivery. She chooses Pickup. The date picker opens. It is Friday; dates available start Saturday (48-hour lead time). She selects Saturday, May 3. She sees "Any allergies or dietary restrictions?" and types "No nuts please."

She taps "Continue to Payment."

**Step 4 — Order review (1:45)**

She sees:
- 1x Large Grazing Platter — $145.00
- Total: $145.00
- "Pay $145.00" button

She taps "Pay $145.00."

**Step 5 — Stripe Checkout (2:00)**

She is redirected to Stripe's hosted checkout page. She sees "Heavenly Kitchen" at the top. She enters her card number. Taps "Pay $145.00."

Stripe processes the payment. She is redirected to the confirmation page.

**Step 6 — Confirmation (2:30)**

She sees:
"Order confirmed — #HK-0003"
1x Large Grazing Platter — $145.00
Pickup on Saturday, May 3, 2026
"A confirmation has been sent to destiny@example.com"

She checks her email. It arrived. Subject: "Order #HK-0003 confirmed - Heavenly Kitchen." She screenshots it.

**Step 7 — Heavenly Kitchen is notified (2:31)**

Heavenly Kitchen's iPhone buzzes. An email: "New order #HK-0003 from Destiny Williams." She reads it. Large Grazing Platter. $145. Pickup Saturday. No nuts. Destiny's phone number.

She does not reply to a DM. She does not send a Venmo request. She makes the platter.

**Step 8 — Fulfillment (Saturday)**

Destiny arrives Saturday. She picks up the platter. Heavenly Kitchen opens her orders dashboard on her phone. She finds HK-0003. Taps "Mark as Fulfilled."

Done.

**Total time Destiny spent ordering: 2 minutes 30 seconds.**
**Total active management time for Heavenly Kitchen: less than 30 seconds (reading the email).**
**Revenue captured: $145.00. Already in her Stripe account.**

**What was different from before:**

Before this system, this same order took: one DM ("How much for a large board?"), one reply with prices, three more DMs about availability, a Venmo request, a Venmo payment, a mental note about the order, and Heavenly Kitchen hoping she remembered all the details correctly on Saturday. Elapsed time: anywhere from 20 minutes to 6 hours depending on when she checked her DMs. No record of Destiny's name, email, or dietary restriction. No confirmation she could reference. Destiny had no receipt.

---

## 6. Setup Guide for Heavenly Kitchen

Before her first customer can order, Heavenly Kitchen must complete the following. Estimated time: 25-35 minutes, mostly photo uploads.

**Step 1 — Confirm Stripe is connected (2 minutes)**

She should already have Stripe connected from v1. Verify by going to Settings in her ThePlatterPath dashboard. Under "Payments," Stripe should show as connected. If not: click "Connect Stripe," complete the Express onboarding flow (requires SSN last 4 or full SSN, bank account, phone verification). This typically takes 10-15 minutes the first time.

**Step 2 — Add photos to menu items (15-20 minutes)**

Her menu items from the quote builder are already in the system — she does not need to re-enter names or prices.

She needs to add a photo to each item.

For each item:
1. Go to Dashboard → Menu
2. Tap the item to edit it
3. Tap "Add Photo"
4. Select from her camera roll (she already has beautiful photos from her Instagram)
5. See the preview. If it looks good, save.

**Photo tips (tell her this before she starts):**
- Use a photo she has already posted on Instagram — same aesthetic, already sized for mobile
- Square or landscape photos work best
- The photo will be center-cropped for thumbnails; put the food in the center of the frame
- If a photo looks dark, use a different one — the platform cannot brighten photos

**Step 3 — Configure ordering settings (3 minutes)**

Go to Settings → Ordering.

- Toggle "Enable ordering" to ON (Stripe must be connected for this to work)
- Delivery: turn on if she does delivery. Set her flat delivery fee (e.g., $15).
- Lead time: select 48 hours (she needs 2 days to prepare)
- Order notes prompt: "Any allergies or dietary restrictions? If pickup, what time works for you?"

**Step 4 — Update Instagram bio link (2 minutes)**

Go to her Instagram profile. Edit bio. Change the link from the current URL to:
`theplatterpath.com/order/heavenly-kitchen`

**Before she changes the link:** open `theplatterpath.com/order/heavenly-kitchen` on her phone and confirm she can see her menu with photos. If any items look wrong, fix them first.

**Step 5 — Test the flow herself (5 minutes)**

Using a separate phone (or asking someone else), tap her Instagram bio link. Walk through the full checkout. Stop before Stripe payment (or complete it with Stripe test mode). Verify the storefront looks like she expects.

If anything looks wrong — a photo is missing, an item name is misspelled, a price is wrong — fix it in the menu manager before posting the link publicly.

**Step 6 — Post about it (optional but encouraged)**

Post a Story or Reel introducing the new ordering link. Something like: "You can now order directly from my bio — no more DMs! Tap the link to see my full menu." This drives immediate traffic to the new storefront and starts the experiment.

**She is now live. Any customer who taps her bio link can order and pay without a single DM from her.**

---

## 7. Success Metrics at Day 30

Check these numbers on Day 30 after go-live. They tell you whether the ordering system is working or not.

### The one number that matters most

**At least 10 paid orders through the platform by Day 30.**

If she does 15-20 orders per week via DMs, she should be doing 60-80 orders in 30 days. Getting 10 through the platform is a 12-17% shift. That number will feel small, but it represents: 10 customers who did not DM, 10 transactions with no manual follow-up, 10 people now in her CRM automatically. If she hits 10, the system is working and the number will grow as she directs more traffic to the link.

If she has not gotten 10 paid orders by Day 30, the problem is one of three things: (a) she did not update the Instagram bio link, (b) something in the checkout flow is breaking, or (c) her customers are not converting at the storefront. Diagnose which one before building anything new.

### The full metrics table

| Metric | Target at Day 30 | How to measure | What it means if missed |
|--------|-----------------|----------------|------------------------|
| Paid orders through platform | 10+ | `orders` table where `status = confirmed OR fulfilled` | Check if bio link was updated; check for checkout errors in logs |
| Storefront page sessions | 50+ | Vercel Analytics or a basic analytics tool | She is not driving traffic to the link — remind her to post about it |
| Checkout completion rate (sessions that started checkout / completed payment) | 40%+ | Count of `orders` with `pending_payment` vs `confirmed` | Checkout flow has friction; review abandonment point |
| Customer emails captured | Equal to order count | `orders` table — every order has an email | Not a risk — email is required in checkout |
| Orders operator says she would have taken via DM anyway | More than half | Ask her directly | If she is only taking orders that would have been DMs regardless, the link is not adding volume |
| Operator has opened dashboard to check orders | Multiple times per week | She self-reports; or check order `updated_at` vs `created_at` for "Mark fulfilled" usage | She is not using the dashboard — simplify the mobile UX |
| Unsolicited positive feedback | At least 1 | She tells you, posts about it, or a customer posts about it | No signal yet — wait |
| Any broken orders / payment failures requiring manual intervention | 0 | Check Stripe dashboard for failed payments; check orders stuck in `pending_payment` | Investigate immediately if any exist |

### What "the system is working" looks like

She says something like: "I had three orders come in while I was cooking. I didn't even check my DMs." Or: "A customer asked me how to order and I just sent them the link." Or: "I got an order from someone I don't know — they found me through Instagram and just ordered without messaging me."

Any of those statements is the signal. It means the ordering system is a real business asset, not a demo.

---

## 8. What Comes Next (Phase 2 Features)

These features are not in this build. They are the next things to build after Day 30 validation. Rank them in this order unless she tells you otherwise.

**1. SMS / push notification for new orders (Build next)**

Why: She manages her business from her phone. Email notification requires her to open an email app. An SMS notification is instant. She is already conditioned to respond to text messages immediately. This is one Twilio number and a one-line change to the webhook handler.

Build when: After the first week of real orders, if she says she is missing notifications because she does not check email quickly.

**2. Order status update to customer (Build second)**

Why: When she marks an order "fulfilled," the customer currently receives no notification. Some customers want confirmation that their order is ready. An SMS or email ("Your order HK-0003 is ready for pickup!") reduces the "is my order ready?" calls she currently handles manually.

Build when: She reports customers calling or DMing to confirm readiness. Until then, her direct phone contact is sufficient.

**3. Menu categories (Build third)**

Why: Right now items are a flat list. If she expands to 10+ items, grouping them (e.g., "Grazing Platters," "Sides & Add-Ons," "Seasonal Specials") improves browse experience. This is one new table (`menu_categories`) and a category selector on the menu item form.

Build when: She has 10+ active menu items and reports customers having trouble finding specific items.

**4. Reorder flow (Build fourth)**

Why: The customer confirmation page and confirmation email could include a "Reorder" button that pre-populates the cart with the same items. Repeat customers (especially the corporate admin persona) benefit from this. It requires no new UI — just a URL parameter that initializes the cart on the storefront.

Build when: 30%+ of orders come from repeat customers (visible in the `clients` table by checking `event_count > 1`).

**5. Customer-facing order history / account (Build fifth)**

Why: A customer who orders monthly wants to see their past orders without digging through email. A simple "log in with your email" flow that shows their order history is the foundation of a client portal.

Build when: Enough repeat customers to make the self-service value obvious.

**6. Portfolio / display-only mode (Build when a real operator asks for it)**

Why: Operator C (the high-end event caterer who wants a menu as marketing, not a storefront) is still a hypothetical persona. Build portfolio mode when a real operator refuses to adopt the system because they cannot disable the cart. Not before.

**What is explicitly never built unless it tests well in research:**
- Loyalty points system (complex to implement, fragile incentive structure, Heavenly Kitchen does not have the volume to make it meaningful for at least 12 months)
- Payroll or time tracking (she is solo)
- Inventory management beyond the availability toggle (she knows her own capacity)
- Custom domain for the storefront (the `theplatterpath.com/order/` URL is the brand asset — custom domains fragment the brand)
- A marketplace or discovery layer (ThePlatterPath is not Yelp or Grubhub; each operator's page is their own, not a directory)

---

*v2 MVP Strategy complete. The answer: she stops taking orders in DMs the first Saturday morning she wakes up to paid orders she did not have to manage.*
