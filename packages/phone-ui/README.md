# Portrait phone chrome

`mountPhoneUi` in [browser.mjs](browser.mjs) implements the
[fixed phone boundary](../../docs/contracts/phone-playtest-v1.md). It takes a
borrowed DOM root/viewport, callbacks, and accepted U2 views. It owns no camera,
keyboard adapter, host, native intent, simulation clock, RNG or checkpoint store.

```js
import { mountPhoneUi } from './packages/phone-ui/browser.mjs';
const chrome = mountPhoneUi({
  root, viewport, onMove, onLook, onInteract, onTraverse,
  onPause, onSave, onLoad, onNewRun,
});
chrome.render(acceptedView, {
  feedback: 'Checkpoint saved', paused: false,
  checkpoint: { available: true, status: 'saved' },
});
// On app lifecycle transitions:
chrome.resetInputs();
// On app teardown:
chrome.dispose();
```

The app positions `root` over its viewport and owns `viewport`'s
`touch-action: none` style. Chrome never changes or disposes the borrowed canvas.
It adds only its own nodes, scoped style and removable listeners. Pointer look
is touch/pen only, starts on the right half of the viewport, and reports raw CSS
pixel deltas. Mouse drag/WASD stay with the app's single desktop adapter.
The left pad reports camera-relative right/forward unit-bounded vectors; zero
releases. A held pad may continue an already-started route, as the app decides
from host motion. Chrome never turns that request into an ordinary walking
intent during traversal or chooses the route's direction.

Actions activate on pointer-up, including secondary touch without a compatibility
click. The callback uses the latest accepted view if its action is still available.
Native keyboard/assistive click activation also uses that view. Keyed buttons
stay mounted through movement revisions. The explicit stair button supports
pointer hold or Space/Enter hold; release pauses. Viewing it never advances it.

Reading Story or Menu requests pause immediately and clears gestures. The caller
tracks `onPause` and supplies its resulting `paused` flag on render. Save, Load
and New journey clear inputs before calling the app; Load is available only when
a checkpoint exists. Feedback is safe plain text: non-string values are ignored.
Host descriptions, labels and reasons are inserted with `textContent` only.

Run/world/map/binding/body changes, trusted checkpoint rewinds and conflicting
equal-revision replacements cancel old gestures/capture. A trusted accepted load
may rewind: chrome does not overrule the host's accepted U2 view with a second
snapshot authority. Invalid views retain the last accepted display and release
inputs. Cancel, capture loss, blur, pagehide, hidden document, pause, reset and
disposal retire their owned gestures. A route ending retires its hold capture.

See [the U3 handoff](../../docs/ui/phone-playtest.md) for focused checks and the
separate real-runtime/phone-frame gate. Root package exports/test discovery stay
with Coder/Architect. Import the file directly until that integration.
