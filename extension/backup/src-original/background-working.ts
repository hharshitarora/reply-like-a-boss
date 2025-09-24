// Boss Dial - Working Background Script with Enhanced Logging and API Proxy
console.log('[Boss Dial] Background script loaded');

// Enhanced logging system
function log(level: string, message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const prefix = `[Boss Dial Background ${timestamp}]`;
    
    if (data) {
        (console as any)[level](`${prefix} ${message}`, data);
    } else {
        (console as any)[level](`${prefix} ${message}`);
    }
}

// Handle authentication messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    log('info', 'Received message:', { type: message.type, sender: sender.tab?.url });
    
    if (message.type === 'AUTHENTICATE') {
        log('info', 'Starting authentication process...');
        
        chrome.identity.getAuthToken({ interactive: true }, (token) => {
            if (chrome.runtime.lastError) {
                log('error', 'Authentication failed:', chrome.runtime.lastError);
                sendResponse({ 
                    success: false, 
                    error: chrome.runtime.lastError.message 
                });
                return;
            }
            
            if (!token) {
                log('error', 'No token received from Chrome Identity API');
                sendResponse({ 
                    success: false, 
                    error: 'No authentication token received' 
                });
                return;
            }
            
            log('info', 'Authentication token received, getting user info...');
            
            // Get user info from Google API
            fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(response => response.json())
            .then(userInfo => {
                log('info', 'User info received:', userInfo);
                
                // Store authentication data
                chrome.storage.local.set({
                    bd_auth_state: 'authenticated',
                    bd_id_token: token,
                    bd_user_email: userInfo.email,
                    bd_user_name: userInfo.name,
                    bd_user_picture: userInfo.picture
                }, () => {
                    log('info', 'Authentication data stored successfully');
                    sendResponse({ 
                        success: true, 
                        user: userInfo,
                        token: token
                    });
                });
            })
            .catch(error => {
                log('error', 'Failed to get user info:', error);
                sendResponse({ 
                    success: false, 
                    error: 'Failed to get user information' 
                });
            });
        });
        
        return true; // Indicates async response
    }
    
    if (message.type === 'SIGN_OUT') {
        log('info', 'Starting sign out process...');
        
        // Get the current token first
        chrome.storage.local.get(['bd_id_token'], (result) => {
            const token = result.bd_id_token;
            
            // Clear local storage
            chrome.storage.local.clear(() => {
                log('info', 'Local storage cleared');
                
                if (token) {
                    // Revoke the token
                    chrome.identity.removeCachedAuthToken({ token }, () => {
                        log('info', 'Token removed from cache');
                        sendResponse({ success: true });
                    });
                } else {
                    log('info', 'No token to revoke');
                    sendResponse({ success: true });
                }
            });
        });
        
        return true; // Indicates async response
    }
    
    if (message.type === 'API_CALL') {
        log('info', 'Making API call:', {
            url: message.url,
            method: message.method,
            headers: Object.keys(message.headers || {}),
            bodyKeys: message.body ? Object.keys(message.body) : []
        });
        
        // Log request details
        log('info', 'Request headers:', message.headers);
        log('info', 'Request body:', message.body);
        
        fetch(message.url, {
            method: message.method || 'GET',
            headers: message.headers || {},
            body: message.body ? JSON.stringify(message.body) : undefined
        })
        .then(async response => {
            log('info', 'API Response received:', {
                status: response.status,
                statusText: response.statusText,
                headers: 'Headers received'
            });
            
            const responseText = await response.text();
            log('info', 'Response body:', responseText);
            
            let responseData;
            try {
                responseData = JSON.parse(responseText);
            } catch (e) {
                log('warn', 'Response is not valid JSON, using as text');
                responseData = responseText;
            }
            
            if (!response.ok) {
                log('error', 'API call failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: responseData
                });
                sendResponse({
                    success: false,
                    error: `API Error: ${response.status} ${response.statusText}`,
                    data: responseData
                });
                return;
            }
            
            log('info', 'API call successful:', responseData);
            sendResponse({
                success: true,
                data: responseData
            });
        })
        .catch(error => {
            log('error', 'API call error:', error);
            sendResponse({
                success: false,
                error: error.message
            });
        });
        
        return true; // Indicates async response
    }
});

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
    log('info', 'Extension startup');
});

chrome.runtime.onInstalled.addListener((details) => {
    log('info', 'Extension installed/updated:', details);
});

// Periodic ping to keep service worker alive
setInterval(() => {
    // This helps prevent the service worker from being terminated
    log('debug', 'Service worker heartbeat');
}, 25000);

export {};
