# Development assembly review

Pure Node-loadable projection and static report tools. This entry point is
separate from the spoiler-safe player overmap. It has no host, travel, generator,
renderer, filesystem, storage, RNG or clock dependency. IO lives only in the
explicit offline command. Import `packages/room-review/index.mjs` directly;
root package exports/test wiring remain Coder-owned.

```js
import {projectAssemblyReview, compareAssemblyReviews, renderAssemblyReport}
  from './packages/room-review/index.mjs';
const packet = {world, library, assembly}; // artSelection is an optional cross-check
const projected = projectAssemblyReview(packet, {
  selectedLevelId: 'L1', // omit/null for all nine
  acceptedView: previousReview,
});
if (projected.ok) previousReview = projected.view;
const comparison = compareAssemblyReviews(leftPacket, rightPacket);
const html = renderAssemblyReport(previousReview);
```

Inputs use the fixed public C6 authoring records from
`64bf7b604477cab02cc2fc391df6005d0a1998e5`, adopted as the accepted component
`a73728937b05481b62558c75ac212ebfc8f0792c` (local cherry-pick `b00c2c1`).
`library` is `RoomLibrary`: its `design`, `sourceLedger`, `aliases` and
`geometryFiles` are separate. `assembly` is `RoomAssembly`; `world` retains C2
v1. Runtime projection imports no C6 internals. Declaration types and the
fixture's geometry check use only the public `/room-library` boundary.

`artSelection`, if provided, is the normalized selected-reference ledger shape
already in `source/room-art-selection.json`. It cross-checks the normalized
source ledger; the latter supplies the displayed reference/source metadata.
Raw ImageGen records/provider paths are not needed. All current assemblies are
explicitly labelled UI protocol fixtures. Concrete authoring-record compatibility
is not accepted A5 geometry, a completed C6 producer or a production map.

Success is `{ok:true,view}` with fresh detached deeply frozen data. Refusal is
`{ok:false,error:{code,message},view:acceptedView}` or null without a valid
previous review. Neither path edits or freezes input/prior data. Structural
JSON/envelope/identity failures and alias cycles/missing targets refuse the
whole refresh. Well-formed missing/unbound connections remain review rows and
structured diagnostics. `ok` means a review was produced, not that its artifact
is physically valid. The projection cross-checks consumed identity/reference fields, normalized
alias hops and the retained library/assembly source ledgers; it does not recompute Coder's complete canonical library/assembly hashes,
run geometry validation, evaluate a gate or grant capability.

The design's semantic source `catalogueDigest` must match the world's `contentDigest`
and the art ledger's `catalogue.contentDigest`. It is distinct from a file SHA256
and from `libraryId`. All nine material profiles stay explicit.

Canonical places, physical instances and passage identities remain separate.
Alias chains retain every original declaration. A filtered level keeps both
endpoints of its cross-level routes; unrelated place/instance detail is omitted.
Nine level summaries and global totals remain labelled as complete-input counts.
Forms eligible for the selected level and forms used by retained endpoints stay
visible. Relations/unresolved declarations and unscoped diagnostics stay global.
Port mating planes and full-width supported inward approach anchors are shown
separately. A seam does not create a source exit, trigger or gate authorization;
combined support and common physical-floor mapping still need producer/native
evidence. No implicit metre conversion or transformation is performed: the report shows
producer-declared local data and placement transforms.

The review distinguishes resolved A3 illustration references, declared query-sidecar references,
and native/geometric evidence not demonstrated by this projection. Missing
measurements/supports, unknown form/port/anchor references, incomplete routes,
source/gate changes and split co-location remain visible. Item-reserved anchors
stay empty; a supplied item identity is diagnosed. No item population occurs.
All supplied source passage dispositions, dynamic exits, source-exit/effect
records and source identities are retained. Their input-record counts do not
certify complete authored gameplay. C6 diagnostic paths and singular place/route
references remain visible. Conditions and preceding effects retain their order
and repetitions; they are never evaluated.

Comparisons require matching library/source/art/generator/assembler/body
identities and consistent declared library review content. Place comparisons
join stable campaign place identities and compare form/transform/binding data,
not generated instance identity alone. Source identity changes are marked.
Route additions/removals and changed provenance/bindings remain explicit.
Reordering independent identity collections is quiet; authored ordered geometry
or constraint arrays are not silently rearranged.

Query sidecars are not glTF/mesh/binary/UV/material identities. This checkpoint
consumes no visual/authoring manifest and claims no exact rendered geometry.
Instances show the producer's position/quarter-turn and explicit local-to-assembly
floor bindings/chunks without inferring metre elevation from narrative levels.
Content `storyAnchorId` and `portBindings` retain narrative view/source-exit
identity separately from reusable form anchors and ports. Reserved-zone
`contents` must remain empty; populated candidates are diagnosed.

The static HTML contains inline style, escaped text and a restrictive CSP. There
are no scripts, images, external resource loads, forms or travel controls.
Reference IDs, project paths and hashes are textual. Embedded reference pictures
and an actual-producer report remain later U4.2 work; this checkpoint makes no
browser layout or geometry rendering claim.

```powershell
node --test tests/room-review/*.test.mjs
node --check tools/room-review/report.mjs
node tools/room-review/report.mjs --input PACKET.json --level L1 --out REPORT.html
node tools/room-review/report.mjs --input LEFT.json --compare RIGHT.json --out COMPARE.html
npm run check
npm test
```

The offline command requires explicit input/output paths, bounds input files to
16 MB, and writes only after a successful projection and complete render. It
refuses resolved-path and existing hard-link aliases of an input. No preview/server is needed. Keep
protocol fixtures clearly labelled; they do not certify physical assemblies.
