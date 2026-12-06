# Phase 4: SOLUTION DESIGN -- Menu & Ordering System Architecture

**Date:** 2026-05-01
**Scope:** Architecture for adding a public menu storefront and self-serve ordering to the existing ThePlatterPath platform. This document is intended to be directly implementable.

---

## 1. Module Map

The platform has two product surfaces -- the existing CRM/quoting pipeline and the new menu/ordering storefront -- sharing a common backend.

```mermaid
graph TB
    subgraph "Public-Facing Pages (No Auth)"
        BOOK["/book/[slug]<br/>Inquiry Form<br/>(existing, unchanged)"]
        ORDER["/order/[slug]<br/>Menu Storefront<br/>(NEW)"]
        QUOTE_VIEW["/quotes/[id]<br/>Client Quote View<br/>(existing, unchanged)"]
        CONFIRM["/order/[slug]/confirmation/[id]<br/>Order Confirmation<br/>(NEW)"]
    end

    subgraph "Operator Dashboard (Auth Required)"
        DASH["/dashboard<br/>Unified Dashboard"]
        INQ["/inquiries/*<br/>Inquiry Management<br/>(existing)"]
        ORD_DASH["/orders<br/>Orders List<br/>(NEW)"]
        ORD_DETAIL["/orders/[id]<br/>Order Detail<br/>(NEW)"]
        MENU_MGMT["/menu<br/>Menu Management<br/>(NEW)"]
        MENU_EDIT["/menu/[id]/edit<br/>Menu Item Editor<br/>(NEW)"]
        MENU_NEW["/menu/new<br/>New Menu Item<br/>(NEW)"]
        CLIENTS["/clients/*<br/>CRM<br/>(existing)"]
        SETTINGS["/settings<br/>Settings<br/>(extended)"]
    end

    subgraph "API Routes"
        API_INTAKE["/api/intake<br/>(existing)"]
        API_ORDER["/api/orders<br/>Create Order<br/>(NEW)"]
        API_CHECKOUT["/api/orders/checkout<br/>Stripe Session<br/>(NEW)"]
        API_WEBHOOK["/api/webhooks/stripe<br/>(extended)"]
        API_MENU_IMG["/api/menu/upload-image<br/>Photo Upload<br/>(NEW)"]
    end

    subgraph "Shared Backend"
        SUPABASE[(Supabase Postgres)]
        STORAGE[(Supabase Storage)]
        STRIPE[Stripe Connect]
        RESEND[Resend Email]
    end

    ORDER --> API_ORDER
    API_ORDER --> API_CHECKOUT
    API_CHECKOUT --> STRIPE
    API_WEBHOOK --> SUPABASE
    API_WEBHOOK --> RESEND
    MENU_MGMT --> API_MENU_IMG
    API_MENU_IMG --> STORAGE
    ORDER --> SUPABASE
    ORDER --> STORAGE
    DASH --> ORD_DASH
    DASH --> INQ
```

### Module responsibilities

| Module | Status | Purpose |
|--------|--------|---------|
| **CRM** (clients) | Existing | Client records, contact info, order/event history, dedup |
| **Inquiry/Quoting** (inquiries, quotes, quote_lines) | Existing | Custom event requests, human-priced quotes, deposit collection |
| **Invoicing/Payments** (invoices, payments) | Existing | Event balance collection, payment tracking |
| **Menu Management** (menu_items, menu_categories) | Extend existing + new | Operator-managed menu with photos, categories, pricing, availability |
| **Ordering** (orders, order_items) | NEW | Customer self-serve ordering, Stripe full-payment checkout |
| **Public Storefront** (/order/[slug]) | NEW | Customer-facing menu browse, cart, checkout |
| **Photo Storage** (Supabase Storage) | NEW | Menu item photo upload, transformation, CDN delivery |

---

## 2. Data Model Changes

### 2.1 Existing table: `operators` -- Add columns

```sql
-- New columns on operators table
ALTER TABLE operators
  ADD COLUMN ordering_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN menu_mode text NOT NULL DEFAULT 'ordering'
    CHECK (menu_mode IN ('ordering', 'portfolio')),
  ADD COLUMN delivery_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN delivery_fee numeric(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN pickup_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN minimum_lead_time_hours integer NOT NULL DEFAULT 24,
  ADD COLUMN minimum_order_amount numeric(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN order_notes_placeholder text DEFAULT NULL,
  ADD COLUMN delivery_area_description text DEFAULT NULL,
  ADD COLUMN storefront_tagline text DEFAULT NULL;
```

**Column explanations:**

| Column | Type | Purpose |
|--------|------|---------|
| `ordering_enabled` | boolean | Master switch. When false, /order/[slug] shows nothing (or redirects to /book/[slug]). |
| `menu_mode` | text | `'ordering'` = cart + checkout enabled. `'portfolio'` = menu displayed without cart, CTA routes to inquiry form. |
| `delivery_enabled` | boolean | Whether delivery is offered as a fulfillment option. |
| `delivery_fee` | numeric | Flat delivery fee added to order total when delivery is selected. |
| `pickup_enabled` | boolean | Whether pickup is offered. At least one of pickup/delivery must be true. |
| `minimum_lead_time_hours` | integer | Minimum hours in advance an order must be placed. Date picker disables dates within this window. |
| `minimum_order_amount` | numeric | Minimum cart total required to checkout. 0 = no minimum. |
| `order_notes_placeholder` | text | Custom placeholder for the order notes field (e.g., "Any allergies or special requests?"). |
| `delivery_area_description` | text | Freetext shown to customer (e.g., "We deliver within 15 miles of downtown Austin"). |
| `storefront_tagline` | text | Short description shown on the storefront below the business name. |

### 2.2 Existing table: `menu_items` -- Add columns

The existing `menu_items` table has: id, operator_id, name, category, default_price, unit, active, created_at, updated_at.

```sql
ALTER TABLE menu_items
  ADD COLUMN description text DEFAULT NULL,
  ADD COLUMN photo_url text DEFAULT NULL,
  ADD COLUMN photo_path text DEFAULT NULL,
  ADD COLUMN category_id uuid REFERENCES menu_categories(id) ON DELETE SET NULL,
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN available boolean NOT NULL DEFAULT true,
  ADD COLUMN serves_min integer DEFAULT NULL,
  ADD COLUMN serves_max integer DEFAULT NULL,
  ADD COLUMN price_display_mode text NOT NULL DEFAULT 'fixed'
    CHECK (price_display_mode IN ('fixed', 'starting_at', 'hidden'));
```

**Column explanations:**

| Column | Type | Purpose |
|--------|------|---------|
| `description` | text | Customer-facing description shown on storefront. |
| `photo_url` | text | Full public URL to the transformed image (CDN). Computed on upload. |
| `photo_path` | text | Supabase Storage path (e.g., `menu-items/op123/item456.webp`). Needed for deletion/replacement. |
| `category_id` | uuid, FK | Reference to menu_categories. Replaces the existing freetext `category` column over time. The old `category` column stays for backward compatibility with the quote builder. |
| `sort_order` | integer | Display order within a category. Operator can drag-to-reorder. |
| `available` | boolean | Distinct from `active`. `active` = exists and can be used. `available` = currently orderable (operator can toggle off for "sold out today" without deleting). |
| `serves_min` / `serves_max` | integer | Optional. "Serves 8-12 people." Displayed on storefront. |
| `price_display_mode` | text | `'fixed'` = show exact price, allow cart add. `'starting_at'` = show "Starting at $X" (for portfolio mode). `'hidden'` = no price shown, inquiry only. |

**Note on the existing `category` column:** It remains as-is for backward compatibility with the quote builder. New menu items should use `category_id`. A migration path exists to backfill `category_id` from freetext `category` values, but this is not blocking.

### 2.3 New table: `menu_categories`

```sql
CREATE TABLE menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(operator_id, name)
);
```

Categories are optional. An operator with 3-5 items does not need categories. The storefront renders a flat list when no categories exist, and grouped sections when categories are present.

### 2.4 New table: `orders`

```sql
CREATE TYPE order_status AS ENUM (
  'pending_payment',
  'confirmed',
  'preparing',
  'ready',
  'fulfilled',
  'cancelled',
  'refunded'
);

CREATE TYPE fulfillment_method AS ENUM ('pickup', 'delivery');

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  order_number text NOT NULL,
  status order_status NOT NULL DEFAULT 'pending_payment',

  -- Fulfillment
  fulfillment_method fulfillment_method NOT NULL,
  fulfillment_date date NOT NULL,
  fulfillment_time text DEFAULT NULL,
  delivery_address text DEFAULT NULL,

  -- Customer info snapshot (denormalized for order record integrity)
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text DEFAULT NULL,

  -- Pricing
  subtotal numeric(10,2) NOT NULL DEFAULT 0.00,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0.00,
  tax_rate numeric(5,4) NOT NULL DEFAULT 0.0000,
  tax_amount numeric(10,2) NOT NULL DEFAULT 0.00,
  total numeric(10,2) NOT NULL DEFAULT 0.00,

  -- Stripe
  stripe_checkout_session_id text DEFAULT NULL,
  stripe_payment_intent_id text DEFAULT NULL,

  -- Misc
  notes text DEFAULT NULL,
  cancelled_at timestamptz DEFAULT NULL,
  cancelled_reason text DEFAULT NULL,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for operator dashboard queries
CREATE INDEX idx_orders_operator_status ON orders(operator_id, status);
CREATE INDEX idx_orders_operator_date ON orders(operator_id, fulfillment_date);
CREATE INDEX idx_orders_client ON orders(client_id);
CREATE INDEX idx_orders_stripe_session ON orders(stripe_checkout_session_id);

-- Order number generation: operator-scoped sequential
-- Format: HK-0001, HK-0002, etc. Generated in application layer using
-- the operator's slug prefix + count of existing orders.
```

**Column explanations:**

| Column | Type | Purpose |
|--------|------|---------|
| `order_number` | text | Human-readable order number. Generated as `SLUG_PREFIX-NNNN` (e.g., `HK-0001`). |
| `status` | enum | Order lifecycle. `pending_payment` -> `confirmed` (on Stripe webhook) -> operator manually moves through `preparing` -> `ready` -> `fulfilled`. |
| `fulfillment_method` | enum | Pickup or delivery. Determined at checkout. |
| `fulfillment_date` | date | When the customer wants the order. Validated against `minimum_lead_time_hours`. |
| `fulfillment_time` | text | Optional. Freetext like "Morning" or "2:00 PM". Not a strict time picker -- operators and customers negotiate informally if needed. |
| `customer_name/email/phone` | text | Snapshot of customer info at time of order. Even if client record is later edited, the order retains the original contact info. |
| `subtotal` | numeric | Sum of order_items line totals. |
| `delivery_fee` | numeric | Copied from operator settings at time of order. |
| `tax_rate` | numeric | Copied from operator's `default_tax_rate` at time of order. |

### 2.5 New table: `order_items`

```sql
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items(id) ON DELETE SET NULL,

  -- Snapshot (menu item may change after order is placed)
  name text NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  line_total numeric(10,2) NOT NULL,

  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
```

**Design decision: snapshot, not reference.** `order_items` stores the name and price at the time of order. The `menu_item_id` FK is retained for analytics (which menu items sell most) but the order record is self-contained. If the operator changes a menu item's price after the order, the order is unaffected.

### 2.6 Existing table: `clients` -- No schema changes

The clients table already has everything needed. When a customer places an order, the intake logic deduplicates by email (then phone) and creates or retrieves a client record -- identical to the existing inquiry intake flow.

The `total_revenue` and `event_count` columns on clients will be updated to also reflect order revenue. `event_count` is a misnomer for ordering but renaming it would break existing code. We add application-layer logic to increment it on order completion.

### 2.7 Existing table: `payments` -- Extend

The existing `payments` table needs one additional nullable FK:

```sql
ALTER TABLE payments
  ADD COLUMN order_id uuid REFERENCES orders(id) ON DELETE SET NULL;
```

This allows a single payments table to track payments for both quotes (deposit-based) and orders (full-payment). The existing columns `payment_type`, `payment_method`, `amount`, and `stripe_*` columns all work as-is.

### 2.8 Complete Entity Relationship Diagram

```mermaid
erDiagram
    operators ||--o{ clients : "has many"
    operators ||--o{ inquiries : "has many"
    operators ||--o{ quotes : "has many"
    operators ||--o{ menu_categories : "has many"
    operators ||--o{ menu_items : "has many"
    operators ||--o{ orders : "has many"
    operators ||--o{ events : "has many"
    operators ||--o{ invoices : "has many"

    clients ||--o{ inquiries : "has many"
    clients ||--o{ quotes : "has many"
    clients ||--o{ orders : "has many"
    clients ||--o{ payments : "has many"
    clients ||--o{ events : "has many"
    clients ||--o{ invoices : "has many"

    menu_categories ||--o{ menu_items : "contains"

    orders ||--o{ order_items : "has many"
    orders ||--o{ payments : "has many"
    order_items }o--|| menu_items : "references (snapshot)"

    inquiries ||--o| quotes : "may produce"
    quotes ||--o{ quote_lines : "has many"
    quote_lines }o--o| menu_items : "may reference"

    events ||--o{ invoices : "has many"
    invoices ||--o{ payments : "has many"

    operators {
        uuid id PK
        text business_name
        text slug UK
        boolean ordering_enabled
        text menu_mode
        boolean delivery_enabled
        numeric delivery_fee
        boolean pickup_enabled
        int minimum_lead_time_hours
        numeric minimum_order_amount
        text stripe_account_id
        numeric default_tax_rate
    }

    clients {
        uuid id PK
        uuid operator_id FK
        text name
        text email
        text phone
        numeric total_revenue
        int event_count
    }

    menu_categories {
        uuid id PK
        uuid operator_id FK
        text name
        int sort_order
        boolean active
    }

    menu_items {
        uuid id PK
        uuid operator_id FK
        uuid category_id FK
        text name
        text description
        numeric default_price
        text photo_url
        text photo_path
        int sort_order
        boolean active
        boolean available
        text price_display_mode
    }

    orders {
        uuid id PK
        uuid operator_id FK
        uuid client_id FK
        text order_number
        order_status status
        fulfillment_method fulfillment_method
        date fulfillment_date
        text customer_name
        text customer_email
        numeric subtotal
        numeric delivery_fee
        numeric tax_amount
        numeric total
        text stripe_checkout_session_id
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
        text payment_type
        text payment_method
        numeric amount
        text stripe_payment_intent_id
    }
```

---

## 3. New Routes

### 3.1 Public routes (no auth)

| Route | Purpose | Data source |
|-------|---------|-------------|
| `/order/[slug]` | Menu storefront. Browse items, add to cart, enter checkout info. | `operators` (by slug), `menu_items` (active + available), `menu_categories` (active) |
| `/order/[slug]/confirmation/[orderId]` | Post-payment confirmation page. Shows order summary, fulfillment details. | `orders` + `order_items` (by order id, validated against operator slug) |

### 3.2 Operator dashboard routes (auth required)

| Route | Purpose |
|-------|---------|
| `/orders` | Orders list. Filterable by status, date range. Shows order_number, customer_name, total, fulfillment_date, status. |
| `/orders/[id]` | Order detail. Full order info, items, customer info, status update controls, link to client record. |
| `/menu` | Menu management. List of all menu items grouped by category. Drag-to-reorder. Toggle availability. |
| `/menu/new` | Add new menu item. Name, description, price, category, photo upload, serves range. |
| `/menu/[id]/edit` | Edit existing menu item. Same fields as new, plus photo replace/remove. |
| `/menu/categories` | Category management. Add, rename, reorder, delete categories. Could be a modal or inline on `/menu` rather than a separate page. |

### 3.3 API routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/orders` | POST | Create order record + client dedup. Called from checkout form submission. Returns order ID. |
| `/api/orders/checkout` | POST | Create Stripe Checkout session for an order. Takes order ID, returns Stripe session URL. |
| `/api/orders/[id]/status` | PATCH | Update order status (operator only). |
| `/api/webhooks/stripe` | POST | Extended to handle `checkout.session.completed` for order payments (in addition to existing quote deposit handling). |
| `/api/menu/upload-image` | POST | Accept image file, compress, upload to Supabase Storage, return URL. |

---

## 4. Public Storefront Architecture: `/order/[slug]`

### 4.1 Page rendering modes

The `/order/[slug]` page renders differently based on operator settings:

```mermaid
flowchart TD
    LOAD["Customer hits /order/[slug]"] --> FETCH["Fetch operator by slug"]
    FETCH --> CHECK_ENABLED{ordering_enabled?}

    CHECK_ENABLED -->|false| REDIRECT["Redirect to /book/[slug]<br/>or show 'coming soon'"]
    CHECK_ENABLED -->|true| CHECK_MODE{menu_mode?}

    CHECK_MODE -->|ordering| ORDERING_PAGE["Full storefront<br/>Menu + Cart + Checkout"]
    CHECK_MODE -->|portfolio| PORTFOLIO_PAGE["Portfolio view<br/>Menu + 'Request a Quote' CTA<br/>No cart, no checkout"]

    ORDERING_PAGE --> BROWSE["Browse menu items<br/>with photos, prices"]
    BROWSE --> ADD_CART["Add to cart<br/>(client-side state)"]
    ADD_CART --> CHECKOUT_FORM["Checkout form:<br/>name, email, phone,<br/>fulfillment, date"]
    CHECKOUT_FORM --> CREATE_ORDER["POST /api/orders<br/>(create order + client)"]
    CREATE_ORDER --> STRIPE_SESSION["POST /api/orders/checkout<br/>(create Stripe session)"]
    STRIPE_SESSION --> STRIPE["Redirect to<br/>Stripe Checkout"]
    STRIPE --> WEBHOOK["Stripe webhook<br/>confirms payment"]
    WEBHOOK --> CONFIRM_PAGE["Redirect to<br/>confirmation page"]
    WEBHOOK --> EMAIL_CUSTOMER["Email customer<br/>order confirmation"]
    WEBHOOK --> EMAIL_OPERATOR["Email operator<br/>new order alert"]

    PORTFOLIO_PAGE --> BROWSE_ONLY["Browse menu items<br/>with photos, descriptions"]
    BROWSE_ONLY --> INQUIRY_CTA["CTA: 'Request a Quote'<br/>Links to /book/[slug]"]
```

### 4.2 Cart architecture

Cart state is client-side only. No server-side cart, no cart table, no session. Stored in React state with `localStorage` persistence keyed by operator slug.

```typescript
// Cart state shape
type CartItem = {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  photoUrl: string | null;
};

type Cart = {
  operatorSlug: string;
  items: CartItem[];
  // Computed
  subtotal: number;
  itemCount: number;
};
```

**Why client-side only:** There is no user account. Creating server-side carts for anonymous users adds complexity (expiration, cleanup, storage) with no benefit. Cart data is small (3-10 items). localStorage survives page refreshes and tab closes. The cart is scoped to a single operator -- a customer cannot mix items from two operators.

### 4.3 Checkout data flow

```mermaid
sequenceDiagram
    participant C as Customer Browser
    participant API as /api/orders
    participant CHECKOUT as /api/orders/checkout
    participant DB as Supabase
    participant S as Stripe
    participant W as /api/webhooks/stripe
    participant R as Resend

    C->>API: POST {cart, customerInfo, fulfillment}
    API->>DB: Dedup client (email, then phone)
    API->>DB: Create/retrieve client record
    API->>DB: INSERT order (status: pending_payment)
    API->>DB: INSERT order_items (snapshot from cart)
    API-->>C: { orderId }

    C->>CHECKOUT: POST { orderId }
    CHECKOUT->>DB: Fetch order + operator
    CHECKOUT->>S: Create Checkout Session<br/>(line_items from order_items,<br/>connected account,<br/>success_url, cancel_url)
    S-->>CHECKOUT: { sessionUrl }
    CHECKOUT-->>C: { url: sessionUrl }

    C->>S: Redirect to Stripe Checkout
    S->>W: checkout.session.completed webhook
    W->>DB: UPDATE order SET status = 'confirmed'
    W->>DB: INSERT payment record
    W->>DB: UPDATE client total_revenue, event_count
    W->>R: Send confirmation email to customer
    W->>R: Send new order email to operator

    S-->>C: Redirect to /order/[slug]/confirmation/[orderId]
    C->>DB: Fetch order for display
```

### 4.4 The `/api/orders` POST body

```typescript
// POST /api/orders request body
{
  operatorSlug: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  fulfillment: {
    method: 'pickup' | 'delivery';
    date: string;        // ISO date, e.g. "2026-05-10"
    time?: string;       // freetext, e.g. "Morning" or "2 PM"
    deliveryAddress?: string;
  };
  items: Array<{
    menuItemId: string;
    quantity: number;
  }>;
  notes?: string;
}
```

**Server-side validation in `/api/orders`:**

1. Fetch operator by slug. Verify `ordering_enabled = true` and `menu_mode = 'ordering'`.
2. Validate fulfillment method is enabled for this operator (`pickup_enabled` or `delivery_enabled`).
3. Validate `fulfillment_date` is at least `minimum_lead_time_hours` in the future.
4. Fetch each `menuItemId` from `menu_items`. Verify all belong to this operator, are `active = true` and `available = true`.
5. Compute `subtotal` from actual database prices (not client-submitted prices -- never trust the client).
6. Validate `subtotal >= minimum_order_amount`.
7. Compute `delivery_fee` (from operator settings, only if fulfillment is delivery).
8. Compute `tax_amount` from `default_tax_rate`.
9. Compute `total = subtotal + delivery_fee + tax_amount`.
10. Client dedup: search `clients` for matching email (then phone) under this operator. Create if not found.
11. Generate `order_number`: query count of existing orders for this operator, format as `PREFIX-NNNN`.
12. INSERT `orders` row with `status = 'pending_payment'`.
13. INSERT `order_items` rows with snapshotted name, unit_price, quantity, line_total.
14. Return `{ orderId }`.

### 4.5 Operator toggle behavior

| `ordering_enabled` | `menu_mode` | What customer sees at `/order/[slug]` |
|---------------------|-------------|---------------------------------------|
| `false` | (any) | Redirect to `/book/[slug]` if inquiry exists, or a minimal "Coming soon" page |
| `true` | `'ordering'` | Full storefront with cart and checkout |
| `true` | `'portfolio'` | Menu with photos and descriptions, "Request a Quote" CTA linking to `/book/[slug]`, no cart |

---

## 5. Operator Dashboard Changes

### 5.1 Unified dashboard approach

The existing `/dashboard` page gains a new section. The design principle: **unified view with clear separation**, not tabs that hide information.

```mermaid
graph TB
    subgraph "Dashboard Layout"
        HEADER["Summary Stats Row"]
        TODAY["Today's Fulfillments<br/>(orders due today + events today)"]
        ACTIVITY["Recent Activity Feed<br/>(new orders + new inquiries,<br/>interleaved by timestamp)"]
        QUICK["Quick Actions<br/>(View all orders, View all inquiries,<br/>Manage menu)"]
    end
```

**Summary stats row** (top of dashboard):

| Stat | Source |
|------|--------|
| Orders this week | COUNT orders WHERE fulfillment_date in current week AND status != cancelled |
| Revenue this week | SUM orders.total WHERE status = confirmed/preparing/ready/fulfilled AND created_at in current week |
| Pending inquiries | COUNT inquiries WHERE status = 'new' |
| Upcoming events | COUNT events WHERE event_date >= today AND status = 'confirmed' |

**Today's fulfillments panel:** A single list showing orders due today (with status badges) and events happening today. Sorted by time. This gives the operator a single answer to "what do I need to make/do today."

**Recent activity feed:** Interleaved stream of new orders and new inquiries, sorted by created_at descending. Each item shows type (order vs inquiry), customer name, amount, and timestamp. Tapping navigates to the detail page.

### 5.2 Orders list (`/orders`)

| Column | Source |
|--------|--------|
| Order # | `order_number` |
| Customer | `customer_name` |
| Items | Count of `order_items` + first item name |
| Total | `total` |
| Fulfillment | `fulfillment_method` + `fulfillment_date` |
| Status | `status` badge |
| Created | `created_at` |

Filters: status (all, confirmed, preparing, ready, fulfilled, cancelled), date range, fulfillment method.

### 5.3 Order detail (`/orders/[id]`)

Shows: full order info, line items with quantities and prices, customer info (linked to client record), fulfillment details, status update buttons (confirm -> preparing -> ready -> fulfilled), payment info, and a cancel action.

### 5.4 Menu management (`/menu`)

List of all menu items grouped by category (or flat if no categories). Each item shows: photo thumbnail, name, price, availability toggle, sort handle.

Actions: add item, edit item, toggle availability (inline), reorder (drag or up/down), manage categories.

The menu management page also shows a preview link to `/order/[slug]` so the operator can see what customers see.

### 5.5 Settings extensions

The existing `/settings` page gains a new section: **Ordering Settings**.

Fields:
- Toggle: Enable online ordering
- Menu mode: Ordering / Portfolio only
- Pickup enabled (toggle)
- Delivery enabled (toggle)
- Delivery fee (number input, shown when delivery enabled)
- Delivery area description (text, shown when delivery enabled)
- Minimum lead time (number input, hours)
- Minimum order amount (number input)
- Storefront tagline (text)
- Order notes placeholder (text)

---

## 6. Photo Storage

### 6.1 Storage architecture

```mermaid
flowchart LR
    subgraph "Upload Flow"
        PHONE["Operator's Phone<br/>(camera/gallery)"] --> FORM["Menu Item Form<br/>file input / drag-drop"]
        FORM --> CLIENT_RESIZE["Client-side resize<br/>(max 2000px, JPEG 0.8)"]
        CLIENT_RESIZE --> API["POST /api/menu/upload-image"]
        API --> VALIDATE["Validate:<br/>file type, size,<br/>operator auth"]
        VALIDATE --> STORAGE["Supabase Storage<br/>bucket: menu-photos<br/>path: {operator_id}/{item_id}.webp"]
        STORAGE --> URL["Return public URL"]
        URL --> DB["UPDATE menu_items<br/>SET photo_url, photo_path"]
    end

    subgraph "Serving Flow"
        CUSTOMER["Customer browser"] --> CDN_URL["Supabase CDN URL<br/>/render/image/public/menu-photos/..."]
        CDN_URL --> TRANSFORM["?width=800&height=800<br/>&resize=cover&quality=80"]
        TRANSFORM --> CDN["Supabase CDN<br/>(285+ edge locations)"]
    end
```

### 6.2 Supabase Storage bucket configuration

```sql
-- Create public bucket for menu photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-photos',
  'menu-photos',
  true,
  5242880,  -- 5MB max
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);
```

### 6.3 Storage path convention

```
menu-photos/{operator_id}/{menu_item_id}.webp
```

One photo per item. Replacing a photo overwrites the same path. This avoids orphaned files.

### 6.4 Client-side preprocessing

Before upload, the browser resizes the image:
- Max dimension: 2000px (either width or height)
- Format: JPEG at quality 0.8
- This reduces a typical iPhone photo from 5-8MB to 200-500KB before it even hits the network

```typescript
// Pseudocode for client-side resize
async function preprocessImage(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const MAX = 2000;
  let { width, height } = img;
  if (width > MAX || height > MAX) {
    const scale = MAX / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
}
```

### 6.5 Serving URLs

For storefront display (menu grid):
```
{SUPABASE_URL}/storage/v1/render/image/public/menu-photos/{operator_id}/{item_id}.webp?width=600&height=600&resize=cover&quality=80
```

For storefront display (item detail / modal):
```
{SUPABASE_URL}/storage/v1/render/image/public/menu-photos/{operator_id}/{item_id}.webp?width=1200&quality=85
```

For dashboard thumbnails:
```
{SUPABASE_URL}/storage/v1/render/image/public/menu-photos/{operator_id}/{item_id}.webp?width=200&height=200&resize=cover&quality=70
```

### 6.6 Next.js Image integration

Use a custom loader for `next/image` that points to Supabase transformations:

```typescript
const supabaseImageLoader = ({ src, width, quality }: {
  src: string;
  width: number;
  quality?: number;
}) => {
  return `${src}?width=${width}&quality=${quality || 80}&resize=cover`;
};

// Usage in component
<Image
  loader={supabaseImageLoader}
  src={item.photo_url}
  alt={item.name}
  width={600}
  height={600}
/>
```

---

## 7. Stripe Integration

### 7.1 Current state

The existing Stripe integration supports:
- Stripe Connect (operators have `stripe_account_id`, onboarding flow exists)
- Checkout Sessions for quote deposits (percentage of quote total)
- Webhook handler for `checkout.session.completed`
- Payment records in the `payments` table

### 7.2 Extension for orders

The order checkout creates a Stripe Checkout Session with these differences from the quote flow:

| Aspect | Quote deposit flow | Order flow |
|--------|-------------------|------------|
| Amount | `deposit_amount` (% of quote total) | `total` (full amount) |
| Line items | Single "Deposit for Quote #X" line | Itemized: each order_item as a Stripe line_item |
| Metadata | `{ type: 'quote_deposit', quoteId }` | `{ type: 'order', orderId }` |
| Success URL | `/quotes/[id]?payment=success` | `/order/[slug]/confirmation/[orderId]` |
| Cancel URL | `/quotes/[id]` | `/order/[slug]?cancelled=true` |
| Connected account | `stripe_account_id` (same) | `stripe_account_id` (same) |

### 7.3 Checkout session creation

```typescript
// POST /api/orders/checkout
const session = await stripe.checkout.sessions.create({
  mode: 'payment',
  payment_method_types: ['card'],
  line_items: orderItems.map(item => ({
    price_data: {
      currency: 'usd',
      product_data: {
        name: item.name,
      },
      unit_amount: Math.round(item.unit_price * 100), // cents
    },
    quantity: item.quantity,
  })).concat(
    // Add delivery fee as a line item if applicable
    order.delivery_fee > 0
      ? [{
          price_data: {
            currency: 'usd',
            product_data: { name: 'Delivery Fee' },
            unit_amount: Math.round(order.delivery_fee * 100),
          },
          quantity: 1,
        }]
      : []
  ),
  // Tax handled via Stripe automatic tax or manual line item
  ...(order.tax_amount > 0
    ? {
        line_items: [/* ...existing items..., */ {
          price_data: {
            currency: 'usd',
            product_data: { name: 'Tax' },
            unit_amount: Math.round(order.tax_amount * 100),
          },
          quantity: 1,
        }],
      }
    : {}),
  metadata: {
    type: 'order',
    orderId: order.id,
    operatorId: order.operator_id,
  },
  // Payment goes to connected account
  payment_intent_data: {
    application_fee_amount: 0, // Platform fee TBD
    transfer_data: {
      destination: operator.stripe_account_id,
    },
  },
  success_url: `${baseUrl}/order/${operator.slug}/confirmation/${order.id}`,
  cancel_url: `${baseUrl}/order/${operator.slug}?cancelled=true`,
});
```

### 7.4 Webhook handler extension

The existing webhook handler needs a branch based on `session.metadata.type`:

```typescript
// In /api/webhooks/stripe handler for checkout.session.completed
const session = event.data.object;

if (session.metadata.type === 'order') {
  // ORDER PAYMENT
  const orderId = session.metadata.orderId;

  // 1. Update order status
  await supabase
    .from('orders')
    .update({
      status: 'confirmed',
      stripe_payment_intent_id: session.payment_intent,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  // 2. Create payment record
  await supabase
    .from('payments')
    .insert({
      operator_id: session.metadata.operatorId,
      order_id: orderId,
      client_id: order.client_id,
      payment_type: 'full',
      payment_method: 'stripe',
      amount: session.amount_total / 100,
      stripe_payment_intent_id: session.payment_intent,
      stripe_checkout_session_id: session.id,
    });

  // 3. Update client stats
  await supabase.rpc('increment_client_stats', {
    p_client_id: order.client_id,
    p_revenue: session.amount_total / 100,
  });

  // 4. Send emails
  await sendOrderConfirmationEmail(order);
  await sendNewOrderNotificationEmail(operator, order);

} else if (session.metadata.type === 'quote_deposit') {
  // EXISTING QUOTE DEPOSIT LOGIC (unchanged)
  // ...
}
```

### 7.5 Same webhook handler, not separate

Using the same `/api/webhooks/stripe` endpoint is the correct choice. Reasons:
- Stripe sends all events to one webhook URL per environment
- The handler already exists and is configured
- Branching on `metadata.type` is clean and maintainable
- Avoids configuring multiple webhook endpoints in Stripe dashboard

---

## 8. Client Record Integration

### 8.1 Dedup logic (same as existing intake)

The existing inquiry intake API deduplicates clients by email first, then phone. The order creation endpoint uses the identical logic:

```mermaid
flowchart TD
    ORDER["Customer submits order"] --> EMAIL{"Client with this email<br/>exists for this operator?"}
    EMAIL -->|Yes| USE_EXISTING["Use existing client record"]
    EMAIL -->|No| PHONE{"Client with this phone<br/>exists for this operator?"}
    PHONE -->|Yes| USE_PHONE["Use existing client record<br/>(update email if missing)"]
    PHONE -->|No| CREATE["Create new client record"]
    USE_EXISTING --> LINK["Link order to client_id"]
    USE_PHONE --> LINK
    CREATE --> LINK
```

### 8.2 Client record enrichment from orders

When an order is placed, the client record is updated:
- `total_revenue` += order total (on payment confirmation, not on order creation)
- `event_count` += 1 (on payment confirmation)
- `last_event_date` = MAX(last_event_date, order.fulfillment_date)
- `source` = 'storefront' if this is a new client created via the ordering flow

### 8.3 Unified client history

The client detail page (`/clients/[id]`) already shows inquiries. It gains an additional section showing orders:

| Tab/Section | Content |
|-------------|---------|
| Inquiries | Existing. List of inquiries with status. |
| Orders | NEW. List of orders with order_number, date, items summary, total, status. |
| Payments | Existing. Now includes order payments alongside quote/invoice payments. |

The operator sees a single client profile with all interactions -- both inquiry-based and order-based.

---

## 9. RLS Policies

### 9.1 New table: `menu_categories`

```sql
-- Operators can manage their own categories
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Operators manage own categories"
  ON menu_categories FOR ALL
  USING (operator_id = auth.uid())
  WITH CHECK (operator_id = auth.uid());

-- Public can read active categories (for storefront)
CREATE POLICY "Public read active categories"
  ON menu_categories FOR SELECT
  USING (active = true);
```

### 9.2 Existing table: `menu_items` -- Add public read policy

The existing `menu_items` table likely has RLS that restricts to authenticated operator access. Add:

```sql
-- Public can read active + available items (for storefront)
CREATE POLICY "Public read active menu items"
  ON menu_items FOR SELECT
  USING (active = true);
```

The existing operator CRUD policy remains. The public policy only grants SELECT.

### 9.3 New table: `orders`

```sql
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Operators can read and update their own orders
CREATE POLICY "Operators manage own orders"
  ON orders FOR ALL
  USING (operator_id = auth.uid())
  WITH CHECK (operator_id = auth.uid());

-- Service role inserts orders (from API route)
-- No anon insert policy needed -- order creation goes through API route
-- using the service role client, not the browser client.

-- Public can read their own order by ID (for confirmation page)
-- Implemented via API route with service role, not direct anon access.
-- This avoids exposing order data through RLS to anonymous users.
```

**Design decision:** Orders are NOT directly accessible to anonymous users via Supabase client. The confirmation page fetches order data through an API route that uses the service role. This is more secure than granting anon SELECT access with a filter on order ID, because order IDs are UUIDs that could be guessed or leaked.

### 9.4 New table: `order_items`

```sql
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Operators can read order items for their orders
CREATE POLICY "Operators read own order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.operator_id = auth.uid()
    )
  );

-- Insert via service role (API route)
-- No anon access needed
```

### 9.5 Supabase Storage: `menu-photos` bucket

```sql
-- Public read (photos are public-facing assets)
CREATE POLICY "Public read menu photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'menu-photos');

-- Operators can upload/update/delete their own photos
CREATE POLICY "Operators manage own menu photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'menu-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Operators update own menu photos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'menu-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Operators delete own menu photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'menu-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

The path convention `menu-photos/{operator_id}/{item_id}.webp` ensures that `storage.foldername(name)[1]` equals the operator's auth UID, which is also their `operators.id`.

---

## 10. Build Sequence

### 10.1 Dependency graph

```mermaid
gantt
    title Build Sequence - Menu & Ordering System
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section 1. Database
    Schema migration (new tables + columns)       :db, 2026-05-02, 2d
    RLS policies                                  :rls, after db, 1d
    Storage bucket setup                          :bucket, after db, 1d

    section 2. Menu Management
    Menu categories CRUD                          :cat, after rls, 2d
    Menu items CRUD (extend existing)             :items, after cat, 3d
    Photo upload API + client resize              :photos, after bucket, 2d
    Menu management page (/menu)                  :menu_page, after items, 3d
    Menu item form (new + edit)                   :menu_form, after photos, 2d

    section 3. Public Storefront
    /order/[slug] page (menu display)             :storefront, after menu_page, 3d
    Cart component (client-side)                  :cart, after storefront, 2d
    Checkout form component                       :checkout_form, after cart, 2d
    Portfolio mode rendering                      :portfolio, after storefront, 1d

    section 4. Ordering Backend
    POST /api/orders (create + client dedup)      :api_order, after rls, 2d
    POST /api/orders/checkout (Stripe session)    :api_checkout, after api_order, 2d
    Extend webhook handler                        :webhook, after api_checkout, 1d
    Order confirmation page                       :confirm, after webhook, 1d

    section 5. Operator Dashboard
    Orders list page (/orders)                    :orders_list, after webhook, 2d
    Order detail page (/orders/[id])              :order_detail, after orders_list, 2d
    Dashboard updates (stats + activity)          :dash, after orders_list, 2d
    Client detail extensions (order history)      :client_ext, after order_detail, 1d

    section 6. Settings + Emails
    Ordering settings section                     :settings, after rls, 2d
    Order confirmation email template             :email_cust, after webhook, 1d
    New order notification email template          :email_op, after webhook, 1d

    section 7. Integration Testing
    End-to-end flow test                          :e2e, after confirm, 2d
```

### 10.2 Build order rationale

**Phase 1: Database (Days 1-3).** Everything depends on the schema. Migration runs first. RLS and storage bucket are parallel.

**Phase 2: Menu Management (Days 3-8).** The operator must be able to create menu items before the storefront can display anything. Photo upload is parallel with categories/items CRUD because it is a separate API. The menu management page is the operator's primary setup surface.

**Phase 3: Public Storefront (Days 7-12).** Depends on menu items existing. The storefront page, cart, and checkout form are sequential -- each depends on the previous. Portfolio mode is a quick branch off the storefront.

**Phase 4: Ordering Backend (Days 3-9).** The API routes can be built in parallel with the storefront UI. The order creation API depends only on the schema. The Stripe checkout endpoint depends on order creation. The webhook extension depends on the checkout endpoint.

**Phase 5: Operator Dashboard (Days 9-14).** Depends on orders existing. The orders list and detail pages are the operator's management surface. Dashboard stats update and client history extension follow.

**Phase 6: Settings + Emails (Days 3-10).** Settings can be built early (depends only on schema). Email templates depend on the webhook being functional.

**Phase 7: Integration Testing (Days 13-15).** Full end-to-end: operator creates menu -> customer browses -> adds to cart -> checks out -> Stripe payment -> webhook fires -> order confirmed -> emails sent -> operator sees order in dashboard.

### 10.3 Critical path

The critical path is: **Schema -> Menu Items CRUD -> Menu Page -> Storefront -> Cart -> Checkout Form -> Order API -> Stripe Checkout -> Webhook -> Confirmation Page**.

This is the minimum sequence that produces the acid test: a customer taps a link, sees the menu, adds an item, pays, and the operator gets notified.

### 10.4 What can be deferred past initial launch

These are real features that are not needed for the first order to flow through:

| Feature | Why it can wait |
|---------|----------------|
| Menu categories | Flat list works for 3-10 items. Categories matter at 10+. |
| Drag-to-reorder | `sort_order` field exists. Manual number entry or up/down arrows work until drag-drop is built. |
| Portfolio mode | Only needed for Operator C persona. Heavenly Kitchen needs ordering mode. |
| Dashboard stats | The orders list page is sufficient. Stats are nice but not blocking. |
| Client history extension | Operators can see orders in the orders list. Linking to client detail is polish. |
| Order status progression | For MVP, orders go from `confirmed` to `fulfilled`. The intermediate states (`preparing`, `ready`) can be added later. |
| Order cancellation + refund | Handle manually via Stripe dashboard for the first few weeks. Build the UI after the happy path is proven. |

---

## 11. Summary: What Gets Built

### New database objects
- 1 new table: `orders` (13 columns + timestamps)
- 1 new table: `order_items` (7 columns + timestamp)
- 1 new table: `menu_categories` (6 columns + timestamps)
- 2 new enums: `order_status`, `fulfillment_method`
- 10 new columns on `operators`
- 8 new columns on `menu_items`
- 1 new column on `payments`
- 1 new Storage bucket: `menu-photos`
- 7 new RLS policies + 4 storage policies

### New routes
- 2 public pages: `/order/[slug]`, `/order/[slug]/confirmation/[orderId]`
- 4 dashboard pages: `/orders`, `/orders/[id]`, `/menu`, `/menu/new`, `/menu/[id]/edit`
- 3 API routes: `/api/orders`, `/api/orders/checkout`, `/api/menu/upload-image`
- 1 API route extended: `/api/webhooks/stripe`
- 1 dashboard page extended: `/settings`

### Existing code touched
- Webhook handler: add `order` branch alongside existing `quote_deposit` branch
- Client dedup logic: extracted to shared utility (used by both intake and order APIs)
- Dashboard: add summary stats and activity feed
- Client detail page: add orders section
- Settings page: add ordering settings section
- TypeScript types: add Order, OrderItem, MenuCategory types, extend MenuItem and Operator types

### What is NOT built
- Inventory management
- Delivery zone mapping / geocoding
- Scheduling / availability calendar
- Discount codes / promo codes
- Custom item builder / configurator
- Multi-location support
- Tipping
- Subscriptions / recurring orders
- Custom domains
- Marketplace / discovery
- POS integration
- Loyalty / referral programs
- Payroll / employee management

---

*Phase 4 complete. Proceed to Phase 5: CONVERGENCE.*
