# U4.4 portable six-form report

This packet presents the accepted pure C6.5 v3 input through the public
`sewer-demons-revival/room-review/room-set` model entry. Start baseline:
`5827a98c49d110f1d6ffc5df1e6fb7bb187eaee8`. Model:
`d376a0ec3f9172f4f0315ec0b4e76b8cf926722f`. Original producer:
`836e27e87bcb3ac9e178188db8ec8b65cedabb42`.

Open [the compact comparison page](six-form-comparison/index.html) offline.
All six labelled query plans are embedded in the script-free HTML. Native
`details` disclosures keep the initial page short while leaving every source
binding, port, anchor, local path and proper-turn comparison inspectable.
System fonts and muted rust/earth colours distinguish the review surfaces.
Browser layout remains a later acceptance gate.

The thirteen-file folder is a complete portable closure. Copy it as a unit:

| Resource | Contents |
| --- | --- |
| `index.html` | Six forms, source bindings, embedded plans,72 ordered local path rows,24 independent placement rows, nine level summaries |
| `plans/form-01.svg` … `form-06.svg` | Standalone versions of the six exact embedded query plans |
| `geometry.json` | All six local queries: floors,43 separate finite supports,884 full blocker records and source IDs |
| `local-evidence.json` | All local anchors/ports/reservations/paths and24 placements,288 comparison paths,40 full declared lane witnesses |
| `source-ledger.json` | Complete source/alias/binding/relation/condition/effect ledgers, source-route statuses and zero campaign counts |
| `provenance.json` | Fixed input/model/notice identities, original-file metadata, normalization, guarantees and twelve output hashes plus its self path |
| `NOTICE.txt` | Exact selected original source notice followed by this pack's scope |
| `.gitattributes` | Explicit LF identities for the packet text/SVG/JSON files |

The fixed input is
[source/room-library/evidence/a5-six/packet.json](../../../source/room-library/evidence/a5-six/packet.json),
2,998,588 bytes, SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
The file loader checks those exact raw bytes. The pack builder first calls the
accepted public model, then requires the fixed complete packet ID. A separately
valid508-budget packet is refused as `report_artifact_mismatch`; it cannot inherit
this input file's byte provenance. No source intake, normalization, geometry
query or optional native import was added.

[The direct builder](../../../packages/room-review/room-set-report.mjs) exports
`createRoomSetReport` and the presentation-only `renderRoomSetComparison`.
[Readonly declarations](../../../packages/room-review/room-set-report.d.mts)
record the interface; no new root/package export is added.

```js
const result = createRoomSetReport(completePacket, {
  acceptedPack: previousPack, // optional: exact object retained on refusal
  context: {selectionId, libraryId}, // optional public model context
});
if (result.ok) previousPack = result.pack;
```

Success gives detached, deeply frozen files `{path,text,mediaType,bytes,sha256}`.
Refusal gives `{ok:false,error,pack:acceptedPack}` (or null). Producer diagnostics
survive; malformed options use `invalid_report_options`. Prior file children
are not read or frozen on refusal. The separate presentation renderer accepts
an already validated model, bounds/copies consumed plain data and refuses
nonfinite/malformed geometry before generating text. Altered presentation probes
in tests are not accepted producer evidence.

The [capture tool](../../../tools/room-review/capture-room-set-report.mjs) writes
only this thirteen-file folder. It validates the complete candidate and every
existing output path before writes, refuses unknown files, links/junctions,
dangling links and hard-linked targets, and never deletes output. `--check`
compares exact bytes without writes. Both modes verify the old fourteen-file
vault/query-plan packet before and after. Existing model, types, public entries,
old pages, image, ledgers and named configuration files remain unchanged.

Each diagram uses local x/y metres and the explicit local floor height. Only the
literal support panels are filled; the room bounds are an outline. The242
blocker footprints shown meet the positive-overlap interval
`(localFloor.surfaceH, localFloor.surfaceH + 1.75)`. Full blocker bounds remain
in the separate geometry resource. Sump's interval is(.6,2.35), and its local
floor remains+.6 m. The body slice performs no footprint inflation, rounding,
collision, support, headroom or native query. The full2.0/2.4 m port lane heights
are separate producer declarations. Blue outer planes, rust outward normals and
dotted inward-approach references create no outboard landing. The query-plan
picture supplies neither mesh geometry nor movement/headroom proof.

Local L01 examples retain original endpoint/point order; all72 records are in
the page and JSON. The24 independent quarter-turn placements preserve proper
determinant1, translation, transformed query digest, local-to-evidence floor
mapping and ordered witnesses. Sump's comparison floor is+2.6 m after the+2 m
offset. These floors are isolated comparison identifiers, not common campaign
or native floor IDs. The comparisons establish neither a connected assembly
nor seed variation.

Gauge's hatch and Choked's low squeeze retain landmark/unresolved status.
Sump supplies no exterior/flood support. Drain's single dry support ends at
x=1.5 m although its query bounds reach x=6 m; no water floor, crossing or Crawl
endpoint is supplied. Empty item/clearance reservations remain empty. Protected
relations, co-location and coincident story/standing anchors retain separate
source identities. Nine levels,187 references/bindings,245 dispositions,15 direct
aliases,42 relations,688 exits,950 effects and42 dynamic exits stay accounted
for. All688 source-entry flags remain false:9 story-only,54 co-located,625
unbound. Campaign instance and source-route binding counts remain zero.

The original packet's false native/render/campaign/source-entry claims remain
exact despite optional native evidence elsewhere. No v4/v5/v6, L6 or new provider
input is consumed. The six SVGs are original data presentations; illustration
and visual-manifest identities remain reference-only. `visualResources` is
empty. No illustration, exported mesh, glTF, binary, texture or UV bytes are
selected. The source notice is deliberately copied from the fixed baseline:
`source/NOTICE.md`,1,709 bytes, SHA256
`ebc22b296e8437cc85369484fd28ca07aed859fce623fbde26d5a093fe989ea6`.
Those bytes occupy offset0 in `NOTICE.txt`, followed by the UI scope text.

Run from this worktree with Node>=22:

```powershell
node --test tests/room-review/room-set-report.test.mjs
node tools/room-review/capture-room-set-report.mjs --check
npm run check
npm test
```

An optional Python3 standard-library inspector independently parses actual XML,
HTML and JSON against the fixed original packet. It does not participate in the
Node package or require a browser:

```powershell
python -B tools/room-review/inspect-room-set-report.py
```

It verifies all13 portable files,50 HTML tables/271 rows/36 resolving local
resource links,43 support panels,242 body-slice blockers,10 ports,32 anchors,
seven empty reservation outlines,72 local paths and24/288/40 comparison counts.
Tests additionally cover escaped hostile text, finite/tiny regions and exact
order, quiet immutability, invalid input/prior preservation, alternate artifact
refusal, portable relocation and bounded file-output safety. No preview,
background helper or browser session is needed. No layout, declaration compiler,
physical input, installed-native or gameplay acceptance is inferred here.

The optional deterministic ZIP tool preserves exactly these13 files under
`sewer-demons-six-form/`. It performs a CRC test and byte comparison after
packing; an existing differing archive is preserved. Python3 standard library
only; it adds no Node/runtime dependency.

```powershell
python -B tools/room-review/zip-room-set-report.py
python -B tools/room-review/zip-room-set-report.py --check
```

The local portable archive is `tmp/u44-six-form-report.zip`:346,242 bytes,
SHA256 `b5431c29f7cf9bceff85f6b608147ee7d0ea098ea350be504e6770511bfd36d4`.
It is an ignored delivery artifact; the authoritative13 source files are
committed under `docs/ui/room-review/six-form-comparison/`. The page is250,848
bytes, SHA256 `4dace39a3b41e6d0a50f882c6c95f551c4daf8a34c230a99bf9db0f9369d84a0`.
The provenance file SHA256 is
`acc37ab7236f807540c8064ef428db3a61cb0a32ac6050f69a7335bee85bdf8d`.

Final checkpoint checks: `npm run check` passes; `npm test` passes585/585
with no skips (553 baseline +32 new report cases). The complete thirteen-file
`--check` capture, independent XML/HTML/JSON inspection and deterministic ZIP
check pass. Four module/tool syntax checks and17 affected local documentation
links pass. All old fourteen-file bytes remain exact. All foreground test and
inspection processes exited; test-created relocation/link probes were removed.
No preview, browser, server or retained helper was started by this UI task.
