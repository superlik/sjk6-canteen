/**
 * SJK6 CANTEEN — Backend (Google Apps Script)
 * ----------------------------------------------------
 * Setup:
 * 1. Create a Google Sheet with 3 tabs: "Menu", "Orders", "Settings".
 * 2. In Settings tab, put: A1 = "adminkey", B1 = "sjk6admin" (change to your own secret).
 * 3. In Menu tab, add header row: id, name, price, desc, img, available
 *    and paste your menu items below (same format as menu-data.js).
 * 4. In Apps Script editor (Extensions > Apps Script), replace Code.gs with this file.
 * 5. Deploy > New deployment > Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Copy the Web App URL (ends with /exec) and put it in config.js as CONFIG.API_URL.
 * 7. Set CONFIG.DEMO_MODE = false in config.js.
 * ----------------------------------------------------
 */

const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE'; // paste your Sheet ID here
const MENU_SHEET = 'Menu';
const ORDERS_SHEET = 'Orders';
const SETTINGS_SHEET = 'Settings';

// ----------------------------------------------------
// doGet: read endpoints (JSONP for cross-origin)
// ----------------------------------------------------
function doGet(e) {
  const action = e.parameter.action;
  const callback = e.parameter.callback;

  if (action === 'menu') {
    const data = getMenu_();
    return jsonpOrJson_(data, callback);
  }

  if (action === 'orders') {
    const key = e.parameter.key || '';
    if (key !== getAdminKey_()) {
      return jsonpOrJson_({ error: 'Forbidden' }, callback);
    }
    const data = getOrders_();
    return jsonpOrJson_(data, callback);
  }

  return jsonpOrJson_({ error: 'Unknown action' }, callback);
}

// ----------------------------------------------------
// doPost: write endpoints (form POST, no-cors)
// ----------------------------------------------------
function doPost(e) {
  const action = e.parameter.action;

  if (action === 'order') {
    const order = {
      id: e.parameter.orderId || ('ORD-' + Date.now()),
      timestamp: new Date().toISOString(),
      parentName: e.parameter.parentName || '',
      studentName: e.parameter.studentName || '',
      studentClass: e.parameter.studentClass || '',
      remarks: e.parameter.remarks || '',
      items: e.parameter.items || '[]',
      total: e.parameter.total || '0',
      status: 'pending'
    };
    appendOrder_(order);
    return ContentService.createTextOutput('OK');
  }

  if (action === 'updatemenu') {
    const key = e.parameter.key || '';
    if (key !== getAdminKey_()) {
      return ContentService.createTextOutput('FORBIDDEN');
    }
    const menuJson = e.parameter.menu || '[]';
    updateMenu_(menuJson);
    return ContentService.createTextOutput('OK');
  }

  return ContentService.createTextOutput('UNKNOWN ACTION');
}

// ----------------------------------------------------
// Data helpers
// ----------------------------------------------------
function getSheet_(name) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function getAdminKey_() {
  const sheet = getSheet_(SETTINGS_SHEET);
  const values = sheet.getDataRange().getValues();
  for (const row of values) {
    if (row[0] === 'adminkey') return String(row[1] || '').trim();
  }
  return 'sjk6admin'; // fallback default
}

function getMenu_() {
  const sheet = getSheet_(MENU_SHEET);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const header = values[0];
  const menu = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const item = {};
    for (let j = 0; j < header.length; j++) {
      const key = String(header[j]).trim();
      if (key === 'price') item.price = parseFloat(row[j]) || 0;
      else if (key === 'available') item.available = (String(row[j]).toLowerCase() === 'true' || row[j] === true);
      else item[key] = row[j];
    }
    menu.push(item);
  }
  return menu;
}

function getOrders_() {
  const sheet = getSheet_(ORDERS_SHEET);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const header = values[0];
  const orders = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const order = {};
    for (let j = 0; j < header.length; j++) {
      const key = String(header[j]).trim();
      order[key] = row[j];
    }
    // parse items JSON
    if (typeof order.items === 'string') {
      try { order.items = JSON.parse(order.items); } catch (err) { order.items = []; }
    }
    orders.push(order);
  }
  return orders;
}

function appendOrder_(order) {
  const sheet = getSheet_(ORDERS_SHEET);
  // Ensure header
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['id','timestamp','parentName','studentName','studentClass','remarks','items','total','status']);
  }
  sheet.appendRow([
    order.id,
    order.timestamp,
    order.parentName,
    order.studentName,
    order.studentClass,
    order.remarks,
    order.items, // stored as JSON string
    order.total,
    order.status
  ]);
}

function updateMenu_(menuJson) {
  let menu;
  try {
    menu = JSON.parse(menuJson);
  } catch (err) {
    return;
  }
  const sheet = getSheet_(MENU_SHEET);
  sheet.clear();
  sheet.appendRow(['id','name','price','desc','img','available']);
  menu.forEach(item => {
    sheet.appendRow([
      item.id || ('item-' + Date.now() + Math.random()),
      item.name || '',
      item.price || 0,
      item.desc || '',
      item.img || '',
      item.available ? 'true' : 'false'
    ]);
  });
}

// ----------------------------------------------------
// JSONP helper
// ----------------------------------------------------
function jsonpOrJson_(data, callback) {
  const json = JSON.stringify(data);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

// ----------------------------------------------------
// Optional: email notification on new order
// ----------------------------------------------------
// To enable, uncomment and add your email:
// function notifyAdmin_(order) {
//   MailApp.sendEmail('your@email.com', 'New canteen order: ' + order.id,
//     'Parent: ' + order.parentName + '\nStudent: ' + order.studentName +
//     '\nItems: ' + order.items + '\nTotal: $' + order.total);
// }
