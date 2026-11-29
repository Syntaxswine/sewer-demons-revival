# Fixed fourteen-form catalogue review model

This is a pure development model for the complete corrected v10 catalogue.
It adds no report, HTML/SVG, browser, player controls or native dependency.
The existing six-form APIs and vault/query/v1/a30/R2/R3 outputs stay fixed.
Starting baseline: `989b4b787f35fa7cd2a962f50b0bddb8a55e3255`.

The new public entry is `sewer-demons-revival/room-review/catalogue`.
It implements exactly two functions, with [readonly types](../../../../packages/room-review/catalogue.d.mts):

```js
import {
  getMeasuredRoomCatalogueInput,
  createMeasuredRoomCatalogueDescriptor,
  createMeasuredRoomCatalogueLocal,
} from 'sewer-demons-revival/room-library/catalogue';
import {
  projectCatalogueOverview, projectCatalogueForm,
} from 'sewer-demons-revival/room-review/catalogue';

const input = getMeasuredRoomCatalogueInput();
const descriptor = createMeasuredRoomCatalogueDescriptor();
const overview = projectCatalogueOverview(input, descriptor);
const local = createMeasuredRoomCatalogueLocal('service-run.daylight-grate-gallery');
const gallery = projectCatalogueForm(input, descriptor, local);

// Optional expected context and opaque prior of the same review kind:
const refreshed = projectCatalogueForm(input, descriptor, local, {
  context: input.context,
  acceptedView: gallery.ok ? gallery.view : null,
});
```

Success returns `{ok:true,view}` with detached, deeply frozen plain data.
Refusal returns `{ok:false,error,view}`; `view` is the exact compatible prior
object or null. A prior is opaque fallback state, not an authenticated input.
Only its root version/scope/kind tags are checked; its children are never
traversed, serialized or frozen on refusal. The API has no state store, persist
callback, source dispatch, clock, RNG, transform or geometry-query method.

Each projection calls the public producer validator on the complete input
and descriptor separately. Selected-form projection separately validates one
local artifact and compares its exact artifact/input/source-context identities
with the descriptor reference. A producer-valid alternative path-work budget
still refuses if its local artifact ID differs. Missing, reordered, incomplete,
changed or resealed artifacts and foreign contexts refuse. UI does not create
an alternate acceptance rule or duplicate intake, authoring normalization,
alias resolution, incoming action association or query calculations. Producer
validation can load/cache its fixed shipped snapshots; the UI adds no I/O or
cache of its own.

Public producer error codes are retained. UI-specific codes are
`invalid_catalogue_review_options`, `catalogue_review_descriptor_required`,
`catalogue_review_local_required`, `catalogue_review_artifact_mismatch`, and
`invalid_catalogue_review_input` for malformed thrown values. Diagnostics are
bounded plain data. Raw source strings remain raw data; future renderers must
escape them. This checkpoint never executes or renders them.

## Exact input and accounting

The public producer remains fixed to Artist
`e8274b265adff7d8bf51fe72ac6738220ca10283`, library
`room-library:2aed0d328d15473afb3ede404d5cb70c47cd1462375f06ff995b36db04271701`.
The input ID is
`measured-catalogue-input:8c491a7f624c74dbd89c71f18eef91f1b418e40aca26876a7ee3753301c74648`;
descriptor ID is
`measured-catalogue-descriptor:1e208bba8ce990cf3278ea00c09b6edf28755cf902c95edf7954c9f0f4cd8cec`.
The complete [real example receipt](example.json) carries context, source,
authority, input/descriptor/local artifact references and hashes of all fifteen
reproducible model views. It is labelled as a compact receipt; full raw source
conditions/effects remain in each separately reproducible model.

The overview preserves all 187 art/source identities, 245 passage dispositions,
688 exits, 950 effects, 187 root-resolution records, 15 direct aliases, 172 physical
roots, 42 protected relations and all nine narrative levels. Its complete source
ledger, bindings, aliases, relations and unresolved records keep producer order
and exact values. Form summaries follow descriptor order. Fourteen forms are
measured shells, not fourteen independent campaign rooms.

| Actual form | Checked body paths | Checked full-lane paths | Declared height |
|---|---:|---:|---:|
| dry-masonry-vaulted-bay |12|12|2.4m|
| dry-service-cell.gauge-flat |6|6|2.0m|
| dry-service-cell.sump-vaulted |6|6|2.0m|
| old-drain.choked-approach |30|30|2.4m|
| old-drain.counterweight-side |6|6|2.4m|
| old-drain.dead-letter-terminal |12|6|2.4m|
| service-run.abandoned-barrel |12|12|2.4m|
| service-run.daylight-grate-gallery |20|20|1.90m|
| frontage.closed-quiet-awning |6|6|2.4m|
| frontage.open-lost-found-counter |20|20|2.4m|
| organic.grown-bone-surgery-cell |12|12|2.4m|
| organic.inert-unfinished-cell |20|20|2.4m|
| industrial.dry-cooling-store |20|20|2.4m|
| industrial.grey-cold-store |20|20|2.4m|
| **Total** |**202**|**196**| |

Selected views carry exact finite supports/blockers, source elements, floor
names/elevations, empty reservations, outer port positions/normals and distinct
inward supported pads. Ordered path records and points are unchanged. The body
is 1.75 m high/radius 0.25 m; wider full-lane tests remain separate. Six Drain pairs
remain unbound, with their producer diagnostics, empty points and null local
floors; this is no impossibility proof. Source bounds supply no floor over gaps,
water, exterior or unknown endpoints.

Gallery's selected source context retains both Gallery and co-located AreaGrate
with separate story identities. Transitive aliases remain explicit. Incoming
SluiceFork effects retain the producer's action-window association. Automatic
entry rest/loot, raw conditions/effects and empty reserve fields stay data;
there are no optional actions, item grants or stripped state. Multiple source
links on a frontage seam do not create more ports/neighbours. Hatch, low choke,
overhead grate, terminal/water/Crawl/exterior and staff-side cases stay unresolved.

Each selected artifact supplies four actual independent proper transforms.
Translations, ordered paths, determinant 1 and local/query floor mappings remain
exact producer data, separate from seed variation or a connected assembly.
Sump's local floor is +0.6 m; its first independent comparison is +2.6 m. Neither
is narrative L4, a native floor index or a shared world floor.

Campaign instances/source-route bindings remain zero. Source permission/effects,
native provider and rendered geometry flags remain false. Visual-manifest
references retain their fixed identities with `visualFilesAdopted:false`; no
image, mesh or visual resource closure is adopted. Newer authoring/native data
does not change this fixed model's authority.

## Bounds and reproduction

The public 8,000,000-byte/node/depth limits remain unchanged. The canonical input
is 6,894,087 bytes and descriptor 12,118 bytes; locals are separate (largest 705,377).
The overview model is 1,299,393 bytes and selected models range 53,738–287,979 bytes.
Complete original UTF-8 is not duplicated into these views. Each projection
uses the public bounded copier to detach its one presentation; no producer
collection is concatenated or reconstituted. It validates afresh on each call;
this checkpoint makes no frame-rate or device-performance claim.

From this worktree:

```text
node --test tests/room-review/catalogue.test.mjs
node tools/room-review/catalogue-model-example.mjs --check
node tools/room-review/catalogue-model-example.mjs --out tmp/catalogue-model-example
node tools/room-review/prove-catalogue-model.mjs
npm run check
npm test
```

The optional export writes overview.json and fourteen individual form files
under the named ignored tmp directory, refusing different existing files. No
HTML/report/browser/server is created. Reproduction compares the compact
receipt and hashes every complete view. No new source/visual snapshot is copied
into UI. [Runtime implementation](../../../../packages/room-review/catalogue.mjs),
[focused tests](../../../../tests/room-review/catalogue.test.mjs), and
[offline proof tool](../../../../tools/room-review/prove-catalogue-model.mjs)
are separate from all older entries and report packs.

The offline proof packs/installs outside source ancestry, verifies every package
payload and replay helper, records actual public module resolutions, reproduces
all fifteen views and exercises context/incomplete-descriptor/alternate-local/
prior/quiet refusals. SDK, renderer, Three and DOM are absent. Archive, exact
replay, result and cleanup receipt stay in its printed ignored proof directory.
No consumer/cache/stage or helper is retained after a preserved proof finishes.
After committing, repeat with `--commit FULL_SHA` from the clean offered worktree:
that mode reads package payloads, example and replay tools from raw Git bytes,
including binary/EOL identities. Types are concrete readonly declarations;
no TypeScript-compiler claim is made by these Node checks.

This checkpoint passes the source check, all 738 regular tests without skips,
and 40 focused model cases. Example reproduction verifies all fifteen separate
model files and the 131,133-byte compact receipt (SHA256
`31998021665f8c7b35c3c03f6834bba047453ab5b4973217399074ccb2096a21`).
The working offline proof verifies 186 payload files and 25 actual package module
targets. A separate raw-Git comparison verifies all 69 older vault/query/six-form
report resources, and the root package change is only the additive export.
The offered commit's exact archive/replay receipt is reported with delivery.
The proof was exercised with Node 24.15.0 loader hooks. No installed-engine,
browser/layout, rendering, source-execution or device-performance claim follows.
