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

## 🎨 Confidence Modes

### 🌊 Polite-Firm (Teal)
Balance warmth with authority. Collaborative language with clear boundaries.
*   Before: _"maybe we could try this differently?"_
*   After: _"I recommend we take a different approach here"_

### 💜 Confident (Purple)
Natural authority and expertise. Declarative statements, active voice.
*   Before: _"I was thinking we should probably consider..."_
*   After: _"We need to implement this change immediately"_

### 🔥 No-Nonsense (Orange)
Maximum impact, minimum words. Zero fluff, zero ambiguity.
*   Before: _"I was wondering if you might be able to..."_
*   After: _"Send the files by noon"_

---

## 🛠️ Tech Stack

-   **Frontend:** Chrome Extension (Manifest v3), React, Vite, TypeScript
-   **Backend:** Vercel Edge Functions, OpenAI GPT-4o-mini
-   **Auth:** Firebase Authentication (Google Sign-In)
-   **Database:** Firestore (Usage tracking)

---

##  Privacy & Security

-   ✅ **No text storage** - Messages are processed and discarded
-   ✅ **Zero retention** - OpenAI configured for no data retention
-   ✅ **Process on-demand** - No background scanning
-   ✅ **HTTPS only** - All API calls encrypted
-   ✅ **Minimal permissions** - Extension only accesses active tab when used

---

## �‍💻 For Developers

This project is a monorepo containing:
-   `boss-dial-extension/`: Chrome Extension (Frontend)
-   `boss-dial-api/`: Serverless API (Backend)

**Looking for setup instructions, deployment guides, or project status?**
👉 **See [MASTERPLAN.md](./MASTERPLAN.md)** for:
-   Detailed Installation & Setup
-   Environment Variables
-   Deployment Guide (Vercel & Chrome Web Store)
-   Project Roadmap & Status
-   Architecture Details

---

**Built with ❤️ for confident communication**
