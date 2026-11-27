# Headless overmap presentation

Pure ES module consumer of the [shared v1 boundary](../../docs/contracts/run-overmap-v1.md).
Import `sewer-demons-revival/overmap-view` or `index.mjs` directly in Node; no dependencies,
DOM, renderer, filesystem, storage, clock or random source is needed.

## Public functions

```js
import { projectOvermap, createTravelIntent } from 'sewer-demons-revival/overmap-view';

const result = projectOvermap(worldManifest, hostSnapshot, {
  acceptedView: previousView, // null on a host-accepted new run/load context
  selectedLevelId: 'L5',    // optional; defaults to the current location's level
  placeLabels: labels,       // optional plain { [placeId]: playerFacingText }
});
if (result.ok) previousView = result.view;

const request = createTravelIntent(worldManifest, hostSnapshot, {
  acceptedView: previousView,
  placeLabels: labels,
  commandId: commandIdFromHost,
  routeId: selectedRouteId,
});
if (request.ok) {
  // Hand request.intent to the host's command boundary for revalidation.
}
```

Both return `{ok: true, view}`; travel success also includes `intent`.
Refusal returns `{ok: false, error: {code, message}, view: acceptedView}`;
without a previous accepted view, `view` is `null`. Do not replace a live view
when `ok` is false. Inputs, including an unfrozen previous view, are never edited
or frozen. Successful results are fresh, detached and deeply frozen.

The functions consume serializable plain data. They check the consumed v1
fields, uniqueness and reference integrity; Coder owns complete world/schema,
canonical identity, generation and progression validation. `stateRevision` is
a nonnegative safe integer. An active snapshot needs a discovered current place;
a null/unknown current place is refused. A world has all nine levels, but an
individual level may have no places. No prior view means no local evidence of
snapshot freshness; callers should pass their last accepted view on refresh.

The manifest does not require place display titles. `placeLabels` is a UI-only
lookup supplied by the host/story catalogue, not a new world/snapshot field.
It is consulted only for discovered places. Missing labels become `Current
location`, `Visited place` or `Unvisited place`; internal content IDs never
become a label. A renderer must insert labels/reasons as text, not HTML.

## View shape and discovery

`viewVersion`, `runId`, `worldId`, `stateRevision`, `currentPlaceId`,
`currentLevelId` and `selectedLevelId` identify the projection. The nine `levels`
are always ordered `L1` through `L9`. Places and routes are ordered by opaque ID
for repeatable inspection; array sorting never touches inputs.

Each level contains `levelId`, `known`, `title`, `band`, `places` and `routeIds`.
A level becomes known when it has at least one discovered place. A hidden or
empty level has `known: false`, null title/band and empty arrays. It reveals no
hidden place count, bounds, coordinates, source identities or route feedback.
Selecting such a level is safe; selecting an identity outside L1-L9 is refused.

Discovered places contain `placeId`, `label`, `contentId`, `passageIds`, `tags`,
`layout`, `visited` and `current`. Visited and current styling remain distinct.
Visited references must be discovered. Current must be discovered; the host
retains the decision of whether to mark it visited in the same snapshot.

The top-level `routes` contain only discovered directed routes with both
endpoints discovered. Each has `routeId`, `fromPlaceId`, `toPlaceId`,
`fromLevelId`, `toLevelId`, `kind`, `label`, `status`, `reason` and `canRequestTravel`.
`label` is `To <discovered destination label>`, using the same safe host-provided
place lookup/fallback as the destination node. This applies to generated Revival
corridors too: it never borrows a source choice label or parses an internal ID
into player text. Hidden endpoints produce no route or label. Label changes
remain quiet presentation changes at the same host revision.
Cross-level links appear in each endpoint level's `routeIds`; no reverse link
is invented. There are no frontier placeholders without a separate approved
host projection. Missing availability means `unknown`, never `open`. Hidden
routes' existence, endpoint IDs and feedback do not enter the view.

## Travel and refusal

An open outgoing route can produce exactly the agreed single-route intent:
`kind: "travel"`, `commandId`, `runId`, `worldId`, `stateRevision`, `routeId`,
`fromPlaceId`. The caller supplies a stable command identity. Repeating a request
with identical inputs returns equal data without creating IDs or applying effects.
Host idempotency remains necessary; the UI does not keep a command receipt store.

Blocked/unknown routes refuse with the host's safe reason or a generic message.
Selecting a route at another origin or an unavailable/hidden route also refuses.
An open UI status is a snapshot, not authorization. The host must recheck the
run, world, revision, current origin, direction, gate and resources before one
atomic commit. It alone changes location, time, RNG, story, saves and resources.
Automatic pathfinding/multi-route travel and gate evaluation are outside this UI.

Refusal codes are `invalid_world`, `invalid_snapshot`, `invalid_options`,
`world_mismatch`, `context_mismatch`, `stale_snapshot`, `revision_conflict`, `unknown_level`,
`invalid_selection`, `route_unavailable`, `wrong_origin`, `route_blocked` and
`route_unknown`. Structural errors use generic player-safe messages rather than
echoing malformed or hidden identities. A lower revision is rejected against
the previous view; a foreign run/world needs deliberate context adoption by the
host. Equal revisions permit quiet redraws, label changes and level selection;
conflicting visible current/discovery/visit/availability state at an equal
revision is refused as `revision_conflict`. This check records no hidden state.

## Checks

From the repository root:

```powershell
node --test tests/overmap-view/*.test.mjs
git diff --check
```

The semantic fixture is clearly labeled UI-only test data. Fixed C1 and accepted
C2 generated artifacts also exercise the boundary. The
[C2 review packet](../../docs/ui/u1-c2-review.md) records the current **71 passing
tests**, exact provenance and live two-place host reproduction; the
[initial U1 packet](../../docs/ui/u1-review.md) retains the C1 reference proof.
Contract fixtures do not certify complete source parity, a playable nine-level
campaign, installed Nautilus integration or measured performance.
