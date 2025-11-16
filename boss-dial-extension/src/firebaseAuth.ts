// Boss Dial - Firebase Authentication Module
// Proper Firebase Auth integration for the extension

import { initializeApp, FirebaseApp } from 'firebase/app';
import { 
    getAuth, 
    signInWithPopup, 
    GoogleAuthProvider, 
    signOut as firebaseSignOut,
    onAuthStateChanged,
    User,
    Auth
} from 'firebase/auth';

// Firebase configuration from environment variables
const firebaseConfig = {
    apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY,
    authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

// Initialize Firebase (call once at startup)
export function initializeFirebase(): Auth {
    if (auth) return auth;
    
    if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
        throw new Error('Missing Firebase configuration. Check your environment variables.');
    }
    
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    
    // Listen for auth state changes
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            // User is signed in
            const idToken = await user.getIdToken();
            
            // Store auth data in chrome.storage for content scripts
            chrome.storage.local.set({
                isAuthenticated: true,
                userEmail: user.email,
                userId: user.uid,
                displayName: user.displayName || user.email,
                idToken: idToken,
                tokenTimestamp: Date.now()
            });
            
            console.log('[Firebase Auth] User signed in:', user.email);
        } else {
            // User is signed out
            chrome.storage.local.set({
                isAuthenticated: false,
                userEmail: null,
                userId: null,
                displayName: null,
                idToken: null,
                tokenTimestamp: null
            });
            
            console.log('[Firebase Auth] User signed out');
        }
    });
    
    return auth;
}

// Get current auth instance
export function getAuthInstance(): Auth {
    if (!auth) {
        throw new Error('Firebase not initialized. Call initializeFirebase() first.');
    }
    return auth;
}

// Sign in with Google popup
export async function signInWithGoogle(): Promise<User> {
    const authInstance = getAuthInstance();
    const provider = new GoogleAuthProvider();
    
    // Add scopes if needed
    provider.addScope('email');
    provider.addScope('profile');
    
    try {
        const result = await signInWithPopup(authInstance, provider);
        const user = result.user;
        
        // Get fresh ID token
        const idToken = await user.getIdToken();
        
        console.log('[Firebase Auth] Sign-in successful:', user.email);
        
        return user;
    } catch (error: any) {
        console.error('[Firebase Auth] Sign-in error:', error);
        
        // Handle specific error cases
        if (error.code === 'auth/popup-closed-by-user') {
            throw new Error('Sign-in cancelled by user');
        } else if (error.code === 'auth/popup-blocked') {
            throw new Error('Popup blocked. Please allow popups for this extension.');
        } else if (error.code === 'auth/network-request-failed') {
            throw new Error('Network error. Please check your connection.');
        } else {
            throw new Error(error.message || 'Sign-in failed');
        }
    }
}

// Sign out
export async function signOut(): Promise<void> {
    const authInstance = getAuthInstance();
    await firebaseSignOut(authInstance);
    console.log('[Firebase Auth] User signed out');
}

// Get current user
export function getCurrentUser(): User | null {
    const authInstance = getAuthInstance();
    return authInstance.currentUser;
}

// Get fresh ID token for API calls
export async function getIdToken(forceRefresh: boolean = false): Promise<string | null> {
    const user = getCurrentUser();
    if (!user) return null;
    
    try {
        const token = await user.getIdToken(forceRefresh);
        return token;
    } catch (error) {
        console.error('[Firebase Auth] Failed to get ID token:', error);
        return null;
    }
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
    return getCurrentUser() !== null;
}

