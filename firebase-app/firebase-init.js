// ------------------------------------------------------------
// Shared Firebase initialisation + helpers (modular SDK via CDN)
// ------------------------------------------------------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, onSnapshot, addDoc, setDoc,
  updateDoc, deleteDoc, query, orderBy, writeBatch, serverTimestamp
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

// ---- Storage (photo uploads) ----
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
export function watchMenu(cb, errCb) {
  const q = query(menuCol, orderBy("name"));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { if (errCb) errCb(err); }
  );
}

export async function saveMenuItem(item) {
  const { id, ...rest } = item;
  if (id && !String(id).startsWith("item-")) {
    await setDoc(doc(db, "menu", id), rest, { merge: true });
  } else {
    await addDoc(menuCol, rest);
  }
}

export async function deleteMenuItem(docId) {
  await deleteDoc(doc(db, "menu", docId));
}

export async function seedMenu(items) {
  const batch = writeBatch(db);
  (items || []).forEach((it) => {
    const ref = doc(collection(db, "menu"));
    batch.set(ref, {
      name: it.name || "",
      price: Number(it.price) || 0,
      desc: it.desc || "",
      img: it.img || "",
      available: it.available !== false
    });
  });
  await batch.commit();
}

// ---- Settings (order deadline) ----
const settingsDoc = doc(db, "config", "orderDeadline");

export function watchDeadline(cb, errCb) {
  return onSnapshot(settingsDoc, (snap) => {
    const data = snap.exists() ? snap.data() : null;
    cb(data ? data.deadline : null);
  }, err => { if (errCb) errCb(err); });
}

export async function setDeadline(value) {
  await setDoc(settingsDoc, { deadline: value });
}

// ---- Orders ----
export function watchOrders(cb, errCb) {
  const q = query(ordersCol, orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { if (errCb) errCb(err); }
  );
}

export async function addOrder(order) {
  const { id, ...rest } = order;
  await addDoc(ordersCol, { ...rest, createdAt: serverTimestamp() });
}

export async function updateOrderStatus(docId, status) {
  await updateDoc(doc(db, "orders", docId), { status });
}

// ---- Auth ----
export function signIn(email, pwd) {
  return signInWithEmailAndPassword(auth, email, pwd);
}
export function signOutUser() {
  return signOut(auth);
}
export function onAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

export { db, auth };
