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

## `gpt-4o-mini`, not a larger model

The task is bounded. Rewrite one short message into one of three named tones,
preserve the specifics, add nothing. That is a constrained transform, not open
reasoning, and the larger models did not produce better output on it in testing.

Temperature sits at 0.7 rather than lower, because the two returned variants
need to actually differ. At low temperature they collapse into near-duplicates
and the choice becomes meaningless.

Responses are requested in JSON mode. An earlier version parsed prose and broke
whenever the model added a preamble or labelled the versions.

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
