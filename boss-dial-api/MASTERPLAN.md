# Boss Dial API — Backend Masterplan

## Overview
Serverless API backend for Boss Dial Chrome extension. Processes message rewrites using OpenAI GPT-4o-mini with three confidence modes: Polite-Firm, Confident, and No-Nonsense.

**Stack:** Vercel Edge Functions, Firebase Admin (auth), OpenAI API  
**Runtime:** Edge (lightweight, fast cold starts)  
**Repository:** boss-dial-api

---

## Core Responsibilities

### 1. **Rewrite API Endpoint** (`api/rewrite.ts`)
- Accepts POST requests with message text and mode selection
- Calls OpenAI GPT-4o-mini with mode-specific prompts
- Returns two distinct rewrite options
- Edge runtime for minimal latency (<1-2s target)

### 2. **Authentication** (Currently Disabled)
- Firebase Admin SDK for ID token verification
- Validates Google Sign-In tokens from extension
- **Note:** Auth currently commented out for development
- **Future:** Re-enable with Node runtime or use auth stub

### 3. **Usage Enforcement** (Planned)
- Daily caps: 50 rewrites/user/day
- Session caps: 5 rewrites/session
- Firestore collections: `usageDaily`, `users`
- **Status:** Not yet implemented

### 4. **Invite Code Gating** (Planned)
- Validate invite codes from Firestore `invites` collection
- One-time use codes with status tracking
- **Status:** Not yet implemented

---

## Architecture

### **Files Structure**
```
api/
├── rewrite.ts          # Main API endpoint (Edge runtime)
├── _firebaseAdmin.ts   # Firebase Admin initialization
└── _authStub.ts        # Lightweight JWT parsing (unverified, dev only)
```

### **Environment Variables (Required)**
```bash
OPENAI_API_KEY=sk-...                           # OpenAI API key
FIREBASE_SERVICE_ACCOUNT={"type":"service_...}  # JSON string (for auth)
```

### **Deployment**
- Platform: Vercel
- Config: `vercel.json` (region: iad1)
- Auto-deploys from git push

---

## API Specification

### **POST /api/rewrite**

**Request:**
```json
{
  "input": "maybe we could try this approach?",
  "mode": "confident"  // "polite-firm" | "confident" | "no-nonsense"
}
```

**Response (Success):**
```json
{
  "options": [
    "Let's implement this approach immediately",
    "We should move forward with this strategy"
  ]
}
```

**Response (Error):**
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "detail": "Additional details"
}
```

**Error Codes:**
- `METHOD_NOT_ALLOWED` - Non-POST request
- `CONFIG_ERROR` - Missing environment variables
- `BAD_REQUEST` - Invalid request body
- `UNAUTHENTICATED` - Invalid/missing auth token (when enabled)
- `INTERNAL_ERROR` - Server/OpenAI error

---

## Prompt Engineering

### **Mode-Specific Guidelines**

**Polite-Firm:**
- Balance warmth with authority
- Collaborative language with clear boundaries
- Examples: "I'd appreciate," "Let's," "I recommend"

**Confident:**
- Natural authority and expertise
- Declarative statements, active voice
- Strong verbs: ensure, implement, establish, confirm

**No-Nonsense:**
- Maximum impact, minimum words
- Imperative voice, zero fluff
- Ultra-brief, zero ambiguity

### **Diversity Strategy**
- Generate 2 distinct options per request
- Temperature: 0.8 for variation
- Few-shot examples per mode
- Varied vocabulary and sentence structures

---

## Development Roadmap

### **Phase 1: MVP** ✅ ~90% Complete
- ✅ Basic rewrite endpoint (working)
- ✅ OpenAI integration with mode-specific prompts
- ✅ Edge runtime deployment to Vercel
- ✅ CORS headers for extension
- ⚠️ Auth disabled (commented out)
- ❌ Usage caps not implemented
- ❌ Invite codes not implemented

### **Phase 2: Production Hardening** 🎯 Next
- [ ] **Re-enable Firebase Auth** (2-3 hours)
  - Decision: Keep Edge + auth stub OR switch to Node runtime
  - Implement proper token verification
  - Return user info (uid, email)

- [ ] **Server-side Usage Caps** (3-4 hours)
  - Firestore `usageDaily` collection
  - Check/increment on each request
  - Return usage stats in response
  - Atomic operations to prevent race conditions

- [ ] **Invite Code Validation** (1-2 hours)
  - Check `invites` collection for valid codes
  - Mark codes as claimed on first use
  - Store user→code mapping

- [ ] **Error Handling & Logging** (1-2 hours)
  - Structured logging (JSON format)
  - OpenAI error classification
  - Rate limit handling
  - Retry logic for transient failures

### **Phase 3: Observability** 📊 Future
- [ ] Request metrics (latency, token counts)
- [ ] Usage analytics per mode
- [ ] Error rate monitoring
- [ ] Cost tracking per user
- [ ] Integration with monitoring service (e.g., Vercel Analytics)

### **Phase 4: Scaling & Optimization** 🚀 Future
- [ ] Caching layer for common phrases
- [ ] A/B testing different prompt strategies
- [ ] Switch to Claude/other models for comparison
- [ ] Regional routing for lower latency
- [ ] Batch request support

---

## Testing

### **Local Testing**
```bash
# 1. Install dependencies
npm install

# 2. Set environment variables
cp .env.example .env
# Edit .env with your OPENAI_API_KEY

# 3. Test with curl
curl -X POST http://localhost:3000/api/rewrite \
  -H "Content-Type: application/json" \
  -d '{"input":"maybe we should try this","mode":"confident"}'
```

### **Production Testing**
```bash
curl -X POST https://your-api.vercel.app/api/rewrite \
  -H "Content-Type: application/json" \
  -d '{"input":"I was wondering if you could...","mode":"no-nonsense"}'
```

---

## Firestore Collections (When Implemented)

### **`invites`**
```
invites/{code}
  - status: "active" | "claimed" | "revoked"
  - claimedBy: uid (optional)
  - claimedAt: timestamp (optional)
  - createdAt: timestamp
```

### **`users`**
```
users/{uid}
  - email: string
  - inviteCode: string
  - createdAt: timestamp
```

### **`usageDaily`**
```
usageDaily/{uid}_{YYYY-MM-DD}
  - uid: string
  - date: string
  - count: number
  - updatedAt: timestamp
```

---

## Cost Estimates

**OpenAI GPT-4o-mini:**
- ~$0.15 per 1M input tokens
- ~$0.60 per 1M output tokens
- Average rewrite: ~100 input + ~50 output tokens
- **Cost per rewrite:** ~$0.00004 (~$0.04 per 1000 rewrites)

**Usage Cap Impact:**
- 50 rewrites/day/user = ~$0.002/day/user
- 1000 active users = ~$2/day = ~$60/month

**Vercel:**
- Free tier: 100GB bandwidth, 100K function invocations/month
- Edge functions: Minimal compute cost

---

## Security & Privacy

### **Current State**
- ✅ HTTPS/TLS encryption
- ✅ No message storage (prompt → OpenAI → response)
- ✅ OpenAI zero-retention policy
- ⚠️ Auth disabled (open endpoint)
- ❌ No rate limiting per IP

### **Production Requirements**
- [ ] Enable Firebase Auth
- [ ] Validate all tokens server-side
- [ ] Add rate limiting (Vercel Edge Config or Upstash)
- [ ] Input validation and sanitization
- [ ] CORS restricted to extension origin
- [ ] Audit logs for sensitive operations

---

## Troubleshooting

### **Common Issues**

**OpenAI 429 (Rate Limit):**
- Add exponential backoff
- Check account limits
- Consider tier upgrade

**OpenAI 500 (Server Error):**
- Retry once after 1s
- Log error for investigation
- Return friendly error to client

**Cold Start Latency:**
- Edge runtime: <100ms cold start
- Acceptable for user experience

**Firebase Admin on Edge:**
- Edge runtime can't use `firebase-admin` (Node-only)
- Options: Switch to Node runtime or use lightweight JWT library

---

## Next Actions

**Immediate (This Week):**
1. Decide: Edge + auth stub OR Node + firebase-admin
2. Implement usage caps with Firestore
3. Re-enable invite code validation
4. Add structured error logging

**Short Term (Next 2 Weeks):**
5. Add monitoring/observability
6. Load testing with expected traffic
7. Documentation for API consumers
8. Cost monitoring dashboard

**Long Term (Future):**
9. Multi-model support (Claude, etc.)
10. Prompt optimization based on user feedback
11. Regional deployment for global latency
12. Enterprise features (team accounts, SSO)

---

## Success Metrics

- **Latency:** p95 < 2 seconds
- **Availability:** 99.9% uptime
- **Error Rate:** < 1% of requests
- **Cost per User:** < $0.10/month
- **User Satisfaction:** Measured by rewrite acceptance rate

---

**Last Updated:** 2024 (to be updated with each phase completion)

