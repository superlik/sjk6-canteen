# SJK6 Canteen — Backend Setup (Google Apps Script + Google Sheets)

This backend stores **orders** and the **weekly menu** in a Google Sheet.
The static frontend (this repo's `index.html` and `admin.html`) talks to it.

## One-time setup (~10 minutes)

### 1. Create the Google Sheet
1. Go to <https://sheets.new> and create a new spreadsheet, e.g. "SJK6 Canteen DB".
2. Create **3 tabs** (bottom of the screen):
   - `Menu`
   - `Orders`
   - `Settings`
3. Copy the **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/`**`SPREADSHEET_ID`**`/edit` ← copy the bold part.

### 2. Add the Settings tab content
In the `Settings` tab:
| A | B |
|---|---|
| adminkey | sjk6admin |

(Change `sjk6admin` to your own secret key.)

### 3. Seed the Menu tab
In the `Menu` tab, add a header row and your items (copy from `menu-data.js`):

| id | name | price | desc | img | available |
|----|------|-------|------|-----|-----------|
| chicken-rice | Chicken Rice | 4.50 | Hainanese style, with soup & chilli sauce | (image URL) | true |
| beef-noodles | Beef Noodles | 5.00 | Braised beef, egg, veggies, spring onion | (image URL) | true |

### 4. Deploy the Apps Script
1. In the Sheet: **Extensions → Apps Script**.
2. Delete the default code and paste the contents of `Code.gs` (from this folder).
3. Replace `SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE'` with your Sheet ID.
4. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Description: "SJK6 Canteen API"
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, authorize the permissions, and copy the **Web App URL**
   (looks like `https://script.google.com/macros/s/XXXX.../exec`).

### 5. Connect the frontend
1. Edit `config.js` in this repo:
   ```js
   const CONFIG = {
     API_URL: "https://script.google.com/macros/s/XXXX.../exec",
     ADMIN_KEY: "your-secret-key",
     DEMO_MODE: false
   };
   ```
2. Commit and push — the live site on GitHub Pages now uses the real backend.

## How the flow works

```
Parent (index.html)
  ├─ views menu  → GET  API?action=menu        (JSONP)
  └─ submits     → POST API?action=order      (hidden form)

Admin (admin.html)
  ├─ views orders → GET  API?action=orders&key=…
  └─ edits menu   → POST API?action=updatemenu&key=…
```

- **Orders** are appended to the `Orders` tab in real time.
- **Menu edits** in `admin.html` overwrite the `Menu` tab — so the parent page
  always shows the latest weekly menu.
- **Admin key** protects the orders and menu-update endpoints.
- Optional: uncomment `notifyAdmin_()` in `Code.gs` to get an email on each order.

## Demo vs Live mode

| Mode | `CONFIG.API_URL` | Data location |
|------|------------------|---------------|
| Demo (current) | empty | Browser localStorage |
| Live | Apps Script URL | Google Sheet |

Test the demo first at `https://superlik.github.io/sjk6-canteen/` —
place a fake order on the parent page, then open **Admin** (key: `admin`)
to see it in the orders table and try the menu editor.
