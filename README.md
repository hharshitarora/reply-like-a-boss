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

### API (edge function)

- `api/rewrite.ts` is a minimal edge handler that calls OpenAI `gpt-4o-mini` and returns two options.
- Deploy on Vercel or any edge runtime. Set env `OPENAI_API_KEY`.
- Configure the extension build with:
```
export VITE_REWRITE_API_URL=https://your-deployment.example.com
cd extension && npm run build
```
If `VITE_REWRITE_API_URL` is not set or the API fails, the extension falls back to local mock rewrites and shows a retry hint.
