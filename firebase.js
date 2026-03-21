/* ============================================================
   KOPI JERAMI ☠️ POS SYSTEM — FIREBASE INIT
   Ganti konfigurasi di bawah dengan project Firebase kamu!
   ============================================================ */

import { initializeApp }    from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, addDoc, getDocs, updateDoc, deleteDoc, setDoc, query, orderBy }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* ════════════════════════════════════════════════════════
   ⚠️  GANTI DENGAN FIREBASE CONFIG PROJECT KAMU DI SINI!
   Cara dapat config:
   1. Buka https://console.firebase.google.com
   2. Buat / pilih project
   3. Project Settings → Your Apps → Add Web App
   4. Copy firebaseConfig dan paste di bawah ini
   ════════════════════════════════════════════════════════ */
const firebaseConfig = {
  apiKey:            "AIzaSyBRarVmpcvhF1MsxE-Sx2t6g5Lsv38E5-c",
  authDomain:        "cafe-app-b45eb.firebaseapp.com",
  projectId:         "cafe-app-b45eb",
  storageBucket:     "cafe-app-b45eb.firebasestorage.app",
  messagingSenderId: "320573964148",
  appId:             "1:320573964148:web:ca445986eec5851ecb7621"
};
/* ════════════════════════════════════════════════════════ */

try {
  const app = initializeApp(firebaseConfig);
  const db  = getFirestore(app);

  // Expose ke app.js via window globals
  window._db   = db;
  window._fb   = { collection, doc, addDoc, getDocs, updateDoc, deleteDoc, setDoc, query, orderBy };
  window._fbOk = true;

  console.log('✅ Firebase terhubung:', firebaseConfig.projectId);
} catch (e) {
  console.warn('⚠️ Firebase gagal, mode offline aktif:', e.message);
  window._fbOk = false;
}

// Beritahu app.js bahwa Firebase sudah siap (atau gagal)
window.dispatchEvent(new Event('appReady'));
