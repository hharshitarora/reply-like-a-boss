# Boss Dial Extension

Chrome extension that helps you rewrite messages into confident, workplace-safe tones. Provides a Grammarly-style floating action button with an analog "dominance meter" interface.

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Firebase and API configuration

# Build for production
npm run build

# Load in Chrome
# 1. Open chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the dist/ folder
```

---

## 📁 Structure

```
boss-dial-extension/
├── src/
│   ├── content.ts          # Main content script, UI injection
│   ├── background.ts       # Service worker, auth management
│   ├── popup.ts           # Extension popup
│   ├── auth.ts            # Firebase authentication
│   ├── detectEditors.ts   # Editor detection logic
│   ├── selection.ts       # Text selection utilities
│   ├── slackAdapter.ts    # Slack-specific handling
│   ├── usage.ts           # Usage tracking
│   ├── rewriteMock.ts     # Demo mode data
│   └── styles.css         # All UI styles
├── assets/                # Extension icons
├── scripts/               # Build scripts
├── manifest.json          # Extension manifest
├── popup.html            # Popup UI
└── README.md
```

---

## ⚙️ Configuration

### Environment Variables

Create `boss-dial-extension/.env`:

```bash
# API Configuration
VITE_REWRITE_API_URL=https://your-api.vercel.app

# Firebase Configuration
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id

# Optional
VITE_ENABLE_DEMO_MODE=false     # Demo without API
VITE_ENABLE_DEBUG_LOGS=false    # Enable console logs
```

### Build Configuration

Uses Vite for bundling:
- Entry points: `background.ts`, `content.ts`, `popup.ts`
- Output: `dist/` folder
- Static assets: Copied from `assets/` and `src/`

---

## 🛠️ Development

### Build Commands

```bash
# Production build (strips debug logs)
npm run build

# Development build (keeps debug logs)
npm run build:dev

# Watch mode (auto-rebuild on changes)
npm run watch

# Clean build artifacts
npm run clean
```

### Testing

1. Build the extension
2. Load unpacked in Chrome
3. Navigate to Gmail or Slack
4. Click on a text input
5. Click the FAB that appears
6. Select a mode and test rewriting

---

## 🎨 Features

### Universal Editor Detection
- Works on `<textarea>` and `[contenteditable]` elements
- Auto-shows FAB on focus
- Site-specific adapters for complex editors

### Dominance Meter UI
- 3 modes with visual needle animation
- Color-coded: Teal (Polite-Firm), Purple (Confident), Orange (No-Nonsense)
- Smooth transitions and animations

### Rewrite Flow
1. User focuses on text input → FAB appears
2. Click FAB → Mode selector shows
3. Select mode → API call → 2 options displayed
4. Click "Replace" → Text inserted into editor
5. Usage counter updates

### Authentication
- Google Sign-In via Firebase
- Popup-based auth flow
- Persistent session across browser restarts
- Sign-out from extension popup

---

## 📦 Build Output

The `dist/` folder contains:

```
dist/
├── assets/
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── background.js          # Service worker
├── content.js            # Content script
├── popup.js              # Popup script
├── popup.html            # Popup UI
├── styles.css            # All styles
└── manifest.json         # Extension manifest
```

---

## 🚢 Publishing to Chrome Web Store

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for complete instructions.

**Quick Steps:**
1. Build production version: `npm run build`
2. Zip the `dist/` folder
3. Upload to Chrome Web Store Developer Dashboard
4. Fill out store listing (screenshots, description, privacy policy)
5. Submit for review (~1-3 days)

---

## 🎯 Site Support

### ✅ Fully Supported
- Gmail (compose, reply)
- Slack (message input, threads)
- Generic textareas and contenteditable elements

### 🚧 Partial Support
- Linear, Notion, GitHub (works but not optimized)

### ❌ Not Supported
- Google Docs (iframe/shadow DOM limitations)
- Microsoft Office Online (complex editors)
- Native desktop apps

---

## 🔐 Permissions

```json
{
  "permissions": ["activeTab", "storage"],
  "host_permissions": ["<all_urls>"]
}
```

- `activeTab` - Access current tab when FAB is clicked
- `storage` - Save usage counters and preferences
- `<all_urls>` - Inject content script on any website

---

## 🐛 Troubleshooting

### FAB Not Appearing

**Check:**
1. Is the input field detectable? (textarea or contenteditable)
2. Is the content script injected? (Check DevTools Console)
3. Does the site block extensions? (Check CSP headers)

**Solution:**
- Reload extension in Chrome
- Check console for errors
- Try a different website

### Replace Not Working on Slack

**Issue:** Slack uses custom contenteditable with special handling

**Solution:**
- Extension uses `execCommand` fallback for Slack
- Check `slackAdapter.ts` for implementation
- Verify adapter is being used (check console logs)

### API Errors

**Common Issues:**
- 401: Firebase token invalid (sign out and back in)
- 500: API error (check API logs)
- Network error: Check API URL in .env

**Solution:**
- Verify `VITE_REWRITE_API_URL` is correct
- Check network tab in DevTools
- Enable debug logs: `VITE_ENABLE_DEBUG_LOGS=true`

### Extension Not Loading

**Check:**
1. `manifest.json` syntax valid?
2. All files built in `dist/`?
3. Chrome shows any errors?

**Solution:**
- Run `npm run build`
- Click "Reload" in Chrome extensions page
- Check Chrome extension error logs

---

## 📊 Performance

### Metrics
- **Bundle size**: ~150KB (gzipped)
- **Load time**: <100ms on page load
- **FAB injection**: <50ms on input focus
- **API call**: ~1-2s (network dependent)
- **Memory**: ~10MB per tab

### Optimizations
- No heavy frameworks (vanilla JS)
- CSS animations use GPU (transform/opacity)
- Lazy load Firebase (only when auth needed)
- Debounced editor detection

---

## 🔄 Status

**Phase 1 (✅ ~95% Complete):**
- Universal editor detection
- FAB injection and positioning
- Popover UI with mode selector
- API integration
- Firebase Google Auth
- Slack adapter
- Basic animations

**Phase 2 (🎯 Next):**
- [ ] Usage badge in popover
- [ ] Error handling improvements
- [ ] Undo functionality
- [ ] Loading states
- [ ] Keyboard shortcuts

**Phase 3 (📋 Future):**
- [ ] Gmail adapter optimization
- [ ] Settings page
- [ ] Onboarding flow
- [ ] Analytics
- [ ] Accessibility improvements

---

## 🔗 Related Documentation

- [Deployment Guide](./DEPLOYMENT_GUIDE.md) - Chrome Web Store publishing
- [Demo Mode Guide](./DEMO_MODE.md) - Testing without API
- [Privacy Policy](./PRIVACY_POLICY.md) - User privacy details
- [Production Checklist](./PRODUCTION_CHECKLIST.md) - Pre-launch checklist

---

## 📝 Notes

- **Chrome 88+** required (Manifest v3)
- **Edge 88+** supported (Chromium-based)
- **Firefox** not yet supported (needs Manifest v3 port)
- **Safari** not supported

---

**See also:** [Parent README](../README.md) | [API README](../boss-dial-api/README.md)

