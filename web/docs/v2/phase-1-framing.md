# Phase 1: FRAMING — Menu & Ordering System (v2)

**Date:** 2026-05-01
**Trigger:** First paying customer (Heavenly Kitchen) rejected the inquiry-first model. She needs an ordering system, not a lead capture form.

---

## 1. The Problem, Restated Three Ways

### From the Operator (Heavenly Kitchen)

"I sell grazing boxes and platters. My customers already know what they want — they saw it on Instagram. Right now they DM me, I tell them the price, they say yes, I make it. Your platform makes them fill out a 4-screen form about event dates and guest counts before they can even see what I sell. That is backwards. I need them to see my menu, pick items, and pay. The form you built is for corporate catering RFPs. I sell food."

### From the Customer

"I saw a beautiful charcuterie board on Instagram. I tapped the link in her bio expecting to see a menu and prices. Instead I got a form asking me about my event type, service style, dietary restrictions, and budget range. I do not have an 'event.' I want to order a large grazing platter for Saturday. Where is the menu? Where are the prices? I went back to the DMs."

### From the Business (ThePlatterPath)

The v1 MVP was designed for a user persona that does not match our first real customer. We built an inquiry-to-quote pipeline (lead capture, human-priced quotes, deposit collection) for operators who do custom event catering with variable pricing. Heavenly Kitchen is a mobile food vendor with fixed-price menu items. The platform cannot acquire or retain operators whose primary need is "let customers see my menu and order" because that capability does not exist. We have a CRM with no storefront.

---

## 2. The Core Tension: Two Fundamentally Different Business Models

This must be named explicitly because it determines everything downstream.

| | v1: Inquiry Model | v2: Ordering Model |
|---|---|---|
| **Flow** | Inquiry --> Operator reviews --> Quote --> Customer accepts --> Deposit | Browse menu --> Add to cart --> Pay --> Operator fulfills |
| **Pricing** | Human-in-the-loop. Operator sets price per engagement. | Self-serve. Prices are fixed and published. |
| **Conversion** | Multi-step, multi-day. Operator is a bottleneck. | Single session. No operator involvement until fulfillment. |
| **Order type** | Custom events (weddings, corporate) | Standard products (grazing box, platter, charcuterie board) |
| **Payment** | Deposit % of quoted total | Full payment at checkout |
| **Who it serves** | Event caterers | Food vendors, bakers, platter makers, meal preppers |

These are not variations of the same system. They are different products. The architectural question is whether ThePlatterPath is a platform that supports both, or whether v1 was simply the wrong starting point.

**Our position:** Both models are valid and serve real segments of the catering market. The platform must support both, but the ordering model is the higher-volume, higher-urgency need for operators like Heavenly Kitchen. The inquiry model remains valuable for large custom events.

---

## 3. Unstated Assumptions (and Whether They Hold)

| # | Assumption | Status | Notes |
|---|---|---|---|
| A1 | "Add a menu" means building a menu management CRUD for operators | **Holds** | Required regardless of scope decisions |
| A2 | Menu items have fixed prices | **Partially holds** | True for Heavenly Kitchen. Some operators may want price ranges or "starting at" pricing. Defer variable pricing. |
| A3 | Customers will complete checkout in one session | **Likely** | These are impulse/planned purchases, not RFPs. Cart abandonment is the risk, not decision time. |
| A4 | The ordering flow replaces the inquiry flow | **WRONG** | They coexist. Inquiry flow serves custom/event requests. Ordering flow serves fixed-menu purchases. Operator chooses which to enable. |
| A5 | We need inventory/stock management | **Not yet** | Heavenly Kitchen does not track inventory digitally. She knows what she can make. Capacity limits (e.g., max 10 orders per day) may matter eventually, but not for MVP. |
| A6 | We need delivery/pickup logistics | **Minimal** | Need to capture fulfillment method (pickup vs delivery) and delivery address. Do NOT build a delivery tracking system. |
| A7 | We need menu item photos | **Yes, critical** | Instagram-native operators sell visually. A menu without photos is dead on arrival. Need Supabase Storage or equivalent. |
| A8 | This is "just adding a feature" to the existing app | **WRONG** | This is adding a second product surface (storefront) that shares a backend (operators, clients, payments) with the first (CRM/quoting). The public-facing UX is entirely new. |
| A9 | The existing Stripe integration handles this | **Partially** | Stripe Checkout works for payment collection, but the current integration is quote-deposit-oriented. Need to support full-amount checkout for orders, not deposit-percentage. |
| A10 | Operators want a full website builder | **WRONG** | They want a link they can put in their Instagram bio that shows their menu. That is it. Do not build themes, custom domains, or page builders. |

---

## 4. Measurable Success Criteria

"Winning" for Heavenly Kitchen specifically means:

| # | Criterion | Metric | Target |
|---|---|---|---|
| S1 | She can stop taking orders via DMs | % of orders through platform vs DM | >50% within 4 weeks of launch |
| S2 | Customers can browse her menu | Public menu page exists at /menu/[slug] or /order/[slug] | Page loads with items, photos, prices |
| S3 | Customers can order and pay without operator involvement | End-to-end order completion rate | At least 1 paid order with zero operator intervention |
| S4 | She can manage her menu herself | Menu CRUD in dashboard | Add, edit, delete, reorder, toggle availability — no developer needed |
| S5 | She gets notified of new orders | Email or dashboard notification | <5 min from payment to notification |
| S6 | She can see order history and revenue | Orders dashboard | List of orders with status, customer, items, total, date |
| S7 | Time from Instagram tap to paid order | Funnel completion time | <3 minutes for a returning customer |

**The single acid test:** Heavenly Kitchen puts theplatterpath.com/order/heavenly-kitchen in her Instagram bio link, and a customer who taps it can see her menu, select a Large Grazing Platter, pay, and leave — without ever DMing her. If that works, we win. Everything else is optimization.

---

## 5. Scope Creep Risks

This problem is a gravity well for feature bloat. Every item below is a real need that a reasonable person could argue for. Every one of them is OUT OF SCOPE for the v2 MVP.

| Risk | Why it is tempting | Why it is out of scope |
|---|---|---|
| **Inventory management** | "What if she runs out of boards?" | She knows her capacity. A toggle for "available/unavailable" per item is sufficient. |
| **Delivery zone mapping** | "What if someone orders outside her area?" | A text field for delivery notes and a flat delivery fee handles this. No geocoding, no zones. |
| **Scheduling/calendar** | "What if two orders conflict?" | She manages her own schedule. Add a lead time setting (e.g., "48 hours notice required") and a simple date picker. Do not build availability calendars. |
| **Discount codes / promos** | "She wants to offer 10% off for first orders" | Post-launch. The ordering system must work before we optimize conversion. |
| **Multiple fulfillment options per item** | "This platter is available for pickup OR delivery at different prices" | One fulfillment method per order, not per item. Delivery fee is order-level. |
| **Reviews / ratings** | "Social proof drives orders" | She has Instagram for social proof. Reviews are a retention feature, not a launch feature. |
| **Custom item builder** | "Build your own platter: choose 3 cheeses, 2 meats..." | This is a configurator, not a menu. Massive complexity. Out of scope. |
| **Multi-location support** | "She does farmers markets in 3 locations" | Single operator, single menu. Location is a fulfillment detail, not a structural concept. |
| **Tipping** | "Customers want to tip" | Nice to have. Adds Stripe complexity. Post-launch. |
| **Subscription / recurring orders** | "She has weekly platter subscribers" | This is a different business model. Post-launch. |
| **Full website / landing page** | "She needs a homepage, about page, gallery..." | She has Instagram. We provide a menu/order page and a link. Not a website builder. |

---

## 6. The Key Architectural Question

**How does the new menu/ordering system coexist with the existing inquiry flow?**

Three options:

### Option A: Separate paths, shared backend
- `/book/[slug]` remains the inquiry form (for custom event requests)
- `/order/[slug]` is the new menu/ordering page (for fixed-menu purchases)
- Operator dashboard gets a new "Orders" section alongside "Inquiries"
- Shared: operators table, clients table, Stripe account, notifications
- Separate: orders table (distinct from inquiries), menu_items table, order_lines table

### Option B: Unified storefront with mode switch
- `/menu/[slug]` shows the menu AND has an inquiry option
- Customer chooses: "Order from menu" or "Request custom catering"
- Single entry point, two exit paths

### Option C: Replace inquiry flow entirely
- Kill the inquiry form
- Everything goes through the menu
- Custom requests become a "Contact" button, not a structured form

**Recommendation: Option A for MVP, evolve toward Option B.**

Rationale:
- Option A is the lowest-risk path. It does not touch the working inquiry system.
- The data models are genuinely different (inquiries have event_date, guest_count, service_type; orders have line items, fulfillment method, delivery address).
- Operators can enable one or both based on their business model.
- Option B is the right long-term UX but requires design work on the unified page that would slow down shipping.
- Option C is wrong because some operators genuinely need the inquiry flow.

---

## 7. What "The Smallest Thing" Looks Like

Strip away everything and ask: what makes Heavenly Kitchen put this link in her bio instead of continuing to use DMs?

1. A public page at `/order/heavenly-kitchen` that shows her menu items with photos and prices
2. A cart that lets customers select items and quantities
3. A checkout that collects name, phone, email, fulfillment choice (pickup/delivery), desired date, and payment
4. A Stripe Checkout session that processes full payment
5. An email to her when an order comes in
6. An orders list in her dashboard

That is six things. Not twelve. Not twenty. Six.

---

## 8. What We Are NOT Deciding Yet

- The exact data model (Phase 4)
- Build vs. buy for image storage (Phase 4)
- Whether menu categories are needed or a flat list suffices (Phase 3, based on Heavenly Kitchen's actual menu)
- Mobile app vs. responsive web (responsive web, obviously, but stating it)
- Whether to use the existing quote_lines / menu_items tables or create new ones (Phase 4)

---

*Phase 1 complete. Proceed to Phase 2: RESEARCH.*
