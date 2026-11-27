# U1 review packet

## Delivered behavior

The pure [overmap module](../../packages/overmap-view/README.md) exposes
`projectOvermap(world, snapshot, options)` and
`createTravelIntent(world, snapshot, options)`. It presents nine level identities,
discovered/visited/current places, directed known routes and host-supplied route
feedback. It hides undiscovered labels, content, coordinates, routes, counts and
level titles. Unknown/empty levels remain safely selectable empty views.

Projection returns fresh deeply frozen data. Malformed references, world/run
mismatches, older revisions and conflicting visible state at an equal revision
produce structured refusal and preserve the prior accepted view. Labels and
level selection can change quietly at the same revision. Snapshot freshness
requires the caller to pass its last accepted view; intentional host-accepted
context adoption resets that anchor.

An open outgoing route produces one intent with exactly the agreed identities.
Blocked/unknown, hidden and wrong-origin selections refuse. The host remains
responsible for revalidation, gate truth, costs, clocks, RNG, persistence and
idempotency. The module imports no renderer, DOM, storage or runtime dependencies.

[Flow wireframes](overmap-flows.md) cover new game, continue, map/route selection,
interaction/results and rejected loads. Rust, mud and grime cover every menu
surface, with quieter texture behind readable labels and explicit focus states.

## Fixed inputs and ownership

- UI setup parent: `e9bcfdbe9ea7faa40ffb8ff41498983ee37ee37d`.
- Architect assignment: `c8e62e3ecd010a77dbd86c5729400b2d7daf67c7`, imported
  additively as `a6dc460`.
- U1 files stay in `packages/overmap-view/**`, `tests/overmap-view/**` and
  `docs/ui/**`. Root package/exports/test scripts and shared contracts are untouched.
- Types describe UI-owned outputs in `index.d.mts`. Authoritative campaign/story
  input types remain with Coder; U1 accepts defensive `unknown` inputs.

For integration, apply the UI setup commit if its brief is absent, then the U1
implementation commit. The assignment cherry-pick repeats the Architect's
existing coordination documents and need not be imported again. The existing
root `npm test` script at C1 does not include the UI lane; its owner should add
`tests/overmap-view/*.test.mjs` when integrating. Direct Node checks work now.

## Initial U1 validation on 2026-11-26

This records the original C1 proof. The later [C2 packet](u1-c2-review.md)
binds the accepted procedural artifact and records the current 71-test suite.

Node `v24.15.0`: **63 tests passed, 0 failed, 0 skipped**. Focused checks cover:

- All nine identities, empty/hidden levels, current versus visited/discovered
  places, directed cross-level/story links and absent route availability.
- Spoiler independence when hidden content/layout changes, hidden route reasons,
  source identities and generic player-safe structural errors.
- Frozen/detached results and unchanged inputs/previous views; repeated inspection
  with `Math.random` and `Date.now` disabled.
- Missing/duplicate/dangling references, invalid revisions, old/foreign snapshots,
  equal-revision conflicts, labels/selection and all travel refusal classes.
- A concrete source-backed producer/host artifact, distinct from semantic fixtures.

The developer capture utility was also executed against a full immutable snapshot
of Coder commit **`0c483f395ad3a5fc87c20c8caafda393b22ea358`**. It verified six
runtime/source file hashes against Git objects before importing the snapshot.
The Architect accepted this corrected, limited C1 checkpoint. The UI bridge
independently checks the presentation/intent boundary; it does not certify full
source entry, ambient RNG or all-campaign gameplay parity. The producer's story
profile explicitly limits behavior to selected fragments without ambient events.
`createSourceWorld({seed: "ui-c1-bridge-v1"})` supplied **9 levels, 187 places,
508 routes**; the actual `createStoryHost` supplied the snapshots. Live assertions
proved:

1. Repeated UI projection and intent creation leave the full host save unchanged.
2. The host accepts the UI's Hellmouth-to-Arrivals intent and commits revision 1.
3. A duplicate command returns no new events/state change; a new stale command
   refuses as `STALE_COMMAND`.
4. Exact save restoration reproduces the same snapshot/view; invalid load refuses
   as `INVALID_JSON` without changing the accepted host save.

The committed `fixtures/c1-producer.json` records this evidence and hash provenance.
Its SHA-256 is
`9c039f5f190c964ea2ab9895755bc511a462012ada64d27b6988659e143660a9`;
the serialized world body's SHA-256 is
`5b13383b1988a1cd9c11885e6e9bb19c3213b0de93e0f2ab61eb1f14be43f77e`.
A lane-owned attributes file preserves fixture bytes across Windows checkouts.
The regular suite replays projection checks on that artifact; it does not rerun
the external C1 host. Use the capture command below for the live bridge.

## Reproduction

From the UI worktree root, with Node and Git:

```powershell
node --test tests/overmap-view/*.test.mjs
git diff --check
```

To reproduce the live producer bridge without reading a worker checkout:

```powershell
$producerPin = '0c483f395ad3a5fc87c20c8caafda393b22ea358'
$producerSnapshot = Join-Path (Get-Location) 'tmp/ui-producer-0c483f3'
$producerArchive = Join-Path (Get-Location) 'tmp/ui-producer-0c483f3.tar'
New-Item -ItemType Directory -Path $producerSnapshot -Force | Out-Null
git -c core.autocrlf=false archive --format=tar --output=$producerArchive $producerPin
tar -xf $producerArchive -C $producerSnapshot
node tests/overmap-view/capture-producer.mjs --producer-root $producerSnapshot --producer-commit $producerPin --output tmp/ui-c1-recaptured.json
Get-FileHash -Algorithm SHA256 -LiteralPath tmp/ui-c1-recaptured.json
```

The hash must equal the committed fixture hash above. Disabling archive CRLF
conversion is intentional: the capture refuses any snapshot byte drift from its
Git objects. All source snapshot files and capture output are task-owned temporary
files under this worktree's ignored `tmp` directory. Remove them after review,
checking resolved paths remain inside that directory first.

## Limits and next binding

C1 is a fixed source-topology reference, **not C2 procedural variation evidence**
or an all-nine playable campaign. The full manifest test artifact is development
data, not a player/debug view or an approved production map. No engine package,
consumer pin, donor code, publication settings or production artwork was adopted.

No live browser UI, renderer, controller/input binding or finished painterly skin
is supplied here. Text wireframes were reviewed as schematics; actual visual,
accessibility, performance and playable checks belong to the later renderer
tranche. Declarations have not been checked with a TypeScript compiler because
this tranche adopts no TypeScript toolchain. The selected runtime should establish
its own supported Node/browser matrix; the concrete checks above used Node 24.

The current labels lookup is presentation-only and avoids imposing a new field
on the shared manifest. Artist-approved material/palette refinements can enter
the later skin assignment. The fixed [C2 artifact is now bound](u1-c2-review.md)
without changing story/generation authority in UI. All commands were short-lived; no preview
server, watcher or retained background helper was started.
