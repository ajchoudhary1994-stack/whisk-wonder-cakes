/**
 * Whisk & Wonder Cakes: order register.
 * The website sends every order here. One row per order: it is added when the order is placed,
 * then the same row is updated when you confirm payment and when the customer sends feedback.
 * Setup steps are in GOOGLE-SHEET-SETUP.md.
 */
var SHEET_NAME = 'Orders';
var TZ = 'Asia/Kolkata';

// [field sent by the website, column title, kind]
var COLUMNS = [
  ['orderId', 'Order ID', 'text'],
  ['createdAt', 'Ordered on', 'date'],
  ['status', 'Status', 'text'],
  ['name', 'Customer', 'text'],
  ['phone', 'Phone', 'text'],
  ['email', 'Email', 'text'],
  ['date', 'Needed on', 'text'],
  ['slot', 'Time slot', 'text'],
  ['cakes', 'Cakes', 'text'],
  ['extras', 'Party items', 'text'],
  ['message', 'Message on cake', 'text'],
  ['address', 'Address', 'text'],
  ['notes', 'Notes', 'text'],
  ['delivery', 'Delivery (Rs)', 'number'],
  ['discount', 'Discount (Rs)', 'number'],
  ['total', 'Total (Rs)', 'number'],
  ['payment', 'Payment', 'text'],
  ['usedRewardCode', 'Reward code used', 'text'],
  ['paidAt', 'Paid on', 'date'],
  ['rating', 'Rating', 'number'],
  ['feedback', 'Feedback', 'text'],
  ['occasion', 'Occasion', 'text'],
  ['recipient', 'Cake was for', 'text'],
  ['relation', 'Relation', 'text'],
  ['rewardCode', 'Reward code issued', 'text']
];

// Neutralise spreadsheet formula injection (=, +, -, @, tab, CR) by prefixing a leading single quote.
function safeCell_(v) {
  var s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) { return "'" + s; }
  return s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) { sheet = ss.insertSheet(SHEET_NAME); }
  if (sheet.getLastRow() === 0) {
    var titles = COLUMNS.map(function (c) { return c[1]; });
    sheet.getRange(1, 1, 1, titles.length).setValues([titles]).setFontWeight('bold').setBackground('#f7d6df');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(9, 260);   // Cakes
    sheet.setColumnWidth(12, 260);  // Address
    sheet.setColumnWidth(21, 260);  // Feedback
    var statusCol = sheet.getRange('C2:C');
    sheet.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('paid').setBackground('#d9f2e0').setRanges([statusCol]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('pending').setBackground('#fff2cc').setRanges([statusCol]).build()
    ]);
  }
  return sheet;
}

// Run this once from the editor (Run > setup). It creates the Orders sheet and asks you to allow access.
function setup() { getSheet_(); }

// Opening the web app link in a browser shows this, so you can check that the deployment is live.
function doGet() { return reply_({ ok: true, service: 'Whisk & Wonder order register' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var data = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || data.token !== token) { return reply_({ ok: false, error: 'token' }); }
    var o = data.order || {};
    if (!/^ORD-[A-Z2-9]{6}$/.test(String(o.orderId))) { return reply_({ ok: false, error: 'order id' }); }

    var sheet = getSheet_();
    var last = sheet.getLastRow();
    var rowNum = 0;
    if (last >= 2) {
      var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (ids[i][0] === o.orderId) { rowNum = i + 2; break; }
      }
    }
    var isNew = !rowNum;
    if (isNew) { rowNum = Math.max(last, 1) + 1; }
    var existing = isNew ? [] : sheet.getRange(rowNum, 1, 1, COLUMNS.length).getValues()[0];

    var values = COLUMNS.map(function (c, idx) {
      var v = o[c[0]];
      if (v === undefined || v === null || v === '') { return existing[idx] === undefined ? '' : existing[idx]; }
      if (c[2] === 'date') { return Utilities.formatDate(new Date(v), TZ, 'dd MMM yyyy, HH:mm'); }
      if (c[2] === 'number') { return Number(v); }
      return safeCell_(v);
    });
    // Text columns are stored as plain text, so a name or note that starts with = is never run as a formula.
    var formats = COLUMNS.map(function (c) { return c[2] === 'number' ? '0' : '@'; });
    var range = sheet.getRange(rowNum, 1, 1, COLUMNS.length);
    range.setNumberFormats([formats]);
    range.setValues([values]);
    return reply_({ ok: true, row: rowNum, created: isNew });
  } finally {
    lock.releaseLock();
  }
}
