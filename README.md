# Boss Dial

**Transform your messages into confident, workplace-safe communication.**

Boss Dial is a Chrome extension that helps you rewrite messages with the perfect level of assertiveness. Select from three confidence modes and get two rewrite suggestions instantly—no more over-apologizing or hedging in professional communication.

---

## 🎯 What It Does

- **Universal Text Detection**: Works across Gmail, Slack, and most web-based text editors
- **3 Confidence Modes**: Polite-Firm, Confident, No-Nonsense
- **Instant Rewrites**: Get 2 unique suggestions in ~1-2 seconds
- **One-Click Replace**: Seamlessly insert your chosen rewrite
- **Privacy-First**: No text storage, zero data retention

---

## 📁 Repository Structure

This is a monorepo containing two main projects:

```
reply-like-a-boss/
├── boss-dial-extension/    # Chrome Extension (Frontend)
│   └── README.md           # Extension documentation
├── boss-dial-api/          # Serverless API (Backend)
│   └── README.md           # API documentation
└── branding/               # Design assets
```

### [🔌 Extension](./boss-dial-extension/)
Chrome extension with Grammarly-style floating UI. Built with TypeScript, Vite, and Firebase Auth.

**Quick Start:**
```bash
cd boss-dial-extension
npm install
npm run build
# Load dist/ in Chrome
```

### [⚡ API](./boss-dial-api/)
Serverless backend on Vercel Edge Functions. Uses OpenAI GPT-4o-mini for text rewrites.

**Quick Start:**
```bash
cd boss-dial-api
npm install
# Set up .env with OPENAI_API_KEY
vercel dev
```

---

## 🚀 Features

### Extension Features
- **Universal Editor Detection** - Works on most websites
- **Site-Specific Adapters** - Optimized for Slack, Gmail (more coming)
- **Analog Dominance Meter** - Visual mode selector with smooth animations
- **Usage Tracking** - Client-side session and daily caps
- **Google Sign-In** - Firebase authentication

### API Features
- **Edge Runtime** - Fast cold starts, minimal latency
- **Mode-Specific Prompts** - Carefully tuned for each confidence level
- **Diversity Engine** - Generates 2 distinct rewrites per request
- **CORS Enabled** - Extension-ready with proper headers
- **Error Handling** - Graceful degradation and friendly errors

---

## 🎨 Confidence Modes

### 🌊 Polite-Firm (Teal)
Balance warmth with authority. Collaborative language with clear boundaries.

**Example:**
- Before: _"maybe we could try this differently?"_
- After: _"I recommend we take a different approach here"_

### 💜 Confident (Purple)
Natural authority and expertise. Declarative statements, active voice.

**Example:**
- Before: _"I was thinking we should probably consider..."_
- After: _"We need to implement this change immediately"_

### 🔥 No-Nonsense (Orange)
Maximum impact, minimum words. Zero fluff, zero ambiguity.

**Example:**
- Before: _"I was wondering if you might be able to..."_
- After: _"Send the files by noon"_

---

## 🛠️ Tech Stack

### Frontend (Extension)
- **TypeScript** - Type-safe development
- **Vite** - Fast builds and bundling
- **Chrome Extension Manifest v3** - Modern extension architecture
- **Firebase Auth** - Google Sign-In integration
- **Vanilla JS/CSS** - No heavy frameworks, optimized performance

### Backend (API)
- **Vercel Edge Functions** - Serverless deployment
- **OpenAI GPT-4o-mini** - LLM for text rewrites
- **Firebase Admin** - Authentication validation (when enabled)
- **TypeScript** - Type-safe API development

---

## 📦 Installation

### For Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/hharshitarora/reply-like-a-boss.git
   cd reply-like-a-boss
   ```

2. **Set up the API**
   ```bash
   cd boss-dial-api
   npm install
   cp .env.example .env
   # Add your OPENAI_API_KEY to .env
   ```

3. **Set up the Extension**
   ```bash
   cd ../boss-dial-extension
   npm install
   cp .env.example .env
   # Add Firebase config to .env
   npm run build
   ```

4. **Load in Chrome**
   - Open Chrome → Extensions → Developer Mode
   - Click "Load unpacked"
   - Select `boss-dial-extension/dist/` folder

---

## 🔐 Environment Variables

### API (`boss-dial-api/.env`)
```bash
OPENAI_API_KEY=sk-...                           # Required
FIREBASE_SERVICE_ACCOUNT={"type":"service_...}  # For auth (optional)
```

### Extension (`boss-dial-extension/.env`)
```bash
VITE_REWRITE_API_URL=https://your-api.vercel.app
VITE_FIREBASE_API_KEY=your-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_ENABLE_DEMO_MODE=false     # Demo without API
VITE_ENABLE_DEBUG_LOGS=false    # Enable console logs
```

---

## 🚢 Deployment

### Deploy API to Vercel
```bash
cd boss-dial-api
vercel deploy --prod
```

### Publish Extension to Chrome Web Store
See [Extension Deployment Guide](./boss-dial-extension/DEPLOYMENT_GUIDE.md)

---

## 🧪 Testing

### Test Extension Locally
```bash
cd boss-dial-extension
npm run build:dev
# Load dist/ in Chrome and test on Gmail/Slack
```

### Test API Locally
```bash
cd boss-dial-api
vercel dev
# API runs on http://localhost:3000
```

---

## 📊 Project Status

### ✅ Completed (Phase 1)
- Universal editor detection and FAB injection
- Three-mode rewrite system with OpenAI integration
- Slack adapter with robust text replacement
- Firebase Google authentication
- Vercel Edge deployment
- Basic usage tracking (client-side)

### 🎯 In Progress (Phase 2)
- Server-side usage caps enforcement
- Invite code validation
- Error handling and retry logic
- Usage badge in popover UI
- Undo functionality

### 📋 Planned (Phase 3+)
- Gmail-optimized adapter
- Keyboard shortcuts
- Settings page
- Onboarding flow
- Analytics and observability
- Multi-language support

---

## 🔒 Privacy & Security

- ✅ **No text storage** - Messages are processed and discarded
- ✅ **Zero retention** - OpenAI configured for no data retention
- ✅ **Process on-demand** - No background scanning
- ✅ **HTTPS only** - All API calls encrypted
- ✅ **Minimal permissions** - Extension only accesses active tab when used

---

## 📄 License

Private project - Not yet open source.

---

## 🤝 Contributing

This is currently a private project. For questions or collaboration, please contact the repository owner.

---

## 🔗 Links

- **Extension Documentation**: [boss-dial-extension/README.md](./boss-dial-extension/)
- **API Documentation**: [boss-dial-api/README.md](./boss-dial-api/)
- **Deployment Guide**: [boss-dial-extension/DEPLOYMENT_GUIDE.md](./boss-dial-extension/DEPLOYMENT_GUIDE.md)
- **Demo Mode Guide**: [boss-dial-extension/DEMO_MODE.md](./boss-dial-extension/DEMO_MODE.md)

---

## 📝 Notes

- **Chrome only** - Requires Chrome 88+ or Edge 88+ (Manifest v3)
- **Active development** - Features and API may change
- **Cost-effective** - ~$0.04 per 1000 rewrites with GPT-4o-mini

---

**Built with ❤️ for confident communication**

