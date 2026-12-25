# Running the site safely: what to set up once

## Backup & Recovery Checklist

Orders and reward codes live in the Cloudflare D1 database `whisk-wonder-rewards` (binding `DB` in `wrangler.toml`) and are optionally mirrored to the Google Sheet order register. Run through this checklist monthly and after major releases:

1. **Verify Cloudflare D1 Time Travel retention**
   - Cloudflare D1 Time Travel provides point-in-time recovery for the last **7 days** (Workers Free plan) or **30 days** (Workers Paid plan).
   - Check the current bookmark and confirm Time Travel is active:
     ```bash
     npx wrangler d1 time-travel info whisk-wonder-rewards
     ```
   - To restore to a specific timestamp or bookmark during an incident:
     ```bash
     npx wrangler d1 time-travel restore whisk-wonder-rewards --timestamp="2026-12-01T00:00:00Z"
     ```
   - Test recovery on a non-production copy or capture a fresh export before restoring production.

2. **Monthly `wrangler d1 export` + encrypted off-site storage**
   - Export a full SQL snapshot of the remote database once a month:
     ```bash
     npx wrangler d1 export whisk-wonder-rewards --remote --output="whisk-wonder-backup-$(date +%F).sql"
     ```
   - **Encrypt before storing off-site** (exports contain customer names, phone numbers, emails, and addresses — personal data under India's DPDP Act 2023):
     ```bash
     gpg --symmetric --cipher-algo AES256 "whisk-wonder-backup-$(date +%F).sql"
     rm -f "whisk-wonder-backup-$(date +%F).sql"
     ```
   - Store the encrypted `.sql.gpg` file in a private, access-controlled off-site location (e.g., encrypted cloud drive or offline encrypted USB) and keep the passphrase in a separate password manager.
   - Quarterly, verify a backup is readable by decrypting it and loading it into a local SQLite database (`sqlite3 /tmp/restore-test.db < backup.sql`) and checking row counts in `kv`, then deleting `/tmp/restore-test.db`.

3. **Verify the Google Sheet order register mirror**
   - Spot-check that the latest orders in D1 (including `paid` status and feedback ratings/reward codes) match rows in the `Orders` sheet.
   - Check Cloudflare Pages real-time logs for `sheet_failed` events. If rows are missing or `sheet_failed` appears, verify `SHEET_WEBHOOK_URL` and `SHEET_WEBHOOK_TOKEN` in Cloudflare Pages settings match the deployed Apps Script web app URL and `TOKEN` script property (see `GOOGLE-SHEET-SETUP.md`).

4. **Tag git & ZIP releases for rollback**
   - After every production deploy, create an annotated git tag on `main`:
     ```bash
     git tag -a v38 -m "Production release v38"
     git push origin v38
     ```
   - If you distribute or archive release ZIPs, name them with the matching version tag (e.g. `whisk-wonder-cakes-v38.zip`) and keep the last 3 known-good releases off-site so you can roll back quickly.

---

## Monitoring and alerts

- **Uptime**: Add the home page to UptimeRobot or Better Stack (free). Alert by email/WhatsApp.
- **Deploy failures**: Cloudflare dashboard > Notifications: turn on alerts for Pages deployment failures.
- **Logs**: Pages project > Functions > Real-time logs. The function writes one JSON line per event (`order_created`, `order_paid`, `reward_issued`, `rate_limited`, `email_failed`, `ntfy_failed`, `sheet_failed`) with no names, phones or addresses.
- If you see `email_failed` or `ntfy_failed` often, check the Brevo key / ntfy token. The order itself is always saved, and the customer also sends it on WhatsApp.

## Secret rotation

- Change `REWARDS_SECRET` (Pages > Settings > Variables and secrets, then redeploy) if it leaks. Old confirm and feedback links stop working, so only do it with no orders waiting for payment confirmation.
- Rotate `BREVO_API_KEY`, `NTFY_TOKEN`, `TURNSTILE_SECRET`, and `SHEET_WEBHOOK_TOKEN` in their respective dashboards, update them in Cloudflare Pages settings, and redeploy.

## Optional settings

- `CONFIRM_TTL_DAYS` (default 30): how many days an owner confirm link works for an order that is still unpaid.
- `PAID_LINK_DAYS` (default 14): how many days an owner confirm page remains open after payment is marked received.

## Customer data

Orders keep name, phone, optional email and address. Decide how long you need them (for example 12 months), and delete older orders from D1 on request or on a schedule. India's DPDP Act 2023 expects you to keep personal data only as long as needed.

## Limits to watch

- Cloudflare Pages Functions free plan: 100,000 requests/day.
- Brevo free: 300 emails/day.
- D1 free: 5 million reads/day.

## Security checks worth doing once

Run an OWASP ZAP baseline scan against the `pages.dev` preview, and check `securityheaders.com` and `ssllabs.com` for the live domain.
