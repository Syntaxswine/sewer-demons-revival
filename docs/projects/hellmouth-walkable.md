# Hellmouth: first walkable story map

User direction, 2026-11-27: dispatch the next projects to the existing builders
and turn accepted Hellmouth art into a walkable map connected to the story.
Initial tests remain headless. Accepted starting point:
`5fb508fa6bed60be9dc780ce9f8c7e4cad6e0131` on `codex/architect`.

This headless round is accepted: [A2 geometry](../reviews/2026-11-27-a2-complete.md),
[C4 native/story host](../reviews/2026-11-27-c4-complete.md) and
[U2 current-location bridge](../reviews/2026-11-27-u2-complete.md). Both stair
flights support both directions and mid-route restore. The generated nine-level
campaign remains in the complete save. Rendered camera/input playability is the
next gate; the assignment and acceptance criteria below retain this round's scope.

## First outcome

Build one real art-derived native map: A1 layout A, local-right Arrivals. Keep
the exact generated nine-level campaign in the save while physically binding
the Hellmouth hub, rear Throat, side Arrivals and rear stair route. Walking
across an authored passage commits the matching source entry once. Reach the
inward primer, apply its eligibility check and learn once. Restore feet, support,
story, resources, generated world and mid-stair progress without replay.

This is a bounded standing-body slice. No combat, ambient encounter adoption,
new cast, L2/L6 destination map, mirrored kit or nine-level physical completion
is assigned. C3 remains a separate accepted semantic fixture. The new map must
derive from A1/A2 evidence rather than stretching its ten-metre test world.

Use the [walking boundary](../contracts/hellmouth-walk-v1.md) and existing
[native constraints](../contracts/native-assembly-v1.md). The reviewed engine
commit/archive remain unchanged. Use installed public exports; no donor changes.

## Assignments

| Project | Owner | Files | Reviewable outcome |
| --- | --- | --- | --- |
| A2: traversal authoring | Artist | `art-source/hellmouth/**`, `assets/rooms/hellmouth/**`, `tools/art/**`, `docs/art/**` | Source-mesh-linked support/collision/portal/anchor/stair sidecar, measured approach routes and any narrowly necessary geometry correction |
| C4: art-derived walking host | Coder | `packages/hellmouth/**`, `packages/story/**`, `tests/hellmouth/**`, `tests/story/**`, `tools/migration/**`, source selection/evidence and root package/test configuration | Installed-public-engine map/host, real movement and passage commits, bounded persistence, reproducible headless walkthrough |
| U2: current-location presentation | UI | `packages/location-view/**`, `tests/location-view/**`, `docs/ui/**` | Pure native snapshot/context-action projection and movement/action intents, initially tested in Node; fixed C4 producer bridge after its delivery |
| Review/integration | Architect | Shared contracts, this brief, acceptance records | Source/topology decisions, independent fixed-commit review, integration and delivery |

Builders retain existing worktrees and preserve previous branches/local work.
Start a fresh `codex/` task branch at this assignment commit when safe; avoid
merging old personal-study or already-integrated histories into the new tranche. Inspect
their own helpers before launching replacements. No new retained service is
needed for the headless checkpoints. Continue the user's personal-work allocation
honestly and keep those artifacts out of this game delivery.

### A2 delivery

Start with a small feasibility checkpoint: the actual route from jaw to the side
room, rear approach and primer standing point. Publish the measured data early
so Coder can bind a fixed artifact. Full delivery adds both stair flights and
supported landings, fixed asset hashes, a proxy/clearance review drawing and
negative cases for walls, pen bars, furniture, floor edges and overhead teeth.

Use named exported mesh identities and real metre geometry. Flat support proxies
must stay on actual support; do not bridge the stairwell, liquid or other voids
with a room AABB. Divide curved shells into conservative obstacles without
filling their interior void. Record coverage limits and source correspondence.
The existing open Arrivals exit stays open; no invented gate/lock is required.

If a primer approach, seam or stair landing is physically absent, show the
specific gap and author the smallest source-faithful correction as a separate
reviewed A2 change. Do not silently move anchors, shorten the body, widen the
whole kit or paint a working doorway onto an obstruction. Layout B/mirroring is
not required. Artist authoring alone does not certify engine collision.

### C4 delivery

First checkpoint: validated sidecar/compile boundary and one actual installed
engine jaw-to-Arrivals walk, with closed-world collision/support and named
passage crossing. A2 is the production-data dependency. Small semantic fixtures
can test the boundary while A2 is prepared, but do not certify the art map.

Final C4 adds TheThroat as an explicit versioned selected-fragment story profile,
retaining original entry clock policy without ambient rolls, and both directions
of the rear authored stair route. Preserve the exact original Hellmouth/Arrivals
behavior already accepted. The voice, swallow ending, Indenture bargains and
unbuilt cross-level destinations refuse explicitly until separately implemented.
No arbitrary Twee evaluation or silent stat/combat conversion.

Walked crossings and their story/resource effects commit with actor/world state
in one whole-save transaction. No render/accessor/retry may enter a room again.
Bound movement, crossing loops and input/save sizes. Check complete body support,
head clearance and real obstruction; passing a centre point is insufficient.
Restore and validate the complete fixed geometry/actor/route identity using
the same constructor/load decoder. Preserve C3's corrected context and receipt
discipline; a failed load/commit cannot alter accepted state.

Publish exact API/types and a saved headless scenario for UI consumption. Keep
regular Node checks independent of DOM/Three/art decoding. The installed proof
uses the byte-verified core and packaged game in an empty offline consumer, and
must execute the real A2 map through public imports. Record the fixed A2 identity.

### U2 delivery

Consume the agreed native snapshot, showing only host-provided current passage,
description, pose/motion and context actions. Build bounded movement, interaction
and traversal intents with all context/revision fields, without own gate, range,
time, resource or save authority. Do not turn unsupported source choices into
available actions or allow a map click to teleport across the native scene.

Test immutable inputs, quiet repeated projection, stale/foreign contexts,
invalid data, action availability, traversal mode and readable safe refusal
feedback. Supply fixed protocol fixtures first; label them as UI inputs. Once
C4 is delivered, add a bridge against its fixed actual producer and preserve
complete saves across inspection/retry/failure. Coordinate that checkpoint
through Architect; fixtures are not a substitute for live integration.

Retain the painterly rust/mud/grime direction in flow notes. A renderer, camera
controls, skin assets and browser workflow follow the headless gates, rather
than becoming dependencies of this initial delivery.

## Acceptance sequence

1. Architect reviews A2 geometry correspondence and route feasibility; returns
   reproducible source/clearance defects to Artist.
2. Coder adopts the reviewed fixed A2 artifact and proves actual engine support,
   collision, passages, reach, atomic effects and reloads without a renderer.
3. UI proves the shared snapshot/intents and then the fixed C4 host bridge.
4. Architect independently replays accepted commits and integrates task files.
   Visual/input playability requires its own later workflow review.

Required scenarios include wall/pen/furniture refusal, unsupported floor and tall
body refusal, approaching the primer from the correct side, Arrivals hint/rest
exactly once per authored entry, first/return departure, Throat round trip,
stair pause/reload/resume both ways, old run/map input, missing/altered geometry,
declined persistence, duplicate commands and bounded constructor/load parity.

Run `npm run check`, `npm test`, affected art checks and installed public-package
proofs as applicable. Return fixed commits, exact commands/results and honest
limits. No deployment, other-game pin update or engine-source change is assigned.
