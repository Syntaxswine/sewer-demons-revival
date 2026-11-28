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
