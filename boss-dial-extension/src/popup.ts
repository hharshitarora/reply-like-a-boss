// Boss Dial Popup - Production auth
// Single path: Chrome Identity OAuth -> Firebase signInWithCredential -> persist token

import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, onIdTokenChanged, signOut, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';

declare const chrome: any;

const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY,
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID
};

// Validate Firebase config at runtime
if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
  console.error('Missing Firebase configuration. Please set VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, and VITE_FIREBASE_PROJECT_ID in .env');
  throw new Error('Firebase configuration is incomplete. Extension cannot initialize.');
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

function $(id: string) { return document.getElementById(id); }

function setStatus(msg: string, kind: 'info' | 'success' | 'error' = 'info') {
  const el = $('status');
  if (!el) return;
  el.style.display = 'block';
  el.textContent = msg;
  el.className = `status ${kind}`;
}

async function chromeIdentityLogin(): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    // Ensure oauth2 client_id is present in manifest.json
    chrome.identity.getAuthToken({ interactive: true }, (token: string) => {
      if (chrome.runtime.lastError) {
        return reject(new Error(chrome.runtime.lastError.message));
      }
      if (!token) return reject(new Error('No token from Chrome Identity'));
      resolve(token);
    });
  });
}

// Best-effort clearing of any cached Chrome Identity tokens, to force re-auth UI
async function clearIdentityTokens(prevToken?: string): Promise<void> {
  // Remove the specific token from cache if provided
  if (prevToken) {
    await new Promise<void>((resolve) => {
      try {
        chrome.identity.removeCachedAuthToken({ token: prevToken }, () => resolve());
      } catch {
        resolve();
      }
    });
    // Try to revoke on Google side (best-effort; no-cors)
    try {
      fetch(`https://accounts.google.com/o/oauth2/revoke?token=${encodeURIComponent(prevToken)}`, { mode: 'no-cors' }).catch(() => { });
    } catch { }
  }

  // Clear any other cached tokens the browser may hold
  await new Promise<void>((resolve) => {
    try {
      chrome.identity.clearAllCachedAuthTokens(() => resolve());
    } catch {
      resolve();
    }
  });
}

async function signIn(): Promise<void> {
  setStatus('Starting sign-in…');
  // Proactively clear cached tokens so user is prompted
  await clearIdentityTokens();
  const accessToken = await chromeIdentityLogin();
  // Convert the Google OAuth access token to a Firebase credential
  const credential = GoogleAuthProvider.credential(null, accessToken);
  await signInWithCredential(auth, credential);
  setStatus('Signed in!', 'success');
}

async function persistUser(user: any) {
  if (user) {
    const token = await user.getIdToken?.();
    chrome.storage.local.set({
      isAuthenticated: true,
      userEmail: user.email,
      userId: user.uid,
      displayName: user.displayName || user.email,
      idToken: token,
      tokenTimestamp: Date.now()
    });
  } else {
    chrome.storage.local.set({
      isAuthenticated: false,
      userEmail: null,
      userId: null,
      displayName: null,
      idToken: null,
      tokenTimestamp: null
    });
  }
}

function updateUsageBadge() {
  chrome.storage.local.get(['dailyUsage'], (result) => {
    const usageNumber = $('usageNumber') as HTMLElement | null;
    const usageProgress = $('usageProgress') as HTMLElement | null;
    const usageFooter = $('usageFooter') as HTMLElement | null;

    if (!usageNumber || !usageProgress || !usageFooter) return;

    const today = new Date().toISOString().split('T')[0];
    let usage = result.dailyUsage || { dailyUsed: 0, dailyLimit: 50, remaining: 50, date: today };

    // Check if usage data is from a previous day
    if (usage.date !== today) {
      // Reset for display purposes (and update storage to avoid repeated checks)
      usage = { dailyUsed: 0, dailyLimit: usage.dailyLimit || 50, remaining: usage.dailyLimit || 50, date: today };
      chrome.storage.local.set({ dailyUsage: usage });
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
  });
}

function updateUI(user: any) {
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

        // 1) Sign out of Firebase session in the extension
        await signOut(auth);

        // 2) Clear and revoke any cached Chrome Identity tokens to force re-login UI next time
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
        await clearIdentityTokens(cachedToken || undefined);

        // 3) Proactively clear our stored auth snapshot
        chrome.storage.local.set({
          isAuthenticated: false,
          userEmail: null,
          userId: null,
          displayName: null,
          idToken: null,
          tokenTimestamp: null
        });

        setStatus('Signed out successfully!', 'success');
        footerText.textContent = 'Sign in to activate the extension on text fields';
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
        setStatus((e as any)?.message || 'Sign in failed', 'error');
      } finally {
        googleBtn.classList.remove('loading');
      }
    };

    magicBtn.style.display = 'none'; // Single path only
    status.style.display = 'none';
    footerText.textContent = 'Sign in to activate the extension on text fields';
  }
}

function main() {
  onAuthStateChanged(auth, (user) => updateUI(user));
  onIdTokenChanged(auth, async (user) => persistUser(user));
  updateUI(auth.currentUser);

  // Refresh usage badge every 5 seconds when popup is open
  setInterval(() => {
    if (auth.currentUser) {
      updateUsageBadge();
    }
  }, 5000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
