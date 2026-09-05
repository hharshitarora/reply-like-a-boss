# Decisions

The tradeoffs behind Boss Dial, and what each one cost.

## Node runtime instead of the edge

The API started on Vercel's edge runtime. Edge is the obvious choice for
something latency-sensitive that does one outbound call, and for a while it was
right.

It stopped being right once auth moved server side. `firebase-admin` verifies ID
tokens against Google's certificates and needs Node APIs the edge runtime does
not provide, and working around that meant either trusting a token the client
decoded itself or reimplementing verification by hand. Both are worse than a
slower cold start.

So the handler moved to the Node runtime. The cost is real: higher cold-start
latency than edge would give. It buys a token that is actually verified against
Firebase before a request is allowed to spend money on generation. For a tool
that meters usage per user, an unverifiable identity is not a tradeoff, it is a
hole.

## Two models, routed per request

The rewrite task is not one task. "finish this" and a four-sentence message to a
skip-level are different jobs with different failure modes, and paying the same
price for both is waste in one direction and false economy in the other.

Short, informal messages go to **Claude Haiku**. On a one-line transform its
output is not separable from a larger model's in blind comparison, and it is
faster and materially cheaper. Longer or more formal messages go to **GPT-4o**,
which holds structure better across several sentences and is less likely to
flatten a nuanced request into a demand. Getting the register wrong on a message
to leadership costs more than the token difference.

Routing is on length plus a formality signal rather than length alone, because
the expensive mistakes correlate with register, not word count. A short message
containing "as discussed" or "escalate" goes to the larger model regardless.

Both providers are called over plain `fetch`. This service has one runtime
dependency and neither vendor's SDK earns a second. Anthropic has no JSON mode,
so the assistant turn is prefilled with an opening brace to force the shape
rather than maintaining a second parsing path.

If `ANTHROPIC_API_KEY` is absent, or Anthropic errors, the request falls through
to OpenAI. A routing decision is an optimisation. It should never be the reason
someone cannot rewrite a sentence.

Temperature sits at 0.7 on both rather than lower, because the two returned
variants need to actually differ. At low temperature they collapse into
near-duplicates and the choice stops meaning anything.

## PII never reaches a model provider

People paste real workplace messages into this. Those messages carry colleagues'
names, work email addresses and phone numbers, and none of that is needed to
answer "make this sound more confident".

Redaction alone would be wrong, because deleting "Sarah" from "Can you ask
Sarah?" changes the message. So each match becomes a stable placeholder, the
model is instructed to carry placeholders through untouched, and the real values
are substituted back into the returned text. The provider sees `[NAME_1]`; the
user sees Sarah.

Ordering is deliberate. Scrubbing happens **before** the routing decision and
before either provider is contacted, so no vendor sees an original string, and
the router cannot leak content by choosing on it.

Emails and phone numbers are structured and matched exactly. **Names are a
heuristic and are deliberately conservative.** Salutations, sign-offs and
`@mentions` are treated as certain; any name found there is then redacted
everywhere else it appears in the message. Beyond that, only mid-sentence
capitalised words that are not on a known non-name list are taken, and
sentence-initial words are skipped entirely so that "Send the report" does not
lose its verb.

That trade is intentional in one direction: a missed name is a privacy miss, but
a false positive corrupts the user's own message. When the two conflict, leave
the token alone.

The same rule applies to telemetry. Spans carry counts of what was redacted,
never the values, and the authenticated user's email was reduced to its domain
for the same reason. Scrubbing content while shipping the account address to a
third-party observability backend on every request would be theatre.

## Usage limits enforced on the server, not the client

The first version capped usage in the extension: a session limit and a daily
limit held in local storage. It shipped quickly and it was trivially bypassable
by anyone who opened devtools.

Limits are now counted in Firestore, keyed to the verified Firebase user, and
checked before generation. This is the same lesson as the runtime decision, one
step earlier: any control that runs on the client is a suggestion.

## Zero runtime dependencies in the extension

The extension ships TypeScript compiled by Vite and nothing else. No framework.

The UI is a popup and an injected panel, which is not enough surface to justify
a framework, and everything shipped into a Chrome extension is code the Web
Store reviews and the user's browser executes on 21 different sites. A smaller
bundle with no third-party runtime is easier to review, easier to reason about,
and has no supply chain to inherit.

The cost is that the UI is written by hand against the DOM, which is more code
for anything stateful.

## Host permissions enumerated site by site

The first Web Store submission requested broad host access and was rejected on
Manifest V3 compliance.

Rather than argue the case, host permissions are now listed explicitly, one
entry per supported site. It is more maintenance, since a new surface means a
manifest change and a new review. It also means the permission prompt a user
sees names the sites it will run on, which is a fair thing to be held to for
something that reads selected text.

## A dedicated Slack adapter

Everything else is handled by generic contenteditable and textarea detection.
Slack is not, because its editor does not respond to the same replace path, so
it gets its own adapter.

Keeping it separate rather than generalising the main path was deliberate. One
named exception is easier to read and to delete than a general mechanism built
around a single awkward case.

## What was not decided

There are no automated tests, and no eval harness scoring rewrite quality. Both
are known gaps rather than positions. The regression surface that actually broke
repeatedly, selection state surviving a mode switch, is the obvious place to
start.
