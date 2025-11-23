// Boss Dial - Content Script for FAB injection
import { isSlack, replaceSelectionInSlack } from './slackAdapter';

// TS hint for Chrome extension globals during build-time typechecking
declare const chrome: any;

// Production error handling - silent but logged to background
if (!(window as any).__bossDialErrorHandlerInstalled) {
    (window as any).__bossDialErrorHandlerInstalled = true;
    window.addEventListener('error', (e) => {
        // Silent error reporting to background script
        try {
            chrome.runtime.sendMessage({
                type: 'ERROR_REPORT',
                error: {
                    message: e.message,
                    filename: e.filename,
                    lineno: e.lineno,
                    colno: e.colno
                }
            });
        } catch { }
    });

    window.addEventListener('unhandledrejection', (e) => {
        // Silent error reporting to background script
        try {
            chrome.runtime.sendMessage({
                type: 'ERROR_REPORT',
                error: {
                    message: 'Unhandled Promise Rejection',
                    reason: String(e.reason)
                }
            });
        } catch { }
    });
}

const FAB_CLASS = 'bossdial-fab';
let currentFabCleanup: (() => void) | null = null;
let isAuthenticated = false;
let fabClickInProgress = false; // Flag to prevent FAB removal during click
let editorsDetectionActive = false; // Guard to avoid duplicate listener registration

// Production logging - only logs errors and critical events
const isDevelopment = (import.meta as any).env?.VITE_ENABLE_DEBUG_LOGS === 'true';
function log(message: string, data?: any) {
    if (isDevelopment) {
        console.log(`[Boss Dial] ${message}`, data || '');
    }
}

function logError(message: string, error?: any) {
    console.error(`[Boss Dial] ${message}`, error || '');
    // Report to background script for analytics
    try {
        chrome.runtime.sendMessage({
            type: 'ERROR_REPORT',
            error: { message, details: String(error) }
        });
    } catch { }
}

// Safe check for extension context validity
function isExtensionContextValid(): boolean {
    try {
        // chrome.runtime.id exists only when the extension context is valid
        return typeof chrome !== 'undefined' && !!chrome?.runtime?.id;
    } catch {
        return false;
    }
}

function handleInvalidatedContext() {
    showNotification('Boss Dial updated. Refreshing this page…');
    // Auto-refresh once per tab to recover after update (prevents infinite loops)
    try {
        const key = '__bossDialRefreshedOnce';
        const already = sessionStorage.getItem(key) === '1';
        if (!already) {
            sessionStorage.setItem(key, '1');
            setTimeout(() => { try { window.location.reload(); } catch { } }, 800);
        }
    } catch { }
}

// Check authentication state
async function checkAuthState() {
    try {
        if (!isExtensionContextValid()) {
            handleInvalidatedContext();
            return false;
        }
        const result = await chrome.storage.local.get(['isAuthenticated', 'userEmail', 'idToken', 'tokenTimestamp']);
        const hasAuth = !!(result.isAuthenticated && result.userEmail && result.idToken);
        console.log('[Boss Dial] Auth state check:', {
            isAuthenticated: result.isAuthenticated,
            hasEmail: !!result.userEmail,
            hasToken: !!result.idToken,
            email: result.userEmail,
            overall: hasAuth ? 'authenticated' : 'not authenticated'
        });
        isAuthenticated = hasAuth;
        return hasAuth;
    } catch (error) {
        console.error('[Boss Dial] Error checking auth state:', error);

        // Handle extension context invalidated
        const err = error as Error;
        if (err.message.includes('Extension context invalidated')) {
            handleInvalidatedContext();
        }

        return false;
    }
}

// Detect editable elements
function detectEditors() {
    if (editorsDetectionActive) {
        console.log('[Boss Dial] Editor detection already active, skipping re-init');
        return;
    }
    editorsDetectionActive = true;
    const selectors = [
        'textarea',
        'input[type="text"]',
        'input[type="email"]',
        '[contenteditable="true"]',
        '[role="textbox"]',
        '[role="combobox"]',
        '.ql-editor', // Quill editor
        '.ace_editor', // Ace editor
        '.CodeMirror', // CodeMirror
        '[data-qa="message_input"]', // Slack
        '.notranslate', // Gmail compose
        '[data-testid*="input"]',
        '[data-testid*="text"]',
        '[data-testid*="editor"]',
        '[aria-label*="text"]',
        '[aria-label*="compose"]',
    ];

    function handleFocus(event: FocusEvent) {
        const element = event.target as HTMLElement;
        console.log('[Boss Dial] Element focused:', element.tagName, element.className);

        // Don't inject new FAB if click is in progress
        if (fabClickInProgress) {
            console.log('[Boss Dial] FAB click in progress, skipping new injection');
            return;
        }

        // Enhanced editable element detection
        const isEditable =
            selectors.some(selector => element.matches(selector)) ||
            element.isContentEditable ||
            element.contentEditable === 'true' ||
            element.getAttribute('contenteditable') === 'true' ||
            element.hasAttribute('contenteditable') ||
            // Check parent elements for contenteditable
            (element.closest('[contenteditable="true"]') !== null) ||
            // Modern frameworks often use role attributes
            element.getAttribute('role') === 'textbox' ||
            element.getAttribute('role') === 'combobox' ||
            // Check for common text input indicators
            element.classList.contains('editor') ||
            element.classList.contains('input') ||
            element.classList.contains('textbox') ||
            element.classList.contains('compose') ||
            // Check if parent has text input role
            (element.parentElement && element.parentElement.getAttribute('role') === 'textbox');

        // Strict check: Ensure element is not read-only or disabled
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
            if (element.readOnly || element.disabled) return;
        }

        // Exclude specific non-editable containers often misidentified
        if (element.closest('.message-content') || element.closest('.chat-message-text') || element.classList.contains('read-only')) {
            console.log('[Boss Dial] Element excluded by strict check (read-only/message content)');
            return;
        }

        console.log('[Boss Dial] Element editability check:', {
            tagName: element.tagName,
            isContentEditable: element.isContentEditable,
            contentEditableAttr: element.getAttribute('contenteditable'),
            role: element.getAttribute('role'),
            parentRole: element.parentElement?.getAttribute('role'),
            hasContentEditableParent: element.closest('[contenteditable="true"]') !== null,
            matchesSelectors: selectors.some(selector => element.matches(selector)),
            finalResult: isEditable
        });

        // STRICT VALIDATION: If it matched a selector but isn't a standard input/editable,
        // ensure it really looks like an editor (has correct role).
        // This filters out buttons/list items that might match broad selectors.
        if (isEditable) {
            const isStandardInput = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
            const isContentEditable = element.isContentEditable || element.getAttribute('contenteditable') === 'true';
            const hasEditorRole = element.getAttribute('role') === 'textbox' || element.getAttribute('role') === 'combobox';

            if (!isStandardInput && !isContentEditable && !hasEditorRole) {
                console.log('[Boss Dial] False positive detected: Matched selector but lacks editor characteristics (role/contenteditable)');
                return;
            }
        }

        if (isEditable) {
            console.log('[Boss Dial] Editable element detected, checking auth...');

            checkAuthState().then(authenticated => {
                if (authenticated) {
                    console.log('[Boss Dial] User authenticated, injecting FAB');
                    injectFab(element);
                } else {
                    console.log('[Boss Dial] User not authenticated, FAB not shown');
                }
            });
        } else {
            console.log('[Boss Dial] Element not detected as editable');
        }
    }

    function handleBlur() {
        // Don't remove FAB if click is in progress
        if (fabClickInProgress) {
            console.log('[Boss Dial] FAB click in progress, keeping FAB active');
            return;
        }
        // If our rewrite popover is open, keep the FAB so user can continue interacting
        if (document.querySelector('.bossdial-popover')) {
            console.log('[Boss Dial] Popover open during blur; preserving FAB');
            return;
        }
        // Remove FAB when element loses focus
        removeExistingFab();
    }

    // Add event listeners
    document.addEventListener('focusin', handleFocus, true);
    document.addEventListener('focusout', handleBlur, true);

    console.log('[Boss Dial] Editor detection active');
}

// Inject floating action button
function injectFab(targetEl: HTMLElement) {
    console.log('[Boss Dial] Injecting FAB for element:', targetEl.tagName);
    removeExistingFab();

    const rect = targetEl.getBoundingClientRect();
    console.log('[Boss Dial] Target element rect:', rect);

    const fab = document.createElement('button');
    fab.className = FAB_CLASS;
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Rewrite with Boss Dial');
    fab.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
            <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
            <g transform="rotate(-25 64 64)">
                <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
                <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
            </g>
        </svg>
    `;

    // Position FAB near the target element - using CSS class for styling
    Object.assign(fab.style, {
        position: 'fixed',
        top: `${Math.max(0, rect.bottom - 44)}px`,
        left: `${Math.min(window.innerWidth - 48, rect.right - 44)}px`,
    });

    // Hover effects are now handled by CSS

    const onClick = async (ev: MouseEvent) => {
        console.log('[Boss Dial] FAB onClick handler called!', ev);
        ev.stopPropagation();
        ev.stopImmediatePropagation(); // Prevent any other handlers
        // Don't preventDefault to allow normal text selection

        console.log('[Boss Dial] FAB clicked - event fired!');

        // Prevent the text input from losing focus
        setTimeout(() => {
            if (targetEl && targetEl.focus) {
                targetEl.focus();
            }
        }, 0);

        // Get selected text
        let selectedText = getSelectedText(targetEl);
        console.log('[Boss Dial] Selected text:', selectedText);

        if (!selectedText || selectedText.trim().length === 0) {
            // Check if demo mode is enabled via environment variable
            const isDemoMode = (import.meta as any).env?.VITE_ENABLE_DEMO_MODE === 'true';

            if (isDemoMode) {
                console.log('[Boss Dial] No text selected, using demo text (development mode)');
                selectedText = "please investigate this at your earliest convenience";
                showNotification('Using demo text (development mode)', 'info');
            } else {
                console.log('[Boss Dial] No text selected');
                showNotification('Please select text to rewrite', 'error');

                // Restore FAB
                fab.innerHTML = `
                    <svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
                        <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
                        <g transform="rotate(-25 64 64)">
                            <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
                            <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
                        </g>
                    </svg>
                `;
                fab.style.pointerEvents = 'auto';

                // Clear click flag
                setTimeout(() => {
                    fabClickInProgress = false;
                }, 500);

                return;
            }
        }

        console.log('[Boss Dial] Starting rewrite process with default mode...');

        // Show loading state
        fab.innerHTML = '⏳';
        fab.style.pointerEvents = 'none';

        // Make initial API call with default mode
        try {
            await makeRewriteRequest(selectedText, 'confident', targetEl);
        } catch (error) {
            console.error('[Boss Dial] Error in API request:', error);
        } finally {
            // Restore FAB
            fab.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
                    <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
                    <g transform="rotate(-25 64 64)">
                        <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
                        <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
                    </g>
                </svg>
            `;
            fab.style.pointerEvents = 'auto';

            // Clear click flag after a delay
            setTimeout(() => {
                fabClickInProgress = false;
                console.log('[Boss Dial] Click sequence completed, FAB interaction unlocked');
            }, 500);
        }
    };

    fab.addEventListener('click', onClick, { passive: false });

    // Add additional event listeners for debugging
    fab.addEventListener('mousedown', (e) => {
        console.log('[Boss Dial] FAB mousedown event', e);
        fabClickInProgress = true; // Start click sequence
        e.stopPropagation();
        // Don't preventDefault to allow text selection
    });

    fab.addEventListener('mouseup', (e) => {
        console.log('[Boss Dial] FAB mouseup event', e);
        e.stopPropagation();
        // Don't preventDefault to allow text selection

        // Trigger click handler directly
        setTimeout(() => {
            console.log('[Boss Dial] Triggering click from mouseup');
            onClick(e);
        }, 10);
    });

    fab.addEventListener('pointerdown', (e) => {
        console.log('[Boss Dial] FAB pointerdown event', e);
        e.stopPropagation();
        // Don't preventDefault to allow text selection
    });

    document.body.appendChild(fab);
    console.log('[Boss Dial] FAB injected and appended to body');

    // Test if element is actually clickable
    setTimeout(() => {
        console.log('[Boss Dial] FAB element check:', {
            isConnected: fab.isConnected,
            parentElement: fab.parentElement?.tagName,
            style: fab.style.pointerEvents,
            zIndex: fab.style.zIndex,
            position: fab.getBoundingClientRect()
        });
    }, 100);

    // Auto-reposition on scroll/resize
    const reposition = () => {
        const r = targetEl.getBoundingClientRect();
        fab.style.top = `${Math.max(0, r.bottom - 44)}px`;
        fab.style.left = `${Math.min(window.innerWidth - 48, r.right - 44)}px`;
    };

    const obs = new ResizeObserver(reposition);
    obs.observe(targetEl);
    window.addEventListener('scroll', reposition, { capture: true, passive: true });

    // Store cleanup function
    currentFabCleanup = () => {
        obs.disconnect();
        window.removeEventListener('scroll', reposition, true);
        fab.removeEventListener('click', onClick);
        fab.remove();
    };
}

function removeExistingFab() {
    document.querySelectorAll(`.${FAB_CLASS}`).forEach((n) => n.remove());
    if (currentFabCleanup) {
        currentFabCleanup();
        currentFabCleanup = null;
    }
}

// Get selected text from element
function getSelectedText(element: HTMLElement) {
    if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
        const start = element.selectionStart || 0;
        const end = element.selectionEnd || 0;
        return element.value.slice(start, end);
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return '';

    const range = selection.getRangeAt(0);
    if (element.contains(range.commonAncestorContainer)) {
        return range.toString();
    }

    return '';
}

// Show notification
function showNotification(message: string, type: 'info' | 'error' | 'success' = 'info') {
    // Remove any existing notifications
    document.querySelectorAll('.bd-notification').forEach(el => el.remove());

    const notification = document.createElement('div');
    notification.className = 'bd-notification';
    notification.textContent = message;

    // Set different colors based on notification type
    let bgColor = '#333';
    let borderColor = '#555';

    switch (type) {
        case 'error':
            bgColor = '#e53e3e'; // Red
            borderColor = '#c53030';
            break;
        case 'success':
            bgColor = '#38a169'; // Green
            borderColor = '#2f855a';
            break;
        case 'info':
        default:
            bgColor = '#3182ce'; // Blue
            borderColor = '#2b6cb0';
    }

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 2147483647;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        border-left: 4px solid ${borderColor};
        max-width: 400px;
        font-weight: 500;
        animation: bd-notification-fade-in 0.3s ease;
    `;

    // Log notification for debugging
    console.log(`[Boss Dial] Notification (${type}):`, message);

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Make API call with selected mode
async function makeRewriteRequest(selectedText: string, mode: string, targetEl: HTMLElement) {
    console.log('[Boss Dial] Making API request with mode:', mode);
    console.log('[Boss Dial] Text to rewrite:', selectedText);

    // Check for empty text
    if (!selectedText || selectedText.trim().length === 0) {
        console.log('[Boss Dial] No text to rewrite');
        showNotification('Please select or enter text to rewrite');
        return;
    }

    // Production mode - always use real API

    // Enhanced logging for API tracking
    console.log('[Boss Dial] Using production API mode');
    console.log('[Boss Dial] Making API request for text:', selectedText ? (selectedText.length > 50 ? selectedText.substring(0, 50) + '...' : selectedText) : 'empty');

    // No offline fallback: always talk to the API. Any failure will surface as an error.

    try {
        // Get auth data
        const result = await chrome.storage.local.get(['idToken', 'userEmail']);
        console.log('[Boss Dial] Got auth data for API call');

        console.log('[Boss Dial] Making API request via background script...');
        console.log('[Boss Dial] Request payload:', {
            input: selectedText,
            mode: mode
        });

        // Helper to call API once and return options array
        const callApiOnce = async (): Promise<string[]> => {
            const apiUrl = (import.meta as any).env?.VITE_REWRITE_API_URL;
            if (!apiUrl) {
                throw new Error('API URL not configured. Please set VITE_REWRITE_API_URL in .env');
            }

            const response = await new Promise<any>((resolve, reject) => {
                chrome.runtime.sendMessage({
                    type: 'API_CALL',
                    url: `${apiUrl}/api/rewrite`,
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${result.idToken}`
                    },
                    body: {
                        input: selectedText,
                        mode: mode
                    }
                }, (response: any) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(response);
                    }
                });
            });
            // Parse and normalize
            if ((response as any)?.error) {
                console.error('[Boss Dial] API returned error:', (response as any).error);
                throw new Error((response as any).error);
            }
            const opts = ((response as any)?.data && Array.isArray((response as any).data.options)) ? (response as any).data.options as string[] : [];
            console.log('[Boss Dial] Options from API call:', opts);
            if (!opts || opts.length === 0) {
                console.warn('[Boss Dial] API returned empty options. Response:', (response as any)?.data);
            }

            // Store usage data from API response
            if ((response as any)?.data?.usage) {
                const usage = (response as any).data.usage;
                chrome.storage.local.set({
                    dailyUsage: {
                        dailyUsed: usage.dailyUsed || 0,
                        dailyLimit: usage.dailyLimit || 50,
                        remaining: usage.remaining || 0
                    }
                });
                log('Updated usage stats', usage);
            }

            return opts;
        };

        // Normalizers to compare and display distinct suggestions
        const stripOuterQuotes = (s: string) => s.replace(/^\s*["']|["']\s*$/g, '');
        const normalize = (s: string) => stripOuterQuotes(s).trim().replace(/[.!?]+$/, '').toLowerCase().replace(/\s+/g, ' ');
        const toDisplay = (s: string) => stripOuterQuotes(s).trim();

        // Helper to split accidentally combined responses (e.g. "Option 1" "Option 2")
        const splitCombinedResponse = (s: string): string[] => {
            // Look for pattern: "text" "text" OR "text"\n"text"
            // This regex matches a closing quote, optional whitespace/newline, and an opening quote
            if (s.match(/["']\s*[\r\n]*\s*["']/)) {
                // Split by the gap between quotes, keeping the content
                // We'll just use a simple regex to extract all quoted parts
                const matches = s.match(/["']([^"']+)["']/g);
                if (matches && matches.length > 1) {
                    return matches.map(m => stripOuterQuotes(m));
                }
            }
            return [s];
        };

        // Collect up to two distinct options, retrying briefly if duplicates
        const unique: string[] = [];
        const seen = new Set<string>();
        let attempts = 0;
        while (unique.length < 2 && attempts < 3) {
            const batch = await callApiOnce();
            for (const raw of batch) {
                // Handle potential combined responses
                const parts = splitCombinedResponse(raw);
                for (const part of parts) {
                    const norm = normalize(part);
                    if (!norm) continue;
                    if (!seen.has(norm)) {
                        seen.add(norm);
                        unique.push(toDisplay(part));
                    }
                    if (unique.length >= 2) break;
                }
                if (unique.length >= 2) break;
            }
            attempts++;
        }

        // API response logging and error handling are performed within callApiOnce()

        // Log the actual options we received
        // Raw logging now occurs within callApiOnce; unique set is logged below

        if (unique.length > 0) {
            console.log('[Boss Dial] Got rewrite options (deduped):', unique);
            console.log('[Boss Dial] Mode used for rewrite:', mode);
            showNotification('Received suggestions from API successfully', 'success');
            // Always update in place if popover exists
            const existing = document.querySelector('.bossdial-popover') as HTMLElement | null;
            if (existing) {
                // Update existing popover in place - NEVER recreate
                const texts = Array.from(existing.querySelectorAll('.bd-card-text')) as HTMLElement[];
                const loaders = Array.from(existing.querySelectorAll('.bd-card-loader')) as HTMLElement[];

                unique.forEach((opt: string, idx: number) => {
                    if (texts[idx]) {
                        const clean = opt.replace(/^[(\"\")']|[(\"\")']$/g, '').replace(/^[\"']|[\"']$/g, '');
                        texts[idx].textContent = clean;
                        texts[idx].style.opacity = '1'; // Restore full opacity
                    }
                    if (loaders[idx]) {
                        loaders[idx].style.display = 'none'; // Hide spinner
                    }
                });

                // Fix: Ensure ALL loaders are hidden, even if fewer options returned
                loaders.forEach((loader, idx) => {
                    if (idx >= unique.length) {
                        loader.style.display = 'none';
                        // clear text if no option for this card
                        if (texts[idx]) texts[idx].textContent = '';
                    }
                });

                // Clear loading state
                existing.querySelectorAll('.bd-error').forEach(el => el.remove());
                existing.querySelectorAll('.bd-card').forEach(el => {
                    el.classList.remove('loading');
                    // Fix: Re-enable buttons that were disabled during loading
                    el.querySelectorAll('button').forEach(btn => {
                        if (btn.dataset.action === 'replace' || btn.dataset.action === 'copy') {
                            btn.disabled = false;
                        }
                    });
                });
                console.log('[Boss Dial] Updated suggestions in place without recreating UI');
            } else {
                // No existing popover - create new one (first time only)
                showRewriteOptions(unique, targetEl, selectedText);
            }
        } else {
            console.error('[Boss Dial] No options in response. Details:', {
                responseData: 'No unique options',
                responseRawData: 'none',
                rawResponse: 'none',
                mode: mode,
                textLength: selectedText?.length || 0,
                textSample: selectedText ? selectedText.substring(0, 30) + '...' : 'empty',
                responseStatus: 'n/a',
                responseStatusText: 'n/a'
            });

            // Clear loading state when no options returned
            const existing = document.querySelector('.bossdial-popover') as HTMLElement | null;
            if (existing) {
                const texts = Array.from(existing.querySelectorAll('.bd-card-text')) as HTMLElement[];
                const loaders = Array.from(existing.querySelectorAll('.bd-card-loader')) as HTMLElement[];
                texts.forEach(t => t.style.opacity = '1');
                loaders.forEach(l => l.style.display = 'none');
                existing.querySelectorAll('.bd-card').forEach(el => el.classList.remove('loading'));
            }

            showNotification('No rewrite options from API. Check console for details.', 'error');
        }

    } catch (error: unknown) {
        console.error('[Boss Dial] Rewrite error:', error);
        const err = error as Error;
        console.error('[Boss Dial] Full error details:', {
            message: err.message,
            stack: err.stack,
            name: err.name
        });

        // Clear loading state on error
        const existing = document.querySelector('.bossdial-popover') as HTMLElement | null;
        if (existing) {
            const texts = Array.from(existing.querySelectorAll('.bd-card-text')) as HTMLElement[];
            const loaders = Array.from(existing.querySelectorAll('.bd-card-loader')) as HTMLElement[];
            texts.forEach(t => t.style.opacity = '1');
            loaders.forEach(l => l.style.display = 'none');
            existing.querySelectorAll('.bd-card').forEach(el => {
                el.classList.remove('loading');
                // Fix: Re-enable buttons on error
                el.querySelectorAll('button').forEach(btn => {
                    if (btn.dataset.action === 'replace' || btn.dataset.action === 'copy') {
                        btn.disabled = false;
                    }
                });
            });
        }

        let errorMessage = 'Failed to rewrite text. Please try again.';

        // Check for quota exceeded (429) - show user-friendly message
        if (err.message.includes('QUOTA_EXCEEDED') || err.message.includes('429')) {
            // Try to extract usage info from error message (format: "used/limit rewrites")
            const usageMatch = err.message.match(/(\d+)\/(\d+) rewrites/);
            if (usageMatch) {
                const [, used, limit] = usageMatch;
                errorMessage = `Daily limit reached (${used}/${limit}). Resets at midnight.`;
            } else {
                errorMessage = 'Daily limit reached. Resets at midnight.';
            }
        } else if (err.message.includes('Failed to fetch')) {
            errorMessage = 'Network error. Check your internet connection.';
        } else if (err.message.includes('CORS')) {
            errorMessage = 'Connection blocked by browser. Please refresh the page.';
        } else if (err.message.includes('401') || err.message.includes('UNAUTHENTICATED')) {
            errorMessage = 'Session expired. Please sign in again.';
        } else if (err.message.includes('403')) {
            console.log('[Boss Dial] 403 Forbidden - possible causes:');
            console.log('- Invalid/expired auth token');
            console.log('- User not authorized');
            console.log('- Server-side policy');
            errorMessage = 'Access denied. Please sign in again.';
        } else if (err.message.includes('API Error:')) {
            // Generic API error - show simple message, log details
            errorMessage = 'Service temporarily unavailable. Please try again.';
            console.error('[Boss Dial] API Error details:', err.message);
        }

        showNotification(errorMessage, 'error');
    }
}

// Calculate optimal position for overlay
function calculateOptimalPosition(targetEl: HTMLElement, overlayWidth = 400, overlayHeight = 380) {
    const rect = targetEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    // Layout constants
    const margin = 10;   // viewport margin
    const gap = 8;       // gap between textbox and popup

    console.log('[Boss Dial] Target element position:', {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        viewport: { width: viewportWidth, height: viewportHeight }
    });

    // Prefer ABOVE the textbox, aligned to its right edge
    let left = rect.right + scrollX - overlayWidth;
    left = Math.max(scrollX + margin, Math.min(scrollX + viewportWidth - overlayWidth - margin, left));

    const preferredTopAbove = rect.top + scrollY - overlayHeight - gap;
    const canFitAbove = preferredTopAbove >= scrollY + margin;

    if (canFitAbove) {
        const pos = { left, top: preferredTopAbove, placement: 'above-right' as const };
        console.log('[Boss Dial] Positioning popover above the textbox:', pos);
        return pos;
    }

    // Fallback: place BELOW the textbox if not enough space above
    const preferredTopBelow = rect.bottom + scrollY + gap;
    const canFitBelow = preferredTopBelow + overlayHeight <= scrollY + viewportHeight - margin;
    if (canFitBelow) {
        const pos = { left, top: preferredTopBelow, placement: 'below-right' as const };
        console.log('[Boss Dial] Not enough space above; placing below:', pos);
        return pos;
    }

    // Last resort: clamp within viewport (may overlap slightly but stays visible)
    const clampedTop = Math.max(scrollY + margin, Math.min(scrollY + viewportHeight - overlayHeight - margin, preferredTopAbove));
    const pos = { left, top: clampedTop, placement: 'clamped' as const };
    console.log('[Boss Dial] Using clamped position for overlay:', pos);
    return pos;
}

// Show rewrite options with beautiful dial UI
function showRewriteOptions(options: string[], targetEl: HTMLElement, originalText = '') {
    // Safety check: ensure no multiple popovers exist
    const existingPopovers = document.querySelectorAll('.bossdial-popover');
    if (existingPopovers.length > 0) {
        console.log('[Boss Dial] Removing existing popovers before creating new one. Count:', existingPopovers.length);
        forceRemoveAllPopovers();
    }

    removeExistingOptions();

    // Capture the current selection range so it persists across mode switches
    let selectionStart = 0;
    let selectionEnd = 0;
    let selectionRange: Range | null = null;

    if (targetEl instanceof HTMLTextAreaElement || targetEl instanceof HTMLInputElement) {
        selectionStart = targetEl.selectionStart || 0;
        selectionEnd = targetEl.selectionEnd || 0;
        console.log('[Boss Dial] Captured input selection:', { selectionStart, selectionEnd });
    } else {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            selectionRange = selection.getRangeAt(0).cloneRange();
            console.log('[Boss Dial] Captured contenteditable selection range');
        }
    }

    // Add CSS for mode visuals and button styling
    const styleEl = document.createElement('style');
    styleEl.textContent = `
        /* Enable pointer events for interactive elements */
        .bossdial-popover * {
            pointer-events: auto;
        }
        
        .bd-chip.ns.selected {
            background-color: #F97316 !important; /* Orange background for No-Nonsense when selected */
            color: white !important;
        }
        
        /* Subtle pulse/glow for No‑Nonsense mode (no emojis) */
        @keyframes nn-glow {
            0%   { filter: drop-shadow(0 0 4px rgba(255, 87, 0, 0.55)); }
            50%  { filter: drop-shadow(0 0 10px rgba(255, 87, 0, 0.9)); }
            100% { filter: drop-shadow(0 0 4px rgba(255, 87, 0, 0.55)); }
        }
        .bd-gauge { position: relative; }
        .bd-gauge.nn-active .color-arc {
            animation: nn-glow 1.4s ease-in-out infinite, nn-micro 0.09s steps(2, end) infinite;
        }
        .bd-gauge .needle { transition: transform 0.3s ease; }
        /* Heat overlay behind the arc */
        .bd-gauge .nn-heat {
            position: absolute;
            left: 0;
            top: -10px;
            width: 140px; /* match SVG width */
            height: 90px; /* slightly taller for glow */
            pointer-events: none;
            background: radial-gradient(ellipse at 50% 90%, rgba(255,140,0,0.35) 0%, rgba(255,80,0,0.18) 35%, rgba(255,80,0,0) 75%);
            filter: blur(14px) saturate(1.15);
            opacity: 0.85;
            animation: heat-flicker 1.1s ease-in-out infinite;
        }
        @keyframes heat-flicker {
            0% { transform: translateY(0px) scale(1); opacity: 0.75; }
            50% { transform: translateY(-1px) scale(1.02); opacity: 0.92; }
            100% { transform: translateY(0px) scale(1); opacity: 0.8; }
        }
        @keyframes nn-micro {
            0% { opacity: 0.96; }
            100% { opacity: 1; }
        }
    `;
    document.head.appendChild(styleEl);

    // Create beautiful popover with dial
    const root = document.createElement('div');
    root.className = 'bossdial-popover';
    // ARIA semantics
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Boss Dial – rewrite suggestions');

    // Calculate approximate content height - increased for always-visible modes
    const estimatedHeight = 380; // Increased from 300 to account for mode buttons
    const maxWidth = 320;

    Object.assign(root.style, {
        position: 'fixed',
        maxWidth: `${Math.max(260, Math.min(320, window.innerWidth - 16))}px`,
        width: 'calc(min(320px, 100vw - 16px))',
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        boxShadow: '0 12px 28px rgba(0,0,0,0.14)',
        padding: '12px',
        zIndex: '2147483647',
        opacity: '0',
        transform: 'scale(0.95)',
        transition: 'opacity 0.2s ease, transform 0.2s ease', // Only animate opacity and scale, not position
        visibility: 'hidden',
        pointerEvents: 'none' // Allow clicks to pass through non-interactive areas
    });

    // Positioning: compute using actual rendered size and keep updated
    const posCleanupFns: Array<() => void> = [];
    let isUpdatingContent = false; // Flag to prevent repositioning during content updates

    const recalcPosition = () => {
        // Don't reposition while updating content to prevent bouncing
        if (isUpdatingContent) return;

        const rect = targetEl.getBoundingClientRect();
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;
        const margin = 10;
        const safeGap = 16; // ensure clear separation from textbox (accounts for shadow)
        const rootRect = root.getBoundingClientRect();
        let left = rect.right + scrollX - rootRect.width;
        // Align to right edge; clamp to viewport
        left = Math.max(scrollX + margin, Math.min(scrollX + window.innerWidth - rootRect.width - margin, left));
        // Always place fully above the textbox, even if it goes near/above the viewport top
        const top = rect.top + scrollY - rootRect.height - safeGap;
        root.style.left = `${left}px`;
        root.style.top = `${top}px`;
        console.log('[Boss Dial] Popover positioned (above-right):', { top, left, rootW: rootRect.width, rootH: rootRect.height });
    };
    // Initial position after append
    recalcPosition();
    // Update on scroll/resize only (not on content changes)
    const onScroll = () => recalcPosition();
    const onResize = () => recalcPosition();
    window.addEventListener('scroll', onScroll, { passive: true, capture: true } as any);
    window.addEventListener('resize', onResize);
    posCleanupFns.push(() => window.removeEventListener('scroll', onScroll, true));
    posCleanupFns.push(() => window.removeEventListener('resize', onResize));
    // Observe target element changes only (not root to avoid repositioning on content update)
    const posObsTarget = new ResizeObserver(() => recalcPosition());
    posObsTarget.observe(targetEl);
    posCleanupFns.push(() => { try { posObsTarget.disconnect(); } catch { } });

    // Beautiful UI with dial and cards
    root.innerHTML = `
        <div class="bd-header">
            <div class="bd-title">Boss Dial</div>
            <div class="bd-badge">AI Rewrite</div>
        </div>
        
        <div class="bd-controls">
            <div class="bd-modes">
                <button class="bd-chip pf" data-mode="polite-firm">Polite Firm</button>
                <button class="bd-chip cf selected" data-mode="confident">Confident</button>
                <button class="bd-chip ns" data-mode="no-nonsense">No‑Nonsense</button>
            </div>
            <div class="bd-gauge">
                <svg width="140" height="70" viewBox="0 0 140 70">
                    <g class="ring">
                        <!-- Replace full circle with just the top half circle arc -->
                        <path d="M25 70 A45 45 0 0 1 115 70" fill="none" stroke="#E5E7EB" stroke-width="8" stroke-linecap="round"/>
                        <!-- Colored arc for the gauge indicator -->
                        <path class="color-arc" d="M25 70 A45 45 0 0 1 115 70" fill="none" stroke="#4F46E5" stroke-width="8" stroke-linecap="round"/>
                    </g>
                    <g class="needle" style="transform: rotate(-30deg)">
                        <!-- Extended needle that goes all the way to the end of the arc -->
                        <line x1="70" y1="70" x2="70" y2="25" stroke="#4F46E5" stroke-width="3" stroke-linecap="round"/>
                        <!-- Add a slight widening at the end for better visibility -->
                        <circle cx="70" cy="25" r="2" fill="#4F46E5"/>
                        <!-- Base cap -->
                        <circle cx="70" cy="70" r="4" class="cap"/>
                    </g>
                    <!-- Tick marks at the ends and middle of the half circle -->
                    <line x1="25" y1="70" x2="30" y2="70" class="tick"/>
                    <line x1="110" y1="70" x2="115" y2="70" class="tick"/>
                    <line x1="70" y1="25" x2="70" y2="30" class="tick"/>
                </svg>
            </div>
        </div>
        
        <div class="bd-options">
            ${options.map((option: string, index: number) => {
        const cleanOption = option.replace(/^["']|["']$/g, '');
        return `
                    <div class="bd-card" data-option="${index}">
                        <div class="bd-card-content">
                            <div class="bd-card-text">${cleanOption}</div>
                            <div class="bd-card-loader" style="display: none;">
                                <div class="bd-spinner"></div>
                            </div>
                        </div>
                        <div class="bd-card-actions">
                            <button class="btn" data-action="replace" data-option="${index}">Replace</button>
                            <button class="btn secondary" data-action="copy" data-option="${index}">Copy</button>
                        </div>
                    </div>
                `;
    }).join('')}
        </div>
        
        <div style="margin-top: 12px; text-align: center; display: flex; gap: 8px; justify-content: center;">
            <button class="btn" id="regenerateOptions" style="font-size: 12px; padding: 6px 12px;">🔄 Regenerate</button>
            <button class="btn secondary" id="closePopover" style="font-size: 12px; padding: 6px 12px;">✕ Close</button>
        </div>
    `;

    document.body.appendChild(root);

    // Basic focus trap and keyboard navigation
    const focusables = Array.from(root.querySelectorAll<HTMLElement>('.bd-chip, .btn'));
    let focusIndex = 0;
    const focusAt = (i: number) => {
        if (!focusables.length) return;
        focusIndex = Math.max(0, Math.min(i, focusables.length - 1));
        try { focusables[focusIndex].focus(); } catch { }
    };
    // Initial focus to the selected chip or first control
    const selectedChip = root.querySelector<HTMLElement>('.bd-chip.selected') || focusables[0];
    if (selectedChip) { try { selectedChip.focus(); } catch { } }
    root.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const dir = (e.shiftKey ? -1 : 1);
            focusAt(focusIndex + dir);
        }
        if (e.key === 'ArrowRight') { e.preventDefault(); focusAt(focusIndex + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); focusAt(focusIndex - 1); }
        if (e.key === 'Enter') {
            const el = focusables[focusIndex];
            if (el instanceof HTMLButtonElement) el.click();
        }
        if (e.key === 'Escape') {
            // Close popover
            fabClickInProgress = false;
            removeExistingOptions();
        }
    }, true);

    // --- DEBUG ENHANCEMENTS START ---
    const debugId = Date.now();
    // Reduce noise: keep one creation log
    console.log(`[Boss Dial] Popover opened (${options.length} options)`);

    // Observe unexpected removal
    const removalObserver = new MutationObserver((mutations) => {
        mutations.forEach(m => {
            m.removedNodes.forEach(node => {
                if (node === root) {
                    console.log(`[Boss Dial] Popover removed`, {
                        mutationType: m.type,
                        removedNodes: m.removedNodes.length,
                        stack: new Error('Removal trace').stack
                    });
                }
            });
        });
    });
    removalObserver.observe(document.body, { childList: true });
    // Clean observer when overlay closed
    const originalRemoveExistingOptions = removeExistingOptions;
    // Monkey patch to add logging
    (removeExistingOptions as any) = function patchedRemoveExistingOptions() {
        console.log(`[Boss Dial] Close popover`);
        originalRemoveExistingOptions();
        try { removalObserver.disconnect(); } catch { }
        // Cleanup positioning listeners/observers
        try { posCleanupFns.forEach(fn => fn()); posCleanupFns.length = 0; } catch { }
    };
    // --- DEBUG ENHANCEMENTS END ---

    // Helper: mark current popover as loading or ready
    function setPopoverLoading(isLoading: boolean) {
        // Prevent repositioning during content updates
        isUpdatingContent = isLoading;

        const cards = Array.from(root.querySelectorAll('.bd-card')) as HTMLElement[];
        cards.forEach((card) => {
            const textEl = card.querySelector('.bd-card-text') as HTMLElement | null;
            const loaderEl = card.querySelector('.bd-card-loader') as HTMLElement | null;
            const btns = Array.from(card.querySelectorAll('button')) as HTMLButtonElement[];

            card.classList.toggle('loading', isLoading);
            btns.forEach((b) => (b.disabled = isLoading && (b.dataset.action === 'replace' || b.dataset.action === 'copy')));

            // Show/hide spinner overlay - keep text visible but slightly dimmed
            if (isLoading) {
                if (loaderEl) loaderEl.style.display = 'flex';
                if (textEl) textEl.style.opacity = '0.6';
            } else {
                if (loaderEl) loaderEl.style.display = 'none';
                if (textEl) textEl.style.opacity = '1';
            }
        });
        // Remove any existing error banners when reloading
        root.querySelectorAll('.bd-error').forEach((el) => el.remove());
    }

    // Helper: update existing cards' text in place; return true if updated, false if structure mismatch
    function updatePopoverOptionsInPlace(newOptions: string[]): boolean {
        const textNodes = Array.from(root.querySelectorAll('.bd-card-text')) as HTMLElement[];
        if (textNodes.length !== newOptions.length || textNodes.length === 0) return false;
        newOptions.forEach((opt, idx) => {
            const clean = opt.replace(/^[(\"")']|[(\"")']$/g, '').replace(/^["']|["']$/g, '');
            textNodes[idx].textContent = clean;
        });
        setPopoverLoading(false);
        return true;
    }

    // Keep FAB from being removed due to input blur when interacting with the popover
    root.addEventListener('mousedown', (e) => {
        const target = e.target as HTMLElement;
        // Only prevent FAB removal and stop propagation if clicking on interactive elements (buttons)
        // This allows text selection to work normally when clicking elsewhere
        if (target.tagName === 'BUTTON' || target.closest('button')) {
            fabClickInProgress = true;
            e.stopPropagation();
            // Re-focus the original target so selection stays valid for replacements
            if (targetEl && (targetEl as HTMLElement).focus) {
                setTimeout(() => {
                    try { (targetEl as HTMLElement).focus({ preventScroll: true }); } catch { }
                }, 0);
            }
        }
    }); // Removed capture phase to prevent intercepting events outside popup

    root.addEventListener('mouseup', () => {
        // Allow a short delay before releasing so any click handlers run while protected
        setTimeout(() => { fabClickInProgress = false; }, 300); // Increased from 150 to 300
    }); // Removed capture phase

    // Ensure focus retention on the text field while interacting with the popup
    Array.from(root.querySelectorAll('button')).forEach(button => {
        button.addEventListener('mousedown', (e) => {
            // Only prevent default for button actions, not text selection
            // Don't preventDefault on mousedown as it blocks text selection in the underlying editor
            e.stopPropagation();
            fabClickInProgress = true;
            // Do not trigger mode change on mousedown to avoid double-invocation
        });

        button.addEventListener('click', (e) => {
            // Keep dialog open and focused on the text input
            // quiet
            e.stopPropagation();
            // Don't preventDefault here to allow normal text selection to work

            // Explicitly set flag to keep FAB open during button interaction
            fabClickInProgress = true;

            // Process button actions directly here to avoid relying on bubbling
            if (button.classList.contains('bd-chip') && button.dataset.mode) {
                try {
                    // Also handle in click event in case mousedown was missed

                    // Apply mode changes (let selectMode update currentMode so it can detect change)
                    selectMode(button.dataset.mode);

                    // Make sure popover remains open
                    setTimeout(() => {
                        if (targetEl && targetEl.focus) {
                            targetEl.focus({ preventScroll: true });
                        }
                    }, 0);
                } catch (err) {
                    console.error(`[Boss Dial] Error in mode button handler:`, err);
                }
            } else if (button.dataset.action === 'replace') {
                const index = parseInt(button.dataset.option || '0', 10);
                // Read current text from DOM instead of stale options array
                const card = root.querySelector(`.bd-card[data-option="${index}"]`);
                const textEl = card?.querySelector('.bd-card-text') as HTMLElement | null;
                const currentText = textEl?.textContent || '';
                if (currentText) {
                    // Use stored selection range for replacement
                    replaceTextAtStoredSelection(targetEl, currentText, selectionStart, selectionEnd, selectionRange);
                    showNotification('Text replaced!');
                }
            } else if (button.dataset.action === 'copy') {
                const index = parseInt(button.dataset.option || '0', 10);
                // Read current text from DOM instead of stale options array
                const card = root.querySelector(`.bd-card[data-option="${index}"]`);
                const textEl = card?.querySelector('.bd-card-text') as HTMLElement | null;
                const currentText = textEl?.textContent || '';
                if (currentText) {
                    navigator.clipboard.writeText(currentText);
                    showNotification('Copied to clipboard!');
                }
            } else if (button.id === 'regenerateOptions') {
                showNotification('Generating new options...');
                // Keep popover persistent; show loading state
                try { setPopoverLoading(true); } catch { }
                makeRewriteRequest(currentText, currentMode, targetEl);
            } else if (button.id === 'closePopover') {
                // Ensure guard doesn't block removal
                fabClickInProgress = false;
                removeExistingOptions();
            }

            // Don't allow focus to change until we're done
            setTimeout(() => {
                try {
                    targetEl.focus({ preventScroll: true });
                } catch (err) {
                    console.log(`[Boss Dial][DBG ${debugId}] Focus error:`, err);
                }
            }, 0);
        });
    });

    // Add mode selection functionality
    let currentMode = 'confident';
    let currentText = originalText; // Store the text for mode switching
    let modeChangeTimer: number | null = null; // debounce timer id

    function selectMode(mode: string) {
        const previousMode = currentMode;
        currentMode = mode;
        console.log(`[Boss Dial] Mode selected: ${mode} (previous: ${previousMode})`);
        // quiet

        // Update chip selection
        root.querySelectorAll('.bd-chip').forEach(chip => {
            const chipMode = (chip as HTMLElement).dataset.mode;
            const isSelected = chipMode === mode;
            chip.classList.toggle('selected', isSelected);
        });

        // Ensure popover is still in DOM
        if (!root.isConnected) {
            console.log(`[Boss Dial] Root element disconnected during mode change!`);
            return;
        }

        try {
            // Update needle position and color based mode - with defensive coding
            applyModeVisuals(mode);

            // AUTO-REGENERATE: Generate new suggestions when mode changes
            if (previousMode !== mode && currentText) {
                console.log(`[Boss Dial] Mode changed: ${previousMode} → ${mode}`);
                showNotification(`Generating ${mode} suggestions...`, 'info');

                // Debounce rapid toggles to avoid spamming the API
                if (modeChangeTimer) {
                    clearTimeout(modeChangeTimer);
                    modeChangeTimer = null;
                }
                // Clear interaction lock and show loading in existing popover (keep it persistent)
                fabClickInProgress = false;
                try { setPopoverLoading(true); } catch { }
                // Schedule API call with safety check
                modeChangeTimer = window.setTimeout(() => {
                    // Just make the request - the in-place update logic will handle it
                    makeRewriteRequest(currentText, mode, targetEl);
                    modeChangeTimer = null;
                }, 200);
            }
        } catch (error) {
            console.log(`[Boss Dial] Error in applyModeVisuals:`, error);
            // Continue execution even if visuals fail
        }

        // Store the selected mode
        console.log('[Boss Dial] Mode selected and stored:', mode);
    }

    // Helper function to remove fire animations
    function removeFireAnimations(element: HTMLElement) {
        // Backward-compatible no-op: clear any mode effects without emojis
        const gauge = element.querySelector('.bd-gauge');
        if (gauge) {
            gauge.classList.remove('nn-active');
            const heat = gauge.querySelector('.nn-heat');
            if (heat) heat.remove();
        }
        const coloredArc = element.querySelector('.color-arc') as SVGElement | null;
        if (coloredArc) coloredArc.style.filter = '';
        const needleLine = element.querySelector('.needle line');
        if (needleLine) needleLine.setAttribute('stroke', '#4F46E5');
        const needlePoint = element.querySelector('.needle circle:first-child');
        if (needlePoint) needlePoint.setAttribute('fill', '#4F46E5');
        // Remove any leftover emoji nodes if present (cleanup older versions)
        element.querySelectorAll('.fire-animation').forEach(el => el.remove());
    }

    // Separate function for visual updates to isolate any potential issues
    function applyModeVisuals(mode: string) {
        const needle = root.querySelector('.needle');
        // Get the second path element (the colored one) - index 1
        const paths = root.querySelectorAll('.ring path');
        const colorPath = paths[1]; // The second path is the colored one

        if (needle && colorPath) {
            // Add transition for smooth movement
            (needle as HTMLElement).style.transition = 'transform 0.3s ease';
            // Add transition for color changes
            (colorPath as SVGElement).style.transition = 'stroke 0.3s ease';

            switch (mode) {
                case 'polite-firm':
                    // Position at the left side of the half-circle
                    (needle as HTMLElement).style.transform = 'rotate(-60deg)';
                    // Teal color for polite-firm mode
                    colorPath.setAttribute('stroke', '#14B8A6');

                    // Remove any fire animations from previous mode
                    removeFireAnimations(root);

                    console.log(`[Boss Dial][DBG ${debugId}] Applied polite-firm visuals`);
                    break;
                case 'confident':
                    // Position in the middle of the half-circle
                    (needle as HTMLElement).style.transform = 'rotate(0deg)';
                    // Purple/blue color for confident mode
                    colorPath.setAttribute('stroke', '#4F46E5');

                    // Remove any fire animations from previous mode
                    removeFireAnimations(root);

                    console.log(`[Boss Dial][DBG ${debugId}] Applied confident visuals`);
                    break;
                case 'no-nonsense':
                    // Push the needle towards the end of the dial (near right-most tick)
                    (needle as HTMLElement).style.transform = 'rotate(90deg)';
                    // Intense orange color for no-nonsense mode - more vibrant
                    colorPath.setAttribute('stroke', '#FF5700');

                    // Make the needle color match the arc
                    const needleLine = root.querySelector('.needle line');
                    if (needleLine) {
                        needleLine.setAttribute('stroke', '#FF5700');
                    }

                    const needlePoint = root.querySelector('.needle circle:first-child');
                    if (needlePoint) {
                        needlePoint.setAttribute('fill', '#FF5700');
                    }
                    // Subtle pulse/glow on the arc; no emojis
                    const gaugeElement = root.querySelector('.bd-gauge');
                    if (gaugeElement) {
                        gaugeElement.classList.add('nn-active');
                        // add heat overlay if not present
                        if (!gaugeElement.querySelector('.nn-heat')) {
                            const heat = document.createElement('div');
                            heat.className = 'nn-heat';
                            gaugeElement.appendChild(heat);
                        }
                        const coloredArc = root.querySelector('.color-arc');
                        if (coloredArc) {
                            (coloredArc as SVGElement).style.filter = 'drop-shadow(0 0 4px rgba(255, 120, 0, 0.9))';
                        }
                    }
                    console.log(`[Boss Dial][DBG ${debugId}] Applied no-nonsense visuals - pulse/glow, needle extended`);
                    break;
            }
        }
    }

    // Add event listeners - main click handler now just for non-button elements
    root.addEventListener('click', (e) => {
        // Stop event from propagating to prevent any unexpected closures
        e.stopPropagation();

        console.log(`[Boss Dial][DBG ${debugId}] root click handler start`, {
            targetTag: (e.target as HTMLElement).tagName,
            class: (e.target as HTMLElement).className
        });

        // Only handle non-button elements here since buttons have their own direct handlers
        const target = e.target as HTMLElement;
        if (target.tagName === 'BUTTON') {
            console.log(`[Boss Dial][DBG ${debugId}] Ignoring button click in root handler (handled by direct listeners)`);
            return;
        }

        // Handle any remaining clicks on non-button elements
        console.log(`[Boss Dial][DBG ${debugId}] root click handler end (non-button element)`);
    });

    // Trigger entrance animation
    requestAnimationFrame(() => {
        root.style.visibility = 'visible';
        root.style.opacity = '1';
        root.style.transform = 'scale(1)';

        // Animate the needle
        const needle = root.querySelector('.needle');
        if (needle) {
            setTimeout(() => {
                (needle as HTMLElement).style.transform = 'rotate(30deg)';
            }, 300);
        }
    });

    // Position is computed and logged via recalcPosition()

    // Disabled auto-close during deep debugging of mode switching
    console.log('[Boss Dial][DBG] Auto-close disabled for debugging session');
}

function removeExistingOptions() {
    // If a FAB click is in progress, don't remove the popover
    if (fabClickInProgress) {
        console.log('[Boss Dial][DBG] removeExistingOptions called but fabClickInProgress=true, keeping popover open');
        return;
    }

    const overlays = document.querySelectorAll('.bossdial-popover');
    if (!overlays.length) return;
    console.log('[Boss Dial][DBG] removeExistingOptions called. Overlay count=', overlays.length, 'Stack=', new Error('trace').stack);
    overlays.forEach(overlay => {
        const el = overlay as HTMLElement;
        el.dataset.bdRemovedAt = Date.now().toString();
        el.style.opacity = '0';
        el.style.transform = 'scale(0.95)';
        setTimeout(() => {
            // Double-check fabClickInProgress again before final removal
            if (fabClickInProgress) {
                console.log('[Boss Dial][DBG] Cancelling popover removal because fabClickInProgress=true');
                el.style.opacity = '1';
                el.style.transform = 'scale(1)';
                return;
            }

            if (el.parentNode) {
                el.remove();
                console.log('[Boss Dial][DBG] Overlay node removed (animation end) id attr=', el.id || '(none)');
            }
        }, 200);
    });
}

function forceRemoveAllPopovers() {
    // Force remove all popovers immediately, ignoring fabClickInProgress flag
    // This is used to prevent multiple popovers when mode switching
    const overlays = document.querySelectorAll('.bossdial-popover');
    if (!overlays.length) return;

    console.log('[Boss Dial][DBG] forceRemoveAllPopovers called. Overlay count=', overlays.length);
    overlays.forEach(overlay => {
        const el = overlay as HTMLElement;
        if (el.parentNode) {
            el.remove();
            console.log('[Boss Dial][DBG] Popover forcibly removed');
        }
    });
}

// Replace text at stored selection (used after mode switches when selection may be lost)
function replaceTextAtStoredSelection(
    element: HTMLElement,
    newText: string,
    storedStart: number,
    storedEnd: number,
    storedRange: Range | null
) {
    // Slack: prefer execCommand to trigger app handlers and preserve behavior
    try {
        if (isSlack()) {
            const undo = replaceSelectionInSlack(newText);
            if (undo) return; // already handled
        }
    } catch { }

    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
        // Use stored selection positions
        const start = storedStart;
        const end = storedEnd;
        const value = inputElement.value;
        inputElement.value = value.slice(0, start) + newText + value.slice(end);
        inputElement.selectionStart = inputElement.selectionEnd = start + newText.length;
        inputElement.dispatchEvent(new Event('input', { bubbles: true }));
        console.log('[Boss Dial] Replaced text using stored selection:', { start, end, newText });
        return;
    }

    // For contenteditable, try to use stored range
    if (storedRange && element.contains(storedRange.commonAncestorContainer)) {
        try {
            storedRange.deleteContents();
            storedRange.insertNode(document.createTextNode(newText));
            element.dispatchEvent(new Event('input', { bubbles: true }));
            console.log('[Boss Dial] Replaced text using stored range');
            return;
        } catch (e) {
            console.warn('[Boss Dial] Failed to use stored range:', e);
        }
    }

    // Fallback to current selection
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (element.contains(range.commonAncestorContainer)) {
            range.deleteContents();
            range.insertNode(document.createTextNode(newText));
            selection.removeAllRanges();
            element.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
}

// Replace selected text (original function, kept for backward compatibility)
function replaceSelectedText(element: HTMLElement, newText: string) {
    // Slack: prefer execCommand to trigger app handlers and preserve behavior
    try {
        if (isSlack()) {
            const undo = replaceSelectionInSlack(newText);
            if (undo) return; // already handled
        }
    } catch { }

    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
        const start = inputElement.selectionStart || 0;
        const end = inputElement.selectionEnd || 0;
        const value = inputElement.value;
        inputElement.value = value.slice(0, start) + newText + value.slice(end);
        inputElement.selectionStart = inputElement.selectionEnd = start + newText.length;
        inputElement.dispatchEvent(new Event('input', { bubbles: true }));
        return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (element.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(document.createTextNode(newText));
        selection.removeAllRanges();

        // Trigger input event for contenteditable elements
        element.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

// Initialize on page load
function init() {
    console.log('[Boss Dial] Initializing content script...');

    // Check if extension context is valid
    try {
        if (!chrome.storage) {
            console.error('[Boss Dial] Extension context invalid - please refresh the page');
            showNotification('Boss Dial: Please refresh the page after extension update');
            return;
        }
    } catch (error) {
        console.error('[Boss Dial] Extension context check failed:', error);
        showNotification('Boss Dial: Please refresh the page after extension update');
        return;
    }

    checkAuthState().then(authenticated => {
        if (authenticated) {
            console.log('[Boss Dial] User authenticated, starting editor detection');
            detectEditors();
        } else {
            console.log('[Boss Dial] User not authenticated, FAB will not appear');
        }
    });
}

// Listen for auth changes
chrome.storage.onChanged.addListener((changes: any, namespace: string) => {
    if (namespace !== 'local') return;
    if (!(changes.isAuthenticated || changes.userEmail || changes.idToken)) return;

    const previous = isAuthenticated;
    console.log('[Boss Dial] Auth state changed, re-checking...', changes, { previous });

    try {
        chrome.storage.local.get(['isAuthenticated', 'userEmail', 'idToken'], (result: any) => {
            if (chrome.runtime.lastError) {
                console.error('[Boss Dial] Error reading auth from storage:', chrome.runtime.lastError);
                return;
            }

            const authenticated = !!(result?.isAuthenticated && result?.userEmail && result?.idToken);
            console.log('[Boss Dial] Auth recomputed from storage:', { authenticated, email: result?.userEmail, hasToken: !!result?.idToken });

            if (authenticated && !previous) {
                console.log('[Boss Dial] User just authenticated, starting editor detection');
                detectEditors();

                // If a field is already focused, re-fire focusin so the FAB shows immediately
                const active = document.activeElement as HTMLElement | null;
                if (active) {
                    try {
                        const evt = new Event('focusin', { bubbles: true, cancelable: true });
                        active.dispatchEvent(evt);
                    } catch (e) {
                        console.log('[Boss Dial] Unable to dispatch synthetic focusin:', e);
                    }
                }
            } else if (!authenticated && previous) {
                console.log('[Boss Dial] User logged out, removing FAB');
                removeExistingFab();
            }

            isAuthenticated = authenticated;
        });
    } catch (err) {
        console.error('[Boss Dial] Failed to process auth change:', err);
    }
});

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
