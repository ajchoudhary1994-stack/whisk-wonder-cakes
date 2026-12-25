# Security posture

This document summarizes the verified security controls in the Whisk & Wonder Cakes repository, the P0 hardening fixes applied, and the production Cloudflare dashboard settings that must be verified by the site owner.

For the earlier v15 baseline notes, see [SECURITY-AUDIT-v15.md](SECURITY-AUDIT-v15.md). For backups, monitoring, and secret rotation, see [OPERATIONS.md](OPERATIONS.md).

> **Scope note:** This is a source-code and automated-test review, not a live penetration test. Production bindings, secrets, Cloudflare dashboard settings, and D1 data must be verified separately.

## Verified security controls

- **Server-side pricing (`functions/api/rewards.js`)**: Every cake and cart line is priced from the server catalog (`CAKE_PER_LB`, `QUOTE_ITEMS`), verified against `site/js/` in `npm test`. Client-sent prices are ignored; mismatched totals and orders above `MAX_TOTAL` (Rs 2,00,000) are rejected.
- **Atomic D1 state transitions**: Reward code redemption, owner payment confirmation, feedback reward issuance, and rate-limit counters use single-statement SQL `etag` (`onlyIfMatch`) or `INSERT OR IGNORE` (`onlyIfNew`) guards to prevent double-spend and race conditions.
- **Signed action tokens**: Owner payment confirmation (`confirm`) and customer feedback (`feedback`) links use HMAC-SHA256 tokens signed with `REWARDS_SECRET` and compared in constant time. Owner confirmation requires an explicit `POST` (never mutates on `GET`) and expires after 30 days (unpaid) or `PAID_LINK_DAYS` (default 14 days after payment).
- **Request & transport protections**: Cross-site and opaque-origin `POST` requests are rejected (`403`), `Content-Type` is strictly validated (`415`), request bodies are byte-capped at 64 KB (`413`), and API/confirm responses send `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-Robots-Tag: noindex, nofollow`, HSTS, and a strict CSP.
- **Rate limiting & abuse controls**: Per-IP hourly buckets (keyed on HMAC-hashed `CF-Connecting-IP`, never raw IPs), global hourly order cap (`orders-all`), per-email-address hourly cap (`RL_MAIL = 3`), optional Cloudflare Turnstile verification, and 5-second outbound timeouts with one retry for Brevo/ntfy/Sheets.
- **Privacy-safe logging**: Structured JSON event logs (`order_created`, `order_paid`, `reward_issued`, `rate_limited`, `email_failed`, `ntfy_failed`, `sheet_failed`) omit customer names, phone numbers, emails, and addresses.

## P0 hardening fixes applied

1. **Prevented global `orders-all` rate-limit DoS**: Moved the global `orders-all` hourly quota increment in `functions/api/rewards.js` so it only runs *after* input validation (`orderId`, phone, cart pricing, delivery, reward code, total match), Turnstile verification, and existing-order checks pass. Unauthenticated invalid requests or failed Turnstile attempts can no longer exhaust the global hourly order quota for real customers.
2. **Closed `createOrder` TOCTOU overwrite race**: New orders are now written with `onlyIfNew: true` (`INSERT OR IGNORE`). Concurrent requests with the same `orderId` can never overwrite an already-saved order; losing requests roll back any reward code they claimed and return the winning order idempotently without sending duplicate alerts or emails.
3. **Blocked phishing URL injection in Brevo emails**: Applied `stripLinks` (same URL/domain/`@`/`<`/`>` stripping used for customer names) to `items[].opt`, `date`, `slot`, `message`, and `notes` before storing and interpolating them into owner and customer Brevo confirmation emails.
4. **Neutralised spreadsheet formula injection**: Prefixed any string cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading single quote (`'`) in `functions/api/rewards.js` (`safeSheetCell`) before posting to `SHEET_WEBHOOK_URL`, and added matching defense-in-depth (`safeCell_`) in `google-sheet/Code.gs`.
5. **Cleaned duplicate response header**: Removed the duplicate `X-Robots-Tag` property from `PAGE_HEADERS` in `functions/api/rewards.js`.
6. **Hardened `.github/workflows/unpack.yml`**: Added pre-extract ZIP validation rejecting absolute paths, `..` path traversal, and symlinks; verified no symlinks after extraction; and stripped both `.git` and `.github` directories from extracted contents before copying into the repository.

## Remaining Cloudflare dashboard checks (owner action required)

Verify all four secrets in **Cloudflare Dashboard > Workers & Pages > `whisk-and-wonder-cakes` > Settings > Variables and secrets** (Production & Preview as applicable), and redeploy after any change:

- [ ] **`REWARDS_SECRET`** (Secret): Set to a high-entropy random value of at least 40 characters. Never commit to git.
- [ ] **`TURNSTILE_SECRET`** (Secret): Set to the live Cloudflare Turnstile secret key so every new order must pass bot verification (without it, Turnstile is skipped with a warning log).
- [ ] **`NTFY_TOKEN`** (Secret): Set whenever `NTFY_TOPIC` is configured, so bearer payment-confirmation links are authenticated and never exposed on a public topic.
- [ ] **`SHEET_WEBHOOK_TOKEN`** (Secret): Set to a strong shared secret matching the `TOKEN` script property in Google Apps Script (`google-sheet/Code.gs`) whenever `SHEET_WEBHOOK_URL` is configured.
