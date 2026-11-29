# U4.4 six-form comparison model

This first checkpoint is a pure development model of the complete accepted
C6.5 packet. The compact offline comparison report follows model review.
It adds no images, report export, browser surface or native dependency.

Start/producer commit: `836e27e87bcb3ac9e178188db8ec8b65cedabb42`.
The accepted implementation was `15fe29f` plus the producer's Promise-refusal
correction `836e27e`. The latter changes no packet bytes. Input:
[source/room-library/evidence/a5-six/packet.json](../../../source/room-library/evidence/a5-six/packet.json)
is 2,998,588 UTF-8 bytes, SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
The [public producer guide](../../../packages/room-library/REVIEWED-SET.md)
defines the complete boundary and its limits. The earlier Counterweight-only
example remains correctly labelled `completeSetValidated:false` and is refused
as a complete review input.

```js
import {projectRoomSetComparison}
  from './packages/room-review/room-set.mjs';

const result = projectRoomSetComparison(completePacket, {
  acceptedView: previousComparison, // optional; exact object survives refusal
  context: {selectionId, libraryId}, // optional public C6 context
});
if (result.ok) previousComparison = result.view;
```

`projectRoomSetComparison` calls only the public
`sewer-demons-revival/room-library` validator, `validateReviewedRoomSetPacket`.
Every inspection rechecks the original source bytes, normalized library, local
query witnesses and complete packet/context equality through that boundary.
The UI does not reproduce source intake, normalization, rotations or geometry
queries. The validator returns a detached immutable packet; the UI shapes that
copy into a deeply frozen review. It has no mutable cache or host binding.
Explicit input-file IO is confined to `tools/room-review/room-set-input.mjs`.

Success returns `{ok:true,view}`. Refusal returns
`{ok:false,error:{code,path,message,diagnostics},view:acceptedView}` (or null).
Producer error identities/diagnostics survive. Invalid UI options use
`invalid_options`. An accepted prior has the comparison version/scope/identity
and collection envelope; its children are neither traversed nor frozen on a
refused refresh. Inputs and the prior remain untouched. Accessor options and
ordinary malformed plain data are refused without running getters.

The new declaration is [room-set.d.mts](../../../packages/room-review/room-set.d.mts).
This direct module leaves the existing root exports and all old UI entry points
unchanged. Root package wiring belongs to Coder/Architect.

The six actual forms are:

| Form | Source identity | Finite support panels | Local paths | Port lane height |
| --- | --- | ---: | ---: | ---: |
| `dry-masonry-vaulted-bay` | TheLimeVault | 5 | 12 | 2.4 m |
| `dry-service-cell.gauge-flat` | TheGaugeHouse | 13 | 6 | 2.0 m |
| `dry-service-cell.sump-vaulted` | TheSumpVault | 10 | 6 | 2.0 m |
| `old-drain.choked-approach` | TheChokedArch | 10 | 30 | 2.4 m |
| `old-drain.counterweight-side` | TheCounterweight | 4 | 6 | 2.4 m |
| `old-drain.dead-letter-terminal` | TheDeadLetterDrain | 1 | 12 | 2.4 m |

`forms` retain local geometry, separate finite supports/blockers, body-ready
anchors, outer port planes/normals and inward approaches, empty reserved regions,
source port associations and exact per-form unresolved reasons. The 1.75 m body
profile remains separate from full declared lane heights. Gauge's hatch may
have a body-ready landmark position but supplies no standing port or exterior
approach. Choked's low squeeze has no standing port. Sump supplies no outside or
flood support. Drain's single dry support ends at x=1.5 m; its query bounds reach
x=6 m without supplying water floor, a crossing or a Crawl endpoint.

Each form has four independent proper-turn comparison placements. All 24
placements retain the producer's translation, determinant, geometry digest,
explicit floor mapping, 288 ordered path witnesses and 40 full-height lane
checks. Local points use `archetype-local-x-y-horizontal-h-up-metres`;
comparison points use `derived-query-evidence-x-y-horizontal-h-up-metres`.
Sump's +0.6 m local floor maps to +2.6 m after the declared +2 m translation.
Evidence floor IDs are isolated comparison identifiers. These rotations supply
neither a connected assembly nor seed variation. No floor is filled from a room
AABB, and no unsupported neighbour is inferred.

Identity collections use ordinal ID ordering; quarter turns use 0,1,2,3.
Local paths keep producer record order (numbered from 1 within each form), and
all path points, source conditions/effects and protected relation sequences keep
their original order. Coincident story/standing anchors remain distinct IDs.

`sourceCoverage`, all nine material/level summaries and separate `resources`
retain 187 references/content bindings, 245 passage dispositions, 15 direct
aliases, 42 protected relations, 688 source exits, 950 effects and 42 dynamic
exits. Alias chains do not collapse narrative passages. All source routes remain
unexecuted: 9 story-only, 54 co-located and 625 unbound. Campaign instances and
source-route bindings are both zero. Individually ready query shells supply no
adopted connected bundle/common campaign floor, external approach or source-entry
trigger. All native/render/gameplay/placement claims remain false.

Original-file metadata, selection/source identities and the one explicit
normalization remain visible; complete original UTF-8 strings stay in the
producer packet. Six visual manifests and illustration identities are
reference-only metadata. No image, glTF, mesh, binary, UV or texture resource
bytes are selected for this UI checkpoint. A later portable report must adopt
any selected visuals through a separate exact-byte resource ledger.

The accepted [first-vault page](first-vault/index.html) and
[local query-plan page](query-plan/index.html), all fourteen combined files and
old APIs remain unchanged. This checkpoint does not change phone UI or Pages.

Run from this checkout with Node >=22:

```powershell
node --test tests/room-review/room-set.test.mjs
node tools/room-review/check-room-set-model.mjs
node --check packages/room-review/room-set.mjs
node --check tools/room-review/room-set-input.mjs
node --check tools/room-review/check-room-set-model.mjs
npm run check
npm test
```

The focused cases cover the exact complete producer, all measured fields and
72/24/288/40 accounting; finite boundaries and unsupported features; source
preservation; deterministic quiet inspection; detached/frozen success; context,
byte, resealed-artifact and malformed refusals; exact mutable prior retention;
inert module import; and all fourteen previous packet hashes. No preview/server
or retained helper is needed. This is headless projection evidence; declaration
compilation, report layout, physical input, native conformance and gameplay are
outside this checkpoint.

Checkpoint validation: `npm run check` passes; `npm test` passes 543/543
with no skips (506 baseline +37 new model cases). The explicit read-only model
command reproduces the fixed packet identity/counts; four new module/tool syntax
checks and all15 affected local documentation links pass. The preservation test
checks every byte/hash in the unchanged fourteen-file vault/query-plan closure.
All foreground test/import children exited. No server, browser or retained
helper was started for this checkpoint.
