# Opt-in readable six-form report v2

This implementation keeps the six query diagrams at one SVG unit per CSS pixel
and moves their short point labels into a separate callout rail. It addresses
the two reproduced v1 presentation defects: phone scaling reduced 13-unit labels
to nominal 4.173/3.783 CSS pixels, and five coincident anchor pairs overprinted.
This is a headless implementation packet. Actual browser layout is a later gate.

The [v2 page](six-form-comparison-v2/index.html) is separate from the unchanged
[accepted v1 page](six-form-comparison/index.html). The earlier fourteen-file
vault/query-plan packet also stays unchanged. No browser captures are bundled with this headless implementation.

## Opt-in API and fixed input

Use the direct module [room-set-report-v2.mjs](../../../packages/room-review/room-set-report-v2.mjs)
and its [readonly declarations](../../../packages/room-review/room-set-report-v2.d.mts):

```js
import {
  createRoomSetReportV2,
  renderRoomSetComparisonV2,
  ROOM_SET_REPORT_V2_PRESENTATION,
} from './packages/room-review/room-set-report-v2.mjs';

const result = createRoomSetReportV2(completeFixedPacket, {
  acceptedPack: priorV2Pack, // optional; exact prior returned on refusal
  context,                 // optional retained RoomSetContext
});
```

The factory returns `reportVersion: 2`, scope
`development-six-form-offline-report-v2`, and fourteen frozen resources. Failure
returns a coded error and the exact compatible prior, without reading/freezing
its file children. A v1 prior is not a v2 prior. The direct renderer checks
presentation shape and returns `{html, plans, layouts}`; it does not authenticate
producer provenance. Use the factory for that boundary. No new root package
export is assigned; the existing public report entry continues to build v1.

Input is still the complete pure C6.5 v3 packet from producer
`836e27e87bcb3ac9e178188db8ec8b65cedabb42`, exactly 2,998,588 bytes with SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
The implementation baseline is `702e0409495ab4653f206458a439dbc4717a1b99`.
The public room-set model, source identities and original false authority flags
are unchanged. No new catalogue, native provider, bundle, player or Pages input
is consumed. All campaign/source-route bindings remain zero.

V2 reuses the existing v1 factory's authenticated ledger construction, then the
public pure model for the v2 view. This performs a second bounded pure validation
rather than implementing source intake/normalization again. One internal export
shares the existing guarded presentation copier; its v1 default output is exact.
V2 reuses the frozen v1 HTML scaffold and replaces each counted, generated SVG
block, adding fixed styles and a version label. Unexpected scaffold structure
refuses. New text/attributes are escaped; no supplied HTML executes. Nested
presentation TypeErrors are normalized to `invalid_report_view` in v2 only.

## Readability and label mapping

Each diagram has a 1000×580 viewBox and CSS size 1000×580. Its wrapper is bounded
by the report column, scrolls horizontally, has `tabindex="0"`, a region label,
a described instruction and a focus-visible outline. At 360×800/390×844 and
100% CSS zoom, narrow columns expose a portion of the diagram without shrinking
its text. Plotted keys/legend text are 14 CSS pixels; body text is 16 and report
code/captions/legend entries are at least 14. Font fallback, actual ink bounds,
keyboard panning and touch behavior still require the later real-browser audit.

The 32 anchors and 10 ports retain stable A/P keys from their original array
order. The rail sorts by exact projected y/x, then source order. Every key gets
its own 72×22 SVG-unit box, separated by a 27-unit row step, outside the plotted
marker region. Maximum capacity is sixteen keys per form; the fixed forms use
at most ten. Larger detached presentation specimens refuse with a coded error
instead of shrinking text. Short keys have at most three ASCII characters.
Headless text clearance uses a conservative one-em-per-character bound inside
the callout box; it is not a browser glyph measurement.

Leaders start at the exact projected marker and end at the label box. Circles,
outer port planes/normals, inward approaches and L01 points retain the exact v1
projection. Markers render above leaders. Coincident standing/story anchors get
separate slots/leaders; no measured anchor moves. The always-visible adjacent
key retains each full source ID, x/y/h, role, support/readiness or port approach
and headroom. Exact same top-view positions are explicitly identified, including
the retained distinct IDs/heights. No source or physical identity is merged.

[layout.json](six-form-comparison-v2/layout.json) records every projection,
marker, callout box, leader, stable key and coincidence mapping. These are
SVG/CSS **presentation bounds**, separate from world-query tolerances. The
finite-region metadata is copied at full precision. Numerical projection
checks are presentation arithmetic, not a new collision/support tolerance.

Only literal finite supports are filled. Bounds remain outlines; gaps, water,
exterior and absent endpoints remain unsupplied. The 1.75 m positive-overlap
body slice stays separate from the declared 2.0/2.4 m full-height lanes. Sump
still uses its local floor +0.6 m and slice (.6,2.35), distinct from evidence
floors, narrative levels or native indices. No headroom, mesh, movement, source
trigger, campaign placement or item validity is newly certified.

## Portable resources and reproduction

The separate v2 closure has fourteen files: page, six SVGs, layout record,
geometry/local/source ledgers, provenance, notice and attributes. Large ledgers
are deliberately included to make this closure portable on its own; their bytes
match v1. No symlink or external resource is needed. Provenance retains all
thirteen v1 file hashes, the fixed input identity, false guarantees and headless
scope. Original source notice bytes remain intact at the start of NOTICE.txt.

Run from the repository root:

```text
node --test tests/room-review/room-set-report-v2.test.mjs
node tools/room-review/capture-room-set-report.mjs --check
node tools/room-review/capture-room-set-report-v2.mjs --check
python -B tools/room-review/inspect-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py --check
npm run check
npm test
```

Initial generation uses `capture-room-set-report-v2.mjs` without `--check`.
The writer validates the complete existing closure before creating files,
refuses unexpected/linked paths, and preserves any differing named resource.
It never overwrites or deletes it. Check mode writes nothing. The deterministic
ZIP is `tmp/u45-six-form-report-v2.zip`, uses fixed timestamps and verifies all
fourteen resource bytes and CRC. No browser, server or SDK is needed.

The focused suite covers both frozen v1 defects, all six forms, minimum declared
rendered scale, non-overlapping boxes, exact marker/geometry projections,
complete key/relative-resource mapping, escaping, malformed/foreign/artifact
refusals, getters, oversized key text, prior preservation and quiet repeats.
The independent XML/HTML/JSON inspector finds six focusable regions, 42 keys,
43 support panels, 242 body-slice blocker footprints, seven empty reservations,
50 tables and 42 local links. The source ledgers still account for all nine
levels and 187 references/245 passage dispositions/688 exits/42 relations;
72 local paths and 24 independent comparisons retain 288 paths/40 lane checks.
Comparisons are not seed variation or a connected assembly.

No disposable browser/server was created. Foreground checks end normally;
private/personal work stays outside this delivery.
Declaration syntax/shape is supplied without a type-compiler claim. Actual
browser layout, physical input and native/gameplay proof remain separate.

## Fixed headless validation

The focused suite passes 30/30 cases. `npm run check` passes and the integrated
regular suite passes 644/644, without skips. Both capture checks, both static
inspectors and the v2 ZIP/CRC check pass. No installed-engine check is claimed
or required by this pure presentation change.

The deterministic v2 ZIP is 362,759 bytes, SHA256
`b82f3c412ba595715192889f1ca6abc1b15ef0f2f0a9648cd705a6fad14fa411`.
Main-page SHA256 is
`c25dc4a1e362b9003fb1fff3de74ec184ea4f19fb98ed684ed95e20088ba9bcd`;
layout-record SHA256 is
`73615f6588a07d5ca816576a2383f5a3af1a6ee74275973928b0431bbda5f4db`.
The provenance record lists every resource hash and all thirteen preserved v1
identities. This packet deliberately makes no actual-browser/physical-input
acceptance claim.
