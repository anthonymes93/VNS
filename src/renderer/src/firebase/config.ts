// ⚠️  ADD YOUR FIREBASE CREDENTIALS
// 1. Copy .env.example → .env
// 2. Paste values from Firebase Console →
//    Project Settings → Your apps → Web app → SDK setup and configuration
// 3. Enable Google sign-in: Firebase Console → Authentication → Sign-in method → Google → Enable
// 4. Firestore security rules (Firebase Console → Firestore → Rules):
//
//    rules_version = '2';
//    service cloud.firestore {
//      match /databases/{database}/documents {
//        match /users/{userId}/steps/{stepId} {
//          allow read, write: if request.auth != null && request.auth.uid == userId;
//        }
//      }
//    }

import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'
import {
  initializeAuth,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  type Auth,
} from 'firebase/auth'

export const configured =
  !!import.meta.env.VITE_FIREBASE_API_KEY &&
  !!import.meta.env.VITE_FIREBASE_PROJECT_ID

// Definite assignment: these are only accessed after checking `configured`
let db!: Firestore
let auth!: Auth

if (configured) {
  const app: FirebaseApp = initializeApp({
    apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  })

  db = getFirestore(app)

  // initializeAuth instead of getAuth: getAuth() uses indexedDBLocalPersistence,
  // which relies on Chromium's quota management database. Concurrent BrowserWindows
  // sharing the same userData path corrupt that DB in Electron. browserLocalPersistence
  // (localStorage) has no quota DB dependency.
  // browserPopupRedirectResolver is required for signInWithPopup (browser/PWA path).
  auth = initializeAuth(app, {
    persistence:           browserLocalPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  })

  console.log('[VNS config] Firebase Auth initialized')
  console.log('[VNS config]   persistence           : browserLocalPersistence (localStorage)')
  console.log('[VNS config]   popupRedirectResolver : browserPopupRedirectResolver')
}

export { db, auth }
