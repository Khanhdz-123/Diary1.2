import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim(),
};

const REQUIRED_KEYS = ["apiKey", "authDomain", "projectId", "appId"];
export const hasFirebaseConfig = Object.values(config).some(Boolean);
export const missingFirebaseKeys = REQUIRED_KEYS.filter((key) => !config[key]);
export const firebaseConfigured = missingFirebaseKeys.length === 0;
export const isLocalDemo = !hasFirebaseConfig;

const app = firebaseConfigured && typeof window !== "undefined"
  ? getApps().length
    ? getApp()
    : initializeApp(config)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export function firebaseSetupMessage() {
  return `Thiếu cấu hình Firebase: ${missingFirebaseKeys.map((key) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`).join(", ")}.`;
}
