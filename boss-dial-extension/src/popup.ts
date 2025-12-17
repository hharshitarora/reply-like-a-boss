// Boss Dial Popup - Production auth (No Firebase SDK - Uses REST API directly)
// Single path: Chrome Identity OAuth -> Firebase REST API -> persist token
// This eliminates all remote code references required for Manifest V3 compliance

// Firebase configuration from environment variables
const FIREBASE_API_KEY = (import.meta as any).env?.VITE_FIREBASE_API_KEY || '';
const FIREBASE_PROJECT_ID = (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || '';

// Validate Firebase config at runtime
if (!FIREBASE_API_KEY || !FIREBASE_PROJECT_ID) {
  console.error('Missing Firebase configuration. Please set VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID in .env');
  throw new Error('Firebase configuration is incomplete. Extension cannot initialize.');
}

// User data interface
interface UserData {
  uid: string;
  email: string | null;
  displayName: string | null;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

// Current user state
let currentUser: UserData | null = null;

function $(id: string) { return document.getElementById(id); }

type DailyUsage = { dailyUsed: number; dailyLimit: number; remaining: number; date: string };

function usageKeyForUserId(userId: string) {
  return `dailyUsage_${userId}`;
}

async function getUserIdFromStorage(): Promise<string | null> {
  const result = await chrome.storage.local.get(['userId']);
  return result?.userId || null;
}

async function getDailyUsageForUser(userId: string): Promise<DailyUsage | null> {
  const key = usageKeyForUserId(userId);
  const result = await chrome.storage.local.get([key]);
  return (result && result[key]) ? (result[key] as DailyUsage) : null;
}

async function setDailyUsageForUser(userId: string, usage: DailyUsage): Promise<void> {
  const key = usageKeyForUserId(userId);
  await chrome.storage.local.set({ [key]: usage });
}

// Fetch current usage from server to ensure accuracy
// This is important because local storage is just a cache
async function syncUsageFromServer(idToken: string, userId: string): Promise<DailyUsage | null> {
  try {
    // We'll make a lightweight request to check usage status
    // The server tracks usage per-user in Firestore, so this gives us accurate data
    const apiUrl = (import.meta as any).env?.VITE_REWRITE_API_URL;
    if (!apiUrl) {
      console.log('[Boss Dial] No API URL configured, skipping server sync');
      return null;
    }

    // Make a request to a usage endpoint (we'll use the rewrite endpoint with minimal payload
    // and parse the usage from the error response or create a dedicated endpoint)
    // For now, we'll just rely on the cached data since the rewrite API updates it
    // TODO: Consider adding a dedicated /api/usage endpoint for cleaner separation
    
    console.log('[Boss Dial] Usage sync: relying on cached data from last API call');
    return null;
  } catch (error) {
    console.error('[Boss Dial] Failed to sync usage from server:', error);
    return null;
  }
}

// Clean up legacy global dailyUsage key if present.
// IMPORTANT: We do NOT migrate the data because it may belong to a different user.
// The server is the source of truth - local storage is just a cache that gets
// updated when the user makes API calls or when we sync with the server.
async function cleanupLegacyDailyUsage(): Promise<void> {
  const result = await chrome.storage.local.get(['dailyUsage']);
  if (result?.dailyUsage) {
    console.log('[Boss Dial] Removing legacy dailyUsage key (not migrating - could belong to different user)');
    await chrome.storage.local.remove(['dailyUsage']);
  }
}

function setStatus(msg: string, kind: 'info' | 'success' | 'error' = 'info') {
  const el = $('status');
  if (!el) return;
  el.style.display = 'block';
  el.textContent = msg;
  el.className = `status ${kind}`;
}

// Firebase REST API: Sign in with Google OAuth access token
async function firebaseSignInWithGoogle(accessToken: string): Promise<UserData> {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${FIREBASE_API_KEY}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestUri: `https://${FIREBASE_PROJECT_ID}.firebaseapp.com/__/auth/handler`,
      postBody: `access_token=${accessToken}&providerId=google.com`,
      returnSecureToken: true,
      returnIdpCredential: true
    })
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
    throw new Error(error.error?.message || 'Firebase sign-in failed');
  }
  
  const data = await response.json();
  
  // Calculate token expiration (default 1 hour)
  const expiresIn = parseInt(data.expiresIn || '3600', 10);
  const expiresAt = Date.now() + (expiresIn * 1000);
  
  return {
    uid: data.localId,
    email: data.email || null,
    displayName: data.displayName || data.email || null,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: expiresAt
  };
}

// Firebase REST API: Refresh ID token
async function refreshIdToken(refreshToken: string): Promise<{ idToken: string; expiresAt: number }> {
  const url = `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
  });
  
  if (!response.ok) {
    throw new Error('Token refresh failed');
  }
  
  const data = await response.json();
  const expiresIn = parseInt(data.expires_in || '3600', 10);
  
  return {
    idToken: data.id_token,
    expiresAt: Date.now() + (expiresIn * 1000)
  };
}

// Chrome Identity OAuth login
async function chromeIdentityLogin(): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, (token?: string) => {
      if (chrome.runtime.lastError) {
        return reject(new Error(chrome.runtime.lastError.message));
      }
      if (!token) return reject(new Error('No token from Chrome Identity'));
      resolve(token);
    });
  });
}

// Clear cached Chrome Identity tokens
async function clearIdentityTokens(prevToken?: string): Promise<void> {
  if (prevToken) {
    await new Promise<void>((resolve) => {
      try {
        chrome.identity.removeCachedAuthToken({ token: prevToken }, () => resolve());
      } catch {
        resolve();
      }
    });
    // Try to revoke on Google side (best-effort)
    try {
      fetch(`https://accounts.google.com/o/oauth2/revoke?token=${encodeURIComponent(prevToken)}`, { mode: 'no-cors' }).catch(() => { });
    } catch { }
  }

  await new Promise<void>((resolve) => {
    try {
      chrome.identity.clearAllCachedAuthTokens(() => resolve());
    } catch {
      resolve();
    }
  });
}

// Main sign-in flow
async function signIn(): Promise<void> {
  setStatus('Starting sign-in…');
  
  // Clear cached tokens for fresh login
  await clearIdentityTokens();
  
  // Get OAuth access token from Chrome Identity
  const accessToken = await chromeIdentityLogin();
  
  setStatus('Authenticating with Firebase…');
  
  // Exchange for Firebase credentials via REST API
  const user = await firebaseSignInWithGoogle(accessToken);
  currentUser = user;
  
  // Persist to storage
  await persistUser(user);
  
  setStatus('Signed in!', 'success');
  updateUI(user);
}

// Persist user data to chrome.storage
async function persistUser(user: UserData | null): Promise<void> {
  if (user) {
    await chrome.storage.local.set({
      isAuthenticated: true,
      userEmail: user.email,
      userId: user.uid,
      displayName: user.displayName || user.email,
      idToken: user.idToken,
      refreshToken: user.refreshToken,
      tokenTimestamp: Date.now(),
      tokenExpiresAt: user.expiresAt
    });
  } else {
    await chrome.storage.local.set({
      isAuthenticated: false,
      userEmail: null,
      userId: null,
      displayName: null,
      idToken: null,
      refreshToken: null,
      tokenTimestamp: null,
      tokenExpiresAt: null
    });
  }
}

// Load user from storage
async function loadUserFromStorage(): Promise<UserData | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get([
      'isAuthenticated', 'userEmail', 'userId', 'displayName',
      'idToken', 'refreshToken', 'tokenExpiresAt'
    ], async (result: any) => {
      if (!result.isAuthenticated || !result.idToken) {
        resolve(null);
        return;
      }
      
      // Check if token needs refresh (refresh 5 min before expiry)
      const now = Date.now();
      const expiresAt = result.tokenExpiresAt || 0;
      const needsRefresh = now > (expiresAt - 5 * 60 * 1000);
      
      let idToken = result.idToken;
      let tokenExpiresAt = expiresAt;
      
      if (needsRefresh && result.refreshToken) {
        try {
          const refreshed = await refreshIdToken(result.refreshToken);
          idToken = refreshed.idToken;
          tokenExpiresAt = refreshed.expiresAt;
          
          // Update stored token
          await chrome.storage.local.set({
            idToken: idToken,
            tokenExpiresAt: tokenExpiresAt,
            tokenTimestamp: Date.now()
          });
        } catch (error) {
          console.error('Token refresh failed:', error);
          // Token refresh failed, user needs to re-authenticate
          resolve(null);
          return;
        }
      }
      
      resolve({
        uid: result.userId,
        email: result.userEmail,
        displayName: result.displayName,
        idToken: idToken,
        refreshToken: result.refreshToken,
        expiresAt: tokenExpiresAt
      });
    });
  });
}

// Sign out
async function signOut(): Promise<void> {
  // Get current cached token
  let cachedToken: string | null = null;
  await new Promise<void>((resolve) => {
    try {
      chrome.identity.getAuthToken({ interactive: false }, (token: any) => {
        if (!chrome.runtime.lastError && token) {
          cachedToken = token as string;
        }
        resolve();
      });
    } catch {
      resolve();
    }
  });
  
  // Clear Chrome Identity tokens
  await clearIdentityTokens(cachedToken || undefined);
  
  // Clear stored data
  currentUser = null;
  await persistUser(null);
}

async function updateUsageBadge() {
  const usageNumber = $('usageNumber') as HTMLElement | null;
  const usageProgress = $('usageProgress') as HTMLElement | null;
  const usageFooter = $('usageFooter') as HTMLElement | null;
  if (!usageNumber || !usageProgress || !usageFooter) return;

  const userId = (currentUser?.uid) || await getUserIdFromStorage();
  const today = new Date().toISOString().split('T')[0];

  if (!userId) {
    // Not signed in / no userId available yet
    const usage: DailyUsage = { dailyUsed: 0, dailyLimit: 50, remaining: 50, date: today };
    usageNumber.textContent = String(usage.dailyUsed);
    usageProgress.style.width = `0%`;
    usageFooter.textContent = `✨ ${usage.remaining} rewrites remaining today`;
    usageFooter.style.color = '#059669';
    return;
  }

  // Clean up any legacy global usage key (don't migrate - could belong to different user)
  await cleanupLegacyDailyUsage();

  let usage = await getDailyUsageForUser(userId);
  if (!usage) {
    // No cached usage for this user - default to 0/50
    // The actual usage will be fetched from server on first API call
    usage = { dailyUsed: 0, dailyLimit: 50, remaining: 50, date: today };
  }

  // Check if usage data is from a previous day
  if (usage.date !== today) {
    usage = { dailyUsed: 0, dailyLimit: usage.dailyLimit || 50, remaining: usage.dailyLimit || 50, date: today };
    await setDailyUsageForUser(userId, usage);
  }

  const percentage = Math.min(100, (usage.dailyUsed / usage.dailyLimit) * 100);
  usageNumber.textContent = String(usage.dailyUsed);
  usageProgress.style.width = `${percentage}%`;

  if (usage.dailyUsed >= usage.dailyLimit) {
    usageFooter.textContent = '🚫 Daily limit reached';
    usageFooter.style.color = '#DC2626';
  } else if (usage.dailyUsed >= usage.dailyLimit * 0.8) {
    usageFooter.textContent = `⚠️ ${usage.remaining} rewrites remaining today`;
    usageFooter.style.color = '#F59E0B';
  } else {
    usageFooter.textContent = `✨ ${usage.remaining} rewrites remaining today`;
    usageFooter.style.color = '#059669';
  }
}

function updateUI(user: UserData | null) {
  const authSection = $('authSection') as HTMLElement | null;
  const userSection = $('userSection') as HTMLElement | null;
  const googleBtn = $('googleSignInBtn') as HTMLButtonElement | null;
  const magicBtn = $('magicLinkBtn') as HTMLButtonElement | null;
  const signOutBtn = $('signOutBtn') as HTMLButtonElement | null;
  const status = $('status');
  const footerText = $('footerText') as HTMLElement | null;
  const userAvatar = $('userAvatar') as HTMLElement | null;
  const userEmail = $('userEmail') as HTMLElement | null;

  if (!authSection || !userSection || !googleBtn || !magicBtn || !signOutBtn || !status || !footerText) return;

  if (user) {
    // Show user section, hide auth section
    authSection.style.display = 'none';
    userSection.style.display = 'block';

    // Update user info
    if (userAvatar && userEmail) {
      const email = user.email || 'User';
      const initial = email.charAt(0).toUpperCase();
      userAvatar.textContent = initial;
      userEmail.textContent = email;
    }

    // Update usage badge
    updateUsageBadge();

    // Set up sign out button
    signOutBtn.onclick = async () => {
      try {
        setStatus('Signing out…', 'info');
        signOutBtn.classList.add('loading');
        
        await signOut();
        
        setStatus('Signed out successfully!', 'success');
        footerText.textContent = 'Sign in to activate the extension on text fields';
        updateUI(null);
      } catch (e) {
        setStatus((e as any)?.message || 'Sign out failed', 'error');
      } finally {
        signOutBtn.classList.remove('loading');
      }
    };

    setStatus(`Signed in as ${user.email || 'User'}`, 'success');
    footerText.textContent = 'You are signed in. Close this popup.';
  } else {
    // Show auth section, hide user section
    authSection.style.display = 'block';
    userSection.style.display = 'none';

    // Set up sign in buttons
    googleBtn.onclick = async () => {
      try {
        googleBtn.classList.add('loading');
        await signIn();
      } catch (e) {
        const errorMessage = (e as any)?.message || 'Sign in failed';
        
        // Provide user-friendly error messages
        if (errorMessage.includes('user closed') || errorMessage.includes('cancelled')) {
          setStatus('Sign-in cancelled', 'info');
        } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
          setStatus('Network error. Please check your connection and try again.', 'error');
        } else if (errorMessage.includes('INVALID_IDP_RESPONSE')) {
          setStatus('Authentication failed. Please try again.', 'error');
        } else {
          setStatus(errorMessage, 'error');
        }
      } finally {
        googleBtn.classList.remove('loading');
      }
    };

    magicBtn.style.display = 'none'; // Single path only
    status.style.display = 'none';
    footerText.textContent = 'Sign in to activate the extension on text fields';
  }
}

async function main() {
  // Load user from storage on startup
  currentUser = await loadUserFromStorage();
  updateUI(currentUser);

  // Refresh usage badge periodically when signed in
  setInterval(() => {
    if (currentUser) {
      updateUsageBadge();
    }
  }, 5000);

  // Listen for storage changes (e.g., auth state changes from other tabs)
  chrome.storage.onChanged.addListener((changes: any, namespace: string) => {
    if (namespace === 'local' && (changes.isAuthenticated || changes.idToken || changes.userId)) {
      loadUserFromStorage().then((user) => {
        currentUser = user;
        updateUI(user);
      });
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
