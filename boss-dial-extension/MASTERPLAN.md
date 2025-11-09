# Boss Dial Extension — Frontend Masterplan

## Overview
Chrome extension that helps users rewrite messages into confident, workplace-safe tones. Provides a Grammarly-style floating action button (FAB) with an analog "dominance meter" interface offering three rewrite modes.

**Stack:** TypeScript, Vite, Chrome Extension Manifest v3, Firebase Auth  
**Repository:** boss-dial-extension

---

## Core Features

### 1. **Universal Text Detection**
- Detects text inputs across most websites (Gmail, Slack, etc.)
- Auto-shows FAB on textarea/contenteditable focus
- Site-specific adapters for complex editors

### 2. **Dominance Meter UI**
- 3 modes: Polite-Firm, Confident, No-Nonsense
- Analog needle animation
- Color-coded modes (Teal, Purple, Orange)
- Smooth, professional animations

### 3. **Rewrite Flow**
- User selects mode → API call → 2 options shown
- One-click replace into original field
- Undo capability
- Usage counter badge

### 4. **Authentication**
- Google Sign-In via Firebase Auth
- Popup-based auth flow
- Persistent session across browser restarts
- Invite code entry (when enabled)

---

## Architecture

### **Files Structure**
```
src/
├── content.ts          # Main content script, UI injection
├── background.ts       # Service worker, auth management
├── popup.ts           # Extension popup (settings, usage)
├── auth.ts            # Firebase authentication
├── detectEditors.ts   # Editor detection logic
├── selection.ts       # Text selection utilities
├── slackAdapter.ts    # Slack-specific handling
├── usage.ts           # Usage tracking (client-side)
├── rewriteMock.ts     # Mock data for demo mode
└── styles.css         # All UI styles

assets/
├── icon-16.png        # Extension icon (small)
├── icon-48.png        # Extension icon (medium)
└── icon-128.png       # Extension icon (large)

scripts/
├── build.mjs              # Vite build wrapper
├── build-popup.mjs        # Popup HTML processor
└── remove-debug-logs.mjs  # Strip debug logs for production
```

### **Build System**
- **Bundler:** Vite (TypeScript → JavaScript)
- **Entry points:** background.ts, content.ts, popup.ts
- **Output:** `dist/` folder (load as unpacked extension)

### **Environment Variables**
```bash
VITE_REWRITE_API_URL=https://your-api.vercel.app
VITE_FIREBASE_API_KEY=your-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_ENABLE_DEMO_MODE=false           # Demo without API
VITE_ENABLE_DEBUG_LOGS=false          # Enable console logs
```

---

## User Flow

### **First-Time User**
1. Install extension from Chrome Web Store
2. Click on text field → FAB appears
3. Click FAB → Google Sign-In popup
4. (If invite required) Enter invite code
5. Select mode → Get rewrites → Replace text
6. Usage counter shows remaining rewrites

### **Returning User**
1. Click text field → FAB appears
2. Select mode → Get rewrites instantly
3. Usage badge shows daily progress

---

## Component Breakdown

### **1. Content Script** (`content.ts`)
**Responsibilities:**
- Detect text inputs on page load and dynamically
- Inject FAB near focused editor
- Show rewrite popover with results
- Handle text replacement
- Manage auth state
- Display sign-in overlay when needed

**Key Functions:**
- `detectAndInjectEditors()` - Finds all editable elements
- `showSignInOverlay()` - Prompts user to authenticate
- `showPopover()` - Displays rewrite interface
- `handleReplace()` - Replaces text in editor
- `callRewriteAPI()` - Fetches rewrites from API

### **2. Background Script** (`background.ts`)
**Responsibilities:**
- Firebase Auth initialization
- Session management
- Message passing between content/popup
- Extension lifecycle events

**Key Functions:**
- `initFirebase()` - Sets up Firebase
- `handleAuthStateChange()` - Monitors login status
- `handleMessage()` - Chrome message listener

### **3. Popup** (`popup.ts`)
**Responsibilities:**
- Show usage stats
- Sign-in/sign-out button
- Settings (future)
- Demo mode toggle (dev only)

### **4. Auth Module** (`auth.ts`)
**Functions:**
- `signInWithGoogle()` - Triggers Google OAuth
- `signOut()` - Logs out user
- `getCurrentUser()` - Returns current user
- `getIdToken()` - Gets Firebase ID token for API

### **5. Editor Detection** (`detectEditors.ts`)
**Capabilities:**
- Universal: `<textarea>`, `[contenteditable]`
- Gmail: Compose, reply areas
- Slack: Message input, thread replies
- Notion, Linear, GitHub, etc.

**Functions:**
- `isEditableElement()` - Checks if element is editable
- `getEditorType()` - Returns editor type
- `getTextContent()` - Extracts text
- `setTextContent()` - Sets text

### **6. Slack Adapter** (`slackAdapter.ts`)
**Special Handling:**
- Slack's custom contenteditable
- Preserves formatting (bold, links, mentions)
- execCommand fallback for compatibility

### **7. Selection Utilities** (`selection.ts`)
**Functions:**
- `getSelectedText()` - Gets highlighted text
- `getCaretPosition()` - Cursor location
- `restoreSelection()` - Restore after replace

### **8. Usage Tracking** (`usage.ts`)
**Client-Side Caps:**
- 5 rewrites per session
- 50 rewrites per day (synced with server)
- LocalStorage persistence
- Badge counter updates

---

## UI/UX Details

### **FAB (Floating Action Button)**
- **Position:** Lower-right of focused editor
- **Size:** 40×40px, rounded
- **Icon:** Gauge/dial icon
- **States:** Idle, hover, loading
- **Animation:** Fade in/out on focus

### **Popover Interface**
- **Layout:**
  - Top: Mode selector (3 options with needle)
  - Middle: 2 rewrite cards
  - Bottom: Action buttons (copy, try again)
- **Size:** ~400px wide, auto height
- **Positioning:** Above or below FAB (screen-aware)
- **Colors:**
  - Polite-Firm: Teal (#14B8A6)
  - Confident: Purple (#A855F7)
  - No-Nonsense: Orange (#F97316)

### **Animations**
- FAB fade in: 200ms ease
- Needle sweep: 300ms ease-out
- Card appearance: Stagger 100ms
- Replace: Highlight flash effect

---

## Development Roadmap

### **Phase 1: Core Experience** ✅ ~95% Complete
- ✅ Universal editor detection
- ✅ FAB injection and positioning
- ✅ Popover UI with mode selector
- ✅ API integration (rewrite endpoint)
- ✅ Firebase Google Auth
- ✅ Slack adapter (robust text replace)
- ✅ Basic animations and polish
- ✅ Usage counter (client-side)
- ⚠️ Server-side usage sync (not implemented)

### **Phase 2: Polish & Production** 🎯 Next
- [ ] **Usage Badge in Popover** (1 hour)
  - Show "X/50 today" in popover
  - Sync with server response
  - Animate on change

- [ ] **Error Handling** (2 hours)
  - Friendly error messages
  - Retry button for failed requests
  - Offline detection
  - API timeout handling

- [ ] **Undo Functionality** (2-3 hours)
  - Store original text before replace
  - "Undo" button in popover
  - Restore cursor position

- [ ] **Loading States** (1 hour)
  - Skeleton cards while loading
  - Disable buttons during API call
  - Progress indicator

- [ ] **Keyboard Shortcuts** (2 hours)
  - Cmd/Ctrl+Shift+B to open FAB
  - 1/2/3 to select mode
  - Enter to replace with option 1
  - Esc to close

- [ ] **Production Build Optimization** (1 hour)
  - Remove all debug logs
  - Minify assets
  - Test in production mode

### **Phase 3: Advanced Features** 📊 Future
- [ ] **Gmail Adapter**
  - Optimized for Gmail compose
  - Preserve formatting (bold, links)
  - Handle reply contexts

- [ ] **Settings Page**
  - Default mode preference
  - Shortcut customization
  - Disable on specific sites

- [ ] **Onboarding Flow**
  - First-time tutorial
  - Highlight FAB on first use
  - Mode explanations

- [ ] **Analytics**
  - Track mode usage (anonymized)
  - Acceptance rate per mode
  - Error rate monitoring

- [ ] **Accessibility**
  - Screen reader support
  - Keyboard navigation
  - High contrast mode
  - Reduced motion mode

### **Phase 4: Power Features** 🚀 Future
- [ ] Multi-select modes (blend modes)
- [ ] Custom tone profiles
- [ ] Tone history/favorites
- [ ] Team sharing (approved tones)
- [ ] Browser-wide hotkey
- [ ] Desktop app (Electron/Tauri)

---

## Build & Deploy

### **Development Build**
```bash
cd boss-dial-extension
npm install
npm run build:dev  # Builds with debug logs
```

### **Production Build**
```bash
npm run build  # Strips debug logs, optimizes
```

### **Load Extension**
1. Open Chrome → Extensions → Developer Mode
2. Click "Load unpacked"
3. Select `boss-dial-extension/dist/` folder
4. Extension icon appears in toolbar

### **Chrome Web Store Deployment**
See `DEPLOYMENT_GUIDE.md` for full checklist.

**Quick steps:**
1. Build production version
2. Zip `dist/` folder
3. Upload to Chrome Web Store Developer Dashboard
4. Fill out store listing (screenshots, description)
5. Submit for review (~1-3 days)

---

## Testing

### **Manual Testing Checklist**
- [ ] FAB appears on Gmail compose
- [ ] FAB appears on Slack message input
- [ ] FAB appears on generic textareas
- [ ] Mode selection updates needle position
- [ ] Rewrites load within 2 seconds
- [ ] Replace button inserts text correctly
- [ ] Google Sign-In works
- [ ] Usage counter increments
- [ ] Error messages display properly
- [ ] Extension works after browser restart

### **Browser Support**
- ✅ Chrome 88+ (Manifest v3)
- ✅ Edge 88+ (Chromium-based)
- ❌ Firefox (not yet - needs Manifest v3 port)
- ❌ Safari (not supported)

---

## Troubleshooting

### **FAB Not Appearing**
- Check if editor is detectable (`isEditableElement()`)
- Verify content script injected (check DevTools)
- Check for CSP blocking (some sites block extensions)

### **Replace Not Working on Slack**
- Slack uses custom contenteditable
- Adapter uses `execCommand` fallback
- Check console for adapter errors

### **API Errors**
- Verify API URL in `.env`
- Check network tab for 401/403 (auth issue)
- Verify Firebase token is valid

### **Extension Not Loading**
- Check `manifest.json` for syntax errors
- Rebuild with `npm run build`
- Reload extension in Chrome

---

## Security & Privacy

### **Data Handling**
- ✅ Only selected text sent to API
- ✅ No background scanning
- ✅ No text storage on servers
- ✅ Firebase Auth with Google OAuth
- ✅ HTTPS-only API calls

### **Permissions**
```json
{
  "permissions": ["activeTab", "storage"],
  "host_permissions": ["<all_urls>"]
}
```
- `activeTab` - Access current tab when FAB clicked
- `storage` - Save usage counters, preferences
- `<all_urls>` - Inject on any website (user control)

### **Content Security**
- No `eval()` or inline scripts
- No external script loading
- All assets bundled

---

## Performance

### **Metrics**
- **Bundle size:** ~150KB (gzipped)
- **Load time:** <100ms on page load
- **FAB injection:** <50ms on focus
- **API call:** ~1-2s (network dependent)
- **Memory:** ~10MB per tab

### **Optimizations**
- Lazy load Firebase (only on auth needed)
- Debounce editor detection (avoid thrashing)
- CSS animations use GPU (transform/opacity)
- No jQuery or heavy frameworks

---

## Accessibility

### **Current State** ⚠️
- ⚠️ Basic ARIA labels only
- ❌ Screen reader not tested
- ❌ Keyboard nav incomplete

### **Required for Production**
- [ ] Full keyboard navigation
- [ ] ARIA labels on all interactive elements
- [ ] Screen reader announcements
- [ ] Focus management
- [ ] High contrast theme support

---

## Next Actions

**Immediate (This Week):**
1. Add usage badge to popover UI
2. Implement undo functionality
3. Better error handling and messaging
4. Add keyboard shortcuts

**Short Term (Next 2 Weeks):**
5. Gmail adapter optimization
6. Accessibility audit and fixes
7. Production build testing
8. Chrome Web Store submission

**Long Term (Future):**
9. Onboarding tutorial
10. Settings page
11. Multi-language support
12. Firefox/Safari ports

---

## Success Metrics

- **Activation:** % of installs that complete first rewrite
- **Retention:** 7-day, 30-day active users
- **Engagement:** Rewrites per active user per day
- **Quality:** % of rewrites accepted (not discarded)
- **Performance:** p95 time-to-replace < 3 seconds
- **Reliability:** Error rate < 1%

---

**Last Updated:** 2024 (to be updated with each phase completion)

