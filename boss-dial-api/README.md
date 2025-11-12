# Boss Dial API

Serverless backend API for the Boss Dial Chrome extension. Processes message rewrites using OpenAI GPT-4o-mini with three confidence modes.

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# Run locally
vercel dev

# Deploy to production
vercel deploy --prod
```

---

## 📁 Structure

```
boss-dial-api/
├── api/
│   ├── rewrite.ts          # Main rewrite endpoint (Edge runtime)
│   ├── _firebaseAdmin.ts   # Firebase Admin initialization
│   └── _authStub.ts        # Auth stub for development
├── package.json
├── tsconfig.json
├── tsconfig.api.json
├── vercel.json             # Vercel deployment config
└── README.md
```

---

## 🔌 API Endpoints

### `POST /api/rewrite`

Rewrites a message in the specified confidence mode.

**Request:**
```json
{
  "input": "maybe we could try this approach?",
  "mode": "confident"
}
```

**Modes:**
- `polite-firm` - Balance warmth with authority
- `confident` - Natural authority and expertise
- `no-nonsense` - Maximum impact, minimum words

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

## ⚙️ Configuration

### Environment Variables

Create a `.env` file:

```bash
# Required
OPENAI_API_KEY=sk-...

# Optional (for authentication)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
```

### Vercel Configuration

`vercel.json`:
```json
{
  "regions": ["iad1"]
}
```

- **Runtime**: Edge (fast cold starts)
- **Region**: iad1 (US East)

---

## 🛠️ Development

### Local Testing

```bash
# Start Vercel dev server
vercel dev

# Test with curl
curl -X POST http://localhost:3000/api/rewrite \
  -H "Content-Type: application/json" \
  -d '{"input":"maybe we should try this","mode":"confident"}'
```

### Build

```bash
npm run build
```

Compiles TypeScript to JavaScript in `dist-api/` folder (for local testing only).

---

## 🚢 Deployment

### Deploy to Vercel

```bash
# First time setup
vercel login
vercel link

# Deploy to production
vercel deploy --prod

# Set environment variables
vercel env add OPENAI_API_KEY
```

### Environment Variables on Vercel

Go to Vercel Dashboard → Project → Settings → Environment Variables:

- `OPENAI_API_KEY` - Your OpenAI API key
- `FIREBASE_SERVICE_ACCOUNT` - Firebase service account JSON (optional)

---

## 📊 Tech Stack

- **Runtime**: Vercel Edge Functions
- **Language**: TypeScript
- **LLM**: OpenAI GPT-4o-mini
- **Auth**: Firebase Admin (optional)
- **Deployment**: Vercel

---

## 🎯 Prompt Engineering

Each mode has carefully tuned prompts with:

- **Mode-specific guidelines** - Tone and phrasing rules
- **Few-shot examples** - 2-3 examples per mode
- **Diversity instructions** - Generate distinct variations
- **Temperature**: 0.8 for variety

See `api/rewrite.ts` for full prompt implementation.

---

## 💰 Cost Estimates

**OpenAI GPT-4o-mini Pricing:**
- Input: ~$0.15 per 1M tokens
- Output: ~$0.60 per 1M tokens

**Per Rewrite:**
- ~100 input tokens + ~50 output tokens = ~$0.00004
- **$0.04 per 1,000 rewrites**

**Usage at Scale:**
- 1,000 active users × 50 rewrites/day = ~$2/day = ~$60/month

---

## 🔐 Security

### Current State
- ✅ HTTPS/TLS encryption
- ✅ No message storage
- ✅ OpenAI zero-retention
- ⚠️ Auth disabled (open endpoint)
- ❌ No rate limiting

### Production Requirements
- [ ] Enable Firebase Auth
- [ ] Add rate limiting (Vercel Edge Config)
- [ ] Input validation and sanitization
- [ ] CORS restricted to extension origin

---

## 🐛 Troubleshooting

### OpenAI Errors

**429 (Rate Limit):**
- Check account limits
- Add exponential backoff
- Consider tier upgrade

**500 (Server Error):**
- Retry once after 1s delay
- Check OpenAI status page
- Log error for investigation

**Cold Start Latency:**
- Edge runtime: <100ms (acceptable)
- Node runtime: ~500ms (slower)

---

## 📈 Monitoring

### Key Metrics
- **Latency**: p95 < 2 seconds
- **Error Rate**: < 1% of requests
- **Cost per User**: < $0.10/month
- **Availability**: 99.9% uptime

### Logging
Currently logs to Vercel console. Future: Add structured logging service.

---

## 🔄 Status

**Phase 1 (✅ Complete):**
- Edge runtime deployment
- OpenAI integration
- Mode-specific prompts
- CORS headers
- Error handling

**Phase 2 (🎯 Next):**
- [ ] Re-enable Firebase Auth
- [ ] Server-side usage caps
- [ ] Invite code validation
- [ ] Structured logging
- [ ] Rate limiting

**Phase 3 (📋 Future):**
- [ ] Metrics dashboard
- [ ] A/B testing framework
- [ ] Multi-model support
- [ ] Regional routing

---

## 📝 Notes

- Edge runtime can't use `firebase-admin` (Node-only)
- Auth currently disabled for development
- Vercel free tier: 100K invocations/month
- Consider Upstash Redis for rate limiting

---

**See also:** [Parent README](../README.md) | [Extension README](../boss-dial-extension/README.md)
