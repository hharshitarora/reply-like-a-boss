import { injectFab } from './fab';
import { detectEditors } from './detectEditors';
import { initUsageStorage } from './usage';
import { auth, watchAuth, signInGoogle, logout } from './auth';
function initFeature() {
    console.log('[Boss Dial] Initializing features...');
    const teardown = detectEditors({ onFocus: (el) => {
            console.log('[Boss Dial] Editor focused, injecting FAB');
            injectFab(el);
        } });
    window.__bossDialTeardown = teardown;
}
function main() {
    console.log('[Boss Dial] Content script loaded');
    initUsageStorage();
    // Check if already signed in, if so just start
    watchAuth((user) => {
        if (user) {
            console.log('[Boss Dial] User signed in, initializing features');
            initFeature();
        }
        else {
            console.log('[Boss Dial] User not signed in, waiting for auth trigger');
        }
    });
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        console.log('[Boss Dial] Received message:', message);
        if (message.action === 'getAuthState') {
            sendResponse({ user: auth().currentUser });
            return true;
        }
        else if (message.action === 'signInGoogle') {
            signInGoogle().then(() => {
                console.log('[Boss Dial] Google sign-in completed via popup');
            }).catch((error) => {
                console.error('[Boss Dial] Google sign-in failed via popup:', error);
            });
            return true;
        }
        else if (message.action === 'logout') {
            logout().then(() => {
                console.log('[Boss Dial] Logout completed via popup');
            }).catch((error) => {
                console.error('[Boss Dial] Logout failed via popup:', error);
            });
            return true;
        }
    });
}
main();
