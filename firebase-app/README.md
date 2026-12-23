# SJK6 Canteen — Firebase Setup Guide

## What this is

This is the **Firebase version** of the canteen ordering system:
- `index.html` — parent ordering page (real-time menu from Firestore)
- `admin.html` — admin dashboard (login with Firebase Auth, view/edit orders and menu)
- `firebase-init.js` — shared Firebase SDK setup
- `firebase-config.js` — your Firebase project credentials (paste here)
- `firestore.rules` — Firestore security rules
- `storage.rules` — Cloud Storage security rules (for photo uploads)
- `menu-data.js` — default menu data (used to seed Firestore)

## Setup (~15 minutes, one-time)

### Step 1: Create a Firebase project
1. Go to <https://console.firebase.google.com>
2. Click **Add project** → name it `sjk6-canteen` → create.
3. You don't need Google Analytics — skip it.

### Step 2: Register a Web app
1. In the project overview, click the **Web (`</>`)** icon.
2. Nickname: `sjk6-canteen-web` → Register app.
3. You'll see a `firebaseConfig` object — **keep this page open**, you'll copy it next.

### Step 3: Enable Firestore
1. Firebase console → **Build → Firestore Database** → Create database.
2. Choose **Production mode**, pick a region (e.g. `asia-southeast1` — Singapore).
3. Firestore is now empty — you'll seed it from the admin page later.

### Step 4: Enable Authentication
1. Firebase console → **Build → Authentication** → Get started.
2. In **Sign-in method**, enable **Email/Password**.
3. Go to **Users** tab → **Add user**:
   - Email: e.g. `canteen@yourdomain.com` (or any email)
   - Password: a strong password
   - This is your admin login for `admin.html`

### Step 4b: Enable admin access (one-time)
After creating your admin user, grant the account admin privileges.

**Easiest (admins collection):** open the admin dashboard (`admin.html`), log in with your admin account, and it will show a **"Not Authorized"** screen with your UID. Copy it, then in Firebase Console → Firestore → create collection `admins` → add a document whose **ID** is your UID (e.g. `abc123xyz`) with any field.

**Alternative (custom claims):** run `tools/set-admin.js <user-email>` from the `tools/` folder (requires `npm install` and a service-account key). This sets the `admin` custom claim; the dashboard also accepts that.

### Step 5: Publish Firestore rules
1. Firestore → **Rules** tab.
2. Replace everything with the contents of `firebase-app/firestore.rules` (from this folder).
3. Click **Publish**.

### Step 6: Publish Storage rules (for photo uploads)
1. Firebase console → **Storage** → **Rules** tab.
2. Replace everything with the contents of `firebase-app/storage.rules` (from this folder).
3. Click **Publish**.

### Step 7: Paste your config
1. Open `firebase-config.js` in this folder.
2. Replace the empty values with your `firebaseConfig`:
   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "sjk6-canteen.firebaseapp.com",
     projectId: "sjk6-canteen",
     storageBucket: "sjk6-canteen.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123:web:abc"
   };
   window.FIREBASE_ENABLED = true;
   ```

### Step 8: Seed the default menu
1. Open `admin.html` in a browser (from GitHub Pages or locally).
2. Log in with the admin email/password you created.
3. Go to the **Menu** tab → click **Seed default menu**.
4. The 6 default items (with photos) are written to Firestore.
5. Edit photos via the **Upload photo** button, or toggle availability each week.

### Step 9: Set the order deadline (blocks late orders)
1. Open `admin.html`, log in, go to the **Settings** tab.
2. Set an **Order Deadline** (date + time), e.g. this Wednesday 3:00pm.
3. Click **Save**. Use the quick presets ("This Wed 3:00pm", "Tomorrow 12:00pm") or **Clear** to allow ordering at any time.
4. The parent order page reads this in real time and blocks submissions after the deadline, showing "⏰ Ordering is closed."

**How it works:** the deadline is stored in the Firestore `config` document `orderDeadline` (field `deadline`, ISO string). `admin.html` reads/writes it via `watchDeadline()` / `setDeadline()`; `index.html` blocks `submitOrder()` once `now >= deadline`.

---

## UI Quick Wins (included)

Both pages include these quality-of-life improvements:

- **Toast notifications** — all `alert()`/`confirm()` success/error messages replaced with slide-in toasts (auto-dismiss after 5s, dismissible with × or `Escape`)
- **Loading skeletons** — shimmer placeholders while the menu loads on the parent page
- **Input validation** — menu item names/descriptions/prices validated live (red border = invalid); order form uses native `checkValidity()` + `reportValidity()`
- **Disabled states** — submit buttons disable while saving and show progress text ("Submitting…", "Seeding…"); parent submit button disabled until cart has items (or if ordering is closed)
- **Mobile-first** — sticky nav, responsive grid (2-col on phones, 3-col on tablets), horizontal-scroll tables, touch-friendly 32px qty buttons
- **Keyboard navigation** — `Enter` moves email→password→login on admin, `Enter` in add-item fields triggers Add, `Ctrl/Cmd+Enter` submits forms, `Escape` dismisses toasts
- **Accessibility** — ARIA roles/labels on tabs, tables, quantity controls; `aria-live` for dynamic content
- **Order status select fix** — status dropdown now correctly pre-selects the current status (was broken by setting `value` attribute on `<select>`)
- **Auto-save on blur** — menu field edits (name/price/desc/image URL) save to Firestore when you click/tab away
- **Delete confirmation** — deleting a menu item asks first, and actually deletes from Firestore now

---

## How the flow works

```
Parent (index.html)
  ├─ menu      → Firestore collection "menu"     (real-time, shows only available dishes)
  └─ submits   → Firestore collection "orders"   (real-time write)

Admin (admin.html)
  ├─ login     → Firebase Auth (email/password)
  ├─ orders    → real-time list, update status
  └─ menu      → edit / add / delete, upload photos, save to Firestore
```

**Real-time:** both pages use `onSnapshot`, so a new order appears on
the admin dashboard the instant a parent submits — no refresh needed.

---

## Photo Upload Feature (new)

You can now upload your own food photos directly from the admin dashboard:

1. Open admin → Menu tab
2. Click the **📷 Upload photo** button next to any dish
3. Select an image file from your computer
4. The photo uploads to Firebase Storage → a download URL is generated
5. The dish's image is updated instantly — visible to parents on the parent page
6. The URL is also saved to Firestore permanently

**Supported images:** JPG, PNG, WebP (any image file)

### How it works under the hood
- Uses Firebase Cloud Storage with **public read** rules (anyone can view the photos)
- Only **authenticated admins** can upload
- Photo URLs are stored in the `menu` collection's `img` field
- If you ever want to remove a photo, just clear the `img` field or delete the dish

---

## Hosting options

| Option | How |
|--------|-----|
| **GitHub Pages** (current) | Already deployed at `https://superlik.github.io/sjk6-canteen/firebase-app/` |
| **Firebase Hosting** | `npm i -g firebase-tools && firebase login && firebase init hosting && firebase deploy` |
| Local testing | Just open `index.html` in a browser (needs internet for Firebase SDK) |

---

## Hardening (optional, recommended later)

- **Custom admin claim:** run this once in the Firebase console to mark your admin user:
  ```js
  // in Node.js with firebase-admin, or via the Auth "custom claims" UI
  admin.auth().setCustomUserClaims(uid, { admin: true });
  ```
  Then the rules (`request.auth.token.admin == true`) only let that user manage orders/menu.
- **Anonymous auth for parents:** enable **Anonymous** in Authentication and sign in anonymously in `index.html`.
  The included rules require *some* auth for writes, which keeps spam out.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Firebase not configured" banner | Fill `firebase-config.js` and set `FIREBASE_ENABLED = true` |
| `permission-denied` on menu read | Check rules are published and user is logged in |
| `permission-denied` on order submit | Order writes need auth — enable Anonymous sign-in, or log in as admin |
| Menu items don't show | Click **Seed default menu** in admin once |
| Photo upload fails | Check Storage rules are published and you're logged in as admin |
| Upload button doesn't appear | Make sure you're logged into the admin dashboard first |

## Optional: migrate from Sheets

If your friend currently uses the Google Sheets version (backend/Code.gs) and wants to move to Firebase:
1. Follow steps 1–8 above
2. Export data from Sheets (download .csv)
3. Use the Firestore structure to map your existing fields
4. The `seedMenu()` function accepts any array matching `menu-data.js` format
