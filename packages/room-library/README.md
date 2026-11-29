# C6.1 pure room library and fixture assembler

`sewer-demons-revival/room-library` runs in Node without an SDK, renderer, DOM,
browser storage or image decoding. It validates a source-bound library and
produces a **separate physical candidate** for an exact retained campaign world.
The current example and complete replay are **test-only rectangles**, not A5
geometry, a LimeVault reconstruction, rendered-geometry proof or playable rooms.
The accepted C2/C4/C5 profiles, saves, pins and phone preview are unchanged.

The separate [C6.2 reviewed A5 input](REVIEWED.md) now adds the exact measured
LimeVault query library and local path evidence. Its campaign candidate remains
physically unbound; it does not replace or relabel the C6.1 fixture below.

The separate [C6.3 native query checkpoint](NATIVE.md) opts into the byte-pinned
public SDK for the actual first vault. Its local movement evidence does not
change the campaign assembly or the pure API's guarantee envelope.

The early schema commit `64bf7b6` remains fixed. The broader API is declared in
[index.d.mts](index.d.mts). Its shared fields follow
[room-archetypes-v1](../../docs/contracts/room-archetypes-v1.md).

```text
npm run check
npm test
node tools/room-library/make-example.mjs --check
node tools/room-library/scenario.mjs --check
node tools/room-library/prove-pure-package.mjs
```

The scenario regenerates four named files under
[source/room-library/fixtures/test-only-c6-1](../../source/room-library/fixtures/test-only-c6-1/report.json).
Without `--check` it writes them; with it, every byte must match. It contains a
retained nine-level C2 world, full library, complete assembly and eight-seed
report. One query form (4,372 UTF-8 bytes) creates two instances and two directed
geometric routes. Other source/generated routes remain classified and explicit.
The directory's attributes preserve exact JSON bytes across Git checkouts.

## Source and library identity

The sanitized [source index](../../source/room-library/source-index.json) retains
all 187 selected art/record hashes, their original passage/physical aliases,
interpretation limits and all 245 source dispositions. The runtime ledger adds
all 688 source exits/effects, 42 dynamic exits and the existing generation-policy
bundles. Actions, state views and endings retain their source classifications;
they do not become additional rooms. All nine material profiles are required.

`catalogueDigest` is the campaign semantic `CONTENT_DIGEST` (`b34435d1…`),
distinct from the catalogue's recorded LF byte hash. The art selection is fixed
at `99a453321b27103f3a2c590e74ccb62502a57869`, tree
`64b06e9fc5cb722d56cb00f15b5fc0fe0cf038d0`. The index's canonical identity is
`room-source:ebfc931807bacd8b433e2ea3c167c4d37740c65c896d5ed9ba862a6c80040b5c`.
See the [provenance guide](../../source/room-library/README.md) for Git intake.

`createRoomLibrary(design, geometryFiles)` accepts a full `DesignCatalogue` and
an exact path-to-UTF8-text/byte-array map. It validates the complete source
coverage, transitive co-location graph, material roles, source-to-port bindings,
geometry hashes, supports, ports and standing anchors. Missing/cyclic aliases,
unreferenced files, case aliases and unknown references refuse. It returns a
detached, deeply frozen library. `validateRoomLibrary` reconstructs and compares
the entire normalized body; changing/resealing only an outer hash cannot hide
geometry, source-ledger or alias tampering.

`libraryId` hashes that complete normalized body, including exact query UTF8.
`Archetype.geometryRef` hashes **only the strict query sidecar**. Neither hash
certifies glTF vertices, binary buffers, UVs, material images or render composition.
Those require a separately selected complete visual/authoring closure with its
own hashes, cross-referenced to the query hash. No A5 or visual closure is adopted
by this checkpoint. Runtime packing adds only the sanitized index and this code;
it does not automatically pack 187 images or raw authoring/tool request records.

## Measured geometry

The [small schema example](../../tools/room-library/examples/test-only-bay.json)
declares `room-aabb-flat-v1`, metres, `x-y-horizontal-h-up`, and:

- Explicit floors `{floorId,surfaceH}`, flat support rectangles with source IDs,
  and positive-volume blockers, including ceilings. Painted air/liquid/meshes
  supply no support. Floor heights are not inferred from narrative levels.
- Ports at the **outer collar mating plane**, with cardinal outward normals.
  `clearWidthM` is the usable query lane and may be narrower than the doorway;
  `clearHeightM` is checked at its full declared height, not just body height.
- A separate inward `approachAnchorId`: the complete lane-width support square
  and headroom must fit. A 1m lane needs at least 0.5m inward setback.
  The plane itself is not an isolated full-foot landing.
- Empty anchors/zones for later work. Standing anchors receive body-envelope
  checks; other markers confer no action authority. Reserved-zone contents are
  always empty. Walking and authored-route endpoints require supported approaches;
  this profile does not implement stairs or capability-boundary traversal.

Transforms are translation plus declared proper quarter turns; no mirroring,
resizing, cap removal, trimming, wall cutting or geometry repair occurs. The
standing body is height1.75m/radius0.25m/speed2.4m/s, with square support.
Rectangle-union coverage and positive-volume obstruction checks retain even
sub-micrometre gaps/blockers. Conservative swept AABBs can reject a path that a
more capable solver might find; no arbitrary unproved path is added.

## Assembly and path scope

```js
import {
  assembleCampaignRooms, createRoomAssemblyStore
} from 'sewer-demons-revival/room-library';

// world and library are complete checked inputs, retained separately.
const assembly = assembleCampaignRooms({world, library, seed: 'review-0'});
const store = createRoomAssemblyStore({world, library, assembly, persist});
const result = store.generate({seed: 'review-1', attemptLimit: 32, extentM: 256});
// A refusal preserves store.snapshot() and its complete prior save.
```

The assembler never reads the C2 schematic layout as metres. It starts measured
instances with allowed turns, mates compatible preauthored collars, checks actual
combined support/headroom, then packs independent components apart into explicit
chunks. It preserves all source routes, gates, conditions, preceding effects,
directions and generated-connector provenance. Geometric seams execute no story.

For this initial profile, only reversible, same-level, ungated, unconditional
base-passage walking exits with explicit port bindings may be geometrically
`bound`. Mates must have equal declared lane width/headroom, opposite normals and
a coincident plane. Both internal story-to-approach paths must pass square-body
sweeps through declared standing waypoints; **clear endpoint pads alone do not
prove connectivity**. The entire seam also passes the full declared lane width
and height using the assembled support union and one mapped physical floor.

Minimum multi-location source bundles and non-co-location design relations have
no measured bundle witness in C6.1, so their affected instances stay unbound.
Explicit unresolved locations/exits stay unbound. Gates/effects, story transfers,
cross-level/dynamic routes, generated C2 corridors, stairs and unmatched ports
never acquire a generic open corridor. Co-located source views can share one
instance but retain separate passage identities and unbound source triggers.

`RouteBinding.geometryPath` is a conservative **query witness**, not an installed
mover trace or a story-entry trigger. Points use transformed assembly metres
`{x,y,h}` (x/y horizontal, h up), with first/last at the from/to story anchors.
`fromInstanceId`/`toInstanceId` identify the endpoint instances; both share one
`chunkId`. `physicalFloorId` names their common mapped `AssemblyChunk.floors`
entry, never a source level or shell-local floor. `Instance.floorBindings`
retain the local-to-physical reverse map. Unbound, co-located and story-only
routes have an empty path and null physical floor. No cross-chunk or multilevel
flat path is fabricated. Derived chunk/instance/floor IDs fit the SDK's 96-character
limit; canonical game/source IDs remain separate and intact.

The identity includes placements, bindings, world/library identities, seed,
assembler/body versions and limits. Chunks have preliminary ceilings of32 floors,
32,768 surfaces and4096×4096×2048m bounds. These are structural guards, **not public
provider conformance or encoded-world byte-budget proof**. C6.3 must compile,
validate and move through the actual installed reviewed SDK before claiming that.

## Restore and atomic acceptance

`encodeRoomAssembly`/`decodeRoomAssembly` use the complete retained assembly and
exact world/library context. A restorable checkpoint consists of all three
artifacts; a seed alone is insufficient. Validation replays the current bounded
algorithm to verify every retained placement/binding/witness and returns the
checked saved artifact. There is no seed-only fallback or silent version repair.
Wrong context, old versions, altered geometry/paths/source ledgers or resealed
inconsistent bodies refuse before replacing an accepted artifact.

JSON/canonical data is bounded to8MB,250,000 nodes and depth28. Path work is capped
at8,192 segment checks, rectangle coverage at5,000,000 panel/slice operations per
query, and placement attempts at1–32 per component. `limits.extentM` and
`limits.pathCheckLimit` are identity fields. Public validation throws
`RoomLibraryError` with stable `code`, `path` and diagnostics. Canonical hashing
sorts object keys and retains array order; accessors/cycles/exotic data refuse.

The optional store calls synchronous `persist(completeSave)` before acceptance.
Only literal `true` commits; false, throws, promises and reentrant calls refuse.
Snapshots and saves are detached/frozen or strings. Without a supplied durable
callback it is an in-memory store, not a disk-durability claim. Inspection,
generation and restore execute no source entry/action/clock/RNG, combat, resource
or item behavior.

`prove-pure-package.mjs` packs the game offline, installs outside every source
checkout, asserts the SDK is absent and restores the three fixture artifacts
through public imports. Its temporary consumer/cache are removed after exit;
the archive/report are retained in its printed task directory. This proof is
distinct from C6.3's deferred actual installed Nautilus route gate.
