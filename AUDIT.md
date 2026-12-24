# Whisk & Wonder Cakes — Phase 1 Website Audit

**Repository:** `ajchoudhary1994-stack/whisk-wonder-cakes`  
**Live domain:** `https://www.whiskandwondercakes.in/`  
**Location:** Near Concrete Plant Arla, Palampur, Himachal Pradesh 176102  
**Audit scope:** Complete page-by-page review of `site/index.html`, all 7 Palampur/Arla service landing pages, `site/privacy.html`, `site/terms.html`, and `site/404.html`, covering UX/visual craft, Android mobile responsiveness (360px–412px), performance & asset delivery, navigation, content quality, and WCAG 2.2 AA accessibility.

*(Earlier security review notes remain in `SECURITY-AUDIT-v15.md` and `SECURITY.md`. All static and backend tests continue to run via `npm test`.)*

---

## Executive Summary

Whisk & Wonder Cakes has a strong technical foundation: strict Content-Security-Policy (no inline scripts/styles/handlers/data URIs), self-hosted fonts (`Fraunces` + `Manrope`), server-validated pricing (`functions/api/rewards.js`), and 7 local SEO landing pages. However, the customer-facing experience accumulated incremental patches (`v14.css` through `v32.css`) that left key weaknesses in visual hierarchy, mobile touch ergonomics, gallery discoverability, product storytelling, and WCAG AA contrast/heading structure.

### Top Issues Fixed in Phase 1 (This PR)
1. **Document head & asset loading:** `<meta charset="UTF-8">` and `<meta name="viewport">` sat *below* two blocking `<script>` tags in `site/index.html`; `#lightboxImg` lacked explicit `width`/`height`; 22 images lacked `decoding="async"`; `gallery3d.js` forced a heavy 3D ring on `#galleryGrid` that conflicted with category browsing and mobile touch scrolling.
2. **Navigation clutter & drawer accessibility:** Desktop header packed 8 links (forcing tight compression at 769px–1180px), `<nav class="nav-links">` had no `aria-label`, and `#mobileMenu` lacked a close button, Escape-key dismissal, focus management, and primary CTA buttons.
3. **Gallery discoverability & contrast:** `#gallery` had no category filtering and used light pastel/gold text over bright photo edges (~2–3:1 contrast). Phase 1 replaces the 3D ring with an editorial, filterable gallery (`All`, `Birthday`, `Anniversary`, `Wedding`, `Kids & Custom`, `Classics`), adds real bakery cake photography, and applies deep dark scrims (>7:1 contrast).
4. **Thin shop product cards:** Shop cards only showed cake name, a 2-word tag, weight pills, and price — no flavour profile, sponge/cream notes, ideal occasions, or serving guidance. Phase 1 enriches all 6 cakes on cards and in the quick-view modal while keeping all backend IDs/prices/sizes synced.
5. **Founder & Contact sections:** `#founder` lacked an `<h2>` heading and a cohesive Anjali & Team narrative; `#contact` had `h2 -> h4` heading skips, lacked opening hours and pickup/delivery clarity, and gave equal visual weight to minor links vs. Primary/Alternate WhatsApp & Call buttons.
6. **WCAG AA contrast & heading hierarchy:** Fixed all open items from `ACCESSIBILITY.md` (dark scrims on gallery and occasion tiles, darkened "Home Delivery" eyebrow badge from ~4:1 to >9:1, darkened light-surface gold labels to >=5.5:1), eliminated every heading-level skip (`h1 -> h3`, `h2 -> h4`, `h2 -> h5`), and removed empty headings (`#pdTitle`, `#lbTitle`, `#infoTitle`).

---

## Page-by-Page Audit

### 1. Homepage (`site/index.html`, `site/css/bundle.css`, `site/js/bundle.js`)
| Area | Findings Before Phase 1 | Status in Phase 1 |
|---|---|---|
| **Visual & UX** | Hero copy and trust strip competed vertically; 6 hero badges wrapped awkwardly; shop cards felt transactional rather than artisanal; gallery 3D ring clipped tiles and hid cake details behind drag gestures. | **Fixed:** Refined warm cream/cocoa/brushed-gold palette (`v38.css`), crisp above-the-fold hero with clear primary WhatsApp + secondary Order Online CTAs, balanced spacing, editorial filterable gallery, and enriched shop cards. |
| **Android Mobile (360–412px)** | Tight header crowding, some close buttons and star/nav targets below 44×44px, 3D gallery ring interfered with vertical touch scrolling, floating buttons needed guaranteed clearance from footer/forms. | **Fixed:** Verified zero horizontal overflow at 360px and 412px, `>=44×44px` touch targets on all buttons/links/chips/tabs/close icons, `>=15–16px` readable body text, thumb-friendly mobile drawer, clean floating button spacing. |
| **Performance & Assets** | `<meta charset>` and `<meta name="viewport">` appeared *after* `img-fallback.js` and `feedback-mode.js`; `#lightboxImg` missed `width`/`height`; 22 images missed `decoding="async"`; `gallery3d.js` ran continuous 3D transforms. | **Fixed:** Moved `<meta charset>` and `<meta name="viewport">` to top of `<head>`; added explicit `width`/`height`/`decoding="async"` to all `<img>` tags; removed `gallery3d.js` from `bundle.js`; preserved `<video preload="none">` and lazy mascot loading; rebuilt `bundle.css` and `bundle.js`. |
| **Navigation** | 8 links in desktop nav (`About`, `Cakes`, `Gallery`, `Order`, `Party Store`, `Delivery`, `FAQ`, `Contact`); missing `aria-label` on `<nav>`; mobile menu lacked close button, Escape handler, focus trap/return, and WhatsApp/Order CTAs. | **Fixed:** Simplified primary nav to 5 clear links (`Cakes`, `Gallery`, `Order Online`, `About Us`, `Contact`) with `aria-label="Primary navigation"`; upgraded mobile drawer with close button, Escape-to-close, focus management, and direct Order/WhatsApp actions. |
| **Content** | Shop cards had no flavour/sponge/serving descriptions; `#founder` had 3 short Hinglish paragraphs without a section heading or team story; `#contact` omitted opening hours (`9:00 AM to 9:00 PM`) and pickup/delivery summary. | **Fixed:** Rich individual cake descriptions + serving guidance (1 lb / 2 lb / 3 lb) on cards & quick-view modal; emotional **Anjali & Team** story in `#founder`; clear hours, pickup/delivery info, and prominent Primary/Alternate WhatsApp & Call buttons in `#contact`. |
| **Accessibility** | Heading skips: `h1 -> h3` (trust items), `h2 -> h4` (`#contact` cards), `h2 -> h5` (`footer`); empty `<h3></h3>` in `#party` (`#pdTitle`), `#lightbox` (`#lbTitle`), `#infoModal` (`#infoTitle`); low contrast (~2–3:1) on photo tile overlays and ~4:1 on "Home Delivery" badge; decorative SVGs missing `aria-hidden="true"`. | **Fixed:** Valid sequential heading tree across entire page; non-empty dialog headings; dark scrims (>7:1) on all gallery & occasion tiles; high-contrast "Home Delivery" badge (>9:1) and light-surface gold labels (>=5.5:1); `aria-hidden="true"` on decorative SVGs; keyboard-accessible gallery tabs and modals. |

---

### 2. Service Landing Pages (7 Local SEO Pages in Palampur & Arla)

All 7 pages share the clean `site/css/service.css` + `site/css/v26.css` layout, valid `Service` + `BreadcrumbList` + `FAQPage` JSON-LD, single H1 (`<Service> in <Area>`), canonical URLs, and CSP-safe markup.

1. **`site/eggless-birthday-cakes-palampur/index.html`**
   - *Strengths:* Clear H1, transparent 6-flavour price table, `fetchpriority="high"` on hero cake photo (`675×900`), local FAQ `<details>`.
   - *Weaknesses noted:* Missing skip-to-content link; hero image lacks `decoding="async"`; top nav only links to `Order online` and `Call` (no `Gallery` or `About` link); links back to homepage `#shop` rather than deep-linking into a Birthday-filtered gallery view; no interactive flavour quick-add.
2. **`site/eggless-anniversary-cakes-palampur/index.html`**
   - *Strengths:* Strong occasion copy, price table, internal cross-links to sibling service pages.
   - *Weaknesses noted:* Same structural template gaps (no skip-to-content link, missing `decoding="async"` on hero image, minimal header navigation); could benefit in Phase 2 from anniversary cake photo carousel and direct pre-filled WhatsApp flavours.
3. **`site/eggless-wedding-cakes-palampur/index.html`**
   - *Strengths:* Helpful guidance on guest-count sizing and advance booking; clean heading order (`h1 -> h2`).
   - *Weaknesses noted:* No skip-to-content link; missing `decoding="async"`; lacks a visual tier/serving size chart (e.g. 2-tier vs 3-tier guest counts) which is valuable for Palampur wedding enquiries (recommended for Phase 2).
4. **`site/kids-theme-cakes-palampur/index.html`**
   - *Strengths:* Clear theme-cake ordering steps, party store cross-sell, price table.
   - *Weaknesses noted:* No skip-to-content link; missing `decoding="async"`; uses single static cake photo instead of showcasing multiple kids/theme cake styles (Phase 2 opportunity).
5. **`site/custom-design-cakes-palampur/index.html`**
   - *Strengths:* Explains fondant, buttercream, and semi-naked finishes clearly; sets expectations on WhatsApp quote flow.
   - *Weaknesses noted:* No skip-to-content link; missing `decoding="async"`; could include a 3-step visual reference-photo guide in Phase 2.
6. **`site/party-supplies-palampur/index.html`**
   - *Strengths:* Good local SEO for balloons, candles, banners, caps, and poppers in Palampur; explains combined cake + decor delivery.
   - *Weaknesses noted:* No skip-to-content link; missing `decoding="async"`; does not embed the searchable party item list available on the homepage (Phase 2 opportunity).
7. **`site/eggless-cake-home-delivery-arla/index.html`**
   - *Strengths:* Transparent ₹20 + ₹10/km delivery pricing, 10 km Arla/Palampur coverage, Baijnath/Kangra guidance.
   - *Weaknesses noted:* No skip-to-content link; missing `decoding="async"`; does not include the interactive "Check if we deliver to you" distance checker from the homepage (Phase 2 opportunity).

*(Note: Phase 1 keeps all 7 service pages' SEO metadata, H1s, canonicals, and links 100% intact per guardrails; shared CSS polish in `v26.css` continues to apply cleanly.)*

---

### 3. Legal & Utility Pages

8. **`site/privacy.html`**
   - *Strengths:* Clean `/privacy` canonical URL, accurate disclosures (Cloudflare, Nominatim, Brevo, ntfy, WhatsApp, opt-in GA4), clear heading hierarchy (`h1 -> h2`), zero inline scripts/styles.
   - *Weaknesses noted:* Minimal typography/container styling via `css/privacy.css` (no header/footer navigation beyond "← Back to home" link); no skip-to-content link; `lang="en"` instead of `lang="en-IN"`.
9. **`site/terms.html`**
   - *Strengths:* Clean `/terms` canonical URL, no draft markers, clear cancellation/refund/allergy/reward-code terms, grievance officer contact details.
   - *Weaknesses noted:* Minimal styling (`privacy.css` + `v26.css`), no persistent site header/footer, no skip-to-content link, `lang="en"` instead of `lang="en-IN"`, and "The date at the top of the policy" is referenced in the final paragraph though no "Last updated" date line appears at the top (recommended cleanup in Phase 2).
10. **`site/404.html`**
    - *Strengths:* Clean, friendly recovery copy with two clear action buttons (`Back to home`, `See cakes`), `noindex`, zero inline scripts/styles.
    - *Weaknesses noted:* No direct WhatsApp/Call fallback link for a lost customer who wants to order immediately; uses `lang="en"` instead of `lang="en-IN"`.

---

## Recommended Phase 2 Follow-Ups
- Add skip-to-content links, `decoding="async"`, and unified luxury header/footer chrome to the 7 service landing pages and legal pages.
- Embed the interactive Arla/Palampur delivery checker on `/eggless-cake-home-delivery-arla/` and a visual multi-photo gallery strip on the occasion service pages.
- Add a "Last updated" date to `site/terms.html` and a quick WhatsApp CTA on `site/404.html`.
- Run a post-deploy Lighthouse / PageSpeed Insights check on real Android hardware over 4G.
