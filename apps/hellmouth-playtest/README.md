# Hellmouth phone playtest

`mountHellmouthPlaytest({root, assetManifestURL, checkpointStore, rearFill})` is the app entry. It borrows a
positioned root, creates its canvas and the accepted phone UI, and returns
`read()`, `nativeSave()`, `inspect()`, `saveCheckpoint()`, `loadCheckpoint()` and
`dispose()`. Omit `checkpointStore` for the app-owned IndexedDB default. A supplied
store's read/write capabilities are borrowed; the app never closes that service.
The checkpoint methods retain the session's disposal guards and common native
decoder. `rearFill` defaults to the candidate local neutral lighting; false keeps
the original foreground/key profile for comparison. Neither profile changes
global exposure, source art or native physics. The native host remains
the authority for feet, source entries, interaction eligibility and stairs.
No default engine world or player rig is started.

The first-person camera uses a 1.60m eye, 70 degree vertical field of view and
bounded drag look. The composed accepted glTF is already Three `(x,h,y)`;
the renderer translates its one hierarchy by `(8,4,8)`. Camera poses use query
coordinates directly. The renderer preserves source positions, UVs and winding.
It draws accepted solver segments in order; a corner is never smoothed along
an invented endpoint chord. Stairs display confirmed poses.

The left thumb pad moves; the right canvas region looks. Contextual buttons
activate the current offered action. Story and Menu pause and release input.
Desktop controls are WASD/arrows and mouse drag; E activates the single available
action when there is exactly one. The view never grants a source action itself.

The simulation requests explicit 0.1s input steps independently of rendering.
Held input can continue an already-started authored route. Releasing, cancelling,
pausing, losing focus, hiding, loading, starting a journey or disposing clears
input. Walking does not add campaign clock time.

Menu Save/Continue uses IndexedDB on this site's origin, preserving the complete
native checkpoint and camera look. Checkpoints also follow successful source
actions, completed routes and pauses after input. Movement between checkpoints
is accepted in RAM; per-step crash durability is not promised. A failed storage
transaction keeps the earlier checkpoint and the current journey. A fresh
untouched page does not overwrite an existing Continue checkpoint on blur.

The C5-only binding retains 12,288 complete receipts within the common 8,000,000
byte save bound. At 0.1s per accepted step that allows at most 20m28.8s continuous
movement before other commands and byte limits are counted. The boundary refuses
without pruning retry protection. Legacy C4 keeps its separate 4,096 policy;
legacy and superseded C5 prototype saves refuse this binding.

## Reproduce the offline build

From the repository root, obtain the selected core and renderer archives through
their exact-pin packing tools or provide already byte-verified copies. The build
uses offline public package installs and no CDN or donor runtime dependency.

```text
node tools/browser/select-renderer.mjs --engine-repo ENGINE_GIT_REPOSITORY
npm run build:phone -- --core-archive CORE_TGZ --renderer-archive RENDERER_TGZ
npm run test:phone-closure -- --reference-dir tmp/c5-current-evidence
npm run dev:phone -- --port 0 --ttl-seconds 900 --base-path /sewer-demons-revival/
```

Core archive SHA256 is
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`;
renderer archive SHA256 is
`f77525b924661a3a58b404c31cbe04a9468945c119855fdb5d23d6920f77f02c`.
Renderer selection is recorded in [the ledger](../../source/renderer-selection.json).
Both are from engine commit `5d19e6198b25e14ef98caf8dbad04ba739f96506`.

`dist/hellmouth-playtest/` is the production payload. Its external sibling
`dist/hellmouth-playtest.audit.json` records the full source commit, each payload
path/size/hash, total bytes and packet digest. Commit first and rebuild to obtain
a clean fixed-source report. Relative URLs work under the game Pages prefix.
No source map, audit report, SDK archive, source snapshots, fixture or test tool
is emitted into the production folder. Runtime notices are included.

`--renderer-fixture` creates a separately labelled preparation fixture with fixed
snapshots. It is not a deployment candidate. `prove-closure.mjs` runs the emitted
browser modules headlessly with a restricted resolver and compares their actual
map replay outputs to the installed proof. It does not certify browser layout,
WebGL, actual touch events, IndexedDB or physical-phone speed.
The resolver proof requires Node 22.15+ (review runs use Node 24).

The loopback preview is a disposable GET/HEAD server with an enforced deadline,
not a service. It records its owner, port, expiry and restart parameters in
`tmp/c5-preview-helper.json`. Stop it after review and verify the port is free.
Retaining it beyond its immediate test requires the user's helper enrollment
policy. Pages removes the need for a permanent local preview.

Full phone visual/input acceptance remains separate from these headless and
package gates. See [the checkpoint report](../../docs/reviews/2026-11-27-c5-phone-build.md).
The [isolated QA instructions](../../tools/browser/QA.md) describe source-replayed
fixture starts, the read-only inspector and the pending lighting/browser gates.
