# Hellmouth walking boundary v1

Architect assignment contract, 2026-11-27. This defines the next producer/UI
boundary; it is not an implementation claim. Baseline game commit is
`5fb508fa6bed60be9dc780ce9f8c7e4cad6e0131`. Shared overmap v1 remains unchanged.

## Native profile and authoring

Use `hellmouth-authored-aabb-route-v1`, initially A1 layout A only. The conformance
body is `human-standing-175-v1`: upright 1.75 m height, radius 0.25 m, conservative
0.50 × 0.50 m square footprint, walk speed 2.4 m/s. It is a declared query body,
not final character art. Do not silently resize it or inherit the engine's farm
actor/default speed. Other bodies require a declared accepted profile.

A2 authors `assets/rooms/hellmouth/traversal-v1.json` with `schemaVersion: 1`,
profile/map/layout identity, exact source file hashes and named mesh references.
It contains `bodyProfile`, `supports`, `blockers`, `passages`, `anchors`,
`stairRoutes` and `boundaries`. Use `{x,y,h}` metre points and `{min,max}` boxes.
Each authored geometry record carries an `id` and `sourceMeshIds`; annotate
new corrections explicitly. Artist/Coder may refine the detailed sidecar record
schema together, reporting changes before they alter the public snapshot/command
boundary. Architect owns changes to this contract.

The installed AABB query profile is conservative, not exact curved-mesh physics.
Declare its supported subset. Flat walking needs whole-footprint swept support;
head/body sweeps must account for walls, teeth, overhead vaults, pen and furniture.
Stairs use the public authored-route provider with real endpoint support and
measured width/headroom. No universal mesh collider, step solver or fall/fluid
simulation is implied. Unsupported geometry needs refusal or a reviewed provider.

Record physical stair flight width separately from the conservative usable query
corridor. Prefer a centered 1.0 m traversal lane where supported, retaining the
measured 1.55 m A1 flight width; an already-proved full-width lane may be kept.
The public SDK binding validator requires endpoint support across the declared
route-width square. Prove that complete landing footprint, not only the smaller
actor footprint. Keep `validateBindings` intact; actor-only checks cannot replace
that readiness gate. A2 may author the minimal real landing needed for this
declared subset, with source/correction provenance and no invented destination.

Authoring stays in A1 local coordinates. Coder records any positive-determinant
art-to-query-world translation/yaw needed by the SDK, transforms geometry and
anchors consistently, and retains it as immutable binding identity. No mirroring.
Snapshot poses are in that declared query-world metre frame. Narrative L5 is
independent of native floor IDs/heights.

The final A2 composed scene explicitly replaces `gullet-shadow-shell` with
`a2-gullet-clearance-shell`; its active geometry and query proxies must agree.
For the public SDK's strict monotonic route check, a path height within 1e-7 m
of an explicit authored floor elevation may snap to that elevation. Record each
adapter snap in binding identity and preserve the original sidecar bytes.

## Passage and action policy

The story hub covers jaw, front throat and the side-room approach. A2 places the
rear Throat story boundary beyond that branch. An art seam such as `jaw.throat`
is not automatically a source passage boundary. Preserve source transitions:

| Crossing | Canonical source exit |
| --- | --- |
| Hub → rear Throat | `Hellmouth:exit:0` |
| Rear Throat → hub | `TheThroat:exit:2` |
| Hub → Arrivals | `Hellmouth:exit:2` |
| First eligible Arrivals departure → hub | `TheArrivals:exit:0` |
| Later Arrivals departure → hub | `TheArrivals:exit:2` |

Crossing a declared passage during movement stages the matching story command
with the current inner story revision, checks its source gate, and commits
physical/story/receipt state atomically. Remain consistent at portal boundaries;
retries, redraws, loading and lingering must not repeatedly trigger entry. Bound
the movement step and number of crossing attempts. Failed effects roll back the
candidate move. A caller cannot issue an arbitrary source travel teleport.

`TheIndenture` remains at the Arrivals counter, retaining its distinct identity.
Its unimplemented work bargains and swallow/cross-level endings stay unsupported.
Both stair flights may be walked without entering an unbuilt L6 map. Mark the
unbound destination as a map capability refusal rather than inventing new prose,
an L6 room, a permanent wall or a successful passage.

Final A2 retains the Shambles source point at native y=8.50 and declares a
body-centre stop at y=8.80 on the lower landing. Check the SDK's actual requested
walk segment against that stop before support refusal, including short input
vectors. Outward contact with the plane within 1e-7 m, including exact arrival,
refuses conservatively. A valid on-plane restore and tangential/inward movement
remain allowed. The stop grants no extra support or campaign transition.

Primer learning requires the current passage, a supported approach from the
inward side, physical reach and the original source eligibility at commit. Range
uses an explicit upper-body interaction origin/volume, not an arbitrary distance
from feet that makes the two-metre anchor unreachable. Artist supplies approach
evidence; Coder owns the runtime check. Counter/rest/loot decorations grant no
effects by proximity. Preserve selected authored entry/rest policy explicitly.

Walking/traversal seconds are host-supplied simulation input. They do not invent
an extra campaign-clock cost: the retained selected-fragment profile charges
authored entry/rest as before. No ambient encounter or whole-clock parity claim.

## Public host and presentation boundary

Coder publishes `createHellmouthHost` through the optional installed
`sewer-demons-revival/hellmouth/nautilus` entry. Pure definitions/validation may
use `sewer-demons-revival/hellmouth`; regular tests must not need DOM/Three.
The host supplies `inspect`, `snapshot`, `save`, `load`, `dispatch`; inspection
and snapshot are detached/quiet. Constructor/load use the same bounded decoder.

`snapshot()` returns plain data:

```js
{
  schemaVersion: 1,
  context: {runId, worldId, mapId, bindingDigest, bodyProfileId},
  stateRevision, // one outer authority: every committed physical/story change
  storyRevision, // inner selected story revision; UI never commits against it
  currentPlaceId,
  pose: {position: {x, y, h}, floorId, motion: 'idle' /* or 'traversing' */,
    traversal: null /* or {routeId, direction: 1 | -1, distanceM, totalLengthM} */},
  story: {passageId, title, description}, // host-selected safe plain text
  actions: [{actionId, label, status: 'available' /* blocked|unsupported */,
    reason: null /* safe player-facing string when relevant */}]
}
```

Descriptions use source-linked selected prose fragments with an explicit
adaptation record. Do not execute/render arbitrary Twee/HTML, invent gate text
or display internal IDs as labels. Only current/known context enters this view.
Host action previews are presentation evidence; commit rechecks all conditions.
Traversal direction is `1` from the authored route's `from` endpoint toward
`to`, and `-1` for reverse. UI displays this state but does not choose a new
direction through an advance-traversal command.

`distanceM` measures progress from the start of the retained active path. The
SDK reverses that path for direction `-1`; distance starts at zero and increases
along it in either direction. Successful advancement retains the same route and
direction while increasing this distance, until arrival clears traversal. Compare
active-path progress directly; multiplying its change by `direction` would reject
valid return travel. The snapshot shape and save identity are unchanged.

Native intent fields are exactly:

```js
{
  commandId, runId, worldId, mapId, bindingDigest, stateRevision,
  kind: 'walk' /* 'interact' | 'advance-traversal' */,
  payload: {direction: {x, y}, seconds} // walk, nonzero unit-or-shorter vector
  // interact: {actionId}; advance-traversal: {seconds}
}
```

Time steps satisfy `0 < seconds <= 0.25`; the host revalidates. Command IDs are
caller-supplied nonempty ASCII `[A-Za-z0-9_.:-]`, at most 192 characters. Interact
may start a supported stair action; only advance-traversal progresses it. Block
ordinary walking during active traversal. UI projection cannot start clocks or
advance a pending route. Host context checks precede receipt lookup; receipts
bind the canonical full command. Invalid/stale/foreign intents preserve state.

UI publishes pure `projectLocation`, `createWalkIntent`, `createInteractionIntent`
and `createTraversalIntent`. It accepts the last accepted view for stale/context
checks, produces detached frozen results, and preserves that view on refusal.
An explicitly accepted new run/load context resets the previous view. Snapshot
availability does not authorize the action. Keep raw internal diagnostics out
of player feedback and insert description/labels/reasons as text.

## Durable identity

Save the exact generated campaign, selected story profile/state/RNG/resources,
native definition/binding identity, root transform, support/world/actor state,
stair progress, revisions and command receipts in one candidate. Recheck fixed
geometry and route/actor identity on restore; mutable pose/progress must fit them.
Old C3 saves are a separate profile, with explicit refusal rather than silent
conversion. Declined or failed persistence and invalid loads leave the accepted
record intact. Event IDs are run/world/map-bound; story event IDs retain their
committed source namespace. Present events only after durable acceptance.
