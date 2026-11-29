# U4.3 — labelled local query-plan presentation

This small presentation starts at exact accepted UI commit
`f4e22ec8e97f77e9781d65d8015d78311eeec320` in a fresh
`codex/ui-u43-query-plan` worktree. It consumes that fixed actual first-vault
review, accepted C6.2 producer07ed3fc and A5 first-shell1d9 input already present
there. No later L3 proposals, new shells, two-vault fixture, service-v2 data or
optional SDK boundary is consumed.

Open [query-plan/index.html](query-plan/index.html) or the standalone
[local-query-plan.svg](query-plan/local-query-plan.svg). The new page is7,316
UTF-8 bytes; SVG27,883 bytes. The new packet has only five files. It reuses the
nine unchanged [first-vault](first-vault/index.html) files as a sibling folder.
The complete portable closure is14 files; the large ledgers and original
illustration each have one copy. All nine accepted source-file hashes remain
unchanged. The old model/APIs and report bytes are preserved.

## What is drawn

The SVG fills exactly the five declared finite support rectangles. It neither
fills the enclosing room AABB nor merges panels, bridges gaps or invents an
outboard landing. Thin source regions retain their full numeric coordinates;
there is no rounding, snapping, inflation or tolerance. Blank corners and gaps
remain unsupplied. The canvas background is presentation chrome, not floor.

The42 shown blocker footprints are the original AABBs with positive vertical
overlap against the standing-body interval on the explicit local floor:

```text
blocker.max.h > floor.surfaceH
and blocker.min.h < floor.surfaceH + 1.75
```

Each record retains its original bounds and the clipped h interval. The other
136 of178 source blockers remain available in the unchanged sidecar. A blocker
merely touching the floor or body-top plane is outside this slice; arbitrarily
small positive overlap remains. This is a display selection, not an obstruction,
clearance or support query. It does not add native contact semantics.

The1.75m standing-body slice is separate from the ports' declared2.4m headroom.
A separate vertical height key makes that distinction explicit. The conservative
0.5x0.5m square footprint at C corresponds to the existing radius0.25m standing
query body. It is an illustrative footprint at a supplied anchor, not a sweep.

Local +x goes right and +y up in the chart; h is up for the height selection.
The explicit screen transform flips screen-y only for that plotting convention.
Source metre coordinates are unchanged; no authored geometry is mirrored,
rotated, converted to glTF or moved into a campaign. No compass direction is
inferred from the local axes.

Blue segments show each outer port plane's1m declared usable lane. Blue arrows
show its supplied outward normal with a fixed annotation length; their length
is not a travel distance. Dotted references lead to the separately supplied
inward approaches AF/AR. Own-side lane readiness, isolated-plane refusal and
source-entry-unbound flags remain reported data. No portal, trigger or route is
created by these marks.

EL/ER remain empty item-reserved anchors. Both finite shelf reservation zones
are outlined and empty. No new item, rest, inventory, cast or encounter is drawn
or executed. The selected amber example is original **P04**, from
`approach.return` to `approach.far`, with its exact ordered local points
`(0,-3.45,0)` then `(0,3.45,0)`. The page links all twelve ordered records;
it does not replace them with a smoothed line, native trace or source action.
Campaign placement/chunks/bound routes remain zero in the unchanged packet.

## API and implementation scope

The separate [query-plan entry](../../../packages/room-review/query-plan.mjs)
and [types](../../../packages/room-review/query-plan.d.mts) add:

```js
const result = projectLocalQueryPlan(acceptedVaultView, {
  acceptedView: previousPlan,
  fromAnchorId: 'approach.return', // default
  toAnchorId: 'approach.far',      // default
});
if (result.ok) previousPlan = result.view;
const svg = renderLocalQueryPlanSvg(previousPlan);
const html = renderLocalQueryPlanPage(previousPlan);
```

The input is the existing `VaultReview`. Only its consumed presentation fields
are copied; the large ledgers are not accessed. Success returns detached deeply
frozen data. Invalid/nonfinite/unsupported refreshes, bad floor/support/approach
references, populated reservations, unavailable path examples and oversized
annotations preserve the exact prior plan without freezing it. Accessors on consumed
fields/options are refused without execution. Independent identity collections are
ordered deterministically; path record numbering and ordered points are retained.

The module performs bounded shape/coordinate/reference checks for presentation.
It does not reconstruct C6 canonical identities, run support/obstruction sweeps,
validate gates/range, create paths or grant authority. No filesystem, RNG, clock,
storage, host, DOM, SDK or third-party renderer is imported by the new entry.
SVG/HTML serialization uses escaped text and fixed local references only; SVG
markers use internal fragment IDs. There is no script, image payload, external
URL load, foreignObject or active interaction inside the SVG. No new image is
generated or edited. Existing first-vault functions/types remain unchanged.

## Explicit combined portable boundary

[query-plan/provenance.json](query-plan/provenance.json) records source UI/C6/A5
identities, the nine reused file hashes, four derived output hashes and the
complete14-path closure (including the provenance file itself). The unchanged
source manifest SHA256 is
`d70e3d3b004a41cbeac16bdee7f1c9bf0a38f216aa31b183a25ae9433b175c8a`.

| Folder | Files |
| --- | --- |
| `first-vault/` | Its original nine files, byte for byte, including one image and the large ledgers |
| `query-plan/` | `.gitattributes`, `index.html`, `local-query-plan.svg`, `plan-data.json`, `provenance.json` |

Copy/archive those two sibling folders only, retaining their relative structure.
Do not copy the whole review directory, older fixture reports or the illustration
archive. No image or large source ledger is duplicated into `query-plan/`.
Scoped attributes retain LF SVG/HTML/JSON bytes. All output comparisons are exact
bytes, with no newline normalization. All links resolve inside this two-folder
boundary; namespace URLs and internal SVG fragment IDs load no external resource.

## Reproduction

```powershell
node --test tests/room-review/*.test.mjs
node --check packages/room-review/query-plan.mjs
node --check packages/room-review/query-plan-export.mjs
node --check tools/room-review/capture-query-plan.mjs
node tools/room-review/capture-query-plan.mjs --check
npm run check
npm test
git diff --check
```

Without `--check`, capture writes only the five new presentation files after
checking the unchanged accepted closure and fixed C6 inputs. It rechecks all nine
source hashes after writing. With `--check`, it writes nothing. No private
producer helper or moving checkout is imported. The new entry is direct-path
only; root package/export/test discovery remains outside this assignment.

To make the bounded portable tar from the eventual fixed commit:

```powershell
git -c core.autocrlf=false archive --format=tar --output query-plan-review.tar FIXED_COMMIT docs/ui/room-review/first-vault docs/ui/room-review/query-plan
```

The32 new headless cases cover literal metre-to-SVG mapping, positive-overlap
height boundaries, unfilled corners/subpixel gaps, separate plane/normal/approach
annotations, empty reservations, exact P04/reverse records, finite viewport
coordinates, deterministic ordering, immutability/prior preservation, malformed
consumed data, quiet inspection, XML/HTML escaping and the relocated14-file
closure. Deliberately altered presentation views in negative/boundary cases are
not claimed as accepted C6 geometry or production maps.

A separate standard-library XML/HTML parse checks the actual source SVG and page
without a browser. This is headless presentation/export evidence only. No browser
layout, type compilation, mesh/native render, SDK lane/contact/budget conformance
or source gameplay claim is made. No server/browser/helper is retained; bounded
foreground children exit and guarded disposable relocation copies are removed.
Required final suite/source results are recorded below after checks.

Final headless validation: **156/156** focused U4 cases pass, comprising124 prior
cases and32 new query-plan cases. Required unchanged baseline suite **326/326**,
`npm run check`, syntax and whitespace checks pass. `capture-query-plan --check`
reproduces the five new files and rechecks all nine reused files byte for byte.
Fifteen local documentation links resolve. Standard-library XML parsing confirms
five support rectangles,42 blocker rectangles, two empty zones, one square body
footprint and distinct body/headroom key rectangles, with finite coordinates and
no active/external SVG references. Static HTML parsing confirms four tables and
11 resolving references inside the explicitly bounded two-folder closure.
No browser, native renderer or SDK is used for this inspection.

New packet hashes:

- Page7,316 bytes: `88f581fd1503feeb3ef7978f8dc615d1613278b86a6e3dc7d4d23b7c951607c2`.
- SVG27,883 bytes: `4a899121d190568688de48d455cab0100bfcd64409fb5dcf9aa8bc90b5d63430`.
- Plan data23,635 bytes: `3f30513282d21d72805d9be74123f3a606b3ebbc5654acbd232e0f7a12a0702e`.
- Provenance6,889 bytes: `3d94bd5631b1f3bd3770e6254a4ba1013b8f3b66ee203da4b38329a2b1233751`.

The five added portable files total65,806 bytes. No original image or large
ledger is copied again. The exact nine-file accepted packet, old APIs/models,
root/package/test wiring, producer/source/art data and current phone/Pages stay
unchanged. No source effects, routes, campaign positions or new input family
were added. Foreground CLI children exited and guarded relocation copies were
removed; no preview/server/browser/watcher or retained helper remains.
