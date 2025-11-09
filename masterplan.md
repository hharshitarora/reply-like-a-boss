masterplan.md — Chrome Extension “Dominance Dial” (Working Name)

1) App overview & objectives

A Chrome extension that helps users rewrite messages into a more assertive, workplace‑safe tone. Users click a Grammarly‑style floating button near any text box, pick a dominance mode on an analog “dominance meter,” get two rewrite suggestions, and replace their text with one click.
Goals: reduce over‑apology/hedging, speed up confident communication, and deliver a memorable, fun UI that’s still appropriate for professional settings.

2) Target audience
	•	Knowledge workers who communicate in Slack/Gmail/Google Chat/issue trackers all day.
	•	People who default to overly polite or indirect phrasing and want crisp, confident messages.
	•	Early adopters: tech teams, product/ops/CS, founders, recruiters.

3) Core features & functionality
	•	Floating action button (FAB): appears on focus in most inputs/contenteditable fields; also offers site‑specific adapters.
	•	Dominance meter (3 modes):
	•	Not too hurt feelings: polite firmness; light softeners allowed.
	•	Reply like a boss: direct, confident, no unnecessary softeners.
	•	Rail this shit up: very assertive, crisp, zero fluff—still workplace safe (no insults/profanity).
	•	Rewrite suggestions: show two alternatives per request; user taps Replace.
	•	Hybrid surface support:
	•	Universal hook for most text areas.
	•	Polished adapters for prioritized surfaces: Slack (web) v1, Gmail next.
	•	Latency target: ≤1–2 seconds end‑to‑end.
	•	Invite‑only access: Google Sign‑In or email magic link, gated by invite code.
	•	Usage controls: ~5 rewrites/session, 50/day per user, with soft warnings on limits.
	•	Privacy‑first behavior: processing only on click; zero retention at the LLM provider; no raw text stored by us.

4) High‑level stack recommendations (conceptual)

Extension (Client)
	•	Chrome Extension Manifest v3
	•	Content script to detect editors and inject FAB + popover UI
	•	Minimal, framework‑light UI (web components or tiny view lib) for performance

Backend API
	•	Lightweight Node/Express or Cloud Functions (AWS Lambda / Firebase Cloud Functions)
	•	LLM provider: start with cheapest strong model class (e.g., GPT‑4o‑mini or Claude Haiku equivalents with no data retention options)
	•	Auth: Firebase Auth (Google + Email Link); invite code stored in Firestore/DB and verified server‑side
	•	Observability: request metrics only (latency, token length, mode), no content logs

Alternatives (pros/cons)
	•	Supabase (Auth + Postgres)
	•	Pros: great DX, magic links, built‑in DB; Cons: adds DB mgmt early.
	•	Clerk
	•	Pros: polished auth components; Cons: paid sooner than Firebase.
	•	Self‑hosted LLM
	•	Pros: full control; Cons: higher ops cost + latency risk; overkill for MVP.
Recommendation: Firebase Auth + serverless API + zero‑retention mainstream LLM for fastest path, lowest integration overhead, and good cost control.

5) Conceptual data model

We avoid storing message content. We store only what’s needed for auth, gating, and analytics.

Entities
	•	User
	•	user_id
	•	email
	•	auth_provider (google/email)
	•	invite_status (pending/accepted/revoked)
	•	created_at
	•	UsageCounter (daily)
	•	user_id
	•	date
	•	count_requests
	•	SessionCounter (ephemeral client)
	•	In‑memory per browser session (reset on restart/expiration)
	•	Telemetry (redacted)
	•	user_id
	•	timestamp
	•	mode_selected
	•	input_length_bucket (e.g., 0–50, 51–200)
	•	latency_ms
	•	success/failure_reason

6) UX & UI principles

Style: Sleek foundation with playful personality.
	•	Foundation: clean typography, soft shadows, rounded corners, subtle motion, accessible contrast.
	•	Personality: animated analog needle, witty but professional microcopy (“Boss Mode engaged”), mode‑colored accent ring.
	•	FAB behavior: small gauge icon near the lower‑right of the focused field; keyboard shortcut (e.g., Cmd/Ctrl + Shift + B) optional in v2.
	•	Popover layout:
	•	Top: Dominance meter (3 labeled detents) with needle animation.
	•	Middle: Two rewrite cards (Option A/B) with “Replace” button on each.
	•	Bottom: “Copy,” “Undo,” “Try again,” and a tiny “Why this rewrite?” tooltip for trust.
	•	Accessibility: ARIA roles/labels, keyboard‑navigable, reduced motion mode.

7) Security & privacy considerations
	•	Zero retention at provider: use settings/tenants that disable training & logging of prompts.
	•	Process on click only: no background scanning; content is sent only when user triggers.
	•	Minimize PII exposure: send only the selected text; avoid page context unless needed for coherence.
	•	Transport security: HTTPS/TLS, short‑lived auth tokens, signed requests from extension.
	•	No content storage: we do not persist raw user text.
	•	Regional control: route via US region initially; document data flow for transparency.
	•	Abuse prevention: per‑user and per‑session caps; server‑side rate limiting.

8) Third‑party integrations (near‑term)
	•	Slack (web) adapter: robust selection/replace, handle contenteditable quirks.
	•	Gmail (web) adapter: detect compose areas, maintain formatting when replacing.
	•	Analytics: privacy‑respecting metrics (e.g., PostHog self‑hosted or GA4 with IP anonymization) for funnel tracking without content.

9) Scalability & cost control
	•	Model strategy: default to cheaper model for all requests; enable a “Precision pass” toggle later (falls back to a higher‑end model only when user asks).
	•	Caps: ~5 per session; 50/day/user; soft warnings; server‑side enforcement.
	•	Prompt discipline: short, templated prompts with clear tone rules; include 2–3 few‑shot examples per mode.
	•	Caching: none for user content (privacy), but we can cache mode guidelines and prompt templates.

10) Potential technical challenges & mitigations
	•	Custom editors / shadow DOM: build an adapter layer; start with Slack/Gmail; maintain a small registry for site‑specific selectors.
	•	Iframes/cross‑origin: extension isolated worlds can’t reach every frame; gracefully degrade (hide FAB) and show a “Not supported here yet” tooltip.
	•	Race conditions (apps re‑rendering): debounce detection; re‑locate cursor/selection after rewrite; add “Undo” that restores original text.
	•	Latency spikes: queue spinner with playful copy; retry once; show “Try again” if over 2s.
	•	Tone drift / aggression risk: hard guardrails in prompt; automated tests with a bank of “do not cross” examples.

11) Development phases & milestones

Phase 0 — Prep (1–2 days) ✅ COMPLETE
	✅	Name: "Boss Dial" (formerly "Dominance Dial")
	✅	Icon, color palette (Teal/Purple/Orange for modes)
	✅	Microcopy voice: confident, professional, no profanity
	✅	Mode labels: "Polite Firm" / "Confident" / "No-Nonsense"

Phase 1 — MVP Core (1–2 weeks) ✅ ~90% COMPLETE
	✅	Universal detection + FAB injection (works across most sites)
	✅	Popover UI with analog meter + two‑option results (polished, stable)
	✅	Slack web adapter (robust replace with execCommand fallback)
	✅	Backend API (Vercel Edge runtime, serverless)
	✅	Firebase Auth (Google Sign-In working)
	⚠️	Email link auth (not implemented - Google only)
	⚠️	Invite code gating (exists but currently disabled in API)
	⚠️	Usage caps + soft warnings (client-side only, not enforced)
	✅	Zero‑retention LLM integration (GPT-4o-mini, temp 0.8)
	✅	Enhanced prompts with few-shot examples for diversity

	REMAINING FOR PHASE 1:
	❌	Enable invite code validation (30 min)
	❌	Server-side usage caps enforcement (2-3 hours)
	❌	Usage badge in popup (1 hour)

Phase 2 — Polish & Beta (1–2 weeks) ⚠️ ~10% COMPLETE
	❌	Gmail adapter (universal hook works but not optimized)
	⚠️	Accessibility pass (basic ARIA only, needs screen reader testing)
	❌	Keyboard shortcuts (Cmd/Ctrl + Shift + B)
	❌	Observability (console logs only, no metrics aggregation)
	❌	Tone guardrail tuning with example bank
	❌	Landing page + onboarding flow for invites

	PRIORITY FOR PHASE 2:
	❌	Landing page (4-6 hours)
	❌	Gmail adapter (4-6 hours)
	❌	Undo functionality (2-3 hours)
	❌	Basic observability/analytics (3-4 hours)

Phase 3 — Growth Hooks (post‑beta) ❌ NOT STARTED
	❌	Settings: default mode per app, shortcut customization
	❌	Team invites and org‑level caps
	❌	Paid tier experiments (higher caps, premium model, team analytics)

CURRENT STATUS (as of latest update):
	•	Phase 1: 90% complete - core experience is polished and working
	•	Phase 2: 10% complete - needs gating, monitoring, and landing page
	•	Phase 3: 0% complete - post-launch features
	•	Estimated time to production-ready: 1-2 days of focused work

12) Future expansion ideas
	•	Desktop app / system‑wide helper (Electron/Tauri) for native Slack/Teams and any desktop app.
	•	Personal style profiles (e.g., “Exec succinct,” “Legal precise”) with toggles.
	•	Org policies (approved tone guidelines, company lexicon).
	•	Language support beyond English (preserve meaning across languages).
	•	Context‑aware rewrites (detect if you’re replying to a stakeholder vs. a teammate; still privacy‑respecting).
	•	A/B testing of microcopy to refine brand voice and conversion.

13) Success metrics (early)
	•	Activation: % of invited users who complete first rewrite.
	•	Time to value: median time from focus to accepted rewrite (<10s).
	•	Quality: % of rewrites accepted vs. discarded; user thumbs‑up/down on options.
	•	Reliability: error rate <1%; p95 latency <2s.
	•	Cost: average cost per accepted rewrite.

14) Risks & assumptions
	•	Editor compatibility: mitigated via adapter registry and graceful fallback.
	•	Tone acceptability: balanced by strict guardrails and workplace‑safe examples.
	•	Provider changes/costs: keep provider‑agnostic abstraction to swap models easily.
	•	Adoption friction: invite‑only reduces virality early; offset with strong demo and Slack/Gmail focus.

⸻

Quick recommendations (TL;DR)
	•	Start with Slack (web) + universal hook; add Gmail in the beta polish.
	•	Use Firebase Auth (Google + Email magic link) + invite codes.
	•	Cheapest strong zero‑retention LLM first; keep prompts short and guardrailed.
	•	Enforce 5/session and 50/day caps; measure latency, success, and acceptance.
	•	Deliver a sleek base UI with a playful dominance meter and confident microcopy.

⸻
