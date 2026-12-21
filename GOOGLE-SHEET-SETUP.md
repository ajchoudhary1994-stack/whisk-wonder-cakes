# Order register in Google Sheets

Every order lands in a Google Sheet by itself. One row per order. The row is added when the customer places the order, and the same row is updated when you confirm payment and when the customer sends feedback.

What you see per row: order id, date, status (pending or paid), customer, phone, email, delivery address, time slot, cakes, party items, message on the cake, notes, delivery, discount, total, reward code used, rating, feedback, and the reward code issued.

## Setup (about 10 minutes, once)

1. Open sheets.google.com and create a blank sheet. Name it "Whisk and Wonder Orders".
2. In the sheet: Extensions > Apps Script. Delete the sample code and paste everything from `google-sheet/Code.gs`. Click Save.
3. In Apps Script, open Project Settings (gear icon) > Script properties > Add script property. Name `TOKEN`, value a long random password (30+ letters and numbers). Keep a copy, you need it in step 6.
4. In the editor pick the function `setup` and press Run. Allow access when Google asks (Advanced > Go to project). An `Orders` tab with headings appears in the sheet.
5. Deploy > New deployment > type Web app. Execute as: Me. Who has access: Anyone. Deploy, then copy the Web app URL (it ends in `/exec`). Open the URL in a browser once. You should see `"ok":true`.
6. Cloudflare > Workers & Pages > your project > Settings > Variables and secrets. Add:
   - `SHEET_WEBHOOK_URL` = the Web app URL (plain text)
   - `SHEET_WEBHOOK_TOKEN` = the same password as `TOKEN` in step 3 (type: Secret)
7. Deployments > latest > Retry deployment, so the new variables apply.

## Check that it works

1. Place a test order on the site. A new row appears with status `pending`.
2. Open the confirm link from your email or alert and press the confirm button. The same row turns `paid`.
3. Open the feedback link and send feedback. The same row gets the rating, the feedback and the reward code.

## Good to know

- The password stops strangers from writing rows. If it ever leaks, change `TOKEN` in Apps Script and `SHEET_WEBHOOK_TOKEN` in Cloudflare.
- Orders placed before you set this up are not added. They stay in the Cloudflare D1 database.
- Do not delete or rename column A (Order ID). The row lookup uses it. Sorting and filtering the sheet is fine.
- Text is stored as plain text, so a customer cannot sneak a formula into your sheet.
- If the sheet is down, the order still goes through and you still get the alert and email. That one row is missing from the sheet.
- After changing the script later: Deploy > Manage deployments > pencil icon > Version: New version > Deploy. The URL stays the same.
- This sheet holds names, phone numbers and addresses. Keep it private, do not share the link, and share it with staff only by email address. Mention in your privacy page that order details are also kept in a Google Sheet.
- Handy views: Data > Create a filter, or Insert > Pivot table on the Phone column to see repeat customers.
