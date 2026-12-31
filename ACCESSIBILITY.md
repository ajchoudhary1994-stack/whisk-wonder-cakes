# Accessibility notes: Whisk & Wonder Cakes

## Phase 1 Audit & Verification (Headless Chromium — Desktop 1440×900 & Android 360×800 / 412×915)

### Resolved items (formerly open)
- **Gallery & occasion tile contrast (>= 4.5:1)**: Added solid dark gradient scrims (`rgba(14, 8, 6, .76)` → `rgba(12, 7, 5, .96)`) behind all `.gallery-cap` and `.cat-card` text overlays, with `#fffdf8` titles and `#f7e3a8` / `rgba(255, 253, 248, .92)` labels and subtle text-shadows so text remains high-contrast regardless of photo brightness.
- **"Home Delivery" badge contrast (> 9:1)**: Darkened `.hd .eyebrow` text on blush (`#F7D6DF`) to deep cocoa `#4b2e2b` inside a soft ivory pill (`rgba(255, 253, 248, .78)`), exceeding WCAG AA and AAA contrast thresholds.
- **Heading hierarchy (0 skips, 0 empty headings)**:
  - Replaced `<p id="trustTitle">` with `<h2>` inside `#trustBar`.
  - Replaced `<h3 id="pdTitle"></h3>`, `<h3 id="lbTitle"></h3>`, and `<h3 id="infoTitle"></h3>` with non-empty default titles (`Party item details`, `Cake preview`, `Item details`) updated dynamically when opened.
  - Corrected `#made-for-you` CTA from `<h3>` to `<h2>`, `#contact` card titles from `<h4>` to `<h3>`, and `<footer>` column headings from `<h5>` to `<h2 class="footer-heading">`.
  - Verified programmatically across all 59 headings on `site/index.html`: **0 heading level skips, 0 empty headings, exactly 1 `<h1>`**.
- **Accessible mobile navigation drawer**:
  - Added explicit `#mobileClose` (`48×48px`) close button, `aria-controls="mobileMenu"`, `aria-expanded`, `aria-hidden`, focus management (focus moves to `#mobileClose` on open and returns to `#hamburger` on close), `Escape` key dismissal, and high-contrast CTA buttons (`#1c120f` on gold).
  - Raised `.mobile-menu` `z-index` above `.site-header` so controls never overlap.
- **Keyboard-accessible Cake Gallery filter tabs**:
  - Implemented WAI-ARIA `role="tablist"` / `role="tab"` with `aria-selected`, `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation, and an `aria-live="polite"` status announcement (`#galleryCount`) when filtering categories.
- **Touch targets & Android mobile usability (360px–412px)**:
  - Verified `0px` horizontal overflow at `360×800`, `412×915`, and `1440×900`.
  - Enforced `16px` base body font size and `>= 44×44px` minimum touch targets on navigation links, gallery filter tabs, modal close buttons, star ratings, and Contact WhatsApp/Call links.
  - Hid the decorative floating mascot (`.ww-buddy`) on viewports `<= 560px` and added footer clearance so floating Call/WhatsApp buttons never overlap forms, CTAs, or legal links.

### Core checks (verified)
- Page `lang="en-IN"`, `<title>`, `<meta charset="UTF-8">`, and `<meta name="viewport">` positioned at the very top of `<head>` before scripts.
- Exactly one `<h1>` per page; no duplicate IDs; every `<img>` has descriptive `alt`, `width`, and `height`; every button and link has an accessible name.
- `<nav aria-label="Primary navigation">` and `<div id="mobileMenu" role="dialog" aria-modal="true" aria-label="Mobile navigation">`.
- Decorative SVGs marked `aria-hidden="true"`; 3D canvases have `aria-label` (interactive) or `aria-hidden="true"` (decorative).
- Strong `:focus-visible` outlines (`3px solid var(--gold)`, `outline-offset: 3px`) across all interactive elements.
- Every visible form field has an explicit `<label>`.

### Behaviour & Motion
- **Reduced motion (`prefers-reduced-motion: reduce`)**: GSAP tweens, Lenis smooth scroll, 3D particle/gradient motion, liquid logo, and CSS transitions on gallery tabs, shop cards, and mobile drawer are disabled or reduced to static frames.
- **Keyboard**: 3D cake, party stage, gallery filter tabs, mobile drawer, and modals all support keyboard navigation and `Escape` dismissal.
- **Touch**: 3D canvases use `touch-action: pan-y` so vertical page scroll works smoothly on Android and iOS.

### Follow-up check after deploy
- Confirm Lighthouse Accessibility & Performance scores on PageSpeed Insights after deploying to production (since automated local checks block external map/analytics iframes).
