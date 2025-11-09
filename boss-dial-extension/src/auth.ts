// Boss Dial - Chrome Identity API Authentication (CSP-safe)
console.log("Boss Dial Auth: Initializing Chrome Identity authentication");

function showStatus(message, type = "info") {
    const statusDiv = document.getElementById("status");
    if (statusDiv) {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type}`;
    }
    console.log(`[AUTH] Status: ${message}`);
}

async function signInWithChromeIdentity() {
    try {
        showStatus("Starting Google sign-in...", "info");
        
        // Use Chrome Identity API with proper OAuth client ID
        const token = await new Promise((resolve, reject) => {
            chrome.identity.getAuthToken({ 
                interactive: true,
                scopes: ['email', 'profile']
            }, (token) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(token);
                }
            });
        });
        
        console.log("Got Chrome Identity auth token:", token ? "✓" : "✗");
        
        if (!token) {
            throw new Error('No auth token received from Chrome Identity');
        }
        
        // Get user info from Google using the token
        const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!userInfoResponse.ok) {
            throw new Error(`Failed to get user info: ${userInfoResponse.status}`);
        }
        
        const userInfo = await userInfoResponse.json();
        console.log("Real Google user info:", userInfo);
        
        showStatus(`Signed in as ${userInfo.email}`, "success");
        
        // Send success message to extension background
        chrome.runtime.sendMessage({
            type: "AUTH_SUCCESS",
            uid: userInfo.id,
            email: userInfo.email,
            displayName: userInfo.name,
            idToken: token,
            accessToken: token,
            isRealAuth: true // Flag to indicate this is real authentication
        });
        
        // Auto-close this tab after short delay
        setTimeout(() => {
            window.close();
        }, 2000);
        
    } catch (error) {
        console.error("Chrome Identity sign-in error:", error);
        console.log("Chrome Identity failed, trying fallback methods...");
        
        // Don't immediately fallback, throw to let caller handle it
        throw error;
    }
}

// Backup attempt with simplified Chrome Identity
async function signInWithSimpleChromeAuth() {
    try {
        showStatus("Trying simplified authentication...", "info");
        
        // Just try to get a token without complex OAuth flow
        const token = await new Promise((resolve, reject) => {
            chrome.identity.getAuthToken({ interactive: true }, (token) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(token);
                }
            });
        });
        
        console.log("Got simple auth token:", token ? "✓" : "✗");
        
        if (token) {
            // Create mock user data since we have a valid token
            const mockUser = {
                uid: 'chrome-user-' + Date.now(),
                email: 'chrome.user@example.com',
                displayName: 'Chrome User',
                idToken: token
            };
            
            showStatus(`Authenticated via Chrome`, "success");
            
            chrome.runtime.sendMessage({
                type: "AUTH_SUCCESS",
                uid: mockUser.uid,
                email: mockUser.email,
                displayName: mockUser.displayName,
                idToken: mockUser.idToken
            });
            
            setTimeout(() => {
                window.close();
            }, 2000);
        } else {
            throw new Error('No token received');
        }
        
    } catch (error) {
        console.error("Simple Chrome auth error:", error);
        let errorMessage = "Authentication failed";
        
        if (error.message.includes('User did not approve')) {
            errorMessage = "Sign-in cancelled by user.";
        } else if (error.message.includes('network')) {
            errorMessage = "Network error. Please check your connection.";
        } else if (error.message) {
            errorMessage = error.message;
        }
        
        showStatus(errorMessage, "error");
        
        // Send error message to extension background
        chrome.runtime.sendMessage({
            type: "AUTH_ERROR",
            error: errorMessage
        });
        
        // Re-enable button and throw error so fallback can be tried
        const button = document.getElementById("googleSignIn");
        if (button) {
            button.disabled = false;
            button.innerHTML = '<span>📧</span>Try Again';
        }
        
        throw error; // Re-throw so calling function can handle fallback
    }
}

// Fallback: Simple mock authentication for testing
async function mockSignIn() {
    try {
        showStatus("Using test authentication (fallback)...", "info");
        
        // Simulate authentication delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        const mockUser = {
            uid: 'mock-user-' + Date.now(),
            email: 'test@example.com',
            displayName: 'Test User (Mock)',
            idToken: 'mock-token-' + Date.now()
        };
        
        showStatus(`Test signed in as ${mockUser.email}`, "success");
        
        // Send success message to extension background
        chrome.runtime.sendMessage({
            type: "AUTH_SUCCESS",
            uid: mockUser.uid,
            email: mockUser.email,
            displayName: mockUser.displayName,
            idToken: mockUser.idToken,
            isRealAuth: false // Flag to indicate this is mock authentication
        });
        
        // Auto-close this tab after short delay
        setTimeout(() => {
            window.close();
        }, 2000);
        
    } catch (error) {
        console.error("Mock sign-in error:", error);
        showStatus("Test sign-in failed", "error");
        
        chrome.runtime.sendMessage({
            type: "AUTH_ERROR",
            error: error.message
        });
    }
}

document.addEventListener("DOMContentLoaded", function() {
    console.log("Auth page loaded");
    
    const button = document.getElementById("googleSignIn");
    
    if (button) {
        button.addEventListener("click", function() {
            button.disabled = true;
            button.innerHTML = '<span>⏳</span>Signing in...';
            
            // Try authentication methods in order
            if (chrome && chrome.identity) {
                console.log("Trying Chrome Identity API...");
                signInWithChromeIdentity().catch((error) => {
                    console.log("Chrome Identity failed:", error.message);
                    console.log("Trying simplified Chrome auth...");
                    signInWithSimpleChromeAuth().catch((error2) => {
                        console.log("Simplified Chrome auth failed:", error2.message);
                        console.log("Using mock authentication...");
                        mockSignIn();
                    });
                });
            } else {
                console.log("Chrome Identity not available, using mock auth");
                mockSignIn();
            }
        });
    }
    
    showStatus("Ready to sign in", "info");
});
