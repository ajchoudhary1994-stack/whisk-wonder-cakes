# v36: automatic order register in Google Sheets
- New optional feature. Set SHEET_WEBHOOK_URL and SHEET_WEBHOOK_TOKEN in Cloudflare and every order is written to a Google Sheet: added on order, updated on payment confirmation and on feedback. One row per order, found by order id, so no duplicates.
- A sheet problem never blocks an order (it is logged as sheet_failed). Without the variables nothing changes.
- New: google-sheet/Code.gs (the Apps Script) and GOOGLE-SHEET-SETUP.md (steps).
- functions/api/rewards.js: logToSheet() called after order created, paid and feedback.
- Tests: 42 backend checks (new sheet test) and 17 site checks pass. The Apps Script logic was checked against a mock sheet.
