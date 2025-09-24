// Boss Dial - Simple Content Script for FAB injection
console.log('[Boss Dial] Content script loaded');

const FAB_CLASS = 'bossdial-fab';
let currentFabCleanup = null;
let isAuthenticated = false;
let fabClickInProgress = false; // Flag to prevent FAB removal during click

// Check authentication state
async function checkAuthState() {
    try {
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
        if (error.message.includes('Extension context invalidated')) {
            console.log('[Boss Dial] Extension was reloaded - please refresh the page to use Boss Dial');
            showNotification('Boss Dial: Please refresh the page after extension update');
        }
        
        return false;
    }
}

// Detect editable elements
function detectEditors() {
    const selectors = [
        'textarea',
        'input[type="text"]',
        'input[type="email"]',
        '[contenteditable="true"]',
        '[role="textbox"]',
        '.ql-editor', // Quill editor
        '.ace_editor', // Ace editor
        '.CodeMirror', // CodeMirror
        '[data-qa="message_input"]', // Slack
        '.notranslate', // Gmail compose
    ];

    function handleFocus(event) {
        const element = event.target;
        console.log('[Boss Dial] Element focused:', element.tagName, element.className);
        
        // Don't inject new FAB if click is in progress
        if (fabClickInProgress) {
            console.log('[Boss Dial] FAB click in progress, skipping new injection');
            return;
        }
        
        // Check if it's an editable element
        if (selectors.some(selector => element.matches(selector)) || 
            element.isContentEditable) {
            console.log('[Boss Dial] Editable element detected, checking auth...');
            
            checkAuthState().then(authenticated => {
                if (authenticated) {
                    console.log('[Boss Dial] User authenticated, injecting FAB');
                    injectFab(element);
                } else {
                    console.log('[Boss Dial] User not authenticated, FAB not shown');
                }
            });
        }
    }

    function handleBlur() {
        // Don't remove FAB if click is in progress
        if (fabClickInProgress) {
            console.log('[Boss Dial] FAB click in progress, keeping FAB active');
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
function injectFab(targetEl) {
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

    // Position FAB near the target element
    Object.assign(fab.style, {
        position: 'fixed',
        top: `${Math.max(0, rect.bottom - 36)}px`,
        left: `${Math.min(window.innerWidth - 44, rect.right - 36)}px`,
        width: '36px',
        height: '36px',
        borderRadius: '18px',
        border: '2px solid #4F46E5',
        background: '#FFFFFF',
        boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        zIndex: '2147483647',
        transition: 'all 0.2s ease',
        userSelect: 'none',
        pointerEvents: 'auto',
    });

    fab.addEventListener('mouseenter', () => {
        console.log('[Boss Dial] FAB mouseenter');
        fab.style.transform = 'scale(1.1)';
        fab.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
    });

    fab.addEventListener('mouseleave', () => {
        console.log('[Boss Dial] FAB mouseleave');
        fab.style.transform = 'scale(1)';
        fab.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
    });

    const onClick = async (ev) => {
        console.log('[Boss Dial] FAB onClick handler called!', ev);
        ev.stopPropagation();
        ev.preventDefault();
        ev.stopImmediatePropagation(); // Prevent any other handlers
        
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
            console.log('[Boss Dial] No text selected, using test text for demo');
            // For testing purposes, use demo text if nothing is selected
            selectedText = "please investigate this at your earliest convenience";
            showNotification('Using demo text for testing');
        }
        
        console.log('[Boss Dial] Starting rewrite process...');
        
        // Show loading state
        fab.innerHTML = '⏳';
        fab.style.pointerEvents = 'none';
        
        try {
            // Get auth data
            const result = await chrome.storage.local.get(['idToken', 'userEmail']);
            console.log('[Boss Dial] Got auth data for API call');
            
            console.log('[Boss Dial] Making API request via background script...');
            console.log('[Boss Dial] Request payload:', {
                input: selectedText,
                mode: 'confident'
            });
            
            // Use background script to make the API call
            const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({
                    type: 'API_CALL',
                    url: 'https://reply-like-a-boss.vercel.app/api/rewrite',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${result.idToken}`,
                        'x-invite-code': 'BD-7XQ9-2MHT'  // Add invite code
                    },
                    body: {
                        input: selectedText,  // Changed from 'text' to 'input'
                        mode: 'confident'     // Changed from 'tone' to 'mode'
                    }
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(response);
                    }
                });
            });
            
            console.log('[Boss Dial] Background API Response:', response);
            
            if (response.error) {
                throw new Error(response.error);
            }
            
            if (response.data && response.data.options && response.data.options.length > 0) {
                console.log('[Boss Dial] Got rewrite options:', response.data.options);
                showRewriteOptions(response.data.options, targetEl);
            } else {
                console.log('[Boss Dial] No options in response:', response.data);
                showNotification('No rewrite options available');
            }
            
        } catch (error) {
            console.error('[Boss Dial] Rewrite error:', error);
            console.error('[Boss Dial] Full error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            let errorMessage = 'Failed to rewrite text. Please try again.';
            
            if (error.message.includes('Failed to fetch')) {
                errorMessage = 'Network error: Cannot reach API server. Check your internet connection.';
            } else if (error.message.includes('CORS')) {
                errorMessage = 'CORS error: API blocked by browser security.';
            } else if (error.message.includes('401')) {
                errorMessage = 'Authentication failed. Please sign out and sign in again.';
            } else if (error.message.includes('403')) {
                console.log('[Boss Dial] 403 Forbidden - possible causes:');
                console.log('- Invalid Firebase token');
                console.log('- User not authorized');
                console.log('- API rate limiting');
                console.log('- Missing invite code');
                errorMessage = 'Access denied (403). You may need an invite code or your session expired.';
            } else if (error.message.includes('API Error:')) {
                errorMessage = `API Error: ${error.message}. Check browser console for details.`;
            } else if (error.message.includes('403')) {
                errorMessage = 'Access denied. Check your invite code or API permissions.';
            }
            
            showNotification(errorMessage);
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
        e.preventDefault();
    });
    
    fab.addEventListener('mouseup', (e) => {
        console.log('[Boss Dial] FAB mouseup event', e);
        e.stopPropagation();
        e.preventDefault();
        
        // Trigger click handler directly
        setTimeout(() => {
            console.log('[Boss Dial] Triggering click from mouseup');
            onClick(e);
        }, 10);
    });
    
    fab.addEventListener('pointerdown', (e) => {
        console.log('[Boss Dial] FAB pointerdown event', e);
        e.stopPropagation();
        e.preventDefault();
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
        fab.style.top = `${Math.max(0, r.bottom - 36)}px`;
        fab.style.left = `${Math.min(window.innerWidth - 44, r.right - 36)}px`;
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
function getSelectedText(element) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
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
function showNotification(message) {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #333;
        color: white;
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 2147483647;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Calculate optimal position for overlay
function calculateOptimalPosition(targetEl, overlayWidth = 400, overlayHeight = 200) {
    const rect = targetEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    
    // Preferred positions in order of priority
    const positions = [
        // Below target (default)
        {
            top: rect.bottom + scrollY + 10,
            left: Math.max(10, Math.min(rect.left + scrollX, viewportWidth - overlayWidth - 10)),
            placement: 'below'
        },
        // Above target
        {
            top: rect.top + scrollY - overlayHeight - 10,
            left: Math.max(10, Math.min(rect.left + scrollX, viewportWidth - overlayWidth - 10)),
            placement: 'above'
        },
        // Right of target
        {
            top: Math.max(10, Math.min(rect.top + scrollY, viewportHeight - overlayHeight - 10)),
            left: rect.right + scrollX + 10,
            placement: 'right'
        },
        // Left of target
        {
            top: Math.max(10, Math.min(rect.top + scrollY, viewportHeight - overlayHeight - 10)),
            left: rect.left + scrollX - overlayWidth - 10,
            placement: 'left'
        },
        // Center of viewport (fallback)
        {
            top: (viewportHeight - overlayHeight) / 2 + scrollY,
            left: (viewportWidth - overlayWidth) / 2 + scrollX,
            placement: 'center'
        }
    ];
    
    // Check each position to see if it fits in viewport
    for (const pos of positions) {
        const fitsHorizontally = pos.left >= scrollX + 10 && 
                                pos.left + overlayWidth <= scrollX + viewportWidth - 10;
        const fitsVertically = pos.top >= scrollY + 10 && 
                              pos.top + overlayHeight <= scrollY + viewportHeight - 10;
        
        if (fitsHorizontally && fitsVertically) {
            console.log(`[Boss Dial] Using ${pos.placement} position for overlay`);
            return pos;
        }
    }
    
    // Fallback to center position
    console.log('[Boss Dial] Using fallback center position for overlay');
    return positions[positions.length - 1];
}

// Show rewrite options with beautiful dial UI
function showRewriteOptions(options, targetEl) {
    removeExistingOptions();
    
    // Create beautiful popover with dial
    const root = document.createElement('div');
    root.className = 'bossdial-popover';
    
    // Calculate approximate content height
    const estimatedHeight = 300; // Fixed height for the beautiful UI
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
        transition: 'all 0.2s ease',
        visibility: 'hidden'
    });

    // Calculate optimal position
    const position = calculateOptimalPosition(targetEl, maxWidth, estimatedHeight);
    root.style.top = `${position.top}px`;
    root.style.left = `${position.left}px`;

    // Beautiful UI with dial and cards
    root.innerHTML = `
        <div class="bd-header">
            <div class="bd-title">Boss Dial</div>
            <div class="bd-badge">AI Rewrite</div>
        </div>
        
        <div class="bd-controls">
            <div class="bd-modes">
                <button class="bd-chip cf selected" data-mode="confident">Confident</button>
            </div>
            <div class="bd-gauge">
                <svg width="140" height="80" viewBox="0 0 140 80">
                    <g class="ring">
                        <circle cx="70" cy="70" r="45" fill="none" stroke="#E5E7EB" stroke-width="8"/>
                        <path d="M25 70 A45 45 0 0 1 115 70" fill="none" stroke="#4F46E5" stroke-width="8" stroke-linecap="round"/>
                    </g>
                    <g class="needle" style="transform: rotate(-30deg)">
                        <line x1="70" y1="70" x2="70" y2="35" stroke="#4F46E5" stroke-width="3" stroke-linecap="round"/>
                        <circle cx="70" cy="70" r="4" class="cap"/>
                    </g>
                    <line x1="25" y1="70" x2="30" y2="70" class="tick"/>
                    <line x1="110" y1="70" x2="115" y2="70" class="tick"/>
                    <line x1="70" y1="25" x2="70" y2="30" class="tick"/>
                </svg>
            </div>
        </div>
        
        <div class="bd-options">
            ${options.map((option, index) => {
                const cleanOption = option.replace(/^["']|["']$/g, '');
                return `
                    <div class="bd-card" data-option="${index}">
                        <div class="bd-card-text">${cleanOption}</div>
                        <div class="bd-card-actions">
                            <button class="btn" data-action="replace" data-option="${index}">Replace</button>
                            <button class="btn secondary" data-action="copy" data-option="${index}">Copy</button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
        
        <div style="margin-top: 12px; text-align: center;">
            <button class="btn secondary" id="closePopover" style="font-size: 12px; padding: 6px 12px;">✕ Close</button>
        </div>
    `;

    document.body.appendChild(root);

    // Add event listeners
    root.addEventListener('click', (e) => {
        const target = e.target;
        
        if (target.dataset.action === 'replace') {
            const index = parseInt(target.dataset.option || '0');
            const cleanOption = options[index].replace(/^["']|["']$/g, '');
            replaceSelectedText(targetEl, cleanOption);
            removeExistingOptions();
            showNotification('Text replaced!');
        } else if (target.dataset.action === 'copy') {
            const index = parseInt(target.dataset.option || '0');
            const cleanOption = options[index].replace(/^["']|["']$/g, '');
            navigator.clipboard.writeText(cleanOption);
            showNotification('Copied to clipboard!');
        } else if (target.id === 'closePopover') {
            removeExistingOptions();
        }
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
                needle.style.transform = 'rotate(30deg)';
            }, 300);
        }
    });
    
    console.log(`[Boss Dial] Beautiful rewrite options displayed at position: top=${position.top}px, left=${position.left}px`);
    
    // Auto-close after 15 seconds
    setTimeout(removeExistingOptions, 15000);
}

function removeExistingOptions() {
    const overlays = document.querySelectorAll('.bossdial-popover');
    overlays.forEach(overlay => {
        // Smooth exit animation
        overlay.style.opacity = '0';
        overlay.style.transform = 'scale(0.95)';
        setTimeout(() => {
            if (overlay.parentNode) {
                overlay.remove();
            }
        }, 200);
    });
}

// Replace selected text
function replaceSelectedText(element, newText) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        const start = element.selectionStart || 0;
        const end = element.selectionEnd || 0;
        const value = element.value;
        element.value = value.slice(0, start) + newText + value.slice(end);
        element.selectionStart = element.selectionEnd = start + newText.length;
        element.dispatchEvent(new Event('input', { bubbles: true }));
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
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && (changes.isAuthenticated || changes.userEmail || changes.idToken)) {
        console.log('[Boss Dial] Auth state changed, re-checking...', changes);
        checkAuthState().then(authenticated => {
            if (authenticated && !isAuthenticated) {
                console.log('[Boss Dial] User just authenticated, starting editor detection');
                detectEditors();
            } else if (!authenticated && isAuthenticated) {
                console.log('[Boss Dial] User logged out, removing FAB');
                removeExistingFab();
            }
            isAuthenticated = authenticated;
        });
    }
});

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
