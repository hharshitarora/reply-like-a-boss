# reply-like-a-boss

## Dev

### Extension

1. Install deps
```
cd extension && npm install
```
2. Build
```
npm run build
```
3. Load `extension/dist/` as unpacked in Chrome.

### API (Node runtime)

`api/rewrite.ts` (Node runtime) does:
- Verifies Firebase ID token (Google sign-in)
- Validates / claims invite code in Firestore (`invites` collection)
- Enforces daily usage cap (50) (`usageDaily` collection)
- Calls OpenAI `gpt-4o-mini` returning two rewrites

#### Required Environment Variables (deployment)
```
OPENAI_API_KEY=sk-...
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}   # JSON string one line
```

#### Firestore Collections
Create a document before first use:
Collection: invites
Doc ID: TESTCODE1
Fields: status = "active" (string)

Usage docs are created automatically.

### Extension Auth Config
Create `extension/.env`:
```
VITE_REWRITE_API_URL=https://your-api-host
VITE_FIREBASE_API_KEY=YOUR_KEY
VITE_FIREBASE_AUTH_DOMAIN=reply-like-a-boss.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=reply-like-a-boss
```

### Build Extension With Auth
```
cd extension
npm install
npm run build
```
Load `extension/dist` in Chrome (Developer Mode > Load unpacked).

### Flow (automatic)
1. Select text -> click FAB
2. Google sign-in popup (first time)
3. Prompt for invite code (first time) – enter e.g. TESTCODE1
4. Two rewrites appear; usage badge updates

If invite invalid, prompt reappears next try.

### Notes
- Client still keeps soft session cap to align with server daily cap UX.
- Improve atomic usage counting later with transactions / increments.
