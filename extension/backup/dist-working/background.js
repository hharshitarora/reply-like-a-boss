// Boss Dial - Background Script for Persistent Logging
console.log("Boss Dial Background: Service worker started");

// Store debug logs persistently
let debugLogs = [];
let authTabId = null;

function addLog(message, level = "info") {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    
    console.log(logEntry);
    debugLogs.push(logEntry);
    
    // Keep only last 100 logs to prevent memory issues
    if (debugLogs.length > 100) {
        debugLogs = debugLogs.slice(-100);
    }
    
    // Store in chrome.storage for persistence
    chrome.storage.local.set({
        debugLogs: debugLogs
    });
}

// Handle messages from popup and auth pages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    addLog(`Received message: ${JSON.stringify(message)} from ${sender.tab?.url || 'popup'}`);
    
    if (message.type === "START_AUTH") {
        // Handle auth start from popup (popup will close when tab opens)
        addLog("Starting authentication flow from popup");
        const authPageUrl = chrome.runtime.getURL("auth.html");
        
        chrome.tabs.create({ url: authPageUrl }, (tab) => {
            authTabId = tab.id;
            addLog(`Created auth tab with ID: ${authTabId}`);
            sendResponse({success: true, tabId: tab.id});
        });
        
        return true; // Keep message channel open
    }
    
    // Handle API calls from content script
    if (message.type === "API_CALL") {
        addLog(`Making API call to: ${message.url}`);
        addLog(`Request headers: ${JSON.stringify(message.headers)}`);
        addLog(`Request body: ${JSON.stringify(message.body)}`);
        
        fetch(message.url, {
            method: message.method || 'GET',
            headers: message.headers || {},
            body: message.body ? JSON.stringify(message.body) : undefined
        })
        .then(response => {
            addLog(`API response status: ${response.status} ${response.statusText}`);
            addLog(`API response headers: ${JSON.stringify([...response.headers.entries()])}`);
            return response.json().then(data => ({
                status: response.status,
                ok: response.ok,
                data: data
            }));
        })
        .then(result => {
            if (result.ok) {
                addLog(`API call successful`);
                addLog(`Response data: ${JSON.stringify(result.data)}`);
                sendResponse({ success: true, data: result.data });
            } else {
                addLog(`API call failed: ${result.status}`);
                addLog(`Error response body: ${JSON.stringify(result.data)}`);
                sendResponse({ error: `API Error: ${result.status} - ${JSON.stringify(result.data)}` });
            }
        })
        .catch(error => {
            addLog(`API call error: ${error.message}`);
            sendResponse({ error: error.message });
        });
        
        return true; // Keep message channel open for async response
    }
    
    // Handle auth completion from auth tab
    if (message.type === "AUTH_SUCCESS" || message.type === "AUTH_ERROR") {
        addLog(`Authentication ${message.type}: ${JSON.stringify(message)}`);
        
        if (sender.tab && sender.tab.id === authTabId) {
            addLog(`Auth response from correct tab ${sender.tab.id}`);
            
            if (message.type === "AUTH_SUCCESS") {
                // Store auth state in background since popup is closed
                addLog(`Storing auth state: ${JSON.stringify(message)}`);
                chrome.storage.local.set({
                    isAuthenticated: true,
                    userEmail: message.email,
                    userId: message.uid,
                    displayName: message.displayName || message.email,
                    idToken: message.idToken, // Store Firebase ID token for API calls
                    tokenTimestamp: Date.now() // Track when token was issued
                }, () => {
                    addLog("Auth state saved successfully in background");
                });
            }
            
            // Close auth tab
            chrome.tabs.remove(sender.tab.id);
            authTabId = null;
            
            sendResponse({success: true});
        } else {
            addLog(`Auth response from unexpected tab ${sender.tab?.id}, expected ${authTabId}`);
        }
    }
    
    if (message.type === "GET_DEBUG_LOGS") {
        sendResponse({ logs: debugLogs });
        return true;
    }
    
    if (message.type === "ADD_LOG") {
        addLog(message.message, message.level);
    }
    
    return true; // Keep message channel open
});

chrome.runtime.onInstalled.addListener(() => {
    addLog("Boss Dial Extension installed/updated");
});

// Monitor storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        for (let key in changes) {
            if (key !== 'debugLogs') { // Don't log our own debug logs
                const change = changes[key];
                addLog(`Storage changed - ${key}: ${JSON.stringify(change.oldValue)} -> ${JSON.stringify(change.newValue)}`);
            }
        }
    }
});

addLog("Boss Dial Background script initialized");
