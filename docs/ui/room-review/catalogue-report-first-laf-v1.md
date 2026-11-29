# Early catalogue report: overview and LostAndFound

This first report pattern contains an [overview](catalogue-report-first-laf-v1/index.html)
and **one actual [LostAndFound page](catalogue-report-first-laf-v1/forms/lost-and-found.html)**.
The other thirteen rows are model summaries, without placeholder pages. Open
`index.html` from the portable folder or extracted ZIP; every resource is relative
and inside its ten-file closure. No server, script, network or image is required.
Headless layout checks do not establish browser readability.

The assignment baseline is `e871353d41fbf18bf32ed51a3d1ff636e5519acb`.
The accepted public model remains unchanged. Its fixed corrected-v10 source is
Artist `e8274b265adff7d8bf51fe72ac6738220ca10283`, library
`room-library:2aed0d328d15473afb3ede404d5cb70c47cd1462375f06ff995b36db04271701`.
Full context/input/descriptor/local identities are in the
[complete receipt](catalogue-report-first-laf-v1.receipt.json) and
[provenance ledger](catalogue-report-first-laf-v1/provenance.json).
Newer authoring and separately accepted native evidence are not report inputs.

## Implemented public interface

```js
import {getMeasuredRoomCatalogueInput, createMeasuredRoomCatalogueDescriptor,
  createMeasuredRoomCatalogueLocal} from 'sewer-demons-revival/room-library/catalogue';
import {createCatalogueReport} from 'sewer-demons-revival/room-review/catalogue-report';

const result = createCatalogueReport(
  getMeasuredRoomCatalogueInput(),
  createMeasuredRoomCatalogueDescriptor(),
  createMeasuredRoomCatalogueLocal('frontage.open-lost-found-counter'),
  {acceptedPack: previousPack} // optional; context is also optional
);
// result.ok: frozen pack with deterministic text, bytes and hashes per file.
// refusal: bounded error and the exact previousPack, without child traversal.
```

The separate additive export is needed for the outside-ancestry public proof;
the shared need was raised before using it. See the
[readonly declarations](../../../packages/room-review/catalogue-report.d.mts).
There is no public unauthenticated presentation renderer. Private helpers receive
the accepted frozen model. Each raw artifact is snapshotted **once**, independently
under the unchanged public 8 MB limit, before public model validation; no combined
catalogue envelope or private producer adapter is built. The whole output is
limited to ten resources and 4 MB. Inputs, opaque prior children and old APIs are
never frozen or changed. Construction uses no clock, RNG, DOM, storage or dispatch.

## What can be inspected

The overview retains fourteen forms, all nine levels and complete
187/245/688/950 source identity/disposition/exit/effect accounting, fifteen aliases,
172 roots and 42 protected relations. Source coverage is separate from measured
shell coverage. The complete catalogue's 202 checked body / 196 full-lane paths
and six wider unbound Drain pairs are stated without importing the other thirteen
local artifacts into this early pack. Complete aliases, dispositions, conditions,
effects and relation records remain in the separately linked model JSON.

LostAndFound retains two distinct original exit IDs and targets on the single
unmatched `port.public-front`. It shows the one finite customer support panel,
both counter proxies, all 367 blocker bounds/heights, eight anchor identities,
one outer plane with normal and distinct inward approach, empty reservations,
twenty body and twenty full-lane records, and four independent proper-turn
comparisons. These turns are not seed variation or a connected layout. Narrative
L6, local floor h=0 and comparison query floors at h=2/3/4/5 are separate.
Staff/exterior and source destinations remain unbound; conditions/effects,
keeper, stock, items and source-entry permissions are unexecuted data.

Two fixed-scale local-metre SVGs retain every measured position. One uses the
1.75 m/r0.25 body slice; the other uses the declared 2.4 m lane slice and separately
outlines higher obstructions at h=2.47–3.1 m. Only literal support is filled.
The query extent, empty reserve and higher footprints do not add standing floor.
All forty ordered records preserve raw floors, status, diagnostics and **every**
point in producer order; neither path table substitutes an endpoint chord.
The first record in each slice is a labelled two-point example. The plan is not
a mesh render, headroom certification, movement trace or source trigger.

Plans are 1000×660 CSS pixels in labelled, keyboard-focusable native scrollers,
with 14 px plotted text and a complete adjacent key. Whole table headings and
point objects use the accepted R3-style internal scrolling pattern. Callouts use
the existing UI annotation router in SVG pixels, keeping distinct/coincident
identities explicit. Pixel roundoff/annotation routing bounds are presentation
bounds, never body-query tolerances. Installed-font outline bounds are a separate
headless observation, not browser glyph/layout conformance or trusted touch.

## Resource identity and reproduction

The ten-file output is 2,271,552 bytes; pack ID:
`catalogue-report:4d35229b8e430efd262b4af070706a5160159c5ef0508ea458984872f598d5b1`.
The provenance ledger hashes its nine peers. Its own hash is in the complete
external receipt/API `pack.files`; no circular self-hash is claimed.
Receipt SHA256: `7d67b89a240c93039433c296f3327454d886cc2b29dc85254dbf8b6e43b5fd0d`.
The per-pack `.gitattributes` pins all ten resource bytes, including EOLs. A
narrow parent attribute also pins the external receipt without affecting old packs.

Run from the offered checkout with Node ≥22, Python 3 (standard library) and,
for the optional installed-font check, Windows PowerShell/.NET and Verdana:

```text
node --test tests/room-review/catalogue-report.test.mjs
npm run check
npm test
node tools/room-review/capture-catalogue-report.mjs --check
python tools/room-review/inspect-catalogue-report.py
node tools/room-review/check-catalogue-report-compat.mjs
pwsh -NoProfile -File tools/room-review/check-catalogue-report-font.ps1 -OutputPath tmp/fresh-font-receipt.json
python tools/room-review/zip-catalogue-report.py
python tools/room-review/zip-catalogue-report.py --check
node tools/room-review/prove-catalogue-report.mjs --commit <full-offered-commit>
```

Capture refuses missing resources in check mode, unknown closure files and any
different prior bytes. ZIP creation preserves a different existing ZIP. The
deterministic ZIP at `tmp/u47-catalogue-first-laf-v1.zip` is 332,210 bytes,
SHA256 `200d5270159c366d110ae55cb985dc853f7b179f07ad528efdc14a7afbb19801`;
all ten members, CRCs and decompressed bytes are checked.

The independent HTML/XML inspector checks 36,255 source/resource/coordinate/text
extent assertions, forty ordered records, sixty SVG texts and eighteen resolving
relative links. The separate installed System.Drawing/Verdana outline check
passes 990 assertions for those sixty texts; its reference-font hashes import no
font bytes. Compatibility checks compare all 69 older report resources literally
against the assignment Git objects and verify unchanged model/type/example Git
blobs while respecting their existing checkout EOL filters.

The offered implementation passes `npm run check` and all **777** regular Node
cases with no skips, including **22** focused report cases. Its offline working
preflight verifies 199 payload files and 30 actual resolutions; the delivery
receipt also supplies the separate final exact-Git proof location and hashes.

The public proof stages package payloads from the exact offered Git objects and
installs offline in a new directory outside source ancestry. It hashes every
payload and actual resolution, reproduces all ten resources/receipt, checks
context/descriptor/alternate-local refusal, opaque prior preservation, quiet
repeat and a changing-proxy single-snapshot case. SDK, renderer, Three and DOM
are absent. Declarations are present; no TypeScript compiler claim is made.
Archive, replay inputs, reports and cleanup receipt remain under owned ignored
`tmp/u47-catalogue-public-*`. Disposable consumers/staging/caches are removed
after the foreground proof. No preview, server, watcher or retained helper is
created. This gate does not claim browser readability, physical input, native
movement, rendered-game, campaign or source-execution acceptance.
