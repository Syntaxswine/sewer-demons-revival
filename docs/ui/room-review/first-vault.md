# Compact first-vault review — headless checkpoint

Start: Architect `c4ed2533dcb5bd6fee566ff29ead2c5fd1904ebd` in a fresh
`codex/ui-u42-vault-review` worktree. Prior UI and personal branches are preserved.
This bounded report consumes accepted C6.2 producer
`07ed3fcde4bffcc2b018753b5c9d481533f543d7` and the accepted first-shell A5 input
`1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b`. It does not adopt service-v2 input,
change a C6 schema or add campaign geometry, runtime visuals or source behavior.

Open [first-vault/index.html](first-vault/index.html). Copy the complete
`first-vault` folder to read it away from the repository. The main HTML is
21,871 UTF-8 bytes; the complete source ledger and campaign context stay in
separate linked JSON files. There is no server, JavaScript, runtime or network
dependency. Browser layout/render acceptance is deliberately still pending.

## What the page shows

- One measured empty dry-masonry vaulted bay; five finite supports and178
  conservative blockers, with the exact strict query-sidecar hash/bounds.
- Twelve reported checked local paths among the three standing anchors and one
  story anchor. All ordered points use archetype-local x/y/h metres, not campaign
  coordinates, native solver traces or source-entry triggers.
- RETURN and FAR as distinct outer planes at y=-4/+4, inward approaches at
  y=-3.45/+3.45, the1m usable lanes and2.4m headroom, named support/source exits,
  own-side readiness and correctly false isolated-plane/source-entry flags.
- Both empty shelf zones and positional item-reserved anchors, with no item,
  inventory, rest or encounter behavior.
- Zero campaign instances/chunks/bound routes. All nine levels,187 canonical
  places and536 campaign route rows remain visible or available in the context
  file. Eight empty candidate IDs do not demonstrate physical placement variation.
- Original selector/design/query/visual-manifest byte identities, the original
  null authoring declaration and its one-field normalized copy, semantic catalogue
  digest and normalized library/input IDs as separate identities.

The retained first-only/provider unresolved requirements and l3 ChokedArch/Lime
near/far ordering constraints still lack measured neighbouring bundle witnesses.
The page shows relevant protected relations; the context file retains all40,
all unbound reasons, full aliases/place bindings, source/generated route rows and
producer/projection diagnostics. The source ledger separately retains187 selected
references,245 passage dispositions,688 semantic source exits and42 unresolved
dynamic exits. Exit records do not imply a physical door per record. Source
effects remain data and are unexecuted.

No new local-plan SVG or Artist exported-view image is added in this initial
checkpoint. The12 path rows and original reference are sufficient for this
bounded shape/export review; an optional query diagram is separate presentation
work, not a substitute for the evidence.

## Pure Node API and types

Use the direct [vault entry](../../../packages/room-review/vault.mjs) and its
[declarations](../../../packages/room-review/vault.d.mts). The existing U4
projection/report API remains unchanged.

```js
import {projectVaultReview, renderVaultReport}
  from './packages/room-review/vault.mjs';
const result = projectVaultReview({input, world, assembly, local}, {
  acceptedView: previousVaultReview,
});
if (result.ok) previousVaultReview = result.view;
const html = renderVaultReport(previousVaultReview);
```

`local` is the exact public `RoomLocalPathEvidence` stored at `local-shell.local`;
the Coder tool's outer transformed-placement wrapper is not a new UI/shared
schema. The renderer expects the accompanying fixed relative files in the portable
pack. It follows none of the original provider/source paths as resource URLs.

The new Node entry uses deterministic `node:crypto` hashing for the four exact
original file strings, with no filesystem access, clock, RNG, generator, host or
SDK dependency. Its scope deliberately pins this accepted first-vault input,
selection and library identity; future input adoption is explicit. It checks
consumed shapes/references, exact original-file SHA256/UTF-8 byte lengths, the
selector authoring identity, the sole raw-to-normalized design change, exact retained query text, the query
and visual-reference cross-links, ordered local endpoints and their floor/port
associations. It does not recompute full C6 input/library/evidence canonical IDs
or run collision, range, support sweeps or native movement. Public producer
validation stays authoritative and is invoked separately by the offline adapter.

Success returns detached deeply frozen data. Malformed/foreign/unsupported
refreshes return `{ok:false,error,view:acceptedView}` with the exact prior review
object, without freezing it. Missing or duplicate local paths refuse rather than
silently disappearing. This first-vault scope also refuses positive campaign
placement/bound-route claims; local readiness cannot acquire travel authority.
All twelve directed endpoint pairs remain distinct, while point order is retained.
The full ledgers remain in the view for explicit export but are not dumped into
the compact main page. Root exports/files/test discovery remain Coder-owned.

## Portable closure and art selection

[provenance.json](first-vault/provenance.json) records every selected input,
output byte length and SHA256. The copied illustration is exactly
`99a453321b27103f3a2c590e74ccb62502a57869:assets/illustrations/rooms/L3/TheLimeVault-v1.png`,
SHA256 `aa729398801ca52325215cd166ee030886f9197bb0c1778930943d738463be0a`,
2,987,119 bytes,1536x1024. Its exact Git bytes were independently read and hashed
before selection. The adapter copies the same hash-verified root bytes into
`media/lime-vault-reference.png`; no editing, resizing, new ImageGen or pixel
reuse in a runtime mesh/material occurs. The original record/source passage
identities and interpretation limits are retained as text. The illustration is
labelled as reference art, not a measured plan or a mesh render.

The complete17-file visual manifest remains reference-only. None of its glTF,
buffer, texture, dense mesh or editable-source closure is copied. Query geometry,
selected A3 illustration and visual manifest have separate identities. The pack
also carries the unchanged repository source provenance notice as `NOTICE.txt`;
its broader runtime provenance is not a claim that an engine is in this pack.

Portable files:

| File | Purpose |
| --- | --- |
| `.gitattributes` | Pins exact LF text/query bytes and binary PNG across Git checkouts |
| `index.html` | Compact escaped main page with relative links/image |
| `media/lime-vault-reference.png` | One unchanged selected A3 illustration |
| `geometry.json` | Exact76,117-byte original query sidecar |
| `local-evidence.json` | All12 local paths, ports, anchors and query-only limits |
| `source-ledger.json` | Complete reference/passage/exit/effect ledger |
| `campaign-context.json` | All source bindings, aliases, routes, constraints, diagnostics and eight empty candidates |
| `NOTICE.txt` | Original source provenance notice |
| `provenance.json` | Fixed commits, hashes, raw/normalized identity and output receipt |

## Reproduction and acceptance limits

```powershell
node --test tests/room-review/*.test.mjs
node --check packages/room-review/vault.mjs
node --check tools/room-review/capture-vault.mjs
node tools/room-review/capture-vault.mjs --check
npm run check
npm test
git diff --check
```

Without `--check`, the capture rewrites only the named UI-owned portable files.
It checks six fixed C6.2 artifact hashes, validates the complete reviewed input
and saved assembly through public exports, reproduces all12 local paths with
public `inspectRoomPaths`, verifies the selected illustration/query bytes and
builds the complete output before writing. It imports no private producer helper
or moving worker. Read/check mode writes nothing and checks every portable output byte exactly.
The scoped `.gitattributes` retains LF text/query bytes and binary PNG identity
across Windows Git checkouts; no output newline normalization hides drift. The capture refuses linked
output roots/files; tests use guarded disposable copies for the relocation check.

The first28 actual-data cases cover byte/context/refusal semantics, the measured
ports/supports, exact empty reservations, complete local path pairs/frames,
immutability and a mutable prior,55 container variants and unaccepted route/item claims, quiet repeated
inspection, escaping, fixed portable links, original art/query identity, relocated
pack closure and exact capture reproduction. A source-only static HTML parser
checks markup/link closure separately from browser rendering. Type declaration
compilation is not claimed. No native adapter, package proof or accepted art
packet changes, so unchanged installed/art/phone suites are not repeated.

No server, browser, watcher or retained helper is needed. Foreground children
exit and their guarded disposable folder is removed. The earlier C6.1 fixture
reports and tests remain untouched. Final source/root/focused results are
recorded below after the required checks.

Final headless validation: **124/124** focused U4 cases pass, comprising the
unchanged96 prior cases and28 new actual-vault cases. Required root suite
**326/326**, `npm run check`, syntax and whitespace checks pass. After portable
LF/binary attributes and strict output-byte checking, the four affected
export/hash/relocation/capture cases pass again and source checks pass. The
capture `--check` reproduces the complete pack without writes. Ten local Markdown
links resolve. Static markup inspection finds12 balanced tables,74 rows, one
fixed reference image and seven resolving relative HTML resources/links; it
finds no scripts, network URLs or event handlers. This is a headless structure
check, not browser-layout acceptance.

Main HTML SHA256:
`81646df57640f81622104698c92b7cac1edce6b7c2ec3c1b846ddc7aee13c2de`.
The query sidecar remains
`221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215`;
the unchanged selected illustration remains
`aa729398801ca52325215cd166ee030886f9197bb0c1778930943d738463be0a`.
All other byte identities are in the portable provenance receipt.

Only the assigned four UI roots changed. Root package/test wiring, C6 producer,
source artifacts, accepted art packet, current phone UI/Pages and native pins
remain at the baseline. No L3 proposed surrounding geometry or service-v2 data
was consumed. Foreground commands/CLI children exited; the exact disposable
portable copy was removed. No retained helper, browser or preview remains.
