chrome.runtime.onInstalled.addListener(() => {
  // Future: initialize auth state or onboarding.
});

// Minimal message relay for future API calls
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'PING') {
    sendResponse({ ok: true });
    return true;
  }
});


