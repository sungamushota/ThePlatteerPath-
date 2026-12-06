# Phase 4: RED TEAM FINAL VERDICT

**Date:** 2026-05-01
**Reviewer:** Red Team
**Document under review:** phase-4-architecture-revised.md

---

## P0 Scorecard (3/3)

| # | Issue | Adequately Addressed? | Notes |
|---|-------|-----------------------|-------|
| 5.2 | Stripe line_items overwrite bug | YES | Single array, no spread. Tax removed entirely. Clean fix. |
| 6.5 | Storage RLS assumes operators.id = auth.uid() | YES | Verified against existing onboarding code. Column comment added for future devs. |
| 2.1 | Image upload on Cloudflare Workers | YES | Hard 2MB bucket limit, direct-to-Supabase upload (eliminates the Worker entirely), OffscreenCanvas fallback with clear error. This is better than what I asked for. |

## Critical P1 Scorecard (15/15)

| # | Issue | Adequately Addressed? | Notes |
|---|-------|-----------------------|-------|
| 1 | Scope creep / data model bloat | YES | Removed menu_categories, menu_mode, price_display_mode, serves_min/max, tax fields, fulfillment_time, 3 enum values. 40% leaner. Kept order_notes_placeholder with a reasonable justification -- I will allow it. |
| 3.1 | Photo upload routed through Worker | YES | API route deleted. Direct browser upload. |
| 3.2 | Supabase image transforms require Pro | YES | Confirmed Pro plan in use. Fallback documented. |
| 4.1 | Price drift between cart and checkout | YES | API returns computed prices with per-item priceChanged flags and a warnings array. Confirmation step before Stripe redirect. Exactly what I asked for. |
| 4.2 | Unavailable item error handling | YES | Structured errors with item-level detail. 200 with warnings for partial unavailability, 422 for total unavailability. |
| 5.1 | Tax as a Stripe line item | YES | Tax removed from v2.0 entirely. Lump-sum to Stripe. |
| 5.3 | Unreachable refunded status | YES | Removed from enum. |
| 7.1 | No migration from existing menu_items | YES | Existing items auto-appear on menu management page. Setup progress indicator. Reduces onboarding from 30-60 min to 10-15 min. |
| 9.1 | Email content unspecified | YES | Both emails fully specified with field-level detail. Plain text. From address defined. |
| 9.2 | Abandoned pending_payment orders | YES | checkout.session.expired webhook handler + filtered from default operator view. |
| 9.4 | Missing order link in confirmation email | YES | Included in email spec. |
| 9.5 | No Stripe receipt for corporate customers | YES | customer_email set on Stripe session. |
| 10.2 | Menu management blocks storefront testing | YES | Seed script added to build sequence. |
| B1 | Order number race condition | YES | UNIQUE(operator_id, order_number) constraint + Postgres function with FOR UPDATE lock. Belt and suspenders. |
| B3 | Ordering enabled without Stripe | YES | Toggle gated on stripe_account_id existence + charges_enabled check. |

## One Remaining Nitpick

The `generate_order_number` function uses `SELECT MAX(...) FROM orders WHERE operator_id = $1 FOR UPDATE`. The `FOR UPDATE` clause locks rows returned by SELECT, but if there are zero orders, there are zero rows to lock. Two truly simultaneous first orders for a brand-new operator could still race. The UNIQUE constraint catches this (one insert fails, needs retry logic). At Heavenly Kitchen's volume this will literally never happen. Not blocking.

---

## FINAL VERDICT: Ship it.

Every P0 is fixed. Every P1 is addressed with specific code, schema changes, or explicit deferrals with rationale. The architect did not just wave hands -- the Stripe code is rewritten, the upload route is deleted, the schema is 40% smaller, the checkout flow has a price confirmation step, and both emails are specified down to the field level. The scope is tight: two new tables, one new enum, six operator columns, five menu_items columns, two API routes, one webhook extension. This is buildable in 12 days by someone who knows the codebase. The P2 deferrals are all correct calls -- none of them block a first customer from placing a real order and paying real money. Start building.
