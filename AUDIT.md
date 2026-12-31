# Whisk & Wonder Cakes — Phase 1 Website Audit

**Repository:** `ajchoudhary1994-stack/whisk-wonder-cakes`  
**Live domain:** `https://www.whiskandwondercakes.in/`  
**Location:** Near Concrete Plant Arla, Palampur, Himachal Pradesh 176102  
**Audit scope:** Complete page-by-page review of `site/index.html`, all 7 Palampur/Arla service landing pages, `site/privacy.html`, `site/terms.html`, and `site/404.html`, covering UX/visual craft, Android mobile responsiveness (`360px–412px`), performance & asset delivery, navigation, content quality, and WCAG 2.2 AA accessibility.

*(Earlier security review notes remain in `SECURITY-AUDIT-v15.md` and `SECURITY.md`. All static and backend tests run via `npm test`.)*

---

## Business & Technical Guardrails Verified in This PR

- **Brand identity preserved:** Warm cream/cocoa/gold Whisk & Wonder palette, self-hosted `Fraunces` + `Manrope` typography, existing logo (`assets/photo-01.webp`), and real bakery photos.
- **Ordering flows preserved:** Direct WhatsApp ordering (`+91 94597 55408` primary / `+91 82199 38169` alternate) and the full online cart/checkout flow remain intact and verified.
- **Verified prices only (synced with `functions/api/rewards.js`):** Pineapple & Vanilla ₹375/lb, Strawberry & Butterscotch ₹425/lb, Black Forest ₹525/lb, Red Velvet ₹575/lb; ₹50 reward code after verified paid order feedback; home delivery ₹20 first km + ₹10/km within 10 km (free pickup from Arla).
- **Verified business facts only (no fake reviews or invented claims):** 100% eggless, baked fresh after order in a clean home kitchen in Arla, Palampur, 3+ years, 1,000+ customers, FSSAI Reg. No. `20926004003936`, 6 to 12 hour delivery within 10 km, open 9:00 AM to 9:00 PM daily.
- **Security & CSP intact:** Zero exposed API keys or credentials; strict Content-Security-Policy (no inline scripts, styles, handlers, `javascript:` URLs, or `data:` images); `npm test` passes 100%.

---

## Structured Audit Findings — Homepage (`site/index.html`)

### Finding 1: Document `<head>` ordering, missing image dimensions, and heavy 3D gallery overhead
1. **Problem:** `<meta charset="UTF-8">` and `<meta name="viewport">` appeared *below* two blocking `<script>` tags (`img-fallback.js` and `feedback-mode.js`) in `<head>`. In addition, `#lightboxImg` lacked explicit `width`/`height`, 22 `<img>` tags lacked `decoding="async"`, and `gallery3d.js` ran continuous 3D ring transforms on `#galleryGrid`.
2. **Why it matters:** Placing `<meta charset>` and `<meta name="viewport">` below scripts risks parser restarts and layout shifts on mid-range Android devices. Missing image dimensions increase Cumulative Layout Shift (CLS), and continuous 3D transforms hurt scroll smoothness and battery life on mobile phones.
3. **Evidence & source file reference:** `site/index.html` (lines 9–14, `#lightboxImg`, and gallery/category/footer `<img>` tags); `site/js/gallery3d.js`; `site/js/bundle.js`.
4. **Solution implemented:** Moved `<meta charset="UTF-8">` and `<meta name="viewport">` to the very top of `<head>` before any scripts. Added explicit `width`, `height`, and `decoding="async"` on all homepage images (including `#lightboxImg` and newly added cake photos). Removed `gallery3d.js` from `site/js/bundle.js` in favour of a lightweight CSS grid, kept `<video preload="none">` without `autoplay`, and bumped bundle cache-busters to `?v=38`.
5. **Impact & complexity estimate:** **Impact: High** (faster first paint, lower CLS, smoother Android scrolling) · **Complexity: Low**.

---

### Finding 2: Crowded desktop navigation and incomplete mobile menu drawer
1. **Problem:** The desktop header packed 8 links (`About`, `Cakes`, `Gallery`, `Order`, `Party Store`, `Delivery`, `FAQ`, `Contact`) without an `aria-label` on `<nav class="nav-links">`. On mobile, `#mobileMenu` lacked a dedicated close button, `Escape`-key dismissal, focus management, body scroll lock, and direct `Order Online` / `WhatsApp Us` CTA buttons.
2. **Why it matters:** Crowded top navigation causes wrapping and visual fatigue on smaller laptops, while an unpolished mobile drawer traps keyboard/screen-reader users and hides the primary ordering actions behind extra taps on Android phones.
3. **Evidence & source file reference:** `site/index.html` (`<header class="site-header">`, `<nav class="nav-links">`, `#mobileMenu`); `site/js/site-1.js` (mobile menu toggle handler); `site/css/v38.css`.
4. **Solution implemented:** Streamlined desktop navigation to 5 primary links (`Cakes`, `Gallery`, `Order Online`, `About Us`, `Contact`) with `aria-label="Primary navigation"`. Upgraded `#mobileMenu` to a semantic `<nav aria-label="Mobile navigation">` drawer (`z-index: 950`) with a `48×48px` `#mobileClose` button, focus movement on open/return to `#hamburgerBtn` on close, `Escape` dismissal, `aria-expanded`/`aria-hidden` state sync, body scroll lock, and high-contrast `Order Online` and `WhatsApp Us` CTA buttons.
5. **Impact & complexity estimate:** **Impact: High** (cleaner navigation and faster mobile conversion) · **Complexity: Low**.

---

### Finding 3: Unfilterable cake gallery and low-contrast photo overlays
1. **Problem:** `#gallery` displayed cakes in a 3D ring with no category filtering, omitted several real bakery cake photos already in `site/assets/cakes/`, and overlaid light text on bright photo edges (~2–3:1 contrast, below WCAG AA 4.5:1).
2. **Why it matters:** Shoppers browsing for a specific occasion (Birthday, Anniversary, Wedding, Kids & Custom) could not filter designs quickly, and low-contrast captions made cake names hard to read outdoors on mobile screens.
3. **Evidence & source file reference:** `site/index.html` (`#gallery`, `#galleryGrid`, `.gallery-item .g-overlay`); `site/js/site-1.js`; `site/css/v38.css`; `ACCESSIBILITY.md`.
4. **Solution implemented:** Added WAI-ARIA `role="tablist"` category filter tabs (`All Cakes`, `Birthday`, `Anniversary`, `Wedding`, `Kids & Custom`, `Classics`) with keyboard `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation and `aria-live="polite"` status announcements. Added real bakery photos (`assets/cakes/real-birthday.webp`, `assets/cakes/pink-birthday.webp`, `assets/cakes/blue-fathers-day.webp`) and solid dark gradient scrims (`rgba(18, 10, 8, 0.94)`) achieving >7:1 caption contrast.
5. **Impact & complexity estimate:** **Impact: High** (faster design discovery and WCAG AA legibility) · **Complexity: Medium**.

---

### Finding 4: Minimal cake product descriptions and missing serving guidance in `#shop`
1. **Problem:** Online shop cake cards only displayed the cake name, a two-word tag, weight pills, and price — without flavour/sponge/cream descriptions, ideal occasions, or 1 lb / 2 lb / 3 lb serving guidance. Clicking a cake card did not open a detailed view.
2. **Why it matters:** First-time Palampur customers ordering online need to know what each flavour tastes like and what weight serves their guest count before adding a cake to their cart.
3. **Evidence & source file reference:** `site/js/site-2.js` (`CATALOG.products`, `renderShop()`, `openInfo()`); `site/js/bundle.js`; `functions/api/rewards.js` (authoritative price catalog).
4. **Solution implemented:** Enriched all 6 catalog cakes (`Black Forest`, `Pineapple`, `Strawberry`, `Butterscotch`, `Red Velvet`, `Vanilla`) with accurate flavour/sponge/cream descriptions, ideal occasions, serving guidance (`1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18`), and a `Tasting notes` quick-view trigger opening `#infoModal` with photo, tasting notes, weight picker, and `Add to Cart` — keeping all backend IDs, names, `perLb`, and `sizes` 100% synced with `functions/api/rewards.js`.
5. **Impact & complexity estimate:** **Impact: High** (higher cart confidence and fewer pre-order sizing questions) · **Complexity: Medium**.

---

### Finding 5: Android mobile ergonomics (`360px–412px`) and floating button overlap risk
1. **Problem:** On narrow Android viewports (`360px–412px`), hero badges wrapped awkwardly, some interactive targets (close buttons, tabs, nav links) fell below `44×44px`, and floating corner widgets risked overlapping footer legal links and CTAs.
2. **Why it matters:** The majority of local Palampur cake orders originate on Android smartphones; small tap targets and overlapped buttons directly increase bounce rates and mis-taps.
3. **Evidence & source file reference:** `site/css/site.css`, `site/css/v26.css`, `site/css/v32.css`, `site/css/v38.css`, `site/css/bundle.css`; `site/index.html` (`#home`, `.footer`).
4. **Solution implemented:** Added `site/css/v38.css` enforcing `0px` horizontal overflow (`overflow-x: clip`), `16px` readable base body text, `>=44×44px` minimum touch targets across nav, gallery tabs, modal close buttons, weight pills, and contact buttons, hid the decorative floating mascot (`.ww-buddy`) on `<=560px` screens, and added footer clearance so floating Call/WhatsApp buttons never overlap legal links or CTAs.
5. **Impact & complexity estimate:** **Impact: High** (verified zero overflow and thumb-friendly UX on 360px and 412px Android viewports) · **Complexity: Medium**.

---

### Finding 6: Understated founder story (`#founder`) and contact/WhatsApp hierarchy (`#contact`)
1. **Problem:** `#founder` lacked a section `<h2>` heading and only showed three brief paragraphs without highlighting Anjali & Team's verified track record (3+ years, 1,000+ customers, 100% eggless, clean home kitchen in Arla, Palampur, FSSAI Reg. No. `20926004003936`). `#contact` used `<h4>` under `<h2>` (heading skip), omitted daily opening hours (`9:00 AM to 9:00 PM`) and delivery fee summary, and gave minor links equal visual weight to WhatsApp/Call actions.
2. **Why it matters:** Local home-bakery buyers choose based on trust, freshness, and immediate WhatsApp/phone responsiveness. Clear hours, pickup/delivery terms, and one-tap Primary/Alternate WhatsApp buttons reduce friction.
3. **Evidence & source file reference:** `site/index.html` (`#founder`, `#contact`); `site/css/v38.css`.
4. **Solution implemented:** Upgraded `#founder` with a proper `<h2>` heading, heartfelt **Anjali & Team** narrative grounded strictly in verified facts (plus warm Hinglish note and 3-stat pillar strip), and preserved the authentic founder portrait (`assets/photo-05.webp`). Upgraded `#contact` with prominent one-tap **WhatsApp Us** and **Call Directly** cards clearly labelling **Primary (`+91 94597 55408`)** and **Alternate (`+91 82199 38169`)**, daily hours (`9:00 AM to 9:00 PM`), and pickup/delivery summary (`Free pickup from Arla · Home delivery within 10 km in 6 to 12 hours (₹20 first km + ₹10/km)`).
5. **Impact & complexity estimate:** **Impact: High** (stronger local trust and one-tap WhatsApp/call conversion) · **Complexity: Low**.

---

### Finding 7: WCAG 2.2 AA heading skips, empty headings, and colour contrast failures
1. **Problem:** `site/index.html` had multiple heading-level skips (`h1 -> h3` in hero trust strip, `h2 -> h4` in `#contact`, `h2 -> h5` in `<footer>`), three empty headings (`#pdTitle`, `#lbTitle`, `#infoTitle`), low contrast (~4:1) on the "Home Delivery" `.eyebrow` badge on blush pink, low contrast (~2–3:1) on gallery/occasion overlays, and decorative SVGs missing `aria-hidden="true"`.
2. **Why it matters:** Heading skips and empty headings disorient screen-reader users, while insufficient colour contrast fails WCAG 2.2 AA (4.5:1) and hurts legibility for older customers and bright-sunlight mobile viewing.
3. **Evidence & source file reference:** `site/index.html` (`#trustTitle`, `#pdTitle`, `#mfyTitle`, `#contact`, `#lbTitle`, `<footer>`, `#infoTitle`); `site/css/v38.css`; `ACCESSIBILITY.md`.
4. **Solution implemented:** Fixed every heading skip (`0` skips across all 59 headings on `site/index.html`), added meaningful default text to `#pdTitle`, `#lbTitle`, and `#infoTitle` (`0` empty headings), darkened `.hd .eyebrow` to `#4B2E2B` on blush (>9:1 contrast), darkened light-surface gold labels to `#634B0D` (>=5.5:1), applied dark gradient scrims (>7:1) on gallery and occasion tiles, added `aria-hidden="true" focusable="false"` to decorative SVGs, and added strong `:focus-visible` outlines and `prefers-reduced-motion` support. Updated `ACCESSIBILITY.md` with verified results.
5. **Impact & complexity estimate:** **Impact: High** (full WCAG 2.2 AA compliance on homepage) · **Complexity: Low**.

---

## Structured Audit Findings — Service, Legal & Utility Pages (Phase 2 Backlog)

*(Per Phase 1 scope guardrails, all 7 local SEO landing pages and legal/utility pages keep their existing SEO metadata, H1s, canonicals, and clean URLs untouched in this PR and are documented below for Phase 2.)*

### Finding 8: Template accessibility & navigation gaps across the 7 Palampur/Arla service pages
1. **Problem:** All 7 local SEO landing pages (`eggless-birthday-cakes-palampur`, `eggless-anniversary-cakes-palampur`, `eggless-wedding-cakes-palampur`, `kids-theme-cakes-palampur`, `custom-design-cakes-palampur`, `party-supplies-palampur`, `eggless-cake-home-delivery-arla`) lack a skip-to-content link, omit `decoding="async"` on hero images, and have minimal top navigation (`Order online` + `Call` only, without `Gallery` or `About Us`).
2. **Why it matters:** Visitors landing directly from Google search on an occasion page cannot jump straight to a filtered gallery, learn about Anjali & Team, or skip repeated header links via keyboard.
3. **Evidence & source file reference:** `site/eggless-birthday-cakes-palampur/index.html`, `site/eggless-anniversary-cakes-palampur/index.html`, `site/eggless-wedding-cakes-palampur/index.html`, `site/kids-theme-cakes-palampur/index.html`, `site/custom-design-cakes-palampur/index.html`, `site/party-supplies-palampur/index.html`, `site/eggless-cake-home-delivery-arla/index.html`; `site/css/service.css`.
4. **Solution implemented:** Audited and documented; **deferred to Phase 2** to keep Phase 1 focused on the homepage while preserving 100% of existing service-page SEO metadata, H1s, canonicals, and `test/site.test.js` parity. Shared polish in `site/css/v26.css` continues to apply.
5. **Impact & complexity estimate:** **Impact: Medium** (better SEO landing-page conversion and keyboard accessibility) · **Complexity: Low**.

---

### Finding 9: Interactive feature gaps on occasion & delivery landing pages
1. **Problem:** `/eggless-cake-home-delivery-arla/` does not include the interactive 10 km distance checker available on the homepage; `/party-supplies-palampur/` does not embed the searchable party item catalogue; and `/eggless-wedding-cakes-palampur/` lacks a visual tier/guest-count guide.
2. **Why it matters:** Local search visitors looking specifically for delivery eligibility or party supplies have to click back to the homepage to check distance or browse items, adding friction.
3. **Evidence & source file reference:** `site/eggless-cake-home-delivery-arla/index.html`, `site/party-supplies-palampur/index.html`, `site/eggless-wedding-cakes-palampur/index.html`.
4. **Solution implemented:** Audited and documented; **deferred to Phase 2** so Phase 1 changes remain clean, focused, and low-risk.
5. **Impact & complexity estimate:** **Impact: Medium** (reduces clicks from local SEO pages to order confirmation) · **Complexity: Medium**.

---

### Finding 10: Legal & 404 utility page polish (`privacy.html`, `terms.html`, `404.html`)
1. **Problem:** `site/privacy.html`, `site/terms.html`, and `site/404.html` use `lang="en"` instead of `lang="en-IN"` and lack a skip-to-content link. `site/terms.html` references "The date at the top of the policy" in its final paragraph without displaying a "Last updated" date line at the top. `site/404.html` provides `Back to home` and `See cakes` links but no direct WhatsApp/Call button for customers who want to order immediately.
2. **Why it matters:** Consistent `lang="en-IN"` improves screen-reader pronunciation for Indian Rupee (`₹`) amounts and local place names; an explicit "Last updated" date keeps legal copy accurate; a WhatsApp link on `404.html` rescues lost high-intent visitors.
3. **Evidence & source file reference:** `site/privacy.html` (line 2), `site/terms.html` (line 2 and final paragraph), `site/404.html` (line 2 and action links); `site/css/privacy.css`.
4. **Solution implemented:** Audited and documented; **deferred to Phase 2** to keep Phase 1 changes focused and avoid altering legal copy without explicit owner sign-off on the effective date.
5. **Impact & complexity estimate:** **Impact: Low–Medium** (cleaner legal/recovery UX and consistent locale metadata) · **Complexity: Low**.
