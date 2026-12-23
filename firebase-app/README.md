# SJK6 Canteen — Firebase Version

A per-day canteen ordering system for SJK6:

- `index.html` — parent ordering page (menus and orders per school day, Mon–Fri)
- `admin.html` — admin dashboard (login with Firebase Auth, orders, kitchen, menu by day, students, schedule settings)
- `firebase-init.js` — shared Firebase SDK setup + data helpers
- `firebase-config.js` — your Firebase project credentials + admin email allowlist
- `schedule-util.js` — shared school-day / cutoff / holiday helpers
- `firestore.rules` — Firestore security rules
- `storage.rules` — Cloud Storage security rules (menu photos)
- `manifest.json` / `sw.js` — PWA for offline use
- `.nojekyll` — keeps GitHub Pages from running Jekyll
- `menu-data.js` (in the parent folder) — default menu used by **Seed default menu**

## How the per-day model works

- Canteen runs on **school days, Monday to Friday**. Each menu dish can be ticked for any
  combination of Mon–Fri (no days ticked = served every school day).
- Parents see the next open school day by default and can pick any day in the current/next
  school week from the day strip.
- Every order is tied to a single serving day (`serveDate`, e.g. `2026-12-24`) and a weekday
  key (`day`, e.g. `thu`). Food is served **the same day** — there is no weekly/Friday collection.
- Each day has its own automatic **order cutoff** (e.g. "1 day before, 09:00"). After the
  cutoff passes, that day becomes **closed** on the parent page and the submit button is
  disabled. The admin can also pause all ordering and add holidays / no-canteen dates.
- **Server-side cutoff enforcement:** Firestore rules recompute the deadline from
  `schedule.cutoffMinutes` + `daysBefore` and reject any order placed after it, so a wrong
  device clock cannot bypass the cutoff.
- Dishes can be marked unavailable or given an expiry date; unavailable/expired dishes are
  hidden from parents and never counted in their cart.
- **Parents can cancel an order** before its cutoff from the order history (click Cancel).
  Admin can revert/cancel any order anytime.
- The admin **Kitchen** tab totals dishes for confirmed/collected orders, per day, with a
  per-class packing list and a print-friendly sheet.

---

## Setup (~15 minutes, one-time)

### Step 1: Create a Firebase project
1. Go to <https://console.firebase.google.com>
2. Click **Add project** → name it `sjk6-canteen` → create.
3. You don't need Google Analytics — skip it.

### Step 2: Register a Web app
1. In the project overview, click the **Web (`</>`)** icon.
2. Nickname: `sjk6-canteen-web` → Register app.
3. Copy the `firebaseConfig` object shown.

### Step 3: Enable Firestore
1. **Build → Firestore Database → Create database**.
2. Choose **Production mode**, pick a region (e.g. `asia-southeast1` — Singapore).
3. Firestore starts empty — you'll seed the menu from the admin page later.

### Step 4: Enable Authentication
1. **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Email/Password**.
3. **Users → Add user** — this email/password is the admin login for `admin.html`.

### Step 4b: Enable Cloud Storage
1. **Build → Storage → Get started**.
2. Needed for photo uploads.

### Step 4c: Grant admin access (one-time)
Any of these works (rules accept all three):

- **Email allowlist (easiest):** put your admin email(s) in `ADMIN_EMAILS` in
  `firebase-config.js`:
  ```js
  window.ADMIN_EMAILS = ['you@example.com'];
  ```
  Keep the same emails in the `for8verlik@gmail.com` slots in `firestore.rules` and
  `storage.rules` and publish them.
- **admins collection:** open `admin.html`, log in; if not yet authorized the page shows
  your UID. In Firestore create collection `admins` → document with **ID = your UID**
  (any field), then click **Re-check access** or reload.
- **Custom claim:** `cd tools && npm install && node set-admin.js you@example.com`
  with a service-account key, which sets `admin: true` on the account.

### Step 5: Publish Firestore rules
Firestore → **Rules** → paste the contents of `firestore.rules` → **Publish**.

### Step 6: Publish Storage rules
Storage → **Rules** → paste the contents of `storage.rules` → **Publish**.

### Step 7: Paste your config
Fill `firebase-config.js` with your `firebaseConfig` values, set
`window.FIREBASE_ENABLED = true`, and set `window.ADMIN_EMAILS`.

### Step 8: Seed the menu and set the schedule
1. Open `admin.html` and log in.
2. **Menu** tab → **Seed default menu**. Tick which days each dish is served; untick a day
   to pull it from that day only. Use the bulk bar to set availability/expiry on several
   dishes at once. Upload photos with 📷 (large images are auto-downscaled).
3. **Settings** tab:
   - **Close at** — cutoff time of day.
   - **Days before the serving day** — 0 (same day), 1, or 2 days before.
   - **Pause all ordering** — disables all parent orders immediately.
   - **Holidays / no-canteen days** — add dates, click a date chip to remove it.
   - **Canteen WhatsApp** — phone number (digits only) used for parent confirmation links.
   - Save. The status box shows the next open school day and when its cutoff closes.

The parent page reads the `config/schedule` document in real time, so changes apply
immediately. It also re-checks the clock every 30 seconds, so a day flips to "closed"
as soon as its cutoff passes.

---

## Admin dashboard tabs

| Tab | What it does |
|-----|--------------|
| **Orders** | Real-time orders, filter by serving day / status / payment, search by order no./name/class, edit status + payment (audit fields record who/when), CSV export, stats. |
| **Kitchen** | Per-day totals to cook (confirmed/collected orders), # orders per dish, packing list grouped by class, print sheet. |
| **Menu** | Dishes with day checkboxes, price/desc/image editing (auto-save on blur), photo upload, delete, bulk expiry/availability, seed default menu, add dish. |
| **Students** | Optional roster powering name autocomplete on the parent page. Stores only `name` + `class` — no emails (roster is public-read on Firestore). CSV import (`name,class`) and template. |
| **Settings** | Cutoff time, days-before, pause ordering, holidays, canteen WhatsApp number. |

Parent page extras: cart per serving day (persisted in `localStorage`), order history
with cancel button (while the day is still open), WhatsApp confirmation link per order,
toasts, skeleton loader, mobile layout, ARIA labels, keyboard navigation (Enter moves
between email/password fields), and PWA install support (works offline on the cached shell).

---

## Data model (Firestore)

| Collection | Doc | Fields |
|------------|-----|--------|
| `menu` | auto | `name, price, desc, img, available, days:['mon'..'fri'], expiresAt?` |
| `orders` | auto | `orderNo, day, serveDate, timestamp, parentName, studentName, studentClass, remarks, items:[{id,name,price,qty}], total, status, paymentStatus, createdAt, secret, serveMidnight, deadlineMs, paidAt?, cancelledAt?, statusBy?, paymentBy?` |
| `config` | `schedule` | `cutoffTime:'HH:MM', daysBefore:0|1|2, cutoffMinutes, canteenWhatsApp, orderingPaused:boolean, closedDates:['YYYY-MM-DD']` |
| `students` | auto | `name, class, active` |
| `admins` | `<uid>` | any field (presence grants admin) |

`status`: `pending` → `confirmed` → `collected` (or `cancelled`).
`paymentStatus`: `unpaid` / `paid` / `waived`.

Security summary (`firestore.rules`):
- `menu`, `config`: public read; writes admin-only.
- `orders`: public create with payload validation + server-side deadline check; read/update/delete admin-only + parent cancel-by-secret while day is open.
- `students`: public read only for docs with keys `name,class,active` (no emails exposed publicly); writes admin-only.
- `admins`: user can read only their own doc; writes console/Admin SDK only.
- Storage `menu-images/`: public read; admin-only image writes ≤ 5 MB.

---

## Photo upload

Admin → **Menu** → 📷 next to a dish → pick an image. Images over 300 KB are
downscaled to max 1200 px JPEG before upload; the download URL is saved to the dish's
`img` field and appears on the parent page immediately.

---

## Hosting

| Option | How |
|--------|-----|
| **GitHub Pages** (current) | Deployed from `main`; rebuilds in ~30–60 s after a push (hard-refresh to bust cached JS) |
| **Firebase Hosting** | `npm i -g firebase-tools && firebase login && firebase init hosting && firebase deploy` |
| Local testing | Open `index.html` directly (needs internet for the Firebase SDK). Without config the parent page falls back to demo mode using `localStorage`. |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Firebase not configured" | Fill `firebase-config.js` and set `FIREBASE_ENABLED = true` |
| Not Authorized on admin | Check `ADMIN_EMAILS`, `admins/{uid}`, or the `admin` custom claim; ensure rules are published |
| `permission-denied` reading orders/menu writes | Publish `firestore.rules`; make sure you're signed in as admin |
| Photo upload fails | Publish `storage.rules`; file must be an image ≤ 5 MB after downscaling |
| Menu empty on parent page | Admin → Menu → Seed default menu (or Add dish); check dish is available and served on that day |
| Order button disabled | Day is closed (cutoff passed / paused / holiday) or cart is empty |
| New order missing in admin | Check the serving-day filter and other filters/search; refresh after rules changes |
| Parent cancel disabled | Day is already closed (past cutoff) — admin can still cancel/edit |
| Old orders show no serving date | Legacy orders predate the per-day model; they still appear under **All days** |

## Optional: migrate from Sheets

If your friend currently uses the Google Sheets version (`backend/Code.gs` in the parent
folder): export the sheet as CSV, then add dishes/students through the admin tabs or import
students via the CSV import. `seedMenu()` accepts any array matching the `menu-data.js`
format.