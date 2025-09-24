// Popup script for Boss Dial extension
import { signInGoogle, logout, watchAuth } from './auth';
// Prevent tree-shaking removal when treated as an entry (side-effect marker)
export const __popupEntry = true;
let authUnsubscribe = null;
async function updateUI(user) {
    const status = document.getElementById('status');
    const statusText = document.getElementById('statusText');
    const signedOutActions = document.getElementById('signedOutActions');
    const signedInActions = document.getElementById('signedInActions');
    if (!status || !statusText || !signedOutActions || !signedInActions)
        return;
    if (user) {
        status.className = 'popup-status status-signed-in';
        statusText.textContent = `Signed in as ${user.email || 'User'}`;
        signedOutActions.style.display = 'none';
        signedInActions.style.display = 'block';
    }
    else {
        status.className = 'popup-status status-signed-out';
        statusText.textContent = 'Not signed in';
        signedOutActions.style.display = 'block';
        signedInActions.style.display = 'none';
    }
}
async function init() {
    try {
        // Set up auth state listener
        authUnsubscribe = watchAuth(updateUI);
        // Set up button handlers
        const signInBtn = document.getElementById('signInBtn');
        const signOutBtn = document.getElementById('signOutBtn');
        const statusText = document.getElementById('statusText');
        signInBtn?.addEventListener('click', async () => {
            try {
                if (statusText)
                    statusText.textContent = 'Signing in...';
                await signInGoogle();
            }
            catch (error) {
                console.error('Sign in error:', error);
                if (statusText)
                    statusText.textContent = 'Sign in failed';
            }
        });
        signOutBtn?.addEventListener('click', async () => {
            try {
                await logout();
            }
            catch (error) {
                console.error('Sign out error:', error);
            }
        });
    }
    catch (error) {
        console.error('Popup initialization error:', error);
        const statusText = document.getElementById('statusText');
        if (statusText)
            statusText.textContent = 'Extension error';
    }
}
// Initialize when popup loads
init();
// Cleanup when popup closes
window.addEventListener('unload', () => {
    if (authUnsubscribe) {
        authUnsubscribe();
    }
});
