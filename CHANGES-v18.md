# v18 fix: payment confirm button
- The owner confirm form was refused with 403 when the browser sent Origin "null" (common from mail apps).
  A POST with Origin "null" is now allowed only when Sec-Fetch-Site is "same-origin". Cross-site requests are still refused.
- No other changes from v17.
