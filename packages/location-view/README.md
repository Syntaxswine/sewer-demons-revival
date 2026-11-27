# Current-location presentation

Pure Node-loadable ES module for the
[Hellmouth walking boundary](../../docs/contracts/hellmouth-walk-v1.md).
The Architect's direction refinement at
`af3f3913cd3386b7cd84792fc1164c380f970fbf` fixes traversal direction to
`1 | -1`. This module imports no DOM, renderer, SDK, storage, clock or RNG.

## Public API

```js
import {
  projectLocation, createWalkIntent, createInteractionIntent, createTraversalIntent,
} from './index.mjs';

const result = projectLocation(hostSnapshot, {
  acceptedView: previousView, // null on a deliberately host-accepted new context
  expectedContext: adoptedContext, // optional first-view run/world/map/binding/body anchor
});
if (result.ok) previousView = result.view;

const request = createWalkIntent(hostSnapshot, {
  acceptedView: previousView,
  expectedContext: adoptedContext,
  commandId: stableCallerCommandId,
  direction: { x: 0.6, y: 0.8 },
  seconds: 0.25,
});
// If request.ok, submit request.intent to the host; creating it changes nothing.
```

Projection returns `{ok: true, view}`. Each intent builder returns
`{ok: true, view, intent}`. Refusal returns
`{ok: false, error: {code, message}, view: acceptedView}`, or a null view when
no valid previous view was supplied. Keep the accepted view on refusal.
Successful data is detached and deeply frozen; neither inputs nor an unfrozen
previous view are edited or frozen.

The view retains only shared snapshot fields plus `viewVersion: 1`, `canWalk`
and `canAdvanceTraversal`. It contains host-selected current passage/title/plain
description, exact query-world pose/motion, and listed action availability/reasons.
Internal IDs remain command/identity metadata. They never become a generated
product label. Unknown diagnostics/resources/extra fields do not pass through.
Descriptions, labels and reasons are strings, never executable markup: a later
renderer must insert them as text, never HTML.

## Context and revision discipline

`expectedContext` and/or the last accepted view guard all five context fields:
`runId`, `worldId`, `mapId`, `bindingDigest` and `bodyProfileId`. With neither
anchor, the first valid snapshot is a caller-trusted initial adoption; the module
cannot know a server's latest identity or revision. Pass the accepted view on
refresh and the adopted host context on initial binding.

Older outer `stateRevision` values refuse. At an equal outer revision, conflicting
shared text, pose/progress, current passage, inner revision or actions refuse
rather than partially replacing a view. Exact repeat inspection is quiet.
`storyRevision` is retained as metadata but never used in an intent. The counters
have no UI-imposed ordering relationship. All commands use the outer revision.
An explicitly host-accepted new run/load resets the prior-view anchor; update
the adopted context too when its identity changes.

Pose uses the host's declared `{x,y,h}` query-world metre frame. UI does not infer
physical support, body clearance or a narrative level from those coordinates.
Idle poses require null traversal; traversing poses require a route, direction
`1` or `-1`, and finite progress in `0 <= distanceM <= totalLengthM` with
positive total length. Direction follows/reverses the authored from-to route;
UI does not choose a new direction in an advance command.

## Intents and authority

All intents contain exactly `commandId`, `runId`, `worldId`, `mapId`,
`bindingDigest`, outer `stateRevision`, `kind` and `payload`.
Caller command IDs use 1-192 ASCII characters from `[A-Za-z0-9_.:-]`.
No command ID, timestamp or receipt is generated/stored here.

| Function | Extra options | Kind and payload |
| --- | --- | --- |
| `createWalkIntent` | `direction: {x,y}`, `seconds` | `walk`, `{direction: {x,y}, seconds}` |
| `createInteractionIntent` | `actionId` | `interact`, `{actionId}` |
| `createTraversalIntent` | `seconds` | `advance-traversal`, `{seconds}` |

Walking needs a finite nonzero vector of length at most one and an idle snapshot.
Walk/advance steps satisfy `0 < seconds <= 0.25`; they are untrusted requests,
not elapsed-time authority. No world point, target place, source teleport or
automatic passage travel is emitted. A traversal advance is available only when
the host reports a pending route; merely viewing it or preparing a request
leaves distance/pose unchanged.

Interaction needs a listed action whose status is `available`.
`blocked`/`unsupported` actions refuse with the host's safe reason, or generic
words if that reason is absent/blank. Missing actions refuse without an ID-based
fallback. UI does not compute reach, source eligibility, costs or gate truth.
It does not blanket-disable an interaction the host explicitly reports available
during traversal. The host must recheck commit eligibility after every preview.

The host owns context-first receipt checks, canonical idempotency, whole-save
acceptance, range/collision/support, physical/story state, RNG and resources.
An available preview or a well-formed intent is never permission to apply an
effect locally. The historical [flat C4 bridge](../../docs/ui/u2-flat-c4-review.md)
and [final stair bridge](../../docs/ui/u2-final-c4-review.md) supply actual installed
host evidence for both flights in both directions and quiet mid-route restore/resume.

## Validation and integration

From the game root:

```powershell
node --test tests/location-view/*.test.mjs
npm run check
npm test
```

The initial checkpoint had 46 direct U2 tests. With the real flat C4 bridge,
there are 53 direct U2 tests; the final stair extension brings that to **64**.
The UI branch also passes **116 existing root tests**. Root export/whitelist/test
discovery remain with Coder/Architect;
until integration, import this file directly and run the U2 command explicitly.
The `index.d.mts` declarations describe UI-owned outputs; no TypeScript compiler
or new runtime dependency is adopted.

See the [initial U2 packet](../../docs/ui/u2-protocol-review.md) and
[location flow notes](../../docs/ui/location-flows.md). Protocol fixtures alone
make no renderer or full-stair claim. The separate
[flat C4 packet](../../docs/ui/u2-flat-c4-review.md) records the actual installed
map/host bridge; the [final packet](../../docs/ui/u2-final-c4-review.md) extends it
to actual stairs. The runtime module itself still imports no SDK.
