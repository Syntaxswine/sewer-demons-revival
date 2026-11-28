# C6 schema checkpoint

This is the early concrete schema/example, based on `6c90c342` plus the Architect's
`3cd37ea` identity/material and `57e0ca3` seam clarifications. Full C6.1 library
validation, source normalization and seeded assembly are still in progress.
Only the implemented data/geometry functions are public at this checkpoint.
There is no SDK, renderer, game host, item creation or Pages change.

[index.d.mts](index.d.mts) defines the form, catalogue, normalized-library and
separate assembly record shapes for A5/U4 coordination. The small executable
[test-only bay example](../../tools/room-library/examples/test-only-bay.json)
includes its exact geometry JSON text and byte hash. It is not accepted A5 art,
nor a reconstruction of the LimeVault vault. Its 4×6 rectangle and flat ceiling
exercise the schema only. No production library or campaign is supplied yet.

```text
node tools/room-library/make-example.mjs --check
node --test tests/room-library/*.test.mjs
```

The public `validateRoomGeometry` returns a detached, deeply frozen copy or throws
`RoomLibraryError` with a stable `code`, `path` and diagnostics. Canonical JSON
hashing sorts object keys and retains array order. Data is bounded before hashing;
cycles, custom prototypes, accessors, sparse arrays and non-finite values refuse.
Geometry file SHA256 always means exact UTF-8 bytes, not a reformatted object.
The catalogue's `catalogueDigest` is the existing campaign `CONTENT_DIGEST`;
`libraryId` will bind the complete normalized library and all geometry identities.

Geometry uses `room-aabb-flat-v1`, `units: "metres"`,
`frame: "x-y-horizontal-h-up"`, explicit local `bounds`, and:

- `floors`: `{floorId, surfaceH}`. Heights are explicit; no narrative-level or
  default-storey conversion occurs. Supports on a floor have exactly that height.
- `sourceElements`: `{sourceId, kind: "mesh" | "construction"}`. Every support
  and blocker retains one or more of these IDs for later proxy/source review.
- `supports`: `{id, floorId, surfaceH, bounds, sourceIds}`. They are flat positive
  area rectangles. Coverage is their actual union, including panel seams.
- `blockers`: `{id, bounds, sourceIds}`. These are positive-volume AABBs, including
  ceilings. This profile does not infer support from a visual mesh or empty air.

Generic form ports and anchors belong to `Archetype`, outside reusable geometry:

- Port `position` is the outer collar mating plane. `normal: {x,y}` is an outward
  cardinal unit vector. `clearWidthM` is the guaranteed usable lane, which can be
  narrower than the measured doorway; `clearHeightM` is its guaranteed headroom.
- `approachAnchorId` names a separate inward `standing` anchor. Its support must
  cover the full lane-width square, with sufficient headroom and wall clearance.
  A 1m lane therefore needs at least0.5m inward setback. The plane is not an isolated
  full-foot landing: the complete seam is checked against the assembled union.
- `supportId` resolves to a named local support. A later compiled assembly must
  explicitly map touching local floors to one physical support floor. Unmated
  ports remain unbound. No wall/cap removal, trim or repair is implied.
- Standing anchors receive conservative square full-body support/obstruction
  checks. Other anchor roles are empty positional markers, with no action authority.
  `reservedZones.contents` is always `[]`; item/encounter payloads are refused.

`materialProfiles` has exactly nine `{levelId,profileId,label,roles}` entries.
Form `materialRoles` are role IDs; material profiles provide their level-specific
interpretation. Palette/family selection never authorizes movement or source effects.
`ContentBinding.portBindings` associates original `sourceExitId` with `portId`
separately from a generic form port. `storyAnchorId` similarly preserves each
narrative view; sharing geometry does not execute or merge its story.

The pure envelope checks are conservative AABB/rectangle checks, not an installed
Nautilus or visual-conformance claim. Actual authored shell acceptance, complete
source-library validation, fixture assembly/restore and installed provider proof
remain later checkpoints. Existing C2/C4/C5 semantics and saved shapes are unchanged.
