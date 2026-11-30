# FIRST shared-binding offline report

This additive first report starts at exact
`c2e31ce1d35f1e3de57ea81cee50c2336e4a09b4`. It consumes only the unchanged
fixed-v13 C6.16/C6.17 producer and accepted complete UI model entry. It imports
no newer authoring, native provider, renderer, image/mesh/material or source
interpreter. All earlier APIs, 35 complete model identities, four historical
model identities and 169 literal report resources remain fixed.

The portable [overview](bindings-report-first-v1/index.html) links to ONE actual
[shared Cooling/Tallow template](bindings-report-first-v1/template.html) and TWO
distinct source pages: [Cooling](bindings-report-first-v1/cooling.html) and
[Tallow Store](bindings-report-first-v1/tallow.html). Other 15 template and
15 source report pages remain pending despite complete 16-template/17-root
model coverage. This is development inspection, separate from player menus.

## Implemented public interface

```js
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as producer from 'sewer-demons-revival/room-library/bindings/catalogue';
import * as models from 'sewer-demons-revival/room-review/bindings/catalogue';
import {
  createSharedBindingReport, validateSharedBindingReportReference,
  validateSharedBindingReportBundle,
} from 'sewer-demons-revival/room-review/bindings/report';

const input = getRoomTemplateBindingInput();
const catalogue = producer.getRoomBindingCatalogue();
const view = result => {
  if (!result.ok) throw new Error(result.error.code);
  return result.view;
};
const selected = {
  overview: view(models.projectBindingCatalogueOverview(input, catalogue)),
  template: view(models.projectBindingCatalogueTemplate(input, catalogue,
    'industrial.dry-cooling-store',
    producer.createRoomBindingTemplateEvidence('industrial.dry-cooling-store'))),
  cooling: view(models.projectBindingCatalogueSource(input, catalogue,
    'TheCooling', producer.createRoomBindingSourceView('TheCooling'))),
  tallow: view(models.projectBindingCatalogueSource(input, catalogue,
    'TheTallowStore', producer.createRoomBindingSourceView('TheTallowStore'))),
};
const made = createSharedBindingReport(input, catalogue, selected);
if (made.ok) {
  const metadataOnly = validateSharedBindingReportReference(
    input, catalogue, made.report.reference);
  const actualBundle = validateSharedBindingReportBundle(
    input, catalogue, made.report);
}
```

Readonly declarations are in
[`bindings-report.d.mts`](../../../packages/room-review/bindings-report.d.mts).
All three operations return `{ok:true, report, verification}` or
`{ok:false, error, report:acceptedReport ?? null}`. `acceptedReport` is an
opaque fallback of the same reference/bundle kind. Refusal returns the exact
prior without child traversal, serialization or freezing. It is not authority
or history. Caller objects stay mutable; successful output is detached/frozen.

`context` pins the exact producer catalogue context. The constructor's optional
`title` is bounded single-line plain UTF-8 text, escaped in HTML, SVG and attributes. It is
not a URL, callback, style or executable field. Unsupported controls, surrogate
data, unknown options, callbacks and outer option/model Proxies refuse.

The outer four-model record is captured as four data-property references, not
serialized together with input/catalogue. The first public model validation
captures raw caller input/catalogue once. The other three validations consume
the pinned public producer pair, so caller proxies cannot supply a second
identity snapshot. Every raw model candidate is independently validated once
against an explicit selection. Swapped/resealed models refuse before rendering.
There is no copied intake, normalization, alias/action recovery or query code.

## Reference validation versus actual resources

The constructor generates and checks the twelve UTF-8 resources. Its verification
scope is `constructed-resource-bundle`; no caller disk file is implicitly read.

`validateSharedBindingReportReference` captures a bounded reference, reconstructs
the expected fixed report metadata, and compares its complete identity. It returns
`scope:reference-metadata-only`, **resourceBytesChecked:false**,
**suppliedResourceBytesChecked:false**, **localLinkClosureChecked:false**.
It cannot check absent caller resource bytes. Matching a resealed caller hash
alone is insufficient, but passing metadata validation does not prove that any
file exists, has those bytes, or displays correctly.

`validateSharedBindingReportBundle` captures the supplied bundle once. It checks
all twelve paths, UTF-8 byte counts/hashes, exact expected escaped resource bytes,
reference identity and local link/fragment closure. Its scope is
`supplied-resource-bundle` and all three byte/closure flags are true. It checks
the strings actually supplied by the caller, not unprovided filesystem state.
The capture/installed proof also verifies actual written/read disk bytes.

The [reference ledger](bindings-report-first-v1/report.json) hashes eleven other
resources. Its own hash is supplied by the complete bundle and
[external twelve-file receipt](bindings-report-first-v1.receipt.json). No circular
self-hash is asserted. The closure has four HTML pages, one CSS, one SVG, one
layout JSON, four unchanged accepted model JSON files and the reference JSON.
Raw illustration/manifest paths in model data are reference-only text, not local
links or imported visual resources.

## Shared geometry and separate sources

One SVG/finite query model is shared. Source pages link to that template and
its twenty ordered ordinary paths; they do not duplicate geometry/path bodies.
The two full declared OWN-SIDE lanes/pads remain two, not four. Full-width
INTERNAL paths remain **NOT MEASURED**. Global accounting remains 252 ordinary
TEMPLATE paths / 27 full OWN-SIDE template lanes/pads / 30 source-port associations.

The plan draws three finite support panels and the 82 of 702 query blocker
footprints intersecting h=[0,1.75) m at the local floor. It is a vertical
body-height projection, not an exact horizontal cut, full headroom or mesh.
The 1.75 m / radius0.25 m body stays separate from declared 1 m wide / 2.4 m
high own-side lanes. Six stationary/landmark records and two outer planes keep
their actual positions, normals and inward approaches. The h3 roof landmark
is hollow and explicitly not body-ready. Both reserved zones/stock are empty.

L01 is one ordered query example; all20 ordered records and40 points are
retained in the table and exact model JSON. No point is removed to draw a
shortcut. SVG coordinates are rounded only to0.000001 presentation pixels;
unrounded source coordinates remain in data/attributes. This is not a changed
measurement, body size or world-query tolerance. Fixed native-size diagram
labels are14 CSS px at CSS scale1 with a focusable horizontal scroller.
Ordered tables use the accepted wide-scroller pattern, whole status/record
words and unbroken point values. These are static layout intentions, not
observed browser/focus/touch behavior.

Cooling retains Cooling→Tallow/KillingFloor; Tallow retains Tallow→CandleWorks/
Cooling, despite sharing local port names. Scoped associations and template
aggregate groups stay separate. Donor `floor.cooling.local` does not co-locate
the roots or supply common assembly/native floors. Both mapping arrays are empty.
Cooling's conditional automatic REST_TIME/HP evidence and Tallow's original
CORE7..12/fresh/reset/eligibility/pick/take/goodfind evidence remain separate,
escaped unexecuted data. No source permission, counterpart support, source
entry, rest, item, effects, clock/RNG, callback, storage or campaign is granted.

HTML/SVG/text/attribute sinks escape data. Resource URLs use only the fixed
portable allowlist; source targets and manifest paths remain inert text.
No script, event handler, executable URL, network font/resource, DOM runtime,
SDK, renderer or Three dependency is included. Design revision2 and the
original visual manifest revision1/profile remain separate reference metadata.

## Bounds, static evidence and reproduction

Measured default outputs are 2,003,831 serialized bundle bytes, 10,267 reference
bytes and1,817,287 total resource bytes. The largest resource is the unchanged
1,404,913-byte accepted overview JSON. Separate new limits are4,000,000 artifact
bytes,32,000 reference bytes,2,000,000 per resource,2,500,000 total resource bytes,
12 resources,256 title bytes and16,000 context bytes. Encoded input text and
canonical output both obey the new report/reference caps. The unchanged public
8 MB /250,000-node/depth28 boundary still applies independently upstream; no
oversized input/model/report collection is constructed or old cap enlarged.

```powershell
node --test tests/room-review/bindings-report.test.mjs
node tools/room-review/capture-bindings-report.mjs --check
python -B tools/room-review/inspect-bindings-report.py
python -B tools/room-review/zip-bindings-report.py --check
node tools/room-review/check-bindings-report-compat.mjs
npm run check
npm test
node tools/room-review/prove-bindings-report.mjs --commit FULL_TASK_SHA
```

The default capture creates missing task resources; it preserves any differing
existing resource/receipt before file writes. The ZIP command without `--check`
creates a deterministic ignored `tmp/u411-shared-binding-first-v1.zip`; the check
reproduces its CRC and all twelve bytes exactly. The independent HTML/XML/decimal
inspection checks actual links, ordered records/points, finite geometry and
escaped source roundtrips. Conservative text extents are declared assumptions,
not installed-font or browser measurements. No browser/server is used here.

The strict public proof stages every package/replay/resource input from exact
Git bytes, installs offline outside source ancestry, hashes all payloads/audits
actual resolutions, regenerates all twelve files and reads their disk bytes
back through full validation. It also reproduces the35 complete and four
historical model identities. SDK/renderer/Three/DOM are absent; no type compiler
claim is made. Foreground child commands have real five-minute deadlines.
Archive/replay/restart/failure/report/cleanup records remain under ignored
`tmp/u411-bindings-report-public-*`; exact owned consumers/stage/cache are removed.
The working-tree preflight is `npm run test:binding-report`.

One unsubmitted development draft with overlong conservative key subtitles is
preserved under ignored `tmp/u411-key-width-draft-v0`; the delivered subtitles
are shortened without moving measured markers. Earlier named packets remain
unchanged. No full report/browser/newer-input/native expansion follows this gate.
