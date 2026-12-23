/**
 * Set admin custom claim on a Firebase Auth user.
 * ----------------------------------------------
 * Usage:
 *   1. npm install firebase-admin
 *   2. Download service account key from Firebase Console → Project settings → Service accounts
 *      Save as service-account.json in this folder (gitignore it!)
 *   3. node set-admin.js <user-email>
 *
 * Or, without service account (uses Application Default Credentials if running on GC/Cloud Shell):
 *   node set-admin.js <user-email>  # requires GOOGLE_APPLICATION_CREDENTIALS or gcloud auth
 *
 * This script sets admin: true on the user's token claims.
 * The user must sign out and back in (or wait ~1h for token refresh) to get the new claim.
 */
const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, 'service-account.json');

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: node set-admin.js <user-email>');
    process.exit(1);
  }

  // Initialize Admin SDK
  if (fs.existsSync(serviceAccountPath)) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccountPath)
    });
  } else {
    // Fallback: Application Default Credentials
    admin.initializeApp();
  }

  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log(`✅ Admin claim set for ${email} (UID: ${user.uid})`);
    console.log('   User must sign out and sign in again to receive the claim.');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();