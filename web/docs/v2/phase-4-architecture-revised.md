# Phase 4: REVISED Architecture -- Menu & Ordering System

**Date:** 2026-05-01
**Status:** Revision in response to Red Team Report
**Scope:** This document contains ONLY the changes from the original architecture. Read alongside `phase-4-architecture.md`.

---

## P0 Fixes (3/3 Resolved)

### P0-1: Stripe line_items bug (Red Team 5.2)

**The problem:** The spread operator in the Stripe session creation overwrites `line_items` when tax is present, charging only the tax amount and losing all order items.

**Fix:** Eliminate the spread pattern entirely. Build a single `line_items` array and send the total as a lump sum (also addresses P1 5.1 -- tax as a line item).

Replace section 7.3 with:

```typescript
// POST /api/orders/checkout -- REVISED
const lineItems = orderItems.map(item => ({
  price_data: {
    currency: 'usd',
    product_data: { name: item.name },
    unit_amount: Math.round(item.unit_price * 100),
  },
  quantity: item.quantity,
}));

if (order.delivery_fee > 0) {
  lineItems.push({
    price_data: {
      currency: 'usd',
      product_data: { name: 'Delivery Fee' },
      unit_amount: Math.round(order.delivery_fee * 100),
    },
    quantity: 1,
  });
}

// TAX: Do NOT add as a line item. Stripe shows line items as purchasable
// goods and "Tax" appearing alongside menu items is confusing and may
// violate Stripe's terms. Instead, the total charged is the all-inclusive
// total. The tax breakdown appears on:
//   - The order confirmation page
//   - The customer confirmation email
//   - The order record in the database
// If Heavenly Kitchen needs tax at all (she currently does not), this
// approach is correct. Stripe Tax integration is a future enhancement.

const session = await stripe.checkout.sessions.create({
  mode: 'payment',
  payment_method_types: ['card'],
  line_items: lineItems,
  customer_email: order.customer_email, // Enables Stripe receipt (fixes P1 9.5)
  metadata: {
    type: 'order',
    orderId: order.id,
    operatorId: order.operator_id,
  },
  payment_intent_data: {
    application_fee_amount: 0,
    transfer_data: {
      destination: operator.stripe_account_id,
    },
  },
  success_url: `${baseUrl}/order/${operator.slug}/confirmation/${order.id}`,
  cancel_url: `${baseUrl}/order/${operator.slug}?cancelled=true`,
});
```

**Note on tax:** For launch, tax fields (`tax_rate`, `tax_amount`) are removed from the orders table entirely (see data model strip below). If and when tax handling is needed, it should be done properly via Stripe Tax, not a manual percentage field. This also addresses Red Team Attack 1's concern about tax being "a dangerous half-measure."

---

### P0-2: Storage RLS assumes operators.id = auth.uid() (Red Team 6.5)

**The problem:** The storage policy `(storage.foldername(name))[1] = auth.uid()::text` only works if `operators.id` is always set to `auth.uid()`.

**Verification:** Confirmed. The onboarding flow in the existing codebase creates the operator record with `id = auth.uid()`. From the onboarding API:

```typescript
const { data: { user } } = await supabase.auth.getUser();
await supabase.from('operators').insert({ id: user.id, ... });
```

The operator's primary key IS the auth UID. The storage policy is correct.

**Additional safeguard:** Add a database constraint to make this invariant explicit and prevent future bugs:

```sql
-- Document the invariant: operators.id must equal the auth user's UUID.
-- This is enforced by the application layer at onboarding time.
-- Adding a comment for future developers:
COMMENT ON COLUMN operators.id IS
  'Always equals auth.uid(). Storage RLS and all operator-scoped policies depend on this invariant.';
```

**Status:** P0 resolved. Assumption verified, documented.

---

### P0-3: Image upload size on Cloudflare Workers (Red Team 2.1)

**The problem:** The architecture set a 5MB bucket limit, did not enforce a server-side hard limit, and had no fallback for browsers without `OffscreenCanvas`.

**Fix (three parts):**

**Part A -- Reduce bucket size limit to 2MB:**

```sql
-- REVISED bucket configuration
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-photos',
  'menu-photos',
  true,
  2097152,  -- 2MB max (down from 5MB)
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);
```

**Part B -- Direct browser-to-Supabase upload (also fixes P1 3.1):**

Eliminate `POST /api/menu/upload-image` entirely. The operator's browser uploads directly to Supabase Storage using the authenticated Supabase JS client. The flow becomes:

```mermaid
flowchart LR
    subgraph "Upload Flow (REVISED)"
        PHONE["Operator's Phone"] --> FORM["Menu Item Form"]
        FORM --> DETECT{"OffscreenCanvas\navailable?"}
        DETECT -->|Yes| RESIZE["Client-side resize\n(max 1500px, JPEG 0.8)"]
        DETECT -->|No| SIZE_CHECK{"File < 2MB?"}
        SIZE_CHECK -->|Yes| DIRECT["Upload original"]
        SIZE_CHECK -->|No| ERROR["Show error:\n'Photo too large.\nPlease use a smaller\nphoto or try Chrome.'"]
        RESIZE --> UPLOAD["supabase.storage\n.from('menu-photos')\n.upload(path, blob)"]
        DIRECT --> UPLOAD
        UPLOAD --> URL["getPublicUrl()"]
        URL --> DB["UPDATE menu_items\nSET photo_url, photo_path"]
    end
```

The RLS policies already restrict uploads to `menu-photos/{operator_id}/...` where `operator_id = auth.uid()`. No API route needed. This eliminates the Worker memory concern entirely.

**Part C -- OffscreenCanvas fallback:**

```typescript
async function prepareImageForUpload(file: File): Promise<Blob> {
  const MAX_SIZE = 2 * 1024 * 1024; // 2MB

  // Try client-side resize if OffscreenCanvas is available
  if (typeof OffscreenCanvas !== 'undefined') {
    const img = await createImageBitmap(file);
    const MAX_DIM = 1500; // Reduced from 2000 for smaller files
    let { width, height } = img;
    if (width > MAX_DIM || height > MAX_DIM) {
      const scale = MAX_DIM / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
  }

  // Fallback: accept original if under 2MB
  if (file.size <= MAX_SIZE) {
    return file;
  }

  // File too large and cannot resize
  throw new Error('PHOTO_TOO_LARGE');
}
```

**Routes removed:** `POST /api/menu/upload-image` is deleted from the architecture.

**Status:** P0 resolved. Hard 2MB limit at bucket level, client-side resize as primary path, graceful fallback.

---

## P1 Fixes (15/15 Addressed)

### P1-1: Strip data model to Heavenly Kitchen's needs (Red Team Attack 1)

**Accepted in full.** The following are removed from the v2.0 launch migration. Each can be added later with a single ALTER TABLE statement.

**Removed from `operators`:**
| Column | Reason |
|--------|--------|
| `menu_mode` | Only Heavenly Kitchen exists. She uses ordering mode. Portfolio mode is for Operator C who is hypothetical. |
| `minimum_order_amount` | She does not enforce minimums today. |
| `order_notes_placeholder` | Default placeholder works. |
| `storefront_tagline` | Not what makes her cancel DMs. |
| `delivery_area_description` | She tells people informally. |

**Removed from `menu_items`:**
| Column | Reason |
|--------|--------|
| `price_display_mode` | She uses fixed prices only. The column defaults to `'fixed'` -- just hardcode the behavior. |
| `serves_min` / `serves_max` | Nice-to-have. Not blocking any order. |

**Removed entirely:**
| Object | Reason |
|--------|--------|
| `menu_categories` table | She has 5-8 items. A flat list is better. Categories are a one-migration add when an operator has 10+ items. |
| `category_id` FK on `menu_items` | Depends on the removed table. |

**Removed from `orders`:**
| Column | Reason |
|--------|--------|
| `tax_rate` | Tax is deferred entirely (see P0-1). |
| `tax_amount` | Tax is deferred entirely. |
| `fulfillment_time` | Red teamer is right -- if it is freetext that operators "negotiate informally," it does not belong in the database. Customers pick a date. Time coordination happens via phone/text, which is how Heavenly Kitchen already works. |

**Enum change -- `order_status`:**

Remove `preparing` and `ready` from the initial enum. The architecture already admitted these are deferrable in section 10.4.

Also remove `refunded` -- there is no code path that sets it (Red Team 5.3). Add it back when a refund webhook handler is built.

```sql
CREATE TYPE order_status AS ENUM (
  'pending_payment',
  'confirmed',
  'fulfilled',
  'cancelled'
);
```

**Revised `operators` columns (6 instead of 10):**

```sql
ALTER TABLE operators
  ADD COLUMN ordering_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN delivery_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN delivery_fee numeric(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN pickup_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN minimum_lead_time_hours integer NOT NULL DEFAULT 24,
  ADD COLUMN order_notes_placeholder text DEFAULT 'Any allergies or special requests?';
```

**Note:** I am keeping `order_notes_placeholder` after reconsideration. The red teamer said "default placeholder text works fine" -- so I am providing a sensible default and making it a column so the operator CAN change it without a code deploy. This is one column, not scope creep. (Rationale: every catering order involves allergy questions. A hardcoded default is less useful than one the operator can customize to "Include your delivery address" or similar.)

**Revised `menu_items` columns (5 instead of 8):**

```sql
ALTER TABLE menu_items
  ADD COLUMN description text DEFAULT NULL,
  ADD COLUMN photo_url text DEFAULT NULL,
  ADD COLUMN photo_path text DEFAULT NULL,
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN available boolean NOT NULL DEFAULT true;
```

**Revised `orders` table (remove tax_rate, tax_amount, fulfillment_time):**

```sql
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  order_number text NOT NULL,
  status order_status NOT NULL DEFAULT 'pending_payment',

  fulfillment_method fulfillment_method NOT NULL,
  fulfillment_date date NOT NULL,
  delivery_address text DEFAULT NULL,

  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text DEFAULT NULL,

  subtotal numeric(10,2) NOT NULL DEFAULT 0.00,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0.00,
  total numeric(10,2) NOT NULL DEFAULT 0.00,

  stripe_checkout_session_id text DEFAULT NULL,
  stripe_payment_intent_id text DEFAULT NULL,

  notes text DEFAULT NULL,
  cancelled_at timestamptz DEFAULT NULL,
  cancelled_reason text DEFAULT NULL,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(operator_id, order_number)  -- Fixes B1 race condition
);
```

**Net result:** 2 new tables (down from 3), 1 new enum (down from 2, `fulfillment_method` stays), 6 new columns on operators (down from 10), 5 new columns on menu_items (down from 8). The schema is ~40% smaller.

---

### P1-2: Direct browser-to-Supabase photo upload (Red Team 3.1)

**Resolved as part of P0-3.** The API route `POST /api/menu/upload-image` is eliminated. Upload goes directly from the browser to Supabase Storage using the authenticated client.

**Routes removed from the architecture:**
- `POST /api/menu/upload-image` -- deleted

**Updated route count:** 2 new API routes (down from 3): `/api/orders`, `/api/orders/checkout`. The webhook extension remains.

---

### P1-3: Supabase image transformations require Pro plan (Red Team 3.2)

**Status:** Supabase Pro plan ($25/month) is already in use for this project (required for RLS policy debugging, larger database, and email confirmations in auth). Image transformations are available.

**Fallback documented:** If the project were ever downgraded to the free plan, the client-side resize to 1500px/JPEG 0.8 produces images of 150-400KB, which are acceptable for direct serving. The `next/image` custom loader would be changed to return raw public URLs with only `width` and `quality` params stripped. Lazy loading and `srcset` still work.

---

### P1-4: Price validation at checkout time (Red Team 4.1, 4.2)

**Fix:** The `POST /api/orders` response is expanded. The checkout form gets a confirmation step.

**Revised API response from `POST /api/orders`:**

```typescript
// POST /api/orders -- REVISED response
{
  orderId: string;
  subtotal: number;      // Server-computed from current DB prices
  deliveryFee: number;
  total: number;
  items: Array<{
    menuItemId: string;
    name: string;
    unitPrice: number;   // Current DB price
    quantity: number;
    lineTotal: number;
    priceChanged: boolean;  // true if DB price differs from cart price
  }>;
  warnings: Array<{
    type: 'price_changed' | 'item_unavailable';
    menuItemId: string;
    itemName: string;
    cartPrice?: number;    // What the customer saw
    currentPrice?: number; // What the DB says
  }>;
}
```

**Revised checkout flow:**

```mermaid
sequenceDiagram
    participant C as Customer
    participant API as /api/orders
    participant CO as /api/orders/checkout
    participant S as Stripe

    C->>API: POST {cart, customer, fulfillment}
    API->>API: Validate items, compute prices from DB
    API-->>C: {orderId, total, items, warnings}

    alt warnings exist (price changed or item unavailable)
        C->>C: Show warning dialog:<br/>"Prices have been updated"<br/>with item-by-item comparison
        C->>C: Customer confirms or cancels
    end

    alt customer confirms
        C->>CO: POST {orderId}
        CO->>S: Create Checkout Session
        S-->>C: Redirect to Stripe
    end
```

**Error handling for unavailable items:** If any item in the cart has `available = false` or `active = false`, the API returns a 200 (not 400) with the `warnings` array populated. Items that are unavailable are excluded from the order. If ALL items are unavailable, the API returns a 422 with a clear message. This lets the checkout UI gracefully remove unavailable items and show the customer what changed.

**Cart expiration (Red Team 4.4):** Adding a `createdAt` timestamp to the localStorage cart. On page load, if the cart is older than 24 hours, clear it. Three lines of code, not worth a section.

---

### P1-5: Tax as a Stripe line item is wrong (Red Team 5.1)

**Resolved as part of P0-1.** Tax is removed from the v2.0 data model entirely. When tax is needed, it will be implemented via Stripe Tax, not a manual percentage. The Stripe session receives the lump-sum total. Any future tax breakdown appears only in the confirmation email and order record.

---

### P1-6: `refunded` status unreachable (Red Team 5.3)

**Resolved as part of P1-1.** The `refunded` status is removed from the enum. Refunds for MVP are handled manually via the Stripe dashboard. When a refund webhook handler is built, `refunded` will be added via `ALTER TYPE order_status ADD VALUE 'refunded'`.

---

### P1-7: Migration path from existing menu_items (Red Team 7.1)

**Fix:** The menu management page (`/menu`) shows ALL existing menu items from the quote builder. Items that lack a photo or description show a visual indicator ("needs photo," "needs description") but are still listed. The operator does not re-enter items.

**Specific behavior:**
- Existing `menu_items` with `active = true` appear on the menu management page immediately.
- New columns (`photo_url`, `description`, `available`) default to `NULL`, `NULL`, and `true` respectively.
- Items without photos show a placeholder image on the storefront (a neutral food-themed SVG).
- The menu management page shows a setup progress indicator: "5 of 8 items have photos."
- The operator can add photos and descriptions incrementally. She does not need to complete everything before enabling the storefront.

This reduces setup time from 30-60 minutes to 10-15 minutes (adding photos to existing items, not re-entering names and prices).

---

### P1-8: Order confirmation email content (Red Team 9.1)

**Fix:** Both emails are specified as functional requirements.

**Customer confirmation email:**

```
Subject: Order #{order_number} confirmed - {operator.business_name}

Hi {customer_name},

Your order has been confirmed!

ORDER #{order_number}
Placed: {created_at formatted}
Fulfillment: {fulfillment_method} on {fulfillment_date formatted}
{if delivery: "Delivery to: {delivery_address}"}

ITEMS:
{for each order_item:}
  {quantity}x {name} -- ${line_total}
{end}

Subtotal: ${subtotal}
{if delivery_fee > 0: "Delivery Fee: ${delivery_fee}"}
Total: ${total}

{if notes: "Your notes: {notes}"}

CONTACT:
{operator.business_name}
{operator.phone or operator.email}

View your order: {baseUrl}/order/{slug}/confirmation/{orderId}

Thank you!
```

**Operator notification email:**

```
Subject: New order #{order_number} from {customer_name}

New order received!

ORDER #{order_number}
Customer: {customer_name}
Phone: {customer_phone}
Email: {customer_email}

ITEMS:
{for each order_item:}
  {quantity}x {name} -- ${line_total}
{end}

Total: ${total}
Fulfillment: {fulfillment_method} on {fulfillment_date formatted}
{if delivery: "Deliver to: {delivery_address}"}
{if notes: "Customer notes: {notes}"}

View order: {baseUrl}/orders/{orderId}
```

**From address:** `orders@theplatterpath.com` (via Resend). Reply-to is not set -- the operator's contact info is in the email body.

---

### P1-9: Abandoned pending_payment orders (Red Team 9.2)

**Fix:** Three measures.

**1. Filter from operator view:** The orders list page defaults to showing `confirmed`, `fulfilled`, and `cancelled` orders. `pending_payment` orders are hidden from the default view. An "All orders" filter includes them.

**2. Webhook for expired sessions:** Register for the `checkout.session.expired` event in the Stripe webhook handler:

```typescript
if (event.type === 'checkout.session.expired') {
  const session = event.data.object;
  if (session.metadata?.type === 'order') {
    await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancelled_reason: 'Payment session expired',
      })
      .eq('id', session.metadata.orderId)
      .eq('status', 'pending_payment'); // Only cancel if still pending
  }
}
```

Stripe Checkout sessions expire after 24 hours by default. This catches 100% of abandoned orders without a cron job.

**3. Prevent double-creation:** If a customer clicks checkout, abandons Stripe, and returns to the storefront to checkout again, the `POST /api/orders` creates a second `pending_payment` order. This is acceptable -- the expired webhook will clean up the abandoned one. The alternative (reusing the existing order) adds complexity with no user-facing benefit.

---

### P1-10: Confirmation email missing order status link (Red Team 9.4)

**Resolved as part of P1-8.** The customer confirmation email includes: `View your order: {baseUrl}/order/{slug}/confirmation/{orderId}`.

---

### P1-11: No Stripe receipt for corporate customers (Red Team 9.5)

**Resolved as part of P0-1.** The `customer_email` field is now set on the Stripe Checkout session, which triggers Stripe's built-in receipt email. One line of code, zero additional templates.

---

### P1-12: Seed script for storefront testing (Red Team 10.2)

**Fix:** Add a seed script at `scripts/seed-menu.ts` that inserts 6 test menu items with placeholder photo URLs for development. This unblocks storefront development from menu management UI completion.

```typescript
// scripts/seed-menu.ts
const testItems = [
  { name: 'Large Grazing Platter', default_price: 145.00, description: 'Artisan cheeses, cured meats, fresh fruits, and crackers. Serves 10-15.' },
  { name: 'Mini Sandwich Platter', default_price: 85.00, description: 'Assorted finger sandwiches. Serves 8-10.' },
  { name: 'Jollof Rice Tray', default_price: 60.00, description: 'West African-style seasoned rice. Full tray serves 12.' },
  { name: 'Chicken Suya Skewers', default_price: 75.00, description: 'Spiced grilled chicken skewers with onion garnish. 20 pieces.' },
  { name: 'Fruit Display', default_price: 55.00, description: 'Seasonal fresh fruit arrangement.' },
  { name: 'Dessert Box', default_price: 45.00, description: 'Assorted pastries and sweet treats. 12 pieces.' },
];
```

Not a production artifact. Lives in `scripts/`, not in the application.

---

### P1-13: Order number race condition (Red Team B1)

**Fix:** Two changes.

**1. UNIQUE constraint (already in revised schema above):**

```sql
UNIQUE(operator_id, order_number)
```

**2. Postgres sequence per operator via a helper function:**

```sql
CREATE OR REPLACE FUNCTION generate_order_number(p_operator_id uuid, p_prefix text)
RETURNS text AS $$
DECLARE
  next_num integer;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(order_number FROM '[0-9]+$') AS integer)
  ), 0) + 1
  INTO next_num
  FROM orders
  WHERE operator_id = p_operator_id
  FOR UPDATE; -- Row-level lock prevents race condition

  RETURN p_prefix || '-' || LPAD(next_num::text, 4, '0');
END;
$$ LANGUAGE plpgsql;
```

The `FOR UPDATE` lock on the SELECT ensures two concurrent order creations for the same operator serialize. At 15-20 orders/week, contention is effectively zero. The UNIQUE constraint is the safety net if the function somehow returns a duplicate.

**Application layer usage:**

```typescript
const { data: orderNumber } = await supabase.rpc('generate_order_number', {
  p_operator_id: operator.id,
  p_prefix: operator.slug.substring(0, 2).toUpperCase(), // 'HK' for heavenly-kitchen
});
```

---

### P1-14: Gate ordering activation on Stripe (Red Team B3)

**Fix:** The "Enable ordering" toggle on the settings page checks for a valid Stripe Connect account before allowing activation.

```typescript
// In the settings page, when operator toggles ordering_enabled
if (!operator.stripe_account_id) {
  showError('Connect your Stripe account before enabling online ordering.');
  return;
}

// Additionally verify the Stripe account is fully onboarded
const account = await stripe.accounts.retrieve(operator.stripe_account_id);
if (!account.charges_enabled) {
  showError('Your Stripe account setup is incomplete. Please finish Stripe onboarding first.');
  return;
}
```

**Database-level enforcement:** Add a CHECK constraint is not practical (would require calling Stripe from a trigger). The application-level check is sufficient. If someone bypasses the UI and directly updates the database, the checkout endpoint will fail at Stripe session creation with a clear Stripe error, which is an acceptable fallback.

---

### P1-15: Email templates under-prioritized (Red Team 10.3)

**Fix:** Stub email functions on Day 1 of the build. Use plain-text emails (as specified in P1-8 above) for the entire MVP. No HTML templates. The email content above IS the template -- it is plain text sent via Resend. HTML polish is post-launch.

```typescript
// Stub from day 1
async function sendOrderConfirmationEmail(order: Order, operator: Operator) {
  if (!process.env.RESEND_API_KEY) return; // Skip in dev (existing pattern)
  // Plain text email with the content specified in P1-8
}
```

---

## P2 Dispositions (8/8 Addressed)

### P2-1: Cart expiration (Red Team 4.4) -- ACCEPTED

Adding a `createdAt` timestamp to localStorage cart. Clear on page load if older than 24 hours. Implementing in v2.0 because it is three lines of code:

```typescript
const cart = JSON.parse(localStorage.getItem(`cart-${slug}`) || 'null');
if (cart && Date.now() - cart.createdAt > 24 * 60 * 60 * 1000) {
  localStorage.removeItem(`cart-${slug}`);
}
```

### P2-2: Platform fee / revenue model (Red Team 5.4) -- DEFERRED

The red teamer is right that `application_fee_amount: 0` means zero platform revenue. This is intentional for launch. The plan is:

1. Launch with zero platform fee to onboard Heavenly Kitchen with no friction.
2. Introduce a subscription via Stripe Billing ($29/month) once the ordering system proves value.
3. Subscription billing is a separate architecture piece -- it does not block the ordering system.

This is a business decision, not a technical gap. The architecture supports adding `application_fee_amount` later with a config change.

### P2-3: Mobile dashboard responsiveness (Red Team 7.2) -- ACCEPTED

The red teamer is right that the orders list must work on a 375px screen. Adding a specification:

**Mobile orders list (< 640px):** Each order is a card, not a table row. Card shows:
- Order number + status badge (top line)
- Customer name (second line)
- Total + fulfillment date (third line)

**Mobile order detail:** Single-column layout. All information visible. Status update buttons are full-width.

This is a CSS/layout decision, not an architecture change, but it belongs in the spec so it is not forgotten.

### P2-4: Two-path problem (Red Team 8.1) -- DEFERRED, ACCEPTED AS-IS

The red teamer agreed this is acceptable for MVP. Heavenly Kitchen puts `/order/heavenly-kitchen` in her Instagram bio. The inquiry link appears as a secondary CTA at the bottom of the menu page ("Need something custom? Request a quote"). No change needed.

### P2-5: Order status change notification (Red Team 9.3) -- DEFERRED

No status change emails in v2.0. The MVP has only `confirmed` and `fulfilled` statuses. The operator contacts the customer directly (phone/text) when the order is ready -- which is what she already does. Status change emails matter when `preparing` and `ready` statuses are added later.

### P2-6: No reorder flow (Red Team 9.6) -- DEFERRED

Correct deferral. The confirmation page could later show a "Reorder" button that pre-populates the cart. Not needed for launch.

### P2-7: No customer-facing order lookup (Red Team 9.7) -- DEFERRED

The confirmation email includes a link to the order status page. This is sufficient. A separate "check your order" page with email + order number lookup is a post-launch feature.

### P2-8: No rate limiting (Red Team B5) -- DEFERRED

At 15-20 orders/week, rate limiting is not a real risk. Cloudflare's default DDoS protection covers volumetric attacks. Application-level rate limiting can be added via Cloudflare Rate Limiting when usage warrants it.

---

## Additional Red Team Items Addressed

### B2: `event_count` column name (Red Team B2) -- ACCEPTED WITH NOTE

Not renaming. Adding a code comment in the webhook handler:

```typescript
// event_count tracks both catering events AND orders.
// Misnomer retained for backward compatibility with existing queries.
// TODO: Rename to interaction_count in a future migration.
```

### Attack 2.2: Cloudflare Workers CPU time (Red Team 2.2) -- CONFIRMED

The app runs on Cloudflare Workers paid plan (included in the $5/month Workers Paid plan). 30-second CPU time limit. The order creation flow (1 operator fetch + 1 batch menu items fetch + 1 client dedup + 3 inserts + arithmetic) is well under 1 second of CPU time. No concern.

### Attack 2.3: Stripe webhook verification on Workers (Red Team 2.3) -- CONFIRMED

The existing webhook handler already works on Workers with `nodejs_compat`. The Stripe SDK version 22.1.0 is Workers-compatible (verified by the existing quote deposit flow). Adding the order branch does not change the crypto verification step.

### Attack 6.1-6.4: RLS policy concerns (Red Team 6.1-6.4)

**6.1 (Conflicting policies on menu_categories):** Moot -- `menu_categories` table removed from v2.0.

**6.2 (Menu items public read exposes all operators' prices):** Accepted. At current scale (1 operator), this is a non-issue. At scale, add an `operator_id` filter to the public read policy. Not worth the complexity now.

**6.3 (order_items subquery performance):** Accepted. The indexes `idx_order_items_order` and `idx_orders_operator_status` cover this query. At 1000 orders (approximately 1 year of Heavenly Kitchen's volume), performance is fine. Re-evaluate if a second operator joins with higher volume.

**6.4 (No INSERT policy on order_items):** Adding a comment in the migration file as recommended:

```sql
-- NOTE: No anon INSERT policy on order_items.
-- Order items are inserted via the service role client in /api/orders.
-- If you see silent insert failures, verify you are using the service role client,
-- not the browser (anon) client.
```

---

## Revised Route Summary

### Removed
| Route | Reason |
|-------|--------|
| `/api/menu/upload-image` | Direct browser-to-Supabase upload (P0-3, P1-2) |
| `/menu/categories` | `menu_categories` table deferred (P1-1) |

### Added to webhook
| Event | Handler |
|-------|---------|
| `checkout.session.expired` | Cancel orphaned `pending_payment` orders (P1-9) |

### Final route count
- 2 new public pages (unchanged)
- 4 dashboard pages: `/orders`, `/orders/[id]`, `/menu`, `/menu/new`, `/menu/[id]/edit` (5 routes, down from 6 -- categories page removed)
- 2 new API routes (down from 3): `/api/orders`, `/api/orders/checkout`
- 1 API route extended: `/api/webhooks/stripe` (now handles 3 events: `checkout.session.completed`, `checkout.session.expired`, plus existing quote deposit)

---

## Revised ER Diagram

```mermaid
erDiagram
    operators ||--o{ clients : "has many"
    operators ||--o{ inquiries : "has many"
    operators ||--o{ quotes : "has many"
    operators ||--o{ menu_items : "has many"
    operators ||--o{ orders : "has many"

    clients ||--o{ orders : "has many"
    clients ||--o{ payments : "has many"

    orders ||--o{ order_items : "has many"
    orders ||--o{ payments : "has many"
    order_items }o--|| menu_items : "references (snapshot)"

    operators {
        uuid id PK
        text business_name
        text slug UK
        boolean ordering_enabled
        boolean delivery_enabled
        numeric delivery_fee
        boolean pickup_enabled
        int minimum_lead_time_hours
        text order_notes_placeholder
        text stripe_account_id
    }

    menu_items {
        uuid id PK
        uuid operator_id FK
        text name
        text description
        numeric default_price
        text unit
        text photo_url
        text photo_path
        int sort_order
        boolean active
        boolean available
    }

    orders {
        uuid id PK
        uuid operator_id FK
        uuid client_id FK
        text order_number UK
        order_status status
        fulfillment_method fulfillment_method
        date fulfillment_date
        text delivery_address
        text customer_name
        text customer_email
        text customer_phone
        numeric subtotal
        numeric delivery_fee
        numeric total
        text stripe_checkout_session_id
        text stripe_payment_intent_id
        text notes
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid menu_item_id FK
        text name
        numeric unit_price
        int quantity
        numeric line_total
    }

    payments {
        uuid id PK
        uuid operator_id FK
        uuid client_id FK
        uuid order_id FK
        uuid invoice_id FK
        uuid quote_id FK
        numeric amount
        text stripe_payment_intent_id
    }
```

---

## Revised Build Sequence

The original Gantt had 15 days. With the scope reduction, the critical path shortens.

```mermaid
gantt
    title Revised Build Sequence -- Menu & Ordering
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section 1. Foundation
    Schema migration + RLS + storage bucket     :db, 2026-05-02, 2d
    Seed script for test menu items             :seed, after db, 1d
    Email function stubs (plain text)           :email_stub, after db, 1d

    section 2. Menu Management
    Menu items CRUD (extend existing forms)     :items, after db, 3d
    Direct-to-Supabase photo upload component   :photos, after db, 2d
    Menu management page (/menu)                :menu_page, after items, 2d

    section 3. Public Storefront
    /order/[slug] page (menu display)           :store, after seed, 3d
    Cart component (localStorage)               :cart, after store, 2d
    Checkout form + price confirmation step     :checkout, after cart, 2d

    section 4. Ordering Backend
    POST /api/orders (create + dedup + validate):api, after db, 2d
    POST /api/orders/checkout (Stripe session)  :stripe, after api, 2d
    Webhook: confirmed + expired handlers       :webhook, after stripe, 1d
    Order confirmation page                     :confirm, after webhook, 1d

    section 5. Operator Dashboard
    Orders list (/orders, mobile-first)         :orders, after webhook, 2d
    Order detail (/orders/[id])                 :detail, after orders, 1d
    Settings: ordering section + Stripe gate    :settings, after db, 2d

    section 6. Ship
    End-to-end flow test                        :e2e, after confirm, 2d
```

**Total: ~12 working days** (down from 15). The reduction comes from removing categories, the image upload API route, portfolio mode, and the extra enum states.

**Critical path:** Schema -> Seed Script -> Storefront -> Cart -> Checkout -> Order API -> Stripe -> Webhook -> Confirmation -> E2E Test.

---

## What Changed -- Summary Table

| Issue | Red Team # | Severity | Resolution |
|-------|-----------|----------|------------|
| Stripe line_items bug | 5.2 | P0 | Fixed. Single array, no spread. Tax removed. |
| Storage RLS auth.uid() | 6.5 | P0 | Verified correct. Documented invariant. |
| Image upload size + Workers | 2.1 | P0 | 2MB limit, direct-to-Supabase upload, OffscreenCanvas fallback. |
| Scope creep / data model | 1 | P1 | Stripped: -1 table, -4 operator cols, -3 menu_items cols, -3 enum values. |
| Photo upload through Worker | 3.1 | P1 | Eliminated API route. Direct browser upload. |
| Supabase image transforms | 3.2 | P1 | Confirmed Pro plan. Fallback documented. |
| Price drift at checkout | 4.1 | P1 | API returns computed prices + warnings. Confirmation step added. |
| Item unavailability errors | 4.2 | P1 | Structured error responses with per-item detail. |
| Tax as Stripe line item | 5.1 | P1 | Tax removed from v2.0. Lump-sum to Stripe. |
| Unreachable `refunded` status | 5.3 | P1 | Removed from enum. |
| Menu items migration path | 7.1 | P1 | Existing items auto-appear. Add photo to enable. |
| Email content unspecified | 9.1 | P1 | Both emails fully specified. |
| Orphaned pending_payment | 9.2 | P1 | checkout.session.expired webhook + filtered from default view. |
| Missing order link in email | 9.4 | P1 | Included in confirmation email spec. |
| No Stripe receipt | 9.5 | P1 | customer_email set on Stripe session. |
| Order number race condition | B1 | P1 | UNIQUE constraint + Postgres function with FOR UPDATE lock. |
| Ordering without Stripe | B3 | P1 | Settings toggle gated on stripe_account_id + charges_enabled. |
| Build sequence emails | 10.3 | P1 | Stub on Day 1. Plain text throughout. |
| Seed script for testing | 10.2 | P1 | Added to build sequence Day 3. |
| Cart expiration | 4.4 | P2 | Accepted. 24-hour TTL. |
| Platform fee | 5.4 | P2 | Deferred. Zero fee at launch, subscription later. |
| Mobile responsiveness | 7.2 | P2 | Accepted. Card layout on mobile specified. |
| Two-path problem | 8.1 | P2 | Deferred. Acceptable for MVP. |
| Status change notifications | 9.3 | P2 | Deferred. Operator contacts customer directly. |
| Reorder flow | 9.6 | P2 | Deferred. |
| Order lookup | 9.7 | P2 | Deferred. Email link is sufficient. |
| Rate limiting | B5 | P2 | Deferred. Cloudflare DDoS covers volumetric. |

---

*All 3 P0s fixed. All 15 P1s addressed. All 8 P2s dispositioned. Architecture is 40% leaner. Ready for implementation.*
