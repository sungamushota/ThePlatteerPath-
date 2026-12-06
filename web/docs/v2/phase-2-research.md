# Phase 2: RESEARCH — Menu & Ordering System (v2)

**Date:** 2026-05-01
**Context:** ThePlatterPath is a live SaaS platform. First customer (Heavenly Kitchen, a mobile grazing cart operator) needs customers to browse her menu and pay directly — not submit inquiry forms. This research maps the competitive landscape for menu/ordering tools relevant to solo food vendors.

---

## 1. Direct Competitors: Menu & Online Ordering for Small Food Businesses

### 1.1 Square Online

**What it is:** Square's free-tier online ordering profile. No monthly fee; 2.9% + $0.30 per transaction.

**Menu handling:**
- Operators add items with photos, descriptions, and prices via a dashboard that syncs with their Square POS catalog.
- Photos: JPG/PNG, recommended 2000x2000px at 1:1 ratio, max 2 MB. No bulk upload — every item must be uploaded individually. Community forums cite this as a persistent frustration.
- Menu categories are supported. Modifiers (add-ons) are supported.

**Ordering flow:**
- Customer browses menu on a Square-hosted page (e.g., `squareup.com/store/[handle]` or a custom domain).
- Add to cart, checkout with Square payment processing. Cash App pay-in also supported.
- Order fulfillment options: pickup, curbside, delivery (flat fee or distance-based).

**Lead time / catering gap:**
- Square's standard ordering is optimized for same-day restaurant orders, not advance custom food orders.
- Lead time settings exist but are clunky — caterers report needing to create a separate "location" just to set catering-specific lead times. One community thread confirms: "Catering typically requires different parameters than Square's standard online ordering site, such as lead times, pickup/delivery availability, fees & gratuities, making the current online ordering site unusable for catering orders."
- No native "order for a specific future date" picker designed for custom food — operators must use workarounds.

**Notification:** Orders appear on Square POS / dashboard and can trigger email/app push alerts.

**Pricing:** Free plan available. Square for Restaurants adds features at ~$60/month. Processing: 2.9% + $0.30 online, 2.6% + $0.10 in-person.

**Gap for Heavenly Kitchen:** Square works well if she wants a generic e-commerce page. It does NOT natively support: (a) "order for Saturday pickup" as a first-class experience, (b) a branded, mobile-optimized single-operator storefront linked from Instagram, or (c) any inquiry/custom request flow alongside ordering. She would also need to adopt the full Square ecosystem (POS, register, etc.) — overkill for a mobile cart doing 10–20 orders/week.

---

### 1.2 Toast Online Ordering

**What it is:** Restaurant POS platform with an online ordering module.

**Pricing:** Digital Ordering add-on is ~$75/month on top of base POS cost. Most small operators end up paying $300–$700/month total once hardware, processing, and add-ons are included. Enterprise locations commonly exceed $1,000/month.

**Menu handling:** Full restaurant menu management synced from POS. Photo support tied to POS catalog.

**Ordering flow:** Branded ordering page, pickup/delivery, Toast TakeOut app listing. No per-order commission on first-party orders.

**Who it actually serves:** Toast is built for brick-and-mortar restaurants with staff, POS hardware, and kitchen display systems. A solo mobile grazing cart operator is not the target customer.

**Gap for Heavenly Kitchen:** Wrong product entirely. Toast requires hardware investment and is priced for restaurants doing high daily volume. A grazing cart operator doing 10–20 orders/week at ~$80 average order value would spend $300–$700/month on software before seeing a single order — that is 20–40% of monthly revenue eaten by tooling costs.

---

### 1.3 ChowNow

**What it is:** Commission-free online ordering for small and mid-size restaurants.

**Pricing:** $119–$298/month, plus $119–$499 setup fee, plus $99/year Apple developer fee for branded apps. Processing: 2.95% + $0.29.

**Menu handling:** Full menu management with photos. Sync across ordering channels (website, app, marketplace).

**Who it actually serves:** Brick-and-mortar restaurants wanting to avoid Grubhub/DoorDash commissions. Designed for restaurants doing consistent daily volume across dine-in, pickup, and delivery.

**Gap for Heavenly Kitchen:** Same fundamental mismatch as Toast. $119–$298/month before processing fees is prohibitive for a mobile operator with 10–20 orders/week. ChowNow is also optimized for daily restaurant operations (open hours, kitchen printer integration) not advance pre-order of custom platters.

---

### 1.4 GloriaFood (Oracle)

**What it is:** Free online ordering system for restaurants. Acquired by Oracle, now part of Oracle MICROS ecosystem.

**Pricing:**
- Free plan (no monthly fee, no per-order fee). Optional paid add-ons:
  - Online payment processing: $29/month
  - Sales-optimized website: $9/month
  - Advanced promotions & loyalty: $19/month
  - Branded mobile app: $59/month
  - POS: $49/month/location

**Menu handling:** Full menu editor with categories, descriptions, photos. QR code menu. Order scheduling for specific fulfillment times (takeout/delivery). Delivery zones configurable.

**Ordering flow:** Customers order through a widget embedded on any website, or through a GloriaFood-hosted page. Pickup or delivery. Order notifications via the operator's phone/tablet app. No per-order fees.

**Recent updates (August 2025):** Reservation deposits, bulk price adjustments, end-of-day reports.

**Gap for Heavenly Kitchen:** GloriaFood is the closest free analog to what ThePlatterPath needs to build, but it is still restaurant-centric (optimized for daily meal ordering, not advance custom food pre-orders). It is also not integrated with any CRM, quote, or inquiry flow. She would need to run GloriaFood alongside a separate tool for custom/event requests. No "link in bio" concept — it is a widget, not a standalone storefront page.

---

### 1.5 BentoBox (now Clover)

**What it is:** Restaurant marketing and commerce platform. Acquired by Clover/Fiserv.

**Pricing:**
- Base website: $119/month
- Takeout & Delivery add-on: +$49/month
- Online Catering add-on: +$79/month
- Foundations package: $279/month
- Signature package: $479/month

**Menu handling:** Full menu management with photos, tied to BentoCore data layer. Catering menus are a separate module.

**Who it serves:** Established restaurants and restaurant groups wanting a full marketing website + ordering + events + catering in one system.

**Gap for Heavenly Kitchen:** Massively overbuilt and overpriced for a solo operator. $119/month minimum before she can even take a payment. The catering module ($79/month add-on) is designed for event venue catering management, not custom food product ordering.

---

### 1.6 Olo

**What it is:** Enterprise digital ordering infrastructure for multi-location restaurant chains. 700+ brands, 90,000+ restaurant locations. Taken private by Thoma Bravo in September 2025.

**Pricing:** Custom enterprise pricing. Not publicly disclosed. Per-transaction fees plus platform fees.

**Who it serves:** Multi-location chains (Wingstop, Shake Shack, Five Guys, etc.). Completely irrelevant for solo operators.

**Gap for Heavenly Kitchen:** Not a competitor at all. Included here to establish market context — Olo represents the high end of the ordering infrastructure market. There is no equivalent purpose-built for the solo/micro food vendor segment.

---

### 1.7 Castiron (Shutting Down Early 2026)

**What it is:** E-commerce and ordering platform built specifically for home bakers, food artisans, and custom food operators. Raised $6M seed (January 2022, TechCrunch).

**Pricing:** Free tier with 10% convenience fee + 2.9% + $0.30 processing at checkout. Paid plan at $19/month. As of early 2026, Castiron is shutting down — SSL certificates have expired and operators are migrating elsewhere.

**Menu/ordering features:**
- Custom order forms (not a standard cart — customers fill out a form describing what they want)
- Website builder with food-focused templates
- Scheduling calendar for order fulfillment
- Local delivery and pickup options
- Real-time inventory to prevent overselling
- Email marketing automation
- Allergen label generation
- Marketplace for customer discovery

**Key design insight:** Castiron was NOT a standard e-commerce cart. It was an order form builder for custom food businesses — closer to JotForm + Stripe than Shopify. This made sense for cake decorators who needed to know flavor, size, and design before pricing. Less ideal for operators with fixed-price menu items.

**Why it matters for ThePlatterPath:** Castiron identified the exact underserved segment (food artisans, home bakers, custom food operators) and built a product for it. Their shutdown is a market signal — they either failed to monetize (10% fee was customer-facing and created friction) or failed to retain (fixed-menu operators found order forms cumbersome). The segment is real; the execution had flaws. ThePlatterPath has an opportunity to absorb displaced Castiron operators.

---

### 1.8 Shopify for Food Businesses

**What it is:** General e-commerce platform. 191,848 food and drink stores on Shopify as of 2025 (top 5 category).

**Pricing:** Basic plan at $19/month (billed annually) + 2% transaction fee (waived with Shopify Payments). Shopify plan at $49/month + 1%. Advanced at $299/month.

**Menu/ordering for food:**
- Shopify treats food items as standard products — no native concept of "order for Saturday pickup" or "minimum lead time."
- To handle date picking, lead times, blackout dates, and prep windows: operators must install third-party apps (Pickeasy, Flare Delivery Date Picker, OrderMate, etc.) at $10–$30/month each.
- No native "custom order notes" for food customization — requires apps.
- Result: a functional food ordering store on Shopify requires 3–5 apps on top of the base subscription.

**How food operators actually use it:** Larger artisan food brands (selling packaged goods, nationwide shipping). Less common for local pickup/delivery custom food operators because of the app complexity overhead.

**Gap for Heavenly Kitchen:** Shopify is general-purpose e-commerce. Converting it into a custom food pre-order system requires $50–$100/month in apps plus significant setup time. No concept of "this is a local food operator who makes things to order" — the platform does not natively understand lead times, fulfillment windows, or the difference between a product in a warehouse and a platter someone will make on Friday.

---

## 2. How Small Food Operators Handle Online Ordering Today

Based on research across charcuterie, grazing box, and mobile food vendor communities:

### The Current Stack (Pre-ThePlatterPath)

| Step | Tool | Pain Point |
|------|------|-----------|
| Discovery | Instagram | No friction here — operators are skilled at this |
| Inquiry | Instagram DMs | Manual, untracked, no record-keeping |
| Quote | DM or verbal | No paper trail, easy to forget |
| Payment collection | Venmo, Zelle, PayPal, Cash App | No automatic receipts, no refund infrastructure |
| Order tracking | Google Sheets, Notes app, paper | Zero automation, human error, no customer visibility |
| Repeat booking | Memory or DM history | No CRM, no email list, no automation |

### What Operators Actually Do

1. **Instagram DMs as primary sales channel.** A mobile charcuterie/grazing cart operator with 500–5,000 followers does most of her business through DM conversations. She posts a reel, someone DMs "how much for Saturday?", she replies, they settle on details over 5–10 messages, she requests payment via Venmo.

2. **Google Forms as a first upgrade.** Some operators set up a Google Form to collect order details systematically. Problem: it does not integrate with payment, so she still has to follow up to collect money.

3. **Square as a second upgrade.** Operators who graduate from DMs often land on Square. They set up a free Square Online store, list their items, and share the link. This works but feels generic (Square branding), lacks the "grazing/charcuterie aesthetic," and has the lead time/date picker limitations described above.

4. **Shopify for more established operators.** Operators with 20+ orders/week and consistent volume sometimes use Shopify + Pickeasy for date picking. This is a meaningful setup investment and ongoing app cost.

5. **Castiron for custom-order-heavy operators.** Cake decorators and custom food artisans used Castiron for its order form approach. Now shutting down — these operators are actively looking for alternatives.

### Why Existing Tools Fail This Segment

The core mismatch: existing tools were built for either (a) restaurants (real-time, high-volume, same-day), or (b) generic e-commerce (product-in-a-warehouse model). Food vendors like Heavenly Kitchen are neither. Their products are:
- Made to order (not stocked inventory)
- Purchased in advance (1–7 days out, not same-day)
- Visual and lifestyle-driven (Instagram-native aesthetics, not generic product grids)
- Local (pickup/delivery to a defined area, not nationwide shipping)
- Simple (3–10 SKUs, not 300)
- Operator-solo (no staff, no POS hardware, no kitchen printer)

---

## 3. The "Menu as Storefront" Pattern: Lessons from Adjacent Verticals

### 3.1 Jobber (Field Services — Plumbing, HVAC, Landscaping)

Jobber solved "replace 5 tools" (scheduling software + invoicing tool + CRM + payment processor + estimate builder) for field service businesses with $29–$149/month all-in-one.

**Their service catalog + booking model:**
- Operator creates a service catalog with name, description, estimated price, and duration.
- Customers access a "Client Hub" — a branded online portal unique to each operator.
- From Client Hub, customers can: request work, approve quotes, make payments, view job history, and refer friends.
- Booking forms offer three types: (1) request form (operator reviews and schedules), (2) assessment booking (customer picks a time for a site visit), (3) job booking (customer books directly into the operator's schedule).

**The key insight:** Jobber did not try to build a general scheduling app. They understood that a plumber's "service" has different requirements than a dentist appointment. They built booking flows with the specific logic of field service (on-site, variable scope, deposit on quote) and made the operator the central figure.

**Relevance to ThePlatterPath:** Jobber's "Client Hub" is the model for what `/order/[slug]` should be for a food operator. It is a branded, operator-specific portal — not a marketplace. The customer is booking with *this operator*, not browsing a directory. Jobber also supports two coexisting booking flows: "request work" (inquiry) and "book directly" (ordering). This mirrors ThePlatterPath's Option A architecture.

### 3.2 HouseCall Pro (Cleaning, HVAC, Home Services)

HouseCall Pro's case study data shows operators consolidating from 5+ tools (separate scheduling, invoicing, CRM, payment, and communications) into one platform. A representative case: JaxPowerPro scaled from a single truck to $2M in revenue on HouseCall Pro, managing estimates, scheduling, payments, and customer communication in one system.

**The consolidation value proposition:** Operators did not adopt HouseCall Pro because it was cheaper than any single tool. They adopted it because running 5 separate tools created coordination overhead that ate their time. The "replace 5 tools" pitch resonates not on price but on cognitive load reduction.

**Relevance to ThePlatterPath:** Heavenly Kitchen currently uses Instagram (discovery) + DMs (inquiry) + Venmo (payment) + Notes app (tracking) + memory (CRM). That is 5 surfaces. If ThePlatterPath can consolidate to 1 — and make that 1 surface feel premium and food-specific — the switching cost argument is strong.

### 3.3 HoneyBook (Creative Services — Photographers, Event Planners)

HoneyBook solves the same problem for creative service businesses: inquiry → proposal → contract → invoice → payment, all in one platform with a branded client portal. Pricing: $29–$109/month.

**The service package model:** HoneyBook's "smart files" let operators combine service selection, contract, and invoice into a single interactive document. Clients can pick a package, sign, and pay without back-and-forth.

**Key learning:** HoneyBook's genius was treating the service as a "package" with a fixed price AND a contract, making the buying experience feel professional rather than transactional. The client portal (unique URL per operator) functions as a branded sales page.

**Relevance to ThePlatterPath:** The `/order/[slug]` storefront should feel like a HoneyBook-style branded client experience, not a generic e-commerce cart. The operator's name, photos, and menu are front and center. The customer knows they are buying from Heavenly Kitchen, not from ThePlatterPath.

---

## 4. Photo Storage and Display: What Works

### 4.1 What Competitors Do

| Platform | Photo handling | UX notes |
|----------|---------------|----------|
| Square Online | Individual upload, JPG/PNG, max 2MB, 1:1 recommended | No bulk upload — documented community frustration |
| Shopify | Individual or bulk upload, auto-compress, multiple images per product | Strong UX but generic product grid layout |
| GloriaFood | Photos per menu item, no stated size limit | Restaurant-focused layout |
| Castiron | Photo galleries per product, food-artisan aesthetic | Best visual presentation in the segment — now shutting down |
| Toast | POS-synced photos, kitchen-display oriented | Not visually consumer-forward |

### 4.2 What "Minimum Viable Photo Experience" Looks Like

Based on competitive analysis, the minimum viable photo experience for a menu storefront is:

1. **One photo per menu item.** Not a gallery, not multiple angles. One hero image.
2. **Mobile crop preview.** Operator sees how the photo looks cropped on mobile before saving. Most operators will upload portrait (phone) photos and not know they look wrong until a customer complains.
3. **Compression on upload.** Operators upload from phones. 4K photos from modern iPhones are 3–8MB. The platform must compress automatically — not tell the operator to compress first.
4. **Fast CDN delivery.** Photos load before the price. If the photo loads slowly, the conversion is lost.

### 4.3 Supabase Storage as the Implementation Path

ThePlatterPath already uses Supabase. Supabase Storage offers:
- Global CDN delivery from 285+ cities worldwide
- Image transformation API (resize, crop, compress on the fly via URL parameters)
- Public buckets for menu item photos (appropriate — these are public-facing assets)
- Smart CDN with adaptive caching based on access frequency
- Next.js integration via custom loader with width and quality parameters

The Supabase Storage pattern that fits: upload raw photo from operator dashboard → store in public bucket with path `menu-items/[operator-id]/[item-id].[ext]` → serve via Supabase transformation URL with `width=800&quality=80` for menu display, `width=400&quality=70` for thumbnails. No Cloudinary account needed. No additional cost beyond Supabase's included storage (500MB free tier, $0.021/GB thereafter).

---

## 5. Key Gap Analysis

### 5.1 What Existing Tools Do Poorly for Heavenly Kitchen

| Gap | Current tools | Why it matters |
|----|--------------|---------------|
| **Date-specific ordering** | Square: clunky workarounds. Shopify: requires paid apps. GloriaFood: restaurant-focused time slots. | Grazing platters are made to order. A customer needs to pick up Saturday. This is not a "delivery window" — it is a specific date the operator needs to prepare for. |
| **Instagram-to-order funnel** | All tools generate generic-looking pages. None are designed for the "link in bio" tap-to-buy journey. | Heavenly Kitchen's customers arrive from a reel or story. The transition from Instagram aesthetic to ordering page must be seamless. Generic Square/Shopify pages break the aesthetic. |
| **Solo operator UX** | All tools assume staff, POS hardware, or both. | Toast, ChowNow, BentoBox all require hardware or per-location setup. Heavenly Kitchen has a phone. |
| **Affordable at micro-volume** | ChowNow: $119–$298/month. BentoBox: $119–$479/month. Toast: $300–$700/month. | At 15 orders/week × $80 average = $1,200/week gross revenue. Paying $200+/month for tooling is 4% of gross before food costs. Square (free) and GloriaFood (free) are the only viable options — and both have the gaps listed above. |
| **Coexisting inquiry + ordering** | No tool supports both flows natively. | Some of Heavenly Kitchen's business is event catering (grazing tables for weddings). Those need the inquiry flow. Her standard platter sales need the order flow. She cannot run two separate tools for this. |
| **Operator-branded storefront** | Square/GloriaFood pages look like generic ordering tools. Castiron had the right aesthetic. | The brand is the product for an Instagram-native food operator. A generic checkout page feels cheap and off-brand. |
| **Order history as CRM** | Shopify and Square have transaction history but no client relationship layer. | Heavenly Kitchen has regulars. She wants to know if "Jessica" has ordered before and what she ordered. None of the ordering tools give her this — it is all transactions, not relationships. |

### 5.2 Where ThePlatterPath Has a Genuine Opportunity

The competitive gap is specific and exploitable:

**ThePlatterPath can own the "solo food vendor with an Instagram following" segment because:**

1. **No one is building for this persona.** Restaurant tools (Toast, ChowNow, Square for Restaurants) assume hardware and staff. Generic e-commerce (Shopify) assumes a product warehouse. Castiron was building for custom-order artisans and is shutting down. The fixed-menu, made-to-order, mobile food vendor is unclaimed territory.

2. **The "link in bio" to paid order in under 3 minutes** is a genuinely differentiating product experience. No current tool delivers this frictionlessly with a branded, aesthetic-forward storefront.

3. **Integration of ordering + inquiry + CRM** in one platform eliminates the coordination overhead that kills solo operators. The value is not any single feature — it is the elimination of the 5-tool stack (DMs + Venmo + Google Sheets + Notes + memory).

4. **The existing ThePlatterPath backend already does the hard parts.** Operators table, clients table (CRM layer), Stripe integration, email notifications, and auth are live. Adding menu management + a public ordering page + an orders table is additive, not a rebuild.

5. **Castiron's shutdown creates an active migration opportunity.** Operators who built their business on Castiron are actively searching for alternatives in early 2026. ThePlatterPath can target this displaced cohort with direct outreach.

### 5.3 Pricing Position

Based on the competitive landscape:

| Tier | Tool | Monthly cost | Best for |
|------|------|-------------|----------|
| Free | Square Online, GloriaFood | $0 + processing | Restaurants; generic ordering |
| Entry | Castiron (defunct), Jobber Core | $19–$39/month | Artisan food (dead), field service |
| Mid | ChowNow, HoneyBook Starter | $119–$199/month | Restaurants, creative services |
| High | BentoBox, Total Party Planner | $199–$479/month | Restaurant groups, event caterers |

ThePlatterPath's optimal price position for the v2 ordering feature: **$29–$49/month** (inclusive of the inquiry + ordering + CRM stack), with no per-order commission. This undercuts ChowNow on price, matches Jobber's entry point, and creates a clear narrative: "everything Castiron did plus the CRM you needed, and it does not take 10% of your revenue."

---

## 6. Summary: What to Build and What Not to Build

### Build
- `/order/[slug]` — branded public storefront with menu items, photos, prices
- Menu CRUD in the operator dashboard (add/edit/delete items, toggle availability, upload photo)
- Cart + checkout with: item selection, quantity, fulfillment method (pickup/delivery), date picker with operator-configured lead time, delivery address if applicable, Stripe Checkout for full payment
- Orders dashboard (list view: order date, customer, items, total, fulfillment date, status)
- Order notification email to operator on new order
- Order confirmation email to customer
- Supabase Storage for menu item photos with CDN delivery

### Do Not Build (confirmed by competitive research)
- Custom domain mapping (not needed for "link in bio" use case)
- Marketplace / directory listing (ThePlatterPath is operator-specific, not a discovery platform)
- POS or hardware integration (wrong customer segment)
- Delivery zone mapping / geocoding (flat delivery fee + address capture is sufficient)
- Inventory management (availability toggle per item is sufficient)
- Loyalty or referral programs (post-launch; several capable tools exist: Stamp Me, LoyaltyLion, Square Loyalty — all integrable later)
- Payroll / HR features (completely out of scope for solo operators)
- Full website builder / custom pages (link in bio is the use case, not a full web presence)

---

## Sources

- [Square Online Ordering](https://squareup.com/us/en/online-ordering)
- [Square Online Store Plans & Pricing](https://squareup.com/us/en/online-store/plans)
- [Square for Restaurants Review 2026 — NerdWallet](https://www.nerdwallet.com/business/software/reviews/square-for-restaurants)
- [Square Community: Catering lead time workarounds](https://community.squareup.com/t5/Food-Beverage/Catering-Do-you-use-Square-or-a-third-party-system/td-p/833860)
- [Square Community: Menu image upload limitations](https://community.squareup.com/t5/Orders-Menu-Items-Catalog/How-can-i-mass-load-item-images/td-p/30808)
- [Toast Pricing Breakdown — UpMenu](https://www.upmenu.com/blog/toast-pricing/)
- [Toast Catering & Events Product Page](https://pos.toasttab.com/products/catering-and-events)
- [Toast POS Pricing Page](https://pos.toasttab.com/pricing)
- [ChowNow Pricing](https://get.chownow.com/pricing/)
- [ChowNow FAQs](https://get.chownow.com/blog/chownow-for-restaurants-your-top-faqs/)
- [GloriaFood Pricing](https://www.gloriafood.com/pricing)
- [GloriaFood August 2025 Updates](https://www.gloriafood.com/gloriafood-updates-august-2025)
- [BentoBox Pricing](https://www.getbento.com/pricing/)
- [BentoBox — UpMenu comparison](https://www.upmenu.com/bentobox/)
- [Olo Wikipedia](https://en.wikipedia.org/wiki/Olo_(online_ordering))
- [Olo Alternatives for Small Restaurants — Revolution Ordering](https://www.revolutionordering.com/blog/online-ordering-for-small-restaurants/)
- [Castiron TechCrunch Seed Round](https://techcrunch.com/2022/01/18/castiron-serves-up-a-6m-seed-round-to-support-food-artisans/)
- [Castiron Alternative Guide (2026 Shutdown)](https://findhomegrown.com/blog/castiron-alternative-food-vendors)
- [How to Start a Charcuterie Board Business — Side Hustle Nation](https://www.sidehustlenation.com/charcuterie-board-business/)
- [Shopify for Restaurants — Radiant](https://byradiant.com/blog/using-shopify-for-restaurants)
- [Shopify date picker app limitations — Community](https://community.squareup.com/t5/Questions-How-To/Should-I-add-items-to-my-Square-Online-website-or-the-Item/m-p/204553)
- [Best Shopify Store Pickup Apps — Logbase](https://www.logbase.io/blog/best-shopify-store-pickup-app)
- [Jobber Online Booking](https://www.getjobber.com/features/online-booking/)
- [Jobber Client Hub](https://www.getjobber.com/features/client-hub/)
- [Jobber Pricing](https://www.getjobber.com/pricing/)
- [HouseCall Pro vs Jobber — HouseCall Pro](https://www.housecallpro.com/compare/housecall-pro-jobber/)
- [HouseCall Pro Case Study: JaxPowerPro](https://www.housecallpro.com/resources/field-service-management-case-study-jaxpowerpro-electrical/)
- [HouseCall Pro Case Study: Sonlight Services](https://www.housecallpro.com/resources/sonlight-services/)
- [HoneyBook Pricing](https://www.honeybook.com/pricing)
- [HoneyBook New Client Portal](https://www.honeybook.com/blog/announcing-the-new-client-portal)
- [CaterZen Pricing — TrustRadius](https://www.trustradius.com/products/caterzen/pricing)
- [CaterZen vs Total Party Planner — GetApp](https://www.getapp.com/hospitality-travel-software/a/total-party-planner/compare/restaurant-catering-systems/)
- [Ultimate Guide to Catering Software 2025 — Swipesum](https://www.swipesum.com/insights/the-ultimate-guide-to-catering-software-solutions)
- [Supabase Storage CDN](https://supabase.com/docs/guides/storage/cdn/fundamentals)
- [Supabase Image Transformations](https://supabase.com/docs/guides/storage/serving/image-transformations)
- [Supabase Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn)
- [Next.js and Supabase: Store and Serve Images — KodaSchool](https://kodaschool.com/blog/next-js-and-supabase-how-to-store-and-serve-images)
- [GrazeCart E-Commerce for Food Suppliers](https://www.grazecart.com/blog/ecommerce-for-food-suppliers)
- [Best Platforms for Selling Baked Goods Online (Not Etsy) — FindHomegrown](https://findhomegrown.com/blog/best-platform-selling-baked-goods-not-etsy)

---

*Phase 2 complete. Proceed to Phase 3: CUSTOMER REALITY.*
