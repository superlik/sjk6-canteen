// ------------------------------------------------------------
// Shared Firebase initialisation + helpers (modular SDK via CDN)
// SJK6 Canteen — per-school-day menus and orders
// ------------------------------------------------------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, onSnapshot, addDoc, setDoc,
  updateDoc, deleteDoc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getStorage, ref as storageRef, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const app = initializeApp(window.FIREBASE_CONFIG);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

const menuCol = collection(db, "menu");
const ordersCol = collection(db, "orders");
const studentsCol = collection(db, "students");
const scheduleDoc = doc(db, "config", "schedule");

// ---- Storage (menu photos) ----
export async function uploadMenuImage(file, itemId) {
  if (!file) return null;
  const safeName = String(file.name || 'photo').replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `menu-images/${itemId}_${Date.now()}_${safeName}`;
  const sRef = storageRef(storage, path);
  await uploadBytes(sRef, file);
  return await getDownloadURL(sRef);
}
export { storage };

// ---- Menu ----
// Each item: { name, price, desc, img, available, days:['mon',..], expiresAt }
export function watchMenu(cb, errCb) {
  return onSnapshot(
    menuCol,
    (snap) => cb(
      snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
    ),
    (err) => { if (errCb) errCb(err); }
  );
}

export async function saveMenuItem(item) {
  const { id, ...rest } = item;
  if (id) {
    await setDoc(doc(db, "menu", id), rest, { merge: true });
  } else {
    await addDoc(menuCol, rest);
  }
}

export async function deleteMenuItem(id) { await deleteDoc(doc(db, "menu", id)); }

export async function seedMenu(items) {
  const batch = writeBatch(db);
  (items || []).forEach((it) => {
    const ref = doc(collection(db, "menu"));
    batch.set(ref, {
      name: it.name || "",
      price: Number(it.price) || 0,
      desc: it.desc || "",
      img: it.img || "",
      available: true,
      days: it.days || ["mon", "tue", "wed", "thu", "fri"]
    });
  });
  await batch.commit();
}

// ---- Schedule (per-day cutoffs) ----
// { cutoffTime:'09:00', daysBefore:0, orderingPaused:false, closedDates:['2026-12-25'] }
export function watchSchedule(cb, errCb) {
  return onSnapshot(
    scheduleDoc,
    (snap) => cb(snap.exists() ? snap.data() : {}),
    (err) => { if (errCb) errCb(err); }
  );
}

export async function setSchedule(cfg) {
  await setDoc(scheduleDoc, cfg, { merge: true });
}

// ---- Students ----
export function watchStudents(cb, errCb) {
  return onSnapshot(
    studentsCol,
    (snap) => cb(
      snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.class || '').localeCompare(String(b.class || '')) || String(a.name || '').localeCompare(String(b.name || '')))
    ),
    (err) => { if (errCb) errCb(err); }
  );
}

export async function saveStudent(s) {
  const { id, ...rest } = s;
  if (id) {
    await setDoc(doc(db, "students", id), rest, { merge: true });
  } else {
    await addDoc(studentsCol, rest);
  }
}

export async function importStudents(rows) {
  const batch = writeBatch(db);
  (rows || []).forEach((r) => {
    const ref = doc(collection(db, "students"));
    batch.set(ref, {
      name: r.name || "",
      class: r.class || "",
      active: true
    });
  });
  await batch.commit();
  return (rows || []).length;
}

export async function deleteStudent(id) { await deleteDoc(doc(db, "students", id)); }

// ---- Orders ----
// Each order: { id, day:'mon', serveDate:'2026-12-24', timestamp, parentName,
//               studentName, studentClass, remarks, items:[{id,name,price,qty}],
//               total, status:'pending', paymentStatus:'unpaid' }
// No orderBy() on the query on purpose: documents missing createdAt (e.g. added
// by hand in the console) would silently disappear. Sort client-side instead.
export function watchOrders(cb, errCb) {
  return onSnapshot(
    ordersCol,
    (snap) => {
      const ts = (d) => (d.createdAt && typeof d.createdAt.toMillis === 'function')
        ? d.createdAt.toMillis()
        : (Date.parse(d.timestamp || '') || 0);
      cb(
        snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => ts(b) - ts(a))
      );
    },
    (err) => { if (errCb) errCb(err); }
  );
}

export async function addOrder(order) {
  const { id, secret = crypto.randomUUID(), ...rest } = order;
  // Use a client-generated doc id so the parent page can later cancel
  // this order with the matching secret.
  const ref = doc(collection(db, "orders"));
  await setDoc(ref, {
    ...rest,
    docId: ref.id,
    ...(id ? { orderNo: id } : {}),
    secret,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateOrder(id, patch) {
  await updateDoc(doc(db, "orders", id), patch);
}

export async function updateOrderStatus(id, status) {
  await updateDoc(doc(db, "orders", id), { status });
}

export async function cancelOrder(orderId, secret) {
  await updateDoc(doc(db, "orders", orderId), {
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
    cancelNote: 'Cancelled by parent',
    secret // unchanged, ensures rules diff doesn't include it
  });
}

// ---- Auth ----
export function signIn(email, pwd) { return signInWithEmailAndPassword(auth, email, pwd); }
export function signOutUser() { return signOut(auth); }
export function onAuth(cb) { return onAuthStateChanged(auth, cb); }

export { db, auth };
