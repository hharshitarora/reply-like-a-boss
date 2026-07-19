# 💼 Reply Like a Boss
### Communicate with confidence. Instantly.

Stop second-guessing your Slack messages and over-editing your emails. **Reply Like a Boss** is a high-utility productivity tool that transforms your rough drafts into polished, assertive, and workplace-safe communication. Built for the modern professional who needs to lead from the keyboard.

## 🚀 The Product Experience
Select your text, pick your vibe, and get two professional options immediately. It’s the difference between "I think maybe we should" and "My recommendation is that we."

### 🧩 How it Works
```text
[ User Selects Text ] --> [ Chrome Extension UI ]
                                   |
                                   v
[ Confidence Mode Selection ] --> [ Vercel Edge Function ]
                                  (OpenAI GPT-4o-mini)
                                   |
                                   v
[ Boss-Level Rewrite ] <---------- [ Response Streaming ]
```

## 🛠️ Technical Stack
- **Intelligence Engine**: **OpenAI GPT-4o-mini** optimized via **Vercel Edge Functions** for speed.
- **Frontend Core**: **Chrome Extension (Manifest v3)** built with **React** and **Vite**.
- **Auth & Identity**: **Firebase Authentication** with seamless Google Sign-In.
- **Analytics**: **Cloud Firestore** for secure, anonymous usage tracking.

## 📈 Engineering Impact
- Drastically reduced time-to-send for sensitive professional communications.
- Zero-latency feel using edge-computed AI rewrites.
- High-utility tool with a clean, non-intrusive UI footprint.

---

## 🏗️ Infrastructure
Managed via Infrastructure as Code (Terraform).
See the [terraform/](./terraform/) directory for configuration.

## 📥 Installation
```bash
# Clone the repo and install dependencies
npm install
# Build the extension
npm run build
```

## 🎮 Usage
1. Load the `dist` folder into Chrome as an "unpacked extension."
2. Highlight any text in your browser.
3. Click the "Reply Like a Boss" icon, choose your mode, and copy the boss-level result.
