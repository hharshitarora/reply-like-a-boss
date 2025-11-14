// Boss Dial - Background Script (Production)
// Minimal service worker for API proxy and error reporting

let authTabId: number | null = null;

// Production error reporting
function reportError(error: any) {
    // Store error for debugging if needed
    try {
        chrome.storage.local.get(['errorCount'], (result) => {
            const count = (result.errorCount || 0) + 1;
            chrome.storage.local.set({ 
                errorCount: count,
                lastError: {
                    timestamp: new Date().toISOString(),
                    error: String(error)
                }
            });
        });
    } catch {}
}

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Handle error reports from content script
    if (message.type === "ERROR_REPORT") {
        reportError(message.error);
        return;
    }
    
    // Handle API calls from content script
    if (message.type === "API_CALL") {
        fetch(message.url, {
            method: message.method || 'GET',
            headers: message.headers || {},
            body: message.body ? JSON.stringify(message.body) : undefined
        })
        .then(async (response) => {
            const contentType = response.headers.get('content-type');
            let data;
            
            // Try to parse as JSON if content-type indicates JSON
            if (contentType && contentType.includes('application/json')) {
                data = await response.json().catch(() => ({ _parseError: true }));
            } else {
                // If not JSON, read as text
                const text = await response.text();
                data = { _rawResponse: text };
            }
            
            return {
                status: response.status,
                ok: response.ok,
                data: data
            };
        })
        .then(result => {
            if (result.ok) {
                sendResponse({ success: true, data: result.data });
            } else {
                const errorDetail = result.data?._rawResponse 
                    ? `${result.status} - ${result.data._rawResponse.substring(0, 100)}`
                    : `${result.status} - ${JSON.stringify(result.data)}`;
                sendResponse({ error: `API Error: ${errorDetail}` });
            }
        })
        .catch(error => {
            reportError(error);
            sendResponse({ error: error.message });
        });
        
        return true; // Keep message channel open for async response
    }
    
    // Handle auth completion from auth tab
    if (message.type === "AUTH_SUCCESS" || message.type === "AUTH_ERROR") {
        if (sender.tab && sender.tab.id === authTabId) {
            // Close the auth tab
            chrome.tabs.remove(sender.tab.id);
            authTabId = null;
            
            // Store auth data
            if (message.type === "AUTH_SUCCESS") {
                chrome.storage.local.set({
                    isAuthenticated: true,
                    userEmail: message.email,
                    userId: message.uid,
                    displayName: message.displayName || message.email,
                    idToken: message.idToken,
                    tokenTimestamp: Date.now()
                });
            }
            
            sendResponse({success: true});
        }
    }
    
    return true; // Keep message channel open
});

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
    // Clean up any old debug data
    chrome.storage.local.remove(['debugLogs']);
});