# v33: feedback link shows only the form
- Links with ?feedback=...&t=... now show only the celebration and feedback form. Menu, other sections, footer, floating buttons and the mascot are hidden. A "Visit our website" link sits below the form.
- New js/feedback-mode.js (loaded early, so nothing flashes). Rules are in css/v32.css, bundled into css/bundle.css. Rebuild the bundle after editing v32.css.
- New site test for this behaviour (15 site checks).
