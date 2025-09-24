// Firebase client auth wrapper for extension.
// Assumes Firebase config is injected via build-time env variables (VITE_FIREBASE_*).
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, } from 'firebase/auth';
let app = null;
function ensureApp() {
    if (app)
        return app;
    // Try to get config from Vite env vars first, fallback to hardcoded values
    const cfg = {
        apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || 'AIzaSyAS5GZvlo9jlca4fQCmNg-5pXQzdZrNk54',
        authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || 'reply-like-a-boss.firebaseapp.com',
        projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'reply-like-a-boss',
    };
    console.log('[Boss Dial] Firebase config:', {
        hasApiKey: !!cfg.apiKey,
        hasAuthDomain: !!cfg.authDomain,
        hasProjectId: !!cfg.projectId,
        apiKeyPrefix: cfg.apiKey?.substring(0, 10),
        authDomain: cfg.authDomain,
        projectId: cfg.projectId
    });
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
export async function signInGoogle() {
    const a = auth();
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(a, provider);
    return res.user;
}
// --- Email magic link (passwordless) flow (MVP: user pastes link) ---
const EMAIL_KEY = 'bd-pending-email';
export async function startEmailLink(email) {
    const a = auth();
    // Basic allowlist check (very light; real checks server-side)
    const trimmed = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed))
        throw new Error('Invalid email');
    // ActionCodeSettings – we can use any valid HTTPS URL under our domain; user won't need it if they paste link.
    const actionCodeSettings = {
        url: 'https://reply-like-a-boss.vercel.app/email-complete',
        handleCodeInApp: true,
    };
    await sendSignInLinkToEmail(a, trimmed, actionCodeSettings);
    try {
        localStorage.setItem(EMAIL_KEY, trimmed);
    }
    catch { }
}
export async function completeEmailLink(optionalLink) {
    const a = auth();
    const link = optionalLink || (typeof window !== 'undefined' ? window.location.href : '');
    const stored = localStorage.getItem(EMAIL_KEY) || '';
    let email = stored;
    if (!email) {
        email = prompt('Enter the email you used to request the sign-in link:') || '';
    }
    if (!email)
        throw new Error('Email required');
    if (!isSignInWithEmailLink(a, link))
        throw new Error('Not a valid sign-in link');
    const credential = await signInWithEmailLink(a, email, link);
    try {
        localStorage.removeItem(EMAIL_KEY);
    }
    catch { }
    return credential.user;
}
export async function interactiveEnsureUser() {
    const a = auth();
    if (a.currentUser)
        return a.currentUser;
    // Offer choice (simple confirm UI to avoid extra UI surface for now)
    const useGoogle = confirm('Sign in to Boss Dial. OK = Google, Cancel = Email magic link.');
    if (useGoogle)
        return await signInGoogle();
    const email = prompt('Enter your email for a magic login link:');
    if (!email)
        throw new Error('Email required');
    await startEmailLink(email);
    alert('Magic link sent. Open your email, copy the full link, then paste it here to finish.');
    const pasted = prompt('Paste the full magic link URL:');
    if (!pasted)
        throw new Error('Link required to finish sign-in');
    return await completeEmailLink(pasted);
}
export async function getIdToken(forceRefresh = false) {
    const a = auth();
    if (!a.currentUser)
        return null;
    return a.currentUser.getIdToken(forceRefresh);
}
export function watchAuth(cb) {
    const a = auth();
    return onAuthStateChanged(a, cb);
}
export async function logout() { await signOut(auth()); }
