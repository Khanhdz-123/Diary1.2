import { getApp, getApps, initializeApp } from "firebase/app";
import { FacebookAuthProvider, OAuthProvider, getAuth, linkWithCredential } from "firebase/auth";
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
export const isLocalDemo = !firebaseConfigured;

const app = firebaseConfigured && typeof window !== "undefined"
  ? getApps().length
    ? getApp()
    : initializeApp(config)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

let pendingFacebookCredential = null;
let pendingFacebookEmail = "";

export function storePendingFacebookCredential(error) {
  pendingFacebookEmail = error?.customData?.email || "";
  pendingFacebookCredential = FacebookAuthProvider.credentialFromError(error);
  if (typeof sessionStorage !== "undefined" && pendingFacebookCredential) {
    const json = pendingFacebookCredential.toJSON?.();
    if (json) sessionStorage.setItem("diary2.pendingFacebookCredential", JSON.stringify(json));
    sessionStorage.setItem("diary2.pendingFacebookEmail", pendingFacebookEmail);
  }
  return pendingFacebookCredential;
}

function restorePendingFacebookCredential() {
  if (pendingFacebookCredential) return pendingFacebookCredential;
  if (typeof sessionStorage === "undefined") return null;
  pendingFacebookEmail = sessionStorage.getItem("diary2.pendingFacebookEmail") || "";
  const raw = sessionStorage.getItem("diary2.pendingFacebookCredential");
  if (!raw) return null;
  try {
    pendingFacebookCredential = OAuthProvider.credentialFromJSON(JSON.parse(raw));
  } catch {
    pendingFacebookCredential = null;
  }
  return pendingFacebookCredential;
}

export async function linkPendingFacebookCredential(user) {
  const credential = restorePendingFacebookCredential();
  const email = String(user?.email || "").toLowerCase();
  if (!credential || (pendingFacebookEmail && email && pendingFacebookEmail.toLowerCase() !== email)) {
    return { linked: false };
  }
  try {
    await linkWithCredential(user, credential);
    pendingFacebookCredential = null;
    pendingFacebookEmail = "";
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("diary2.pendingFacebookCredential");
      sessionStorage.removeItem("diary2.pendingFacebookEmail");
    }
    return { linked: true };
  } catch (error) {
    return { linked: false, error };
  }
}

export function firebaseSetupMessage() {
  return `Thiếu cấu hình Firebase: ${missingFirebaseKeys.map((key) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`).join(", ")}.`;
}
