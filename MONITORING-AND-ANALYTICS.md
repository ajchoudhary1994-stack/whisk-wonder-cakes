# Monitoring, Analytics & Conversion Optimisation Playbook

**Whisk & Wonder Cakes** — Arla, Palampur, Himachal Pradesh (`https://www.whiskandwondercakes.in`)

This playbook documents what monitoring and analytics systems are live today, what remains manual/external, how our privacy-first GA4 funnel tracking works, and how Anjali & Team can review drop-offs and run continuous improvements every week and month.

---

## 1. Current Telemetry & Infrastructure Status

### Connected & Automated Today
| System | Details | Purpose |
| --- | --- | --- |
| **Google Analytics 4 (`G-9Z2W2QGJDB`)** | Loaded via `site/js/consent.js` (and `site/js/bundle.js` on `/`) **only after explicit user opt-in (`Accept`)** | Privacy-safe page views (query/hash stripped) and 7 conversion funnel events |
| **Cloudflare Pages** | Hosts static `site/` with strict security headers in `site/_headers` | Global CDN, TLS, clean URLs (`/privacy`, `/terms`), edge caching for `/assets/*` and `/fonts/*` |
| **Cloudflare Pages Functions + D1 (`whisk-wonder-rewards`)** | `functions/api/rewards.js` | Orders, payment confirmation, feedback/reward codes, structured JSON logs (`order_created`, `order_paid`, `reward_issued`, `rate_limited`, `email_failed`, `ntfy_failed`) |
| **GitHub Actions — Tests (`test.yml`)** | Runs `npm test` on PRs and pushes to `main` | Verifies 42 backend/rewards security checks + 18 static site/CSP/SEO/analytics checks |
| **GitHub Actions — Site Monitor (`site-monitor.yml`)** | Runs `npm test` + `npm run monitor` on PRs, pushes to `main`, manual dispatch, and **every Monday at 03:00 UTC (08:30 AM IST)** | Automated audit of broken internal links, security headers/CSP, secret leaks, JSON-LD/SEO/sitemap validity, JS/CSS bundle budgets, image sizes (>500 KB), and `<img>` dimensions |

### Not Yet Connected Automatically (Manual Dashboard Review / Optional Next Setup)
| System | Current State | Recommended Action |
| --- | --- | --- |
| **Live GA4 Data API** | Not connected to this repository (no service account or API keys in repo) | Review funnel reports directly in the [Google Analytics 4](https://analytics.google.com/) dashboard |
| **Google Search Console** | Domain verified (`site/googlef8fb1ab152258e14.html` present) | Review Search Console weekly for indexing status, local Palampur/Arla query impressions, and Core Web Vitals |
| **Cloudflare Web Analytics** | Not enabled in repo (optional cookieless RUM in Cloudflare dashboard) | Optional: enable in Cloudflare Pages > Web Analytics for cookieless traffic baselines alongside opt-in GA4 |
| **External Uptime Ping** | Not configured in repo | Set up a free 5-minute HTTP monitor on `https://www.whiskandwondercakes.in/` via UptimeRobot or Better Stack (see `OPERATIONS.md`) |

---

## 2. Consent-Gated GA4 Event Taxonomy

All custom events live in `site/js/consent.js` (and are bundled into `site/js/bundle.js` for the homepage).

### Strict Privacy & CSP Guarantees
- **Consent-gated**: Events call `window.gtag('event', ...)` **only** when `localStorage.getItem('ww_consent') === 'granted'` and GA4 has loaded (`window.__wwGA === true`). If a visitor ignores or clicks **Reject**, zero scripts load and zero events fire.
- **Zero PII**: We never send customer names, phone numbers, delivery addresses, emails, order IDs, reward codes, or feedback tokens (`page_location` strips all query strings and hashes).
- **Strict CSP**: Zero inline `<script>`, zero `style=`, zero `on*=` handlers.

### Tracked Funnel Events
| Event Name | Trigger | Parameters Sent (Safe / Non-PII) |
| --- | --- | --- |
| `whatsapp_cta_click` | Clicking any WhatsApp CTA (`.js-contact[data-contact="wa"]` or `a[href*="wa.me"]`) | `location`: `hero`, `header`, `contact`, `floating`, `shop`, `delivery`, `lightbox`, `modal`, `party`, `checkout_done`, `footer`, `service_page`, `other` |
| `call_cta_click` | Clicking any Call CTA (`.js-contact[data-contact="call"]` or `a[href^="tel:"]`) | `location`: same safe location labels |
| `order_online_click` | Clicking `Order Online` / `Order` links (`#shop` or `/#shop`) | `location`: `header`, `modal`, `delivery`, `service_page`, etc. |
| `add_to_cart` | Adding a cake, bundle, or party item to cart | `item_name` (flavour/product name), `item_variant` (weight e.g. `1 lb (500 g)`, bundle flavour, or `party_item`) |
| `begin_checkout` | Clicking **Proceed to Checkout** (`#goCheckout`) in the cart drawer | `item_count` (numeric count of items in cart) |
| `delivery_check` | Completing an address/location check in the delivery checker (`#hdResult`) | `result`: `deliverable` (within 10 km / Arla) or `out_of_range` (>10 km) |
| `google_review_click` | Clicking any Google Review CTA (`g.page/r/...`, `#celebGoogle`, `.celeb-gform-btn`) | `location`: `feedback`, `contact`, etc. |

---

## 3. Conversion Funnel & Drop-Off Analysis Guide (For Anjali & Team)

### Building the Primary Funnel in GA4 Explore
1. Open **Google Analytics 4** -> **Explore** -> **Funnel exploration** (select **Open funnel** or **Closed funnel** for last 28 days).
2. Configure the **4 funnel steps**:
   - **Step 1 — Landing**: `page_view`
   - **Step 2 — Ordering Intent**: `order_online_click` **OR** `whatsapp_cta_click`
   - **Step 3 — Cake Added**: `add_to_cart`
   - **Step 4 — Checkout Started**: `begin_checkout`
3. Add **Breakdown** by **Device category** (`mobile` vs `desktop`) and **Landing page** (`/` vs `/eggless-birthday-cakes-palampur/`, etc.).
4. Create a second lightweight report (**Free form**) for **WhatsApp & Call Direct Path**:
   - Rows: `Event name` (`whatsapp_cta_click`, `call_cta_click`, `delivery_check`, `google_review_click`) + custom dimension `location` / `result`.
   - Values: `Event count`, `Total users`.
   - *(One-time GA4 setup: in **Admin -> Custom definitions -> Create custom dimension**, register event parameters `location`, `result`, `item_name`, `item_variant`, and `item_count` so they appear in Explore reports.)*

### Key Drop-Off Indicators & Testable Improvements

#### 1. High Android Mobile Bounce Rate (Step 1 -> Step 2)
- **What to watch**: Mobile `page_view` -> `order_online_click` / `whatsapp_cta_click` below 15%, or high bounce on 4G Android devices in Palampur/Kangra.
- **How to diagnose**: Check GA4 **Tech -> Tech details (Operating System + Screen resolution)** and Search Console **Mobile Core Web Vitals** (LCP > 2.5s or CLS > 0.1).
- **Testable improvements**:
  - Verify `npm run monitor` performance budgets (`bundle.js`, `bundle.css`, hero poster image size) remain green.
  - Test hero CTA visibility on a 360x800 Android viewport so "Order on WhatsApp" and trust badges appear cleanly above the fold without vertical clipping.
  - Keep hero video `preload="none"` so mobile 4G bandwidth goes to text, logo, and cake photos first.

#### 2. Delivery-Checker `out_of_range` Drop-Off
- **What to watch**: High share of `delivery_check` with `result = out_of_range` followed by exit (no subsequent `whatsapp_cta_click` with `location = delivery`).
- **How to diagnose**: Compare `delivery_check (result=out_of_range)` against `whatsapp_cta_click (location=delivery)`.
- **Testable improvements**:
  - Highlight nearby pickup option from Arla kitchen alongside "Confirm delivery charge on WhatsApp" in the `out_of_range` message.
  - Add common nearby Palampur landmarks/villages as example hints in the delivery input placeholder to reduce Nominatim geocode misses.

#### 3. Cart-to-WhatsApp / Checkout Abandonment (Step 3 -> Step 4 -> D1 Order)
- **What to watch**: High `add_to_cart` count with low `begin_checkout` (<40%), OR high `begin_checkout` with noticeably fewer `order_created` entries in Cloudflare D1 / Google Sheet.
- **How to diagnose**:
  - Compare `add_to_cart` by `item_name` & `item_variant` against actual orders in the Google Sheet / D1.
  - Check Cloudflare Pages Functions Real-time logs for `rate_limited` or Turnstile validation friction.
- **Testable improvements**:
  - If users drop off between `add_to_cart` and `begin_checkout`, make the floating cart badge or post-add toast include a direct **"View Cart"** cue.
  - If users drop off inside Checkout (`begin_checkout` -> `order_created`), review required fields (address length, date picker clarity, 50% UPI advance wording) and ensure the fallback **"Order on WhatsApp"** link is easy to tap if a customer prefers chatting directly.

#### 4. Review Conversion (`google_review_click`)
- **What to watch**: Ratio of `order_paid` (in D1 / Google Sheet) to `google_review_click` (`location = feedback`).
- **Testable improvement**: Send the WhatsApp feedback link within 2–4 hours after delivery while the celebration is still fresh.

---

## 4. Weekly & Monthly Operational Monitoring Checklist

### Weekly Checklist (Every Monday — ~10 minutes)
- [ ] **GitHub Actions `Site Monitor` run**: Check Monday's scheduled run (08:30 AM IST) under **GitHub -> Actions -> Site Monitor**. Confirm both `npm test` and `npm run monitor` passed.
- [ ] **GA4 Funnel & Events**: Review the 7-day trend for `whatsapp_cta_click`, `order_online_click`, `add_to_cart`, `begin_checkout`, and `delivery_check` (`deliverable` vs `out_of_range`).
- [ ] **WhatsApp Response-Time Check**: Spot-check the last 10 customer WhatsApp enquiries — target **under 15 minutes** during business hours (9:00 AM – 9:00 PM IST).
- [ ] **Cloudflare Functions Logs**: Glance at **Cloudflare Pages -> Functions -> Real-time logs** for any spikes in `email_failed`, `ntfy_failed`, or `rate_limited`.

### Monthly Checklist (1st of Each Month — ~20 minutes)
- [ ] **Google Search Console**:
  - Check **Indexing -> Pages** (all 9 sitemap URLs indexed, zero unexpected 404/soft-404 errors).
  - Check **Core Web Vitals** (Mobile & Desktop) and **Search Results** queries for Palampur / Arla eggless cake keywords.
- [ ] **Cloudflare D1 Backup Export**:
  ```bash
  npx wrangler d1 export whisk-wonder-rewards --remote --output=backup-$(date +%Y-%m-%d).sql
  ```
  Store the backup securely offline/private (contains customer phone numbers; never commit to git).
- [ ] **Data Retention Review (DPDP Act 2023)**: Purge or anonymise order records older than your chosen retention window (e.g., 12 months) if no longer needed.
- [ ] **Local Audit Run**: Run `npm test && npm run monitor` locally (or `node scripts/monitor-site.mjs --json` to archive a monthly JSON snapshot).
