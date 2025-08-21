// Firebase client auth wrapper for extension.
// Assumes Firebase config is injected via build-time env variables (VITE_FIREBASE_*).

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';

let app: FirebaseApp | null = null;

function ensureApp(): FirebaseApp {
  if (app) return app;
  const cfg = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  };
  if (!cfg.apiKey || !cfg.authDomain || !cfg.projectId) {
    throw new Error('Missing Firebase config env vars');
  }
  app = getApps()[0] || initializeApp(cfg);
  return app;
}

export function auth() {
  ensureApp();
  return getAuth();
}

export async function signInGoogle(): Promise<User> {
  const a = auth();
  const provider = new GoogleAuthProvider();
  const res = await signInWithPopup(a, provider);
  return res.user;
}

export async function getIdToken(forceRefresh = false): Promise<string | null> {
  const a = auth();
  if (!a.currentUser) return null;
  return a.currentUser.getIdToken(forceRefresh);
}

export function watchAuth(cb: (user: User | null) => void) {
  const a = auth();
  return onAuthStateChanged(a, cb);
}

export async function logout() { await signOut(auth()); }
