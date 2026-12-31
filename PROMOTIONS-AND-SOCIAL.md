# Promotions, Campaign Landing Pages & Social Sharing (Phase 4)

This document summarizes the Phase 4 promotional landing pages, Instagram link-in-bio hub, and CSP-safe social sharing implementation for **Whisk & Wonder Cakes** (Arla, Palampur, Himachal Pradesh, India).

## 1. Promotional & Campaign Landing Pages

All six pages are static, Android-first, CSP-safe HTML pages powered by shared `site/css/promo.css` and `site/js/share.js`, and indexed in `site/sitemap.xml`:

| Route | Purpose | Key Verified Details |
| --- | --- | --- |
| `/strawberry-cake-palampur/` | Strawberry Cake promo page | 100% eggless Strawberry Cake (`₹425` 1 lb / 500 g, `₹850` 2 lb, `₹1,275` 3 lb), `/assets/photo-15.webp` (`780x624`), flavour & texture notes, transparent delivery (`₹20` first km + `₹10/km` within 10 km, 6–12 hrs). |
| `/chocolate-cake-palampur/` | Chocolate & Black Forest promo page | Verified Black Forest Cake (`₹525` 1 lb / 500 g, `₹1,050` 2 lb, `₹1,575` 3 lb, `/assets/photo-11.webp` `780x624`) plus bespoke eggless chocolate & couverture cakes clearly quoted directly on WhatsApp (no invented prices). |
| `/birthday-cake-campaign-palampur/` | Birthday ad/social campaign page | Hero `/assets/cakes/real-birthday.webp` (`675x900`), all 6 verified flavours (`₹375–₹575/lb`), party supplies add-on highlight, trust strip (`3+ Years`, `1,000+ Happy Customers`, `100% Eggless`, FSSAI Reg. No. `20926004003936`). |
| `/anniversary-cake-campaign-palampur/` | Anniversary campaign page | Romantic artisanal layout featuring Red Velvet (`₹575/lb`, `/assets/photo-12.webp`) and Vanilla Floral (`₹375/lb`, `/assets/vanilla.webp`), custom message piping, surprise delivery planning, 6–12 hr delivery. |
| `/festival-cakes-palampur/` | Festival cakes promo page | Pure 100% eggless vegetarian festival cakes for Diwali, Holi, Raksha Bandhan, Christmas, New Year, Mother's Day, Father's Day, and Karwa Chauth; FSSAI Reg. No. `20926004003936`; advance WhatsApp booking; transparent `₹375–₹575/lb` menu pricing. |
| `/instagram/` | Instagram link-in-bio hub (`@whiskandwondercakesofficial`) | Ultra-fast, thumb-friendly 1-tap actions: Order on WhatsApp (`+91 94597 55408`), Order Online (`/#shop`), Custom Cake Design Chat, View Cake Gallery (`/#gallery`), Birthday/Anniversary/Festival/Strawberry/Chocolate pages, Google Review (`https://g.page/r/CZ0mtWwT_jKaEBM/review`), Google Maps Directions (`https://maps.app.goo.gl/9oWqRXAPEYTbpKos5`). |

## 2. Social Media Metadata & Structured Data

Every Phase 4 page ships with complete social preview and SEO metadata:
- **Open Graph**: `og:type="website"`, `og:site_name="Whisk & Wonder Cakes"`, `og:locale="en_IN"`, `og:title`, `og:description`, `og:url`, and `og:image` pointing to the verified `1200x630` `https://www.whiskandwondercakes.in/og-image.jpg`.
- **Twitter Cards**: `twitter:card="summary_large_image"`, `twitter:title`, `twitter:description`, and `twitter:image`.
- **Canonical URLs & Sitemap**: Each page declares its self-referencing canonical URL and is listed in `site/sitemap.xml`.
- **JSON-LD**: `WebPage` (with `Product`/`Offer` on flavour pages) and `BreadcrumbList` structured data.

## 3. CSP-Safe Social Sharing Bar (`site/js/share.js`)

All promotional pages include a shared, zero-dependency, CSP-safe share bar (`[data-share-bar]`):
- **Share on WhatsApp**: Opens `https://wa.me/?text=...` with the page title and canonical URL.
- **Copy Link**: Copies the canonical URL using `navigator.clipboard.writeText()` (with a hidden `<textarea>` fallback for older Android WebViews) and announces status via an accessible `role="status" aria-live="polite"` region.
- **Native Web Share API**: Progressively reveals a `Share…` button (`navigator.share({ title, text, url })`) on Android Chrome and other supported browsers.

## 4. Strict CSP & Guardrail Compliance

- Compliant with `site/_headers`: no inline `<script>` (except `application/ld+json`), no `<style>`, no `style="..."`, no `on*=`, no `javascript:`, and no `data:image/` URIs.
- Verified facts only: no invented prices, discounts, or unverified claims.
- `test/site.test.js` validates all Phase 4 pages and uses a pure Node.js JPEG SOF parser (`jpegSize`) so `npm test` runs cleanly in GitHub Actions without Python or Pillow.
