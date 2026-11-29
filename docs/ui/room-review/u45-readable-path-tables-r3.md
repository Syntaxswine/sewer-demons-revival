# Readable ordered-path tables, revision 3

The existing V2 report now keeps its ordered-path ledgers wide enough to read
on 360×800 and 390×844 layouts. Each of the six semantic tables has a labelled,
focusable internal horizontal scroller. Focus it and use Left/Right, or scroll
horizontally. A visible three-pixel focus outline identifies the active region.
Record/Status words and each JSON point object stay whole. Type remains at
least 14 CSS pixels. The table's minimum width is 920 CSS pixels; the desktop
1280×900 table region has room for it without an added horizontal pan.

The [revision-3 page](six-form-comparison-v2-r3/index.html) has its own fourteen-
resource closure. Its tables retain the exact prior cell markup and all
12/6/6/30/6/12 ordered records, including point order, values, endpoint/floor
identities and status. The renderer changes the known table container after
the existing guarded presentation copy; it adds no intake, normalization or
query. Markup in a caller's detached presentation is still escaped, and
malformed/context/artifact refusals retain the exact prior pack.

All six SVG files and per-diagram layout records are byte/structure identical
to accepted revision 2. Callout paths, marker positions, keys, diagram scrolling,
finite supports/gaps, local axes, body slice and full headroom declarations do
not change. The preserved [r2 pack](six-form-comparison-v2-r2/index.html), a30
pack, thirteen-file v1 default, earlier vault/query pack and their named ZIPs
remain fixed. The unpublished browser audit is not part of this commit.

Existing public methods and family/profile identities remain the same:
`sewer-demons-revival/room-review/room-set-report-v2` still exports
`createRoomSetReportV2`, `renderRoomSetComparisonV2` and the presentation metadata.
`reportVersion` stays 2. Presentation `revision:3` describes the new HTML/table
chrome; `diagramRevision:2` and the SVG's revision-2 attributes describe the
unchanged diagrams. The existing profile strings remain compatibility tags;
no new profile or root export is introduced. The [readonly declarations](../../../packages/room-review/room-set-report-v2.d.mts)
add only this presentation metadata.

Input remains the exact C6.5 v3 six-form packet from producer
`836e27e87bcb3ac9e178188db8ec8b65cedabb42`, SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
Zero campaign rooms/routes and the false native/render/source-entry claims
remain fixed. This work adopts no newer room, native provider, player UI,
engine dependency or Pages change. Starting baseline:
`e8a6db5363192dfb0a8524fb8a6af6209bdcb796`.

## Checks and portable export

From the worktree root:

```text
node --test tests/room-review/room-set-report-v2*.test.mjs
node tools/room-review/capture-room-set-report.mjs --check
node tools/room-review/capture-room-set-report-v2.mjs --check
python -B tools/room-review/inspect-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py
python -B tools/room-review/zip-room-set-report-v2.py --check
python -B tools/room-review/zip-room-set-report-v2.py --check-archived
python -B tools/room-review/zip-room-set-report-v2.py --check-archived-r2
node tools/room-review/prove-room-set-report-v2.mjs
npm run check
npm test
```

Initial generation uses `capture-room-set-report-v2.mjs` without `--check`.
It writes only `docs/ui/room-review/six-form-comparison-v2-r3`, refusing differing
existing resources. Both earlier V2 closures and older packs are checked before
and after capture. The deterministic ZIP is
`tmp/u45-six-form-report-v2-r3.zip`; archived checks recreate historical ZIPs in
memory, validate CRC/bytes and write nothing.

The new six-case regression set first reproduces the old renderer's missing
region/width/escaping contract, then passes after correction. It compares all table cells
and every SVG/per-diagram layout to r2, with guarded refusal/prior checks.
The XML/HTML inspector verifies relative closure, descriptions and six new
table regions while retaining the existing annotation/geometry inspections.
These are declared presentation checks; they do not measure browser glyphs.

The public-package proof uses Node 24's loader observation and an offline
outside-ancestry installation. It hashes every installed game payload and
compares all fourteen new files and thirteen unchanged v1 defaults. It checks
escaping, prior preservation, artifact/Gauge refusals, actual local resolutions
and SDK/renderer/Three absence. Its exact archive, replay inputs, result and
cleanup receipt remain in the reported ignored proof folder. No server is
created. After the task commit, run the same tool with `--commit FULL_SHA` in
its clean worktree. That mode reads every packaged payload directly from the
named Git object, preserving binary bytes and bypassing checkout EOL conversion.
It records the exact commit and archive before installing outside source ancestry.

Actual hidden-browser measurements and a small durable capture set follow the
fixed headless checkpoint as private acceptance evidence. They cover the six
tables at all three requested sizes, focus/panning, page-level overflow and
unchanged diagram sentinels. They are kept separate from this source/pack;
physical touch, device performance and other browser engines are not inferred.

The headless checkpoint passes all 47 focused report cases and 679 regular
tests without skips, plus source checks, capture reproduction, XML/HTML
inspection and current/archived ZIP checks. The initial restricted-filesystem
suite encountered eight existing junction/loopback sandbox failures; the
normal-filesystem rerun passes all 679. Both logs are retained in ignored tmp.
Type declarations were reviewed without a compiler claim.

Revision-3 ZIP: 366,370 bytes, SHA256
`495e79884c650eb50aceed6e38054d9b6b05f0dd58ffd26562db05c616ce7bbe`.
