# v32: audit fixes
- Home loads one CSS bundle (css/bundle.css) and one JS bundle (js/bundle.js) instead of 13 CSS and 17 JS files. Source files stay for the service pages and tests. Rebuild the bundles after editing a source file.
- Hero: one primary action (Order on WhatsApp). Call now and View collection are quiet text links. Eyebrow text wraps in balance.
- Touch targets: plus buttons, chips, map buttons, footer links and social icons are 44px high at 390px wide.
- Copy: no em dashes, en dashes or hyphenated words in visible text, FAQ schema included. Ranges read "6 to 12 hours".
- Motion: plain `ease` in transitions now uses cubic-bezier(.22,1,.36,1).
- Images: six party photos recompressed (86 KB saved). UPI QR loads lazily.
- Test updated: mascot lazy load is checked inside js/bundle.js.
- Not changed: Fraunces italic, the rem type sizes and the gold gradients, because they are part of the current look.
