# SJK6 Canteen — Firebase Setup Guide

## What this is

This is the **Firebase version** of the canteen ordering system:
- `index.html` — parent ordering page (real-time menu from Firestore)
- `admin.html` — admin dashboard (login with Firebase Auth, view/edit orders and menu)
- `firebase-init.js` — shared Firebase SDK setup
- `firebase-config.js` — your Firebase project credentials (paste here)
- `firestore.rules` — Firestore security rules
- `../menu-data.js` — default menu (used to seed Firestore the first time)

## Setup (~15 minutes, one-time)

### Step 1: Create a Firebase project
1. Go to <https://console.firebase.google.com>
2. Click **Add project** → name it `sjk6-canteen` → create.
3. You don't need Google Analytics — skip it.

### Step 2: Register a Web app
1. In the project overview, click the **Web (`</>`)** icon.
2. Nickname: `sjk6-canteen-web` → Register app.
3. You'll see a `firebaseConfig` object — **keep this page open**, you'll copy it next.

### Step 3: Paste your config
1. Open `firebase-config.js` in this folder.
2. Replace the empty values with your `firebaseConfig` values:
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

### Step 4: Enable Firestore
1. Firebase console → **Build → Firestore Database** → Create database.
2. Choose **Production mode**, pick a region (e.g. `asia-southeast1` — Singapore, closest to Malaysia).
3. Firestore is now empty — you'll seed it from the admin page later.

### Step 5: Enable Authentication
1. Firebase console → **Build → Authentication** → Get started.
2. In **Sign-in method**, enable **Email/Password**.
3. Go to **Users** tab → **Add user**:
   - Email: e.g. `canteen@yourdomain.com` (or any email)
   - Password: a strong password
   - This is your **admin login** for `admin.html`.

### Step 6: Set the security rules
1. Firestore → **Rules** tab.
2. Replace everything with the contents of `firestore.rules` (this folder).
3. Click **Publish**.

> The included rules are a safe starting point. For tighter security,
> create a custom claim `admin: true` for your admin user and use that
> in the rules (see "Hardening" below).

### Step 7: Seed the menu
1. Open `admin.html` in a browser (from GitHub Pages or locally).
2. Log in with the admin email/password you created.
3. Go to the **Menu** tab → click **Seed default menu**.
4. The 6 default items (with photos) are written to Firestore.
5. Edit names/prices/photos as needed — changes appear on the parent page instantly.

## How the flow works

```
Parent (index.html)
  ├─ menu      → Firestore collection "menu"     (real-time)
  └─ submits   → Firestore collection "orders"   (real-time write)

Admin (admin.html)
  ├─ login     → Firebase Auth (email/password)
  ├─ orders    → real-time list, update status
  └─ menu      → edit / add / delete, saved to Firestore
```

**Real-time:** both pages use `onSnapshot`, so a new order appears on
the admin dashboard the instant a parent submits — no refresh needed.

## Hosting options

| Option | How |
|--------|-----|
| **GitHub Pages** (current) | Already deployed at `https://superlik.github.io/sjk6-canteen/firebase-app/` |
| **Firebase Hosting** | `npm i -g firebase-tools && firebase login && firebase init hosting && firebase deploy` |
| Local testing | Just open `index.html` in a browser (needs internet for Firebase SDK) |

## Hardening (optional, recommended later)

- **Custom admin claim:** run this once in the Firebase console (or a small script) to mark your admin user:
  ```js
  // in Node.js with firebase-admin, or via the Auth "custom claims" UI
  admin.auth().setCustomUserClaims(uid, { admin: true });
  ```
  Then the rules (`request.auth.token.admin == true`) only let that user manage orders/menu.
- **Anonymous auth for parents:** if you want parents to browse without login,
  enable **Anonymous** sign-in in Authentication and sign in anonymously in `index.html`.
  The included rules require *some* auth for writes, which keeps spam out.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Firebase not configured" banner | Fill `firebase-config.js` and set `FIREBASE_ENABLED = true` |
| `permission-denied` on menu read | Check rules are published and user is logged in |
| `permission-denied` on order submit | Order writes need auth — enable Anonymous sign-in, or log in as admin to test |
| Menu items don't show | Click **Seed default menu** in admin once |
| `orderBy` query error | Every menu doc must have a `name` field (seed handles this) |
