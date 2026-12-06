# V2 Discussion Transcript — Menu & Ordering System

---

## [PHASE 1] problem-framer - 2026-05-01 00:00
**Prompt:** Restate the problem 3 ways (operator, customer, business). List unstated assumptions especially around scope and the relationship between inquiry flow and ordering flow. Define measurable success for Heavenly Kitchen. Flag scope creep. Define the key architectural question: how does menu/ordering coexist with inquiry flow?

**Response:** Full output written to docs/v2/phase-1-framing.md. Key findings:

1. **The core tension is named:** v1 built an inquiry-to-quote pipeline (human-in-the-loop pricing for custom events). Heavenly Kitchen needs browse-select-pay (self-serve e-commerce for fixed-price items). These are fundamentally different business models that share a backend but have different public surfaces.

2. **10 assumptions surfaced.** Most critical: (A4) the ordering flow does NOT replace the inquiry flow — they coexist; (A8) this is not "adding a feature," it is adding a second product surface (storefront); (A10) operators do not want a website builder, they want a menu link for Instagram.

3. **7 success criteria defined.** The acid test: a customer taps the link in Heavenly Kitchen's Instagram bio, sees the menu, selects a Large Grazing Platter, pays, and leaves — without ever DMing her.

4. **11 scope creep risks flagged** including inventory management, delivery zones, scheduling calendars, discount codes, custom item builders, tipping, subscriptions, and full website building. All out of scope for MVP.

5. **Architectural recommendation:** Option A (separate paths, shared backend) for MVP. `/book/[slug]` stays for inquiries. `/order/[slug]` is new for menu ordering. Evolve toward a unified storefront (Option B) post-MVP.

6. **The smallest thing = 6 components:** public menu page, cart, checkout with fulfillment details, Stripe payment, operator email notification, orders dashboard.

---
