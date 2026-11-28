# Hellmouth phone playtest boundary v1

Architect assignment, 2026-11-27. This is the next implementation boundary,
not a claim that the browser playtest is complete. The runtime starting commit
is `4203a9e8bc465c92ca585d8cd8295c559701432a`. Later illustration and memo changes
leave that runtime/native asset selection unchanged. Builders can retain their
fresh branches at that baseline and cherry-pick this contract separately.

The outcome is a reviewable portrait-phone playtest: walk the accepted
Hellmouth, Arrivals and rear Throat, slide along ordinary walls, use the original
primer interaction, traverse both stair flights and inspect source-linked story.
The nine-level generated campaign stays retained; other physical levels and
unsupported story actions remain unavailable. The [C4 boundary](hellmouth-walk-v1.md)
and [U2 projection](../../packages/location-view/README.md) remain the authority
for source effects, native intents, context, revisions and selected prose.

## Ownership

- Coder C5 owns `apps/hellmouth-playtest/`, `tools/browser/`, browser/runtime
  glue, renderer/camera, keyboard adapter, checkpoint storage, root dependency
  and dev/package scripts, and the narrow host/portable-utility changes needed
  below. Coder owns the installed public browser closure proof and integration.
- UI U3 owns `packages/phone-ui/`, `tests/phone-ui/` and
  `docs/ui/phone-playtest.md`. It supplies usable touch chrome, not another
  host, clock, world or save authority. Root manifest edits stay with Coder.
- Artist A4 supplies `docs/art/a4-phone-composition.md`: the exact accepted
  asset composition, source-linked visual priorities and review of fixed
  runtime frames when supplied. No new geometry, collision or rig is required
  for this tranche. The existing source-ordered illustration queue continues.
- Architect owns this shared boundary, acceptance and final integration.
  All builders use separate `codex/` branches/worktrees and fixed handoffs.

## Walking and authority

Publish an opt-in `createHellmouthSlidingHost` beside unchanged
`createHellmouthHost`, retaining the existing snapshot v1 and native intent
shape. Use explicit profile `hellmouth-authored-disc-slide-route-v1` and bind
`disc-slide-v1` plus provider identity into the definition/save digest. The
standing dimensions remain height 1.75 m, radius 0.25 m and speed 2.4 m/s.
The conservative 0.50 m square remains the full floor-support footprint;
walking collision is deliberately round under the new movement profile.

Use the reviewed public SDK `moveWithContacts` provider and public world/support
queries so the actual accepted bent movement segments are available. Evaluate
source crossings and map-capability guards on those segments, not an endpoint
chord. Multiple segments still prepare one physical/story/receipt candidate
and one acceptance. A failed source effect or semantic capability refusal
rejects the whole candidate. An unavailable destination must never turn into
an ordinary wall-slide fallback. Keep the y=8.80 safe-centre stop, exact-contact
policy, original y=8.50 source point and tiny-vector semantics.

Ordinary glancing contacts should slide; head-on walls, closed corners, thin
walls, unsupported footprint and overhead obstruction still protect the body.
Retain the complete public stair binding validator, authored route/landing
checks and both directions. Saved idle poses must validate with the same round
collision profile that admitted movement, plus unchanged square support.
Round walking must not admit a pose that the new host cannot save/reload.
Keep C4's legacy-box behavior and old save acceptance unchanged. Old C4 and
phone-profile saves must not silently substitute for one another.

A trusted in-memory candidate path is permitted and needed for responsiveness.
Validate all untrusted constructor/load input and immutable bindings fully;
cache private immutable geometry after that boundary. Each dispatch must still
validate its actual dynamic movement, source gates/effects, context, receipts
and supported state delta. Detach all returned data. Do not re-open or re-hash
fixed geometry on every tiny step, or replace delta validation with trust in
caller data. Save/load budgets, declined/throwing hooks, atomic rollback and
quiet retries remain enforced. Compare complete saves/replays with the cold
validated path. Record desktop timing separately from actual browser usability;
make no phone-FPS claim from Node measurements.

## Browser and rendering

Reuse public installed Nautilus packages at source pin
`5d19e6198b25e14ef98caf8dbad04ba739f96506`. Core archive identity remains the
accepted `4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
Select any renderer profile by its generated manifest, public exports and exact
source/archive hashes; record that selection before acceptance. Use one shared
Three namespace. No CDN, donor/editor internals, sibling runtime URLs, moving
pins or imported default player world may replace the retained host.

Coder may extract a narrow synchronous browser-safe SHA256/UTF8 utility,
UUID/entropy adapter and build-time precompiled native definition. Prove
byte-identical old digests and source/receipt identities, including Unicode.
Preserve original sidecar bytes/hashes and validate the compiled definition
against them. Audit the actual browser dependency graph for Node-only imports;
only runtime edges used by the browser need to be browser safe.

Render the accepted composed A1/A2 assets. Suppress `gullet-shadow-shell` and
retain one active `a2-gullet-clearance-shell`. Apply the documented art/query
translation +{x:8,y:8,h:4}, yaw zero and native-to-Three axis mapping exactly
once. Visual floor/stair placement must agree with confirmed query-world poses.
No rescaling, mirrored scene, replacement stair or invented blocking wall.

The selected camera is first person, avoiding a provisional character rig in
this enclosed map. Start at 1.60 m above confirmed feet with 70-degree vertical
FOV; inspect/tune those presentation defaults using actual phone frames. Keep
near clipping small enough to read close walls without seeing through them.
Camera look changes neither the host body nor its pose/heading semantics.
Walk input is camera-relative on the horizontal plane. Render/RAF may interpolate
accepted motion; it may not spend resources, enter passages or advance stairs.

C5 may add optional `HostResult.motion` carrying detached/frozen actual solver
segments, full context and the new outer revision after acceptance. The path must
be contiguous from the previous confirmed pose to the new one. Refusals and
idempotent retries emit no motion. The renderer checks matching context/revision,
follows the accepted piecewise path and clears it on load, new run, pause or
disposal. It must not blend an endpoint chord through a corner. Stairs remain
confirmed-only until their actual route subsegments are available. Snapshot v1,
native intents, U2 and legacy C4 results remain unchanged.

## Shared phone UI API

UI publishes `mountPhoneUi` from `packages/phone-ui/browser.mjs`:

```js
const chrome = mountPhoneUi({
  root, viewport, // borrowed app root and Coder-owned canvas/viewport
  onMove,        // ({x,y}): camera-relative right/forward, length <= 1; zero releases
  onLook,        // ({dx,dy}): CSS-pixel deltas, one right-side look pointer
  onInteract,    // ({actionId,view}): activation with its accepted U2 view
  onTraverse,    // ({held,view}): explicit continue-stairs hold/release
  onPause,       // (paused): UI menu/story reading state
  onSave, onLoad, onNewRun,
});
chrome.render(view, {feedback, paused, checkpoint});
// checkpoint: {available:boolean, status:'saved'|'unsaved'|'error'}
chrome.resetInputs();
chrome.dispose();
```

`view` is the accepted frozen U2 projection. UI displays host labels, descriptions
and safe reasons as text. It never generates source gates, costs, native intents,
clock time, storage receipts or internal-ID product labels. Coder builds intents
through U2 against the current host snapshot, checks discrete activation context
and revision, and commits via the host. Cancel old gestures when run/world/map
context changes; normal movement ticks must not starve ordinary action taps.

Target portrait 390x844 and 360x800 CSS pixels, respecting device safe areas.
Use left-thumb movement, a right-side drag-to-look region and contextual actions
within thumb reach. Keep an expandable readable story sheet and Save/Continue
feedback. Use the existing reviewed Nautilus/player UI and fixed Farmyard
controls as references or narrow providers; preserve their useful focus,
pointer-cancel and visibility behavior. Do not start their default world.
The latest title-screen direction remains separate from this functional UI.

Buttons should provide at least 48 CSS-pixel hit targets. Support two simultaneous
pointers, prevent look/action/joystick gesture conflicts, and clear input on
cancel, blur, hidden document, pause, load/new run and disposal. Reading the
story sheet pauses movement. Own only the nodes/listeners created by this UI;
never remove/dispose the borrowed canvas. Coder owns a single desktop keyboard
adapter (WASD and drag-look), with matching release/blur cleanup.

The host simulation uses bounded explicit steps, independent of display frames.
A held movement input may advance an already-started stair route; the current
route direction stays host-owned. An explicit Continue-stairs hold also works.
Releasing input pauses progress, including mid-route. Inspection or displaying
its button never advances a route. Suppress ordinary walking during traversal.

## Checkpoints and first tests

For the first phone prototype, the accepted RAM host is the session authority.
Provide complete local checkpoints on deliberate Save, successful story actions,
route completion and pause where practical, rather than serializing the entire
campaign to storage for every rendered frame. Clearly report whether a checkpoint
was saved; failed storage preserves the earlier valid checkpoint and current
accepted session. Load uses the common bounded decoder and invalid input preserves
the current session. Do not claim crash-durable movement on every step.

The bounded C5 phone profile may retain 12,288 complete command receipts with
the unchanged 8,000,000-byte save guard; legacy C4 retains 4,096. Bind this capacity
into C5 identity and explicitly refuse the earlier prototype binding. The phone
clock starts at 0.1-second movement steps, giving a nominal 20m28.8s of continuous
accepted movement before other actions and finite budgets are counted. Prove an
actual long session, boundary refusal, reload, old retries and oversized-ID save
refusal; a conservative byte estimate alone is insufficient.

First gates are headless: actual SDK slide/corner/support/ceiling cases; a bent
path crossing missed by its endpoint chord; atomic source failure; unavailable
boundary/tiny-vector behavior; idle round-contact and mid-stair reload; stale
inputs, quiet retries and failed persistence; portable hashes/compiled identity;
and actual touch input lifecycle/pause/reset logic. Preserve all existing C4/U2
checks. The installed core proof is required for host/package changes.

Then prove a real browser build, clean installed public dependency closure,
actual asset composition, both phone viewports, simultaneous movement/look,
wall glancing, jaw/Arrivals/Throat transitions, inward primer learning once,
both flights in both directions, a mid-route checkpoint and restored continuation.
Capture readable fixed screenshots and a concise human playtest recipe. A plan,
UI mockup or synthetic geometry alone does not finish C5/U3.

Use a loopback preview with reproducible start/stop commands. Any preview retained
for user review must have source/config/restart records, verified PID/creation
time, registration with the user's helper lifecycle utility and a real automatic
shutdown deadline of at most 24 hours unless the user asks otherwise. Stop
unneeded helpers and verify port release.

## Authorized Pages preview

The user's later request explicitly adds a GitHub Pages preview and repeatable
browser testing tools. GitHub returned HTTP 422 when Pages was requested on the
private game repository: the current plan does not support it there. Architect
created the separate public `Syntaxswine/sewer-demons-preview` repository for the
audited prebuilt browser artifact. The user's subsequent instruction explicitly
requests that the whole game repository be public; that instruction supersedes
the separate-repository workaround. Use `Syntaxswine/sewer-demons-revival` with
the dedicated artifact-only `codex/pages-preview` branch.

Architect owns Pages settings, the preview publication branch and `tools/pages/`.
Coder retains the browser producer, project-subpath checks, dependency audit and
test tools under `tools/browser/`. Publish only the fixed reviewed reachable
runtime/data, five selected native art resources and required notices. Keep
external hash reports, source snapshots, SDK archives, private photos, personal
work, machine paths and credentials outside the deployed tree. Do not put a
personal GitHub token into Actions. Prebuilt branch publication needs no private
engine build credential on GitHub runners.

The intended URL is `https://syntaxswine.github.io/sewer-demons-revival/`.
Verify the exact Pages commit/build and real project-prefix asset loads before
reporting the playtest as live. This authorization does not waive the headless,
installed-public-package, phone-input or actual-map acceptance gates above.
