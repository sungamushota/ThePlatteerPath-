# Heavenly Kitchen -- Customer Flow

## Overview

One unified link -> Services page -> Branch into Inquiry or Order based on service type and guest count.

---

## Flow Diagram

```
+-----------------------------------------------------+
|              HEAVENLY KITCHEN                        |
|           theplatterpath.com/book/heavenly-kitchen   |
|                                                      |
|  "Perth's home of authentic African cuisine"         |
|                                                      |
|  +---------+ +---------+ +---------+ +-----------+  |
|  | WEDDINGS| | EVENTS  | |MEAL PREP| | COOKING   |  |
|  |         | |         | |         | | CLASSES   |  |
|  +---------+ +---------+ +---------+ +-----------+  |
+------+----------+------------+-------------+---------+
       |          |            |             |
       v          v            |             v
  +---------+ +----------+    |        +----------+
  | INQUIRY | |How many  |    v        | INQUIRY  |
  |  FORM   | | guests?  | +--------+ |  FORM    |
  |         | +-----+----+ |INACTIVE| | (basic)  |
  | Name    |       |      |until   | +----+-----+
  | Date    |   +---+---+  |client  |      |
  | Location|   |       |  |confirms|      |
  | Guests  |   v       v  +--------+      |
  | Menu    | <50     50+                   |
  |  type   | guests  guests               |
  | Notes   |   |       |                  |
  +----+----+   |       |                  |
       |        v       v                  |
       |   +--------+ +---------+          |
       |   | ORDER  | | INQUIRY |          |
       |   | FLOW   | |  FORM   |          |
       |   |        | | (same)  |          |
       |   | Pick   | +----+----+          |
       |   | items  |      |               |
       |   | Cart   |      |               |
       |   | Info   |      |               |
       |   | Pay    |      |               |
       |   +---+----+      |               |
       |       |           |               |
       v       v           v               v
  +----------------------------------------------+
  |        OPERATOR DASHBOARD                     |
  |                                               |
  |  Inquiries (respond, build quote, send)       |
  |  Orders (confirm, fulfill, manage)            |
  |  Revenue tracking                             |
  |  Calendar (block dates manually)              |
  +----------------------------------------------+
```

---

## Service Details

### 1. Weddings

- **Flow:** Inquiry only (no direct ordering)
- **Description:** "Full-service catering for your special day. Options include setup, serving, and pack-down."
- **Inquiry fields:**
  - First name, Last name
  - Event date
  - Location / Venue
  - Number of guests
  - Menu type: Standard (Existing Set Menu) or Customized
  - Additional information (free text)
- **What happens next:** Operator receives inquiry -> contacts customer -> builds custom quote -> sends quote

### 2. Events

- **Flow:** Depends on guest count
- **Description:** "Birthdays, bridal showers, baby showers, intimate gatherings, and more."
- **Under 50 guests:** Customer can browse menu and order directly (same flow as current storefront)
- **50+ guests:** Inquiry form (same fields as weddings) -- operator builds custom quote
- **Inquiry fields:** Same as weddings
- **Order flow:** Pick menu items -> Cart -> Customer info -> Fulfillment details -> Stripe checkout

### 3. Meal Prep (Inactive -- Needs Client Confirmation)

- **Flow:** Weekly subscription (TBD)
- **Description:** "Fresh, seasonal meals delivered weekly. Menu rotates monthly."
- **Options:** TBD -- rotating set menu, subscription-based
- **Status:** Not active. Client has not confirmed whether to bring this back. Do not build until confirmed.

### 4. Cooking Classes

- **Flow:** Inquiry form (basic -- name, email, message)
- **Description:** "Learn to cook authentic dishes in the comfort of your home."
- **Options:** Individual or Group (details TBD from client)
- **Status:** Basic inquiry page now so customers can express interest. Full booking flow built later when client provides content/pricing.

---

## Calendar Availability

### MVP (Build Now)

- Operator manually blocks dates in dashboard settings
- Blocked dates appear greyed out and unselectable on inquiry/order forms
- Simple date picker with blocked dates disabled

### Future (Not in MVP)

- Google Calendar sync (auto-block dates from operator's calendar)
- Automatic conflict detection across bookings
- Multi-day event blocking

---

## Menu Types (Inquiry)

| Type | Description |
|------|-------------|
| **Standard (Existing Set Menu)** | Standardized menu -- set dishes, set pricing |
| **Customized** | Customer specifies what they want -- operator builds custom quote |

---

## What Stays the Same

- Operator dashboard (approved by customer)
- Quote builder + payment flow
- Menu management (add/edit/delete items)
- Revenue tracking
- Email notifications

---

## Confirmed vs Assumptions vs Needs Client Confirmation

### Confirmed (from client meeting)

- Unified services page with 4 service types
- Weddings = inquiry only
- Events under 50 guests = direct order, 50+ = inquiry
- Standard menu vs customized menu option on inquiry
- Cooking classes offering exists
- Setup/serving/pack-down are optional add-ons for weddings, not automatic inclusions

### Assumptions (our recommendations, client has not explicitly confirmed)

- 50-guest threshold for events (exact number TBD)
- Deposit payment happens after quote acceptance (standard flow, not changing)
- Calendar availability blocks dates for all service types

### Needs Client Confirmation

- Meal prep: Is this service active? Should we show it or hide it entirely?
- Cooking classes: What content/pricing to show? For now, basic inquiry only.
- Exact guest count threshold for events order vs inquiry split

---

## Pre-Launch Requirements

- **Stripe Connect:** Route payments to client's own Stripe account (must be set up before going live with real payments)

## Backlog (Not in Scope Now)

- Full website build (evaluate after 2-week test in July)
- Grazing cart storefront (separate entity)
- Google Calendar sync for availability

---

## MVP Acceptance Criteria

### Services Landing Page

- [ ] Single URL (`/book/heavenly-kitchen`) shows all 4 service cards
- [ ] Each card has service name, short description, and CTA button
- [ ] Meal Prep card is visually distinct (greyed out / "Coming Soon" or hidden based on client confirmation)
- [ ] Page is mobile-responsive

### Wedding Inquiry Form

- [ ] Clicking Weddings opens inquiry form with fields: name, date, location, guests, menu type (Standard/Customized), notes
- [ ] Date picker shows blocked dates as disabled
- [ ] Form submits to existing inquiry pipeline
- [ ] Operator receives email notification of new inquiry

### Events Flow

- [ ] Clicking Events asks "How many guests?"
- [ ] Under threshold: redirects to existing order/storefront page
- [ ] Over threshold: opens same inquiry form as weddings
- [ ] Guest count threshold is configurable (default 50)

### Cooking Classes Inquiry

- [ ] Basic inquiry form: name, email, message/interest
- [ ] Submits to inquiry pipeline
- [ ] Operator receives notification

### Calendar Availability (MVP)

- [ ] Operator can block specific dates in dashboard settings
- [ ] Blocked dates appear disabled in all date pickers (inquiry + order forms)
- [ ] Blocked dates table in database with operator_id and date

### Operator Dashboard

- [ ] All inquiries from all service types appear in existing inquiries list
- [ ] Inquiry shows which service type it came from (wedding, event, cooking class)
- [ ] Existing quote builder and order management unchanged
