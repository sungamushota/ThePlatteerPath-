# Phase 5: CONVERGENCE — Menu & Ordering System (v2)

**Date:** 2026-05-01

---

## What We Are Building

We are building a public menu storefront and ordering system for ThePlatterPath so that solo food vendors like Heavenly Kitchen can take paid orders directly from their Instagram bio link instead of managing every sale through DMs and Venmo.

---

## Review Against Phase 1 Success Criteria

| # | Criterion | Architecture Delivers? | How |
|---|-----------|----------------------|-----|
| S1 | She can stop taking orders via DMs (>50% through platform in 4 weeks) | YES | `/order/[slug]` storefront with full cart-to-payment flow, zero operator involvement required |
| S2 | Customers can browse her menu | YES | Public page with photos, names, descriptions, prices. No login. Mobile-first. |
| S3 | Customers can order and pay without operator involvement | YES | Cart, checkout form, Stripe Checkout for full payment, automated confirmation emails to both parties |
| S4 | She can manage her menu herself | YES | Menu CRUD extending existing menu_items table. Direct-to-Supabase photo upload from phone. Existing items auto-appear (10-15 min setup, not 60). |
| S5 | She gets notified of new orders (<5 min) | YES | Operator notification email via Resend on webhook confirmation. Dashboard orders list. |
| S6 | She can see order history and revenue | YES | `/orders` list with status, customer, items, total, date. Mobile card layout specified. |
| S7 | Time from Instagram tap to paid order (<3 min) | YES | Menu loads immediately. Checkout is one screen (name, phone, email, fulfillment, date, payment). Three steps: browse, checkout, pay. |

**The acid test from Phase 1:** "Heavenly Kitchen puts theplatterpath.com/order/heavenly-kitchen in her Instagram bio link, and a customer who taps it can see her menu, select a Large Grazing Platter, pay, and leave -- without ever DMing her." The revised architecture delivers this with two new tables, two API routes, one webhook extension, and seven new pages.

---

## Confirmed Success Metrics

All seven metrics from Phase 1 stand unchanged. No updates needed. The architecture maps to each one without gaps.

---

## Scope

### IN (v2.0 launch)
- Public storefront at `/order/[slug]` with menu items, photos, prices
- Cart (localStorage, per-operator, 24-hour expiry)
- Checkout with price validation, warnings for stale prices, Stripe Checkout
- Menu CRUD in operator dashboard (add, edit, delete, reorder, toggle availability, photo upload)
- Orders dashboard (list + detail, mobile card layout)
- Order confirmation emails (customer + operator, plain text, itemized)
- Stripe receipt via `customer_email` on session
- Webhook handlers for `checkout.session.completed` and `checkout.session.expired`
- Order number generation with race condition safety (Postgres function + UNIQUE constraint)
- Ordering toggle gated on Stripe Connect onboarding
- Client deduplication (existing pattern) -- every order auto-creates a CRM record
- Seed script for development testing

### OUT (explicitly deferred)
- Menu categories (flat list sufficient for 5-8 items)
- Portfolio/display-only mode (Operator C persona is hypothetical; add when real)
- Tax handling (removed entirely; use Stripe Tax when needed)
- Inventory management (availability toggle is sufficient)
- Delivery zone mapping / geocoding (flat fee + address field)
- Scheduling / availability calendar (lead time setting + date picker)
- Discount codes, tipping, subscriptions, recurring orders
- Order status change emails (operator contacts customer directly)
- Reorder flow, customer order lookup page
- Custom domains, website builder, landing pages
- Platform fee / commission (zero at launch; subscription model later)
- Rate limiting (Cloudflare default DDoS protection is sufficient at current volume)
- HTML email templates (plain text for launch)
- Multi-user / staff access to dashboard

---

## Remaining Risks for MVP Strategist

1. **Photo quality is make-or-break.** The storefront lives or dies on food photos. Client-side resize to 1500px/JPEG 0.8 is the only image processing. If operators upload dark, blurry, or poorly cropped photos, the storefront looks bad and no amount of code fixes it. Consider: a "photo tips" tooltip on the upload form.

2. **Heavenly Kitchen's setup time.** She has existing menu_items from the quote builder, but every item needs a photo added. If she has 8 items and each photo upload takes 2 minutes, that is 16 minutes of setup before the storefront is usable. The seed script helps development, but the real operator's first 20 minutes determine whether she finishes setup or abandons it.

3. **Mobile dashboard is a hard requirement, not a nice-to-have.** Phase 3 confirmed she manages her business entirely from her phone. The orders list and order detail pages must work flawlessly on a 375px screen. This is a CSS priority, not a stretch goal.

4. **No revenue model at launch.** The platform charges nothing. This is intentional (reduce adoption friction) but means the build must be time-boxed. The 12-day estimate from the revised architecture is the budget. Scope cannot expand without a revenue justification.

5. **The `generate_order_number` function has a theoretical race on first-ever order.** The red team flagged this: `FOR UPDATE` locks zero rows when no orders exist. The UNIQUE constraint catches it, but the API needs retry logic or the first simultaneous orders for a new operator could surface a 500 error. Edge case, but worth a try/catch.

---

*Phase 5 complete. Proceed to Phase 6: MVP STRATEGY.*
