# V2 revision 2: unambiguous leaders and consistent identity

This correction starts at fixed `a30bb68090e509b32a354c63a5bc3cb9976bf709`.
It addresses three reproduced defects in that checkpoint: shared leader trunks
through distinct Lime markers, a factory accepting two different authenticated
packet snapshots, and an uncoded conversion failure in the Gauge anchor key.
The result remains a headless presentation checkpoint; no browser phase is
included.

The corrected [page](six-form-comparison-v2-r2/index.html) and
[layout record](six-form-comparison-v2-r2/layout.json) have a separate fourteen-
resource closure. The original [a30 v2 page](six-form-comparison-v2/index.html),
its fourteen resources and named ZIP remain fixed. V1's thirteen resources,
its default public output and the earlier fourteen-file vault/query-plan pack
are also unchanged. The earlier v2 guide is the historical a30 record; current
v2 capture/inspection/ZIP commands target revision 2.

## Annotation routing

The 42 stable A/P keys keep their existing label boxes and exact measured
marker positions. A deterministic annotation router connects each point to its
box using separated SVG segments. It operates only on projected marker points,
label destinations and existing annotation segments. It does not inspect or
query room floors, supports, blockers, paths, source routes or host state.

The annotation grid has an 8 SVG-unit step within x=24..600/y=80..520. At the
fixed 1:1 CSS scale these are pixel layout units. A bounded A* search selects
annotation paths, with at most 65,536 expanded nodes per callout. Grid routes
avoid a six-unit disc around other markers and maintain three-unit separation
from other leaders, including reserved box-entry segments. Separate identities
at exactly the same projected position fan from that shared origin; the first
six units are the disclosed common origin region, followed by separated paths.
Distinct markers never share this exception. Metadata retains every key and
source ID, including the explicit coincidence lists.

`routingExpandedNodes` records deterministic layout work. Grid spacing, marker/
leader clearance and the tiny vector-predicate rounding epsilon are SVG/CSS
presentation parameters. They are not metre/world-query tolerances, gameplay
routes, movement costs or a native conformance result. An exhausted or
unroutable detached presentation refuses with `invalid_report_view`; it does
not move markers or fall back to ambiguous leaders.

The actual SVG polylines are checked against the layout record. Independent
segment checks cover all six forms, not only the reported Lime A3/A5/A4 case.
They reject foreign-marker contact, shared trunks, leader crossings and self-
intersections, while preserving the deliberately coincident origin exception.
The independent XML inspector performs 2,130 marker-segment and 9,251 leader-
segment-pair checks for this packet.

Diagram text stays at 14 CSS pixels at 100% zoom in the existing focusable
horizontal scroll regions. Plane/normal/approach/path coordinates, finite
panels/gaps, body slices and distinct full-headroom declarations are unchanged.
Actual glyph appearance, pointer/keyboard panning and browser layout remain a
later review.

## Factory and direct presentation refusals

`createRoomSetReportV2` retains both public validation calls and compares their
complete detached identities before rendering or combining resources. A changed
second identity returns `report_artifact_mismatch` with the exact compatible
prior pack, without traversing/freezing prior children. The original fixed
artifact gate remains in the v1 factory. A stable descriptor-snapshot proxy
still succeeds; an alternate first artifact still refuses at the first gate.
No source intake or normalization is duplicated.

The direct renderer now validates the anchor fields newly used by its key:
`role` is nonempty text, and `supportId` is nonempty text or null. Gauge's actual
`landmark.back-hatch` with `supportId: {toString:null}` therefore throws
`RoomSetReportError` with code `invalid_report_view` before formatting. The caller's detached
presentation remains unchanged. The shared v1 parser/scaffold is untouched by
this correction.

The direct-module API names and reportVersion=2/prior envelope remain the same.
[Readonly types](../../../packages/room-review/room-set-report-v2.d.mts) add the
revision/routing metadata. No root package export/wiring or shared C6 schema is
changed. Source remains the exact C6.5 v3 packet from producer `836e27e`, SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
Native/render/campaign/source-entry claims remain false. No newer input family,
SDK, player, renderer or Pages dependency is adopted.

## Reproduction and preservation

From the repository root:

```text
node --test tests/room-review/room-set-report-v2.test.mjs tests/room-review/room-set-report-v2-correction.test.mjs
node tools/room-review/capture-room-set-report.mjs --check
node tools/room-review/capture-room-set-report-v2.mjs --check
python -B tools/room-review/inspect-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py --check-archived
python -B tools/room-review/zip-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py --check
npm run check
npm test
```

The new capture folder is `docs/ui/room-review/six-form-comparison-v2-r2`;
the new archive is `tmp/u45-six-form-report-v2-r2.zip`. Existing differing
resources/archives are preserved, never overwritten. Current capture validates
the pinned v1, earlier vault/query and a30 v2 closures before and after writing.
`--check-archived` reconstructs the original ZIP entirely in memory, verifies
its CRC/bytes and fixed SHA256, and writes nothing. The original archive stays
362,759 bytes at
`b82f3c412ba595715192889f1ca6abc1b15ef0f2f0a9648cd705a6fad14fa411`.

Both original P2 findings and the P3 formatter case were observed as failing
headless regressions before the corresponding fixes. Their logs are retained
in task-owned ignored tmp. No temporary server, browser or persistent helper
was created. Type declarations are supplied without a compiler claim.

## Fixed validation results

All 41 current report tests pass, including 11 correction cases.
`npm run check` passes and `npm test` passes 655/655 without skips. Both capture
checks, the actual-SVG segment inspector and both current/archived ZIP checks
pass. No installed-engine, browser or type-compilation acceptance is inferred.

Revision-2 ZIP: 365,516 bytes, SHA256
`692fe4b50258133f94d05627ff5e8ed6163785d01364592e98397d03c15d741f`.
Page SHA256:
`b288d0927fd0fb0a14128fa72d923a8954ff2ca4ac3ac845e665fe0f48456795`.
Layout SHA256:
`134aac9576723de5357dcd3efe99771c3e7753d20edee316e790c7d423690aed`.
Provenance SHA256:
`e593da36c6406feb4da84e9ee5168b488a26991381463516beda0644a21dd3e7`.
The fourteen-file closure lists every remaining hash. The archived a30 pack
continues to reproduce at its unchanged b82f3c... ZIP identity above.
