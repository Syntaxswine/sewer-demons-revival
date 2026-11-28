# U3 phone playtest: initial headless checkpoint

Starting commit: `04f3bbbf496866688fe5ea44c4eeb5c192e7db42`.
The [fixed phone contract](../contracts/phone-playtest-v1.md) owns the shared
boundary. This checkpoint supplies the UI-owned controller, DOM event adapter,
scoped portrait styles and declarations. The real C5/runtime/browser gate is
still required; no phone frame, rendered skin, native gameplay or FPS result is
claimed from these headless checks.

## Published entry point

`mountPhoneUi` is exported from
[packages/phone-ui/browser.mjs](../../packages/phone-ui/browser.mjs), with the
exact root/viewport and callback interface in the contract. The returned frozen
object has `render(view, {feedback, paused, checkpoint})`, `resetInputs()` and
`dispose()`. [The module guide](../../packages/phone-ui/README.md) and
[declarations](../../packages/phone-ui/browser.d.mts) record usage.

The app positions the borrowed root over its canvas/viewport and supplies
`touch-action: none` on that viewport. UI owns no borrowed attributes/styles,
camera or keyboard adapter. It adds one owned overlay, scoped style, and
removable input/lifecycle listeners. The canvas and unrelated root children
survive disposal, including their pre-existing listeners.

## Input and display decisions

- Left-thumb touch/pen input sends camera-relative right/forward vectors of
  length at most one; zero releases. Right-side viewport drag sends CSS-pixel
  deltas through a separate pointer owner. Mouse drag stays with Coder.
- A held pad can remain held over an already-started stair route. Coder uses
  the current host motion to build either an advance or walk intent. The UI
  emits neither native intents nor route/direction choices. An explicit
  Continue-stairs button also supports pointer or Space/Enter hold/release.
- Action taps commit on pointer-up, including non-primary touch without a
  compatibility click. Normal movement renders keep the same button nodes and
  pending pointer. Activation uses the latest accepted U2 view and rechecks
  that the action is still host-listed/available; Coder revalidates on commit.
- All five run/world/map/binding/body identities cancel prior gestures when
  changed. Trusted checkpoint rewind and conflicting equal-revision replacement
  also retire old input. `render` consumes caller-accepted U2 views rather than
  inventing a second host/load authority. Invalid data keeps the previous
  display and releases movement/holds.
- Host text, descriptions, labels, reasons and string feedback use `textContent`.
  Unknown feedback objects are ignored. Internal identifiers bind events but
  never become fallback product labels. Checkpoint errors can still show that
  an earlier valid checkpoint is loadable.
- Story/Menu request pause and release input immediately. Story is scrollable
  plain prose; Close/Escape return focus. The pause menu supplies Resume, Save
  checkpoint, Load checkpoint and New journey. The caller tracks `onPause`
  and supplies the resulting state through `render`; chrome owns no storage.
- Cancel, lost capture, blur, pagehide, hidden document, pause, load/new-run,
  reset, context replacement and dispose clear their owned gesture state.
  Native captures are released as well. A finished route retires its hold.
  Consumer callback failure cannot prevent the other latch or owned DOM/listener
  cleanup from retiring.

Declared button targets are at least 52 CSS pixels, with safe-area offsets,
separate thumb/action regions and a scrollable action rail/story sheet. The
390x844 and 360x800 headless cases exercise coordinate routing only. Actual
layout, target sizes, focus/readability, simultaneous touch and native scene
agreement must be measured in the fixed browser runtime.

The functional chrome uses quiet ink/earth tones and a restrained warm rim.
It does not adopt the separate title-screen art, inventory burlap, a new skin
pipeline, renderer, camera or asset composition.

## Fixed pattern references

Read-only design references, with no donor world startup or runtime imports:

- Reviewed Nautilus source `5d19e6198b25e14ef98caf8dbad04ba739f96506`,
  `packages/player-ui/walking.js` and `context.js`: separate held state,
  pointer ownership, release/capture cleanup and retirement.
- Farmyard `7cd3d56e62a8087133a9fdf2f521cf92d310d6fd`,
  `sites/tactical-animal/movement-runtime.md`: preserve held movement across
  quick actions and commit secondary touch on pointer-up when compatibility
  clicks are omitted. This is a pattern reference, not an adopted consumer pin.

The implementation is new lane-owned code; it imports only the accepted pure
U2 projection and its own scoped CSS/controller modules. It reads no engine,
Farmyard or moving builder checkout at runtime.

## Checks and remaining gate

From this UI worktree with Node 24:

```powershell
node --test tests/phone-ui/*.test.mjs
npm run check
npm test
git diff --check
```

The focused suite currently passes **46** tests through the actual input state
and DOM event adapter. A small event/ownership harness is explicitly not a
layout engine. It checks simultaneous movement/look, stable secondary taps,
keyboard activation, host availability, input retirement, rollback/context
changes, safe text, focus/menus/checkpoints, borrowed canvas preservation and
cleanup even when a consumer release throws. No tests or root package scripts
outside the UI lane are edited.

The fixed C5 producer and browser closure are pending. Next, use its fixed Git
source/public archives to wire this UI, measure both portrait sizes, capture
readable frames and complete the contract's real jaw/Arrivals/Throat, primer,
both stair flights/directions, mid-route checkpoint/restore and wall-slide
playtest. A synthetic DOM or an attractive mockup does not complete that gate.
No browser/server/helper is retained by this checkpoint.

Initial delivery results: `node --test tests/phone-ui/*.test.mjs` **46/46**;
`npm test` **198/198** existing tests; `npm run check` passed syntax, JSON,
immutable source/inventory and accepted A2 checks. The browser entry point
imports headlessly, seven affected documentation links resolve, and
`git diff --check` passes. Root export/whitelist/discovery are intentionally
left to Coder/Architect. The U2 runtime/types and shared contract are unchanged.

## C5 capture review and U3.1 browser driver

Reviewed five fixed C5 captures from producer
`dc1a3174713ef57fa13e120d62a5bd75174982d4`, published artifact
`2888d098140ca12c8ff87580b90ba984e1f10bea` (site SHA256
`bda574bf18a39e4c7382bb1879a0f9230c0f332848de5bcaa8edf0ab9935e844`).
The captures supplied by Architect show no blocking text clipping or control
intersection: the movement pad and action rail remain separate, the story body
is readable at both portrait sizes, and its return button is visible. This is
visual inspection of fixed images, not a new measurement or interactive run.
The reported 52-pixel targets and 16-pixel prose were measured by Architect;
U3.1 measures its own mounted DOM when run. No chrome correction was required.
Look-only saved-status behavior remains Coder's C5.1 work.

| Reviewed capture | SHA256 |
| --- | --- |
| hellmouth-start-390.jpg | `06d32c352a956f88de7051aa271687d3d02d948967c8703378e8a278f71a515a` |
| story-390.jpg | `bd6c090e2c2e1721da06fc7b3394861cdb466352fd6fcea0a709064443a02c0a` |
| story-360.jpg | `f3c42c10d51fa59a2008b6acc675a497084cd5bea647bd0dffcc09bf44851b31` |
| settled-360.jpg | `a46d9f72669b55dbcc2775cda64df3bd3046cc473696658e9f623e6b4c9c9477` |
| look-360.jpg | `45027ef6bd57fa7adb4f4c89348113522ccaee3f322c363c2b466c403db637c8` |

U3.1 starts at fixed `2656bcf1e9049144b704d19db18d5733e219a6ea` on
`codex/ui-u31-browser`. The accepted U3 runtime and U2 files are unchanged.
[tests/phone-ui/browser-live.mjs](../../tests/phone-ui/browser-live.mjs) exports
an inert-on-import, browser-native driver for Coder's separate production-excluded
real C5 QA harness:

```js
import {runPhoneBrowserChecks} from './tests/phone-ui/browser-live.mjs';
// Call only from the visible, labelled QA button. Disable competing QA controls
// until it settles. The harness owns fixture selection, restore and app lifetime.
const result = await runPhoneBrowserChecks({
  root, viewport, read: () => app.read(), report: entry => showQaReport(entry),
  mode: 'walk',       // 'walk' | 'traversal' | 'action'
  vector: {x: 0, y: 1}, // camera-relative pad direction, length .25 through 1
  // actionId: an explicitly selected current available offer (action mode only)
  // signal: AbortSignal, timeoutMs: 1800, quietMs: 350
});
```

`report` receives `{name,status:'passed'|'failed',message?}` after each check,
then `{status:'complete',result}` after cleanup. The returned result contains
`kind:'u3-live-browser-checks-v1'`, mode, counts, checks, measurements, scope and
limitations. It does not expose or call a host, save/load function, simulation
step or mutable app controller. It reads only the supplied `app.read()` result
and mounted DOM. Reporting failures cannot retain its gestures. Concurrent runs
on one root are refused. No test starts on import or registers a page global.

Run each mode at **390x844 and 360x800** against restored real-map fixtures:

- `walk`: idle, unpaused, clear footing for several ordinary updates in the
  chosen camera-relative direction. Checks simultaneous movement/look, independent
  right cancellation, movement cancellation, lost-capture handler cleanup and
  Story pause/plain text/focus/resume. Movement must actually occur before a
  release can pass; an obstructed fixture fails with an explanatory message.
- `traversal`: a complete decoded mid-route fixture with enough route remaining
  for several short holds. Checks quiet inspection, increasing active-path distance
  with retained signed direction, pointer-cancel/lost-capture release, held-pad continuation and Story pause.
  It neither chooses a direction nor teleports/loads a route. A near-landing
  fixture can fail its progress precondition; restore a suitable mid-route save.
- `action`: an idle fixture with a host-offered available action and a movement
  vector that keeps it available over two ordinary updates (for example the
  original primer fixture prepared by Coder). Verifies stable button identity,
  a current moving offer, accepted revision change and no second activation from
  a compatibility click. Missing/blocked/out-of-range offers are never bypassed.

All modes check actual CSS target rectangles (at least 48px), root bounds,
separate thumb/action regions, borrowed canvas/chrome preservation and quiet
input after cleanup. Held IDs are retired on failure/cancellation as well as
success. Polls are bounded to 400–3000ms each; quiet samples to 250–1000ms; the
run has a 25-second guard. An AbortSignal cancels at the next bounded poll/sample.
The driver releases only its own IDs and closes only Story opened by its run.
Do not interact with the tested controls while a run is active.

These are **untrusted synthetic PointerEvents in a real browser**, driving real
C5 handlers and inspecting the actual host's accepted effects. They do not prove
physical two-finger input, browser hit testing, native pointer capture, OS
background/visibility behavior, a notched-device safe area or phone FPS. Existing
46 headless lifecycle cases retain their narrower scope. Fixed screenshots cover
real scene composition separately. Coder owns the real world/renderer and replay
fixture provenance, isolated in-memory checkpoints, common save decoder and
production build exclusion. Run the driver only in that QA harness; never add it
to the production site. No QA preview, alternate world or test page was
started for this checkpoint. An earlier stateless draft was preserved locally
and was not run or delivered.

This U3.1 checkpoint is the **test driver**, not a completed browser acceptance
result. Its actual real-map mode results remain pending the fixed Coder harness.

U3.1 delivery validation at the fixed starting tree: `node --check
 tests/phone-ui/browser-live.mjs` and inert import/invalid-boundary probes pass;
`npm run check` passes; `npm test` passes **260/260**, including the unchanged
46 phone lifecycle cases. All five local documentation links resolve and
`git diff --check` passes. `npm pack --dry-run --json --ignore-scripts` lists
57 payload files and excludes every `tests/phone-ui/` path. This verifies package
exclusion; the separate QA build and production-site audit remain Coder's scope.
No optional installed binding, accepted art, runtime, root build or public-site
configuration changed. No helper was launched or retained. Browser-mode result
counts must be recorded from the supplied real C5 harness before acceptance.


## U3.1 active-path distance correction

Correction baseline: `c181c1b2446309c661e45b1bf8f67f5bec625e93`.
Coder reported the initial real 390x844 QA run: walking **6/6**, first-down
mid-route **5/5**, return-up mid-route **2 passed / 1 failed**, with cleanup
passing. The reverse failure was the driver's signed-distance expectation.
These are the historical results of the original driver, not a corrected rerun.

The byte-verified public core archive remains
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`,
source pin `5d19e6198b25e14ef98caf8dbad04ba739f96506`, recorded in
[the SDK selection](../../source/nautilus-selection.json). Direct inspection of
that exact archive confirms `packages/interactions/actions.js`:

- Line 55 reverses the selected stair path for direction `-1`.
- Line 78 initializes either selected path at `distanceM: 0`.
- Line 150 advances to `min(pathLength, distanceM + speed * seconds)`.

The inspected SDK file's SHA256 is
`e56d2adebdc680a1ab1eb152fc1ec8a6b46b2ec9079f4d64308871d509d507eb`.
The unchanged [Hellmouth runtime](../../packages/hellmouth/runtime.mjs) exposes
that selected-path distance directly in its snapshot. Therefore `distanceM`
increases for both `direction: 1` and `direction: -1`. The sign records the
chosen authored endpoint direction; it does not multiply the progress delta.

The browser driver's test-only `hasActivePathProgress(before, after)` now
requires the same nonempty `routeId`, the same legal direction (`1` or `-1`),
finite nonnegative starting distance and strictly increasing finite distance.
The initial hold, lost-capture hold and held-pad continuation all use this check.
Stalls time out within the existing bound; decreasing distance, changed route or
changed direction fail. No command changes route direction. Cancellation,
quiet-inspection, Story pause, cleanup and timing limits retain their prior scope.

[The focused regression](../../tests/phone-ui/browser-live.test.mjs) uses the
already accepted [fixed C4 producer bridge](../../tests/location-view/fixtures/c4-final-bridge.json),
producer `f6a8ba3e45bea501c08f5a91b9caa68c4770b93d` with the same pinned core.
Its 36 adjacent advance/snapshot pairs cover both routes and both directions
(nine pairs each), including reverse distance `1.2` increasing to
`1.7999999999999998`. They are recorded actual-map installed producer evidence,
not invented route fixtures. Negative regressions reject stalled/decreasing
progress, switched identity, missing traversal and malformed numeric/sign data.
These checks exercise the same predicate used by the browser driver; they do
not replay the native SDK or replace the pending actual-harness rerun.

Reproduce from this branch:

```powershell
node --check tests/phone-ui/browser-live.mjs
node --check tests/phone-ui/browser-live.test.mjs
node --test tests/phone-ui/*.test.mjs
npm run check
npm test
git diff --check
```

The corrected real-browser rerun remains with Coder's fixed QA harness. No new
preview/server or browser session was started for this correction. Synthetic DOM
handler coverage remains distinct from physical touch, native capture and device
behavior. No runtime, shared contract, package root or production-site change.


Correction validation: six focused regressions pass; both changed modules pass
`node --check` and inert import/invalid-boundary checks; `npm run check` passes;
`npm test` passes **266/266** (the 260-case baseline plus six new cases).
Documentation links and `git diff --check` pass. These results establish the
headless correction only; no corrected live-browser result is claimed.
