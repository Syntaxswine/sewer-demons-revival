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

Inputs use the accepted public C6.1 records from fixed producer
`c81251909c8fbc0bf844540110127494f14d52c6`, adopted in the follow-up baseline
`bdcf628a5d6ae8becfe19f4715a8c7baba001973`.
`library` is `RoomLibrary`: its `design`, `sourceLedger`, `aliases` and
`geometryFiles` are separate. `assembly` is `RoomAssembly`; `world` retains C2
v1. Runtime projection imports no C6 internals. Declaration types and the
fixture's geometry check use only the public `/room-library` boundary.

`artSelection`, if provided, is the normalized selected-reference ledger shape
already in `source/room-art-selection.json`. It cross-checks the normalized
source ledger; the latter supplies the displayed reference/source metadata.
Raw ImageGen records/provider paths are not needed. The initial UI fixtures remain protocol specimens. The actual fixed C6.1
producer triple is now covered and reported separately as TEST-ONLY: two
rectangular bays, not adopted A5 geometry or a production map.

Success is `{ok:true,view}` with fresh detached deeply frozen data. Refusal is
`{ok:false,error:{code,message},view:acceptedView}` or null without a valid
previous review. Neither path edits or freezes input/prior data. Structural
JSON/envelope/identity failures and alias cycles/missing targets refuse the
whole refresh. Well-formed missing/unbound connections remain review rows and
structured diagnostics. `ok` means a review was produced, not that its artifact
is physically valid. The projection cross-checks consumed identity/reference fields, normalized
alias hops and the retained library/assembly source ledgers; it does not recompute Coder's complete canonical library/assembly hashes,
run geometry validation, evaluate a gate or grant capability.

Context matching requires `assembly.worldId === world.worldId`. The retained
world seed and physical-layout seed may differ: the review exposes distinct
`identity.worldSeed` and `identity.assemblySeed`, replacing the earlier ambiguous
`identity.seed`. No seed is rewritten to make a packet match. A true foreign
world/library refusal preserves the exact prior accepted view. Same-world
comparisons with different assembly seeds are supported.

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
All supplied selected references, source passage dispositions, dynamic exits,
source-exit/effect records and source identities are retained and exported as
text. The world place-passage subset and complete source passage ledger have
different counts; neither is relabelled as the other. Their input-record counts do not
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
Routes retain `geometryPath` in producer order, `physicalFloorId`, binding kind
and `queryEndpoints.{from,to}` with instance/chunk IDs, mappings for that common
floor and its chunk-floor record. Malformed path/floor shapes refuse; missing
or inconsistent declared references remain diagnostics. These are query witnesses
in transformed assembly metres, not movement traces, source-entry triggers, gate
permission or native conformance. Empty paths stay empty. Declared assembly work
limits and generation-policy/protected-bundle ledgers remain visible.
Content `storyAnchorId` and `portBindings` retain narrative view/source-exit
identity separately from reusable form anchors and ports. Reserved-zone
`contents` must remain empty; populated candidates are diagnosed.

The static HTML contains inline style, escaped text and a restrictive CSP. There
are no scripts, images, external resource loads, forms or travel controls.
Reference IDs, project paths and hashes are textual. The [actual C6.1 test-only overview](../../docs/ui/room-review/c6-1-test-only/overview.html)
and [same-world seed comparison](../../docs/ui/room-review/c6-1-test-only/seed-comparison.html)
are self-contained text reports. No reference pictures are loaded. This
checkpoint makes no browser layout, adopted A5 assembly or geometry rendering claim.

```powershell
node --test tests/room-review/*.test.mjs
node --check tools/room-review/report.mjs
node tools/room-review/capture-c6-fixture.mjs --check
node tools/room-review/report.mjs --input PACKET.json --level L1 --out REPORT.html
node tools/room-review/report.mjs --input LEFT.json --compare RIGHT.json --out COMPARE.html
npm run check
npm test
```

The offline command requires explicit input/output paths, bounds input files to
16 MB, and writes only after a successful projection and complete render. It
refuses resolved-path and existing hard-link aliases of an input. No preview/server is needed. Keep
protocol fixtures clearly labelled; they do not certify physical assemblies.

The fixed-fixture capture hashes UTF-8/LF source Git text, calls only public C6
validators/assembler, then projects/compares the unchanged original triple and
a separately produced `variation-0` assembly. It writes only UI-owned static
reports with explicit provenance; `--check` reproduces them without writing.
Generation occurs in this offline adapter, never in the review projection.
See the [bounded producer handoff](../../docs/ui/room-review/c6-1-follow-up.md)
for accounting, commands and limitations.

The next bounded entry is [vault.mjs](vault.mjs): `projectVaultReview` and
`renderVaultReport` over accepted C6.2 first-vault input/local evidence. Its
[portable actual-input review](../../docs/ui/room-review/first-vault/index.html)
keeps the main page compact, separates the full ledgers and distinguishes twelve
local query paths from zero campaign placement. The copied A3 reference is
unchanged and review-only. See the [scope/API/reproduction notes](../../docs/ui/room-review/first-vault.md).
This new entry is deliberately Node-only (`node:crypto` for exact original-file
hashes), has no filesystem/host/SDK dependency, and adds no root export or browser
layout acceptance claim.

The bounded U4.3 presentation entry is [query-plan.mjs](query-plan.mjs), with
`projectLocalQueryPlan`, `renderLocalQueryPlanSvg` and `renderLocalQueryPlanPage`.
It consumes the existing vault view and draws literal finite local-query data.
The [small labelled SVG/review page](../../docs/ui/room-review/query-plan/index.html)
reuses the nine accepted vault files through a fourteen-file combined closure,
without copying its image or large ledgers again. The1.75m body slice remains
separate from2.4m declared port headroom; this presentation grants no native or
story authority. [Scope, types and commands](../../docs/ui/room-review/query-plan.md)
record the exact boundary. Existing APIs and accepted packet bytes are unchanged.

## Complete six-form comparison model (U4.4)

Import `projectRoomSetComparison` from `./room-set.mjs` for the complete accepted
C6.5 packet. It delegates validation to the public `/room-library` API and
projects all six measured forms, local paths and independent comparison turns.
It retains full source/alias/relation ledgers separately and claims no campaign
placements, source triggers or visual-resource adoption. The existing first-vault
and query-plan APIs and portable pack remain unchanged. This checkpoint stops at
the pure model/types/tests; the compact report follows model review.

See [the U4.4 boundary and direct commands](../../docs/ui/room-review/u44-model.md).

## Portable six-form report

The [offline six-form comparison](../../docs/ui/room-review/six-form-comparison/index.html)
uses the accepted public `/room-review/room-set` model and the original fixed
C6.5 v3 packet. Six embedded query plans and expandable local/comparison records
keep the main page compact; full geometry and source ledgers remain separate.
The thirteen-file pack carries relative links, exact hashes and the original
false native/render/campaign/source-entry claims. No visual-resource bytes or
new provider are adopted. [Scope, types, IO bounds and reproduction commands](../../docs/ui/room-review/u44-report.md)
cover the direct `room-set-report.mjs` builder and explicit capture tool.
