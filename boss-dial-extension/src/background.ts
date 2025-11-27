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
    } catch { }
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
                    // Extract user-friendly error message from API response
                    let errorMessage = 'Service error';

                    if (result.data?.detail) {
                        // Use the 'detail' field from API for user-friendly message
                        errorMessage = result.data.detail;
                    } else if (result.data?.error) {
                        // Fallback to 'error' field
                        errorMessage = typeof result.data.error === 'string'
                            ? result.data.error
                            : 'Service error';
                    } else if (result.data?._rawResponse) {
                        errorMessage = result.data._rawResponse.substring(0, 100);
                    }

                    // Include status code and error code for debugging
                    const errorCode = result.data?.code || 'UNKNOWN';
                    const fullError = `${result.status} - ${errorCode} - ${errorMessage}`;

                    // Log sanitized details to console for debugging
                    console.error('[Boss Dial] API Error:', {
                        status: result.status,
                        code: errorCode,
                        message: errorMessage
                    });

                    sendResponse({ error: `API Error: ${fullError}` });
                }
            })
            .catch(error => {
                reportError(error);
                sendResponse({ error: error.message });
            });

        return true; // Keep message channel open for async response
    }

    // Handle get auth status request
    if (message.type === "GET_AUTH_STATUS") {
        chrome.storage.local.get(['isAuthenticated', 'userId', 'userEmail', 'idToken'], (result) => {
            sendResponse({
                isAuthenticated: result.isAuthenticated || false,
                user: result.userId ? {
                    uid: result.userId,
                    email: result.userEmail
                } : null,
                idToken: result.idToken
            });
        });
        return true; // Keep message channel open for async response
    }

    return true; // Keep message channel open
});

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
    // Clean up any old debug data
    chrome.storage.local.remove(['debugLogs']);
});