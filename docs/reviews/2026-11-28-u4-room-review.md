# U4 development assembly review

Accept UI `bc69bfd4fd730fec95171255bfa30061314c6254`, including its separately
retained foundation and record-alignment commits, as a pure development
projection and static report. The [package guide](../../packages/room-review/README.md)
and [fixed producer handoff](../ui/room-review/c6-1-follow-up.md) define the scope.
It is separate from the player discovery/overmap boundary and grants no travel.

The correction removes the erroneous requirement that the physical-layout seed
equal the retained overmap seed. Both are displayed distinctly, with context
checked through world/library/source identities. The actual accepted C6.1 triple
now projects unchanged with `c6-fixture-world` and `c6-fixture-assembly` intact.
True foreign context refuses while preserving the exact prior accepted view.

Ordered `geometryPath`, `physicalFloorId`, endpoint instances/chunks and local
floor mappings remain visible. Missing or inconsistent declared references
produce diagnostics; malformed consumed shapes refuse. These are declared
query witnesses, not SDK motion, gate permission, source-entry triggers or
proof of a physical map. The UI does not recompute complete canonical producer
hashes or run geometry queries; the offline capture separately calls public C6
validators before producing its retained report.

## Actual fixture reports

The [overview](../ui/room-review/c6-1-test-only/overview.html) and
[seed comparison](../ui/room-review/c6-1-test-only/seed-comparison.html) are
self-contained escaped text/inline CSS with no scripts, images, network loads,
forms or travel controls. Their provenance explicitly identifies the two
**test-only rectangles**, rather than claiming accepted LimeVault geometry.
No browser-layout or rendering acceptance is implied by this headless gate.

Both preserve 187 selected references/canonical entries, 245 complete source
passage dispositions, 688 exits, 42 dynamic exits and 950 effect records.
The 205 campaign-place passage references and 544 campaign routes are labelled
as different subsets. All nine levels, original gates/effects, alias chains,
unbound source/generated routes and 770 producer diagnostics remain visible.

Only two fixture places and their reciprocal query paths are bound. The
same-world `variation-0` comparison reports ten changes: two placements and
eight route-context rows, with zero source-identity changes. Six of those route
rows remain unbound; changed endpoint metadata does not add connections.

## Independent checks

The exact UI archive contains 1,800 independently matched Git blobs. Its SHA256
is `1c609c3cc1fae28b83a99abb6a616d8566af2bf5bb13ac6fea2ac7ac8b129058`.
All 96 focused tests pass. Additional public-API probes retain every ordered
path/floor, resolve bound endpoint mappings, distinguish independently selected
seeds, preserve a prior view on true context refusal, compare a further seed
without source drift, and escape inserted markup without changing input data.

```text
node --test tests/room-review/*.test.mjs
node tools/room-review/capture-c6-fixture.mjs --check
```

Capture reproduces both HTML files and provenance exactly. Overview SHA256 is
`ce61c4946585c64b84d0981a5c587ae8affbb6f15408b5aff1c54964201bbf81`;
comparison SHA256 is
`06dac8853242f8d05e1e254d26b572069344d2efb27d48edca04b65e826cd8ae`.
Complete source checks, the integrated root suite and direct UI suite run after
integration. Root export/test discovery remains Coder-owned for the next bounded
wiring change. No declaration-compiler or browser-layout proof is claimed.

## Next review output

UI can now prepare a compact report of the separately accepted C6.2 real-vault
input, local paths and unbound campaign result. It must distinguish measured
authoring, local query readiness and native/gameplay proof. Reference pictures
and exported views require explicit fixed-byte selection; a query plan is an
illustration of supports/paths, not rendered mesh conformance. No service-v2
runtime adoption, renderer, phone UI or Pages update follows from this acceptance.
