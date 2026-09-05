# Boss Dial

> A Chrome extension that rewrites a message into a chosen tone, in place, without leaving the tab you are already typing in.

**Live on the Chrome Web Store** · [bossdial.com](https://bossdial.com) · [2-minute demo](https://www.youtube.com/watch?v=j5o_0LSeKnA)

Most writing assistants make you leave the message to use them. You copy the text
out, paste it somewhere, read three options, copy one back. By then you have
spent more attention on the tooling than on the sentence.

Boss Dial runs where the message already is. Select text in Slack, Gmail, Teams,
Notion or a dozen other places, pick a tone, and replace it in place. Three
modes, because "make it better" is not a real instruction: **Polite Firm**,
**Confident**, **No-Nonsense**.

![The extension popup, showing per-user daily usage](docs/popup.png)

## How it works

```
Chrome extension (MV3, vanilla TS)
  selection capture ──▶ editor detection ──▶ popup UI
                                               │
                                     Firebase ID token
                                               ▼
Vercel serverless function (Node runtime)
  verify token ──▶ reserve daily quota ──▶ scrub PII ──▶ route
       │                    │                  │           │
       │                    │                  │      short+informal ──▶ Claude Haiku
       │                    │                  │      long or formal ──▶ GPT-4o
       │                    │                  │                             │
       │                    │                  └──── restore PII ◀───────────┘
       │                    │                              │
       └──────── OpenTelemetry spans ─────────────────┴──▶ Honeycomb
```

| Layer | What is there |
|---|---|
| Extension | Manifest V3, TypeScript, Vite. **Zero runtime dependencies.** Content scripts scoped to 21 named hosts, not `<all_urls>` |
| Editor handling | Generic contenteditable and textarea detection, with a dedicated Slack adapter for its custom editor |
| **Privacy** | **Names, email addresses and phone numbers are replaced with placeholders before any model provider is contacted, and substituted back into the result.** No vendor receives a colleague's name |
| **Models** | **Two providers, routed per request.** Short informal messages go to Claude Haiku; longer or formal ones go to GPT-4o. Falls back to OpenAI if Anthropic is unavailable |
| Auth | Firebase Auth with Google sign-in. Tokens verified server side with `firebase-admin`, never trusted from the client |
| Limits | 50 rewrites per user per day, counted in a Firestore transaction on the server, rolled back if generation fails |
| Observability | OpenTelemetry traces and metrics to Honeycomb. Spans carry the routing decision and *counts* of redacted items, never the values |
| Infrastructure | Terraform manages the Vercel project and production deployment |

## Run it locally

```bash
cd boss-dial-extension
npm install
npm run build
```

Then load `boss-dial-extension/dist` in Chrome via `chrome://extensions` →
Developer mode → Load unpacked.

The API lives in `boss-dial-api` and deploys to Vercel. It needs `OPENAI_API_KEY`,
Firebase admin credentials, and optionally `HONEYCOMB_API_KEY` for tracing.

```
boss-dial-extension/   MV3 extension: selection, editor detection, popup, Slack adapter
boss-dial-api/         Vercel function: auth, usage limits, generation, tracing
boss-dial-landing-page/ Marketing site
terraform/             Vercel project and deployment as code
branding/              Tone definitions and microcopy
```

## The part that was actually hard

Not the model call. Replacing text in someone else's editor.

Every surface stores its editing state differently, and the naive approach
breaks the moment a user switches tone after seeing the first result. The
selection is stale, the DOM has moved on, and Replace either does nothing or
overwrites the wrong range. Getting that right took several passes: storing the
original range so it survives a mode switch, reading current text from the DOM
rather than a cached options array, and a separate adapter for Slack because its
editor does not behave like a contenteditable.

Chrome Web Store review forced a second round of work. The first submission was
rejected on Manifest V3 compliance and over-broad permissions, so host access is
now enumerated site by site rather than requested wholesale.

See [`DECISIONS.md`](./DECISIONS.md) for the architecture tradeoffs, including
why this runs on the Node runtime rather than the edge.

## Honest limits

- No automated tests. The regression classes are known and documented above, but they are not covered.
- Quality is judged by hand. There is no eval harness scoring rewrite quality, so "better tone" is an unmeasured claim, and the routing thresholds come from iteration rather than a scored comparison.
- Name redaction is a heuristic, not NER. It is tuned to prefer a missed name over a mangled message, so it will not catch an unusual name used only once mid-sentence.
- Two variants per request are returned; there is no ranking between them.

## Licence

MIT.
