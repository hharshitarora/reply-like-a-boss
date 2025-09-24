// Boss Dial - Working Popup Script with Enhanced Authentication
console.log('[Boss Dial Popup] Script loaded');

// DOM elements
const statusDiv = document.getElementById('status') as HTMLDivElement;
const authSection = document.getElementById('auth-section') as HTMLDivElement;
const userSection = document.getElementById('user-section') as HTMLDivElement;
const signInBtn = document.getElementById('signInBtn') as HTMLButtonElement;
const signOutBtn = document.getElementById('signOutBtn') as HTMLButtonElement;
const userName = document.getElementById('userName') as HTMLDivElement;
const userEmail = document.getElementById('userEmail') as HTMLDivElement;
const userAvatar = document.getElementById('userAvatar') as HTMLImageElement;

// Update status display
function updateStatus(message: string, type: 'loading' | 'authenticated' | 'error') {
    console.log('[Boss Dial Popup] Status update:', { message, type });
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
}

// Show authentication section
function showAuthSection() {
    console.log('[Boss Dial Popup] Showing auth section');
    authSection.classList.remove('hidden');
    userSection.classList.add('hidden');
    updateStatus('Ready to sign in', 'loading');
}

// Show user section
function showUserSection(user: any) {
    console.log('[Boss Dial Popup] Showing user section for:', user);
    userSection.classList.remove('hidden');
    authSection.classList.add('hidden');
    
    userName.textContent = user.name || 'User';
    userEmail.textContent = user.email || '';
    if (user.picture) {
        userAvatar.src = user.picture;
    }
    
    updateStatus('Successfully authenticated!', 'authenticated');
}

// Check authentication state
async function checkAuthState() {
    console.log('[Boss Dial Popup] Checking authentication state...');
    updateStatus('Checking authentication...', 'loading');
    
    try {
        const result = await chrome.storage.local.get([
            'bd_auth_state', 
            'bd_user_email', 
            'bd_user_name', 
            'bd_user_picture'
        ]);
        
        console.log('[Boss Dial Popup] Storage result:', result);
        
        if (result.bd_auth_state === 'authenticated' && result.bd_user_email) {
            console.log('[Boss Dial Popup] User is authenticated');
            showUserSection({
                name: result.bd_user_name,
                email: result.bd_user_email,
                picture: result.bd_user_picture
            });
        } else {
            console.log('[Boss Dial Popup] User not authenticated');
            showAuthSection();
        }
    } catch (error) {
        console.error('[Boss Dial Popup] Error checking auth state:', error);
        updateStatus('Error checking authentication', 'error');
        showAuthSection();
    }
}

// Handle sign in
async function handleSignIn() {
    console.log('[Boss Dial Popup] Sign in button clicked');
    updateStatus('Signing in...', 'loading');
    signInBtn.disabled = true;
    signInBtn.textContent = 'Signing in...';
    
    try {
        const response = await new Promise<any>((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'AUTHENTICATE' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });
        
        console.log('[Boss Dial Popup] Authentication response:', response);
        
        if (response.success) {
            console.log('[Boss Dial Popup] Authentication successful');
            showUserSection(response.user);
        } else {
            console.error('[Boss Dial Popup] Authentication failed:', response.error);
            updateStatus(`Sign in failed: ${response.error}`, 'error');
            showAuthSection();
        }
    } catch (error) {
        console.error('[Boss Dial Popup] Sign in error:', error);
        updateStatus(`Sign in error: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
        showAuthSection();
    } finally {
        signInBtn.disabled = false;
        signInBtn.innerHTML = '<span>🚀</span> Sign in with Google';
    }
}

// Handle sign out
async function handleSignOut() {
    console.log('[Boss Dial Popup] Sign out button clicked');
    updateStatus('Signing out...', 'loading');
    signOutBtn.disabled = true;
    signOutBtn.textContent = 'Signing out...';
    
    try {
        const response = await new Promise<any>((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'SIGN_OUT' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });
        
        console.log('[Boss Dial Popup] Sign out response:', response);
        
        if (response.success) {
            console.log('[Boss Dial Popup] Sign out successful');
            showAuthSection();
        } else {
            console.error('[Boss Dial Popup] Sign out failed');
            updateStatus('Sign out failed', 'error');
        }
    } catch (error) {
        console.error('[Boss Dial Popup] Sign out error:', error);
        updateStatus('Sign out error', 'error');
    } finally {
        signOutBtn.disabled = false;
        signOutBtn.textContent = 'Sign Out';
    }
}

// Event listeners
signInBtn.addEventListener('click', handleSignIn);
signOutBtn.addEventListener('click', handleSignOut);

// Initialize popup
document.addEventListener('DOMContentLoaded', () => {
    console.log('[Boss Dial Popup] DOM loaded, checking auth state...');
    checkAuthState();
});

// Check auth state immediately if DOM is already ready
if (document.readyState === 'loading') {
    // Already have DOMContentLoaded listener
} else {
    console.log('[Boss Dial Popup] DOM already ready, checking auth state...');
    checkAuthState();
}

export {};
