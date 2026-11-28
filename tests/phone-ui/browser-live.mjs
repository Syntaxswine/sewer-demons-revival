/**
 * Test-only driver for Coder's isolated real C5 QA page. No host/save access.
 * A visible QA button calls this function; no page globals or auto-run hook.
 * Synthetic isTrusted=false events exercise DOM handlers, not native touch/capture.
 */
const activeRoots = new WeakSet();

/** SDK distance is measured along the already-selected path for either sign. */
export function hasActivePathProgress(before, after) {
  return typeof before?.routeId === 'string' && before.routeId.length > 0
    && before.routeId === after?.routeId
    && [1, -1].includes(before.direction) && before.direction === after.direction
    && Number.isFinite(before.distanceM) && before.distanceM >= 0
    && Number.isFinite(after.distanceM) && after.distanceM > before.distanceM;
}

export async function runPhoneBrowserChecks({
  root, viewport, read, report = () => {}, mode = 'walk',
  vector = { x: 0, y: 1 }, actionId, signal,
  timeoutMs = 1800, quietMs = 350,
} = {}) {
  const doc = root?.ownerDocument, win = doc?.defaultView;
  if (!doc?.querySelector || !root.contains?.(viewport) || viewport.ownerDocument !== doc
    || !win?.PointerEvent || typeof read !== 'function' || typeof report !== 'function') {
    throw new TypeError('Phone browser checks need the mounted root/viewport, read and report.');
  }
  if (!['walk', 'traversal', 'action'].includes(mode)
    || !Number.isFinite(vector?.x) || !Number.isFinite(vector?.y)
    || Math.hypot(vector.x, vector.y) < .25 || Math.hypot(vector.x, vector.y) > 1
    || !Number.isFinite(timeoutMs) || timeoutMs < 400 || timeoutMs > 3000
    || !Number.isFinite(quietMs) || quietMs < 250 || quietMs > 1000
    || actionId !== undefined && (typeof actionId !== 'string' || !actionId)) {
    throw new TypeError('Invalid phone browser check mode, vector, action or bounded timing.');
  }
  if (activeRoots.has(root)) throw new Error('Phone browser checks already own this root.');
  activeRoots.add(root);
  const checks = [], measurements = {}, owned = new Map(), started = win.performance.now();
  const originalParent = viewport.parentNode, originalStyle = viewport.getAttribute('style');
  const originalShell = root.querySelector('[data-phone-ui="v1"]');
  let storyOpened = false, nextPointer = 7000, lookSerial = 0;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const state = () => {
    const value = read();
    assert(value?.view?.viewVersion === 1 && value.view.pose && value.look
      && Number.isFinite(value.look.yaw) && Number.isFinite(value.look.pitch), 'The app read capability has no accepted location/look.');
    return value;
  };
  const pose = value => JSON.stringify([value.view.stateRevision, value.view.pose]);
  const look = value => JSON.stringify(value.look);
  const control = key => root.querySelector(`[data-phone-control="${key}"]`);
  const buttonFor = id => [...root.querySelectorAll('[data-action-id]')].find(node => node.getAttribute('data-action-id') === id);
  const movePad = () => root.querySelector('[data-phone-role="move"]');
  const visible = node => !!node?.getClientRects().length && !node.disabled;
  const center = node => { assert(visible(node), 'The required control is hidden or disabled.'); const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const emit = (node, type, id, point, primary = false) => node.dispatchEvent(new win.PointerEvent(type, {
    pointerId: id, pointerType: 'touch', isPrimary: primary, button: 0,
    buttons: ['pointerup', 'pointercancel', 'lostpointercapture'].includes(type) ? 0 : 1,
    clientX: point.x, clientY: point.y, bubbles: true, cancelable: true,
  }));
  const down = (node, point, primary = false) => {
    const id = nextPointer++; owned.set(id, { node, point }); emit(node, 'pointerdown', id, point, primary); return id;
  };
  const move = (id, point) => { const held = owned.get(id); assert(held, 'The test does not own that pointer.'); held.point = point; emit(doc, 'pointermove', id, point); };
  const release = (id, type = 'pointerup') => {
    const held = owned.get(id); if (!held) return;
    // Delete before dispatch: synchronous game callbacks can change the chrome.
    owned.delete(id); emit(type === 'lostpointercapture' ? held.node : doc, type, id, held.point);
  };
  const clearPointers = () => { for (const id of [...owned.keys()]) release(id, 'pointercancel'); };
  const tap = node => { const id = down(node, center(node)); release(id); };
  const sleep = milliseconds => new Promise(resolve => win.setTimeout(resolve, milliseconds));
  const guard = () => {
    assert(!signal?.aborted, 'The QA run was cancelled.');
    assert(!doc.hidden && doc.visibilityState !== 'hidden', 'The QA page became hidden; rerun while visible to its browser.');
    assert(win.performance.now() - started < 25000, 'The bounded QA run exceeded 25 seconds.');
  };
  const waitFor = async (predicate, message) => {
    const until = win.performance.now() + timeoutMs;
    do { guard(); const value = state(); if (predicate(value)) return value; await sleep(25); } while (win.performance.now() < until);
    throw new Error(message);
  };
  const waitForTraversalProgress = async (before, message) => {
    const route = before.view.pose.traversal;
    assert(route && [1, -1].includes(route.direction), 'Select a pending-route QA fixture.');
    const after = await waitFor(value => {
      const travel = value.view.pose.traversal;
      return travel?.routeId !== route.routeId || travel?.direction !== route.direction
        || travel?.distanceM !== route.distanceM;
    }, message);
    assert(hasActivePathProgress(route, after.view.pose.traversal),
      'Stair distance must increase along the same active path and direction.');
    return after;
  };
  const quiet = async (message, { paused = false } = {}) => {
    const before = state(), p = pose(before), l = look(before);
    await sleep(quietMs); guard(); const after = state();
    assert(pose(after) === p && look(after) === l, message);
    if (paused) assert(after.paused, 'Story stopped owning pause.');
    return after;
  };
  const beginMove = () => {
    const stick = root.querySelector('.sdr-stick'), p = center(stick);
    return down(movePad(), { x: p.x + vector.x * 48, y: p.y - vector.y * 48 }, true);
  };
  const beginLook = () => {
    const r = viewport.getBoundingClientRect(), point = { x: r.left + r.width * .78, y: r.top + r.height * .35 };
    return down(viewport, point);
  };
  const nudgeLook = id => {
    const p = owned.get(id).point; lookSerial++;
    // Alternate pitch to remain useful even when a fixture starts near a clamp.
    move(id, { x: p.x + 12, y: p.y + (lookSerial % 2 ? -8 : 8) });
  };
  const check = async (name, fn) => {
    try { guard(); await fn(); const result = { name, status: 'passed' }; checks.push(result); try { report(result); } catch { /* Reporting cannot retain input. */ } return true; }
    catch (error) { const result = { name, status: 'failed', message: String(error?.message ?? error) }; checks.push(result); try { report(result); } catch {} return false; }
    finally { clearPointers(); }
  };
  const movedFrom = before => value => value.view.stateRevision > before.view.stateRevision
    && JSON.stringify(value.view.pose.position) !== JSON.stringify(before.view.pose.position);
  const storyCheck = async () => {
    const a = mode === 'traversal' ? down(control('traverse'), center(control('traverse'))) : beginMove();
    const b = beginLook(); nudgeLook(b);
    tap(control('story')); storyOpened = true;
    await waitFor(value => value.paused, 'Story did not pause the real session.');
    const panel = root.querySelector('[aria-label="Current story"]'), prose = root.querySelector('.sdr-story-text');
    assert(visible(panel) && prose.textContent === state().view.story.description, 'Story text differs from the host plain description.');
    assert(win.getComputedStyle(prose).fontSize === '16px', 'Story body is not 16 CSS pixels.');
    const close = panel.querySelector('[data-phone-control="resume"]');
    assert(doc.activeElement === close && close.getBoundingClientRect().height >= 48, 'Story close focus or touch target is missing.');
    const bounds = panel.getBoundingClientRect(), frame = root.getBoundingClientRect();
    assert(bounds.left >= frame.left && bounds.right <= frame.right && bounds.bottom <= frame.bottom, 'Story panel is outside the root.');
    measurements.story = { fontSize: win.getComputedStyle(prose).fontSize, closeHeight: close.getBoundingClientRect().height };
    // Late document events for the retired pointers must stay quiet.
    move(a, { x: owned.get(a).point.x + 10, y: owned.get(a).point.y }); nudgeLook(b);
    await quiet('Story retained movement/look or advanced stairs.', { paused: true });
    clearPointers(); tap(close); storyOpened = false;
    await waitFor(value => !value.paused, 'Closing Story did not resume the QA session.');
    await quiet('Closing Story resurrected held input.');
  };

  async function execute() {
    if (!await check('mounted real app and CSS target/layout preconditions', async () => {
      assert(originalShell && viewport.isConnected, 'The supplied app is not mounted.');
      assert(!state().paused, 'Resume the QA fixture before running checks.');
      const shellBox = originalShell.getBoundingClientRect(), frame = root.getBoundingClientRect();
      assert(Math.abs(shellBox.width - frame.width) < 1 && Math.abs(shellBox.height - frame.height) < 1, 'Chrome does not fill the app root.');
      const buttons = [...originalShell.querySelectorAll('button')].filter(node => node.getClientRects().length);
      measurements.viewport = { width: frame.width, height: frame.height };
      measurements.targets = buttons.map(node => { const r = node.getBoundingClientRect();
        assert(r.height >= 48 && r.width >= 48, 'A visible button is below 48 CSS pixels.');
        assert(r.left >= frame.left && r.right <= frame.right && r.top >= frame.top && r.bottom <= frame.bottom, 'A visible button is outside the root.');
        return { label: node.textContent, width: r.width, height: r.height };
      });
      const left = movePad().getBoundingClientRect(), right = root.querySelector('.sdr-actions').getBoundingClientRect();
      assert(!(left.left < right.right && right.left < left.right && left.top < right.bottom && right.top < left.bottom), 'Movement and action regions overlap.');
      assert(win.getComputedStyle(viewport).touchAction === 'none', 'The app viewport does not disable native touch actions.');
      if (mode === 'traversal') assert(state().view.canAdvanceTraversal, 'Select a pending-route QA fixture.');
      else assert(state().view.canWalk, 'Select an idle walking/action QA fixture.');
    })) return;

    if (mode === 'walk') {
      if (!await check('simultaneous move/look; cancelling look leaves movement live; pointer-up stops', async () => {
        const before = state(), a = beginMove(), b = beginLook(); nudgeLook(b);
        assert(look(state()) !== look(before), 'Right pointer did not change the real camera look.');
        await waitFor(movedFrom(before), 'No actual movement: choose a fixture/vector with clear footing.');
        release(b, 'pointercancel'); const middle = state();
        await waitFor(movedFrom(middle), 'Cancelling right look also stopped the left pointer, or the fixture reached an obstacle.');
        release(a); await quiet('Pointer-up left real movement running.');
      })) return;
      if (!await check('cancelling movement leaves right look independent and body quiet', async () => {
        const a = beginMove(), b = beginLook(), before = state();
        await waitFor(movedFrom(before), 'Movement cancellation precondition did not move.');
        release(a, 'pointercancel'); const l = look(state()); nudgeLook(b);
        assert(look(state()) !== l, 'Cancelling left movement also stopped right look.');
        release(b); await quiet('Pointer cancellation left input running.');
      })) return;
      if (!await check('lost-capture handler retires real movement', async () => {
        const before = state(), a = beginMove(); await waitFor(movedFrom(before), 'Lost-capture precondition did not move.');
        release(a, 'lostpointercapture'); await quiet('Synthetic lost-capture did not clear movement.');
      })) return;
      await check('Story pause, plain prose, focus and no revived two-pointer input', storyCheck);
    } else if (mode === 'traversal') {
      if (!await check('pending route inspection is quiet; active-path hold progress cancels cleanly', async () => {
        await quiet('Viewing a pending route advanced it.');
        const before = state(), route = before.view.pose.traversal;
        assert([1, -1].includes(route.direction), 'The host route direction is not signed.');
        const a = down(control('traverse'), center(control('traverse')));
        const after = await waitForTraversalProgress(before, 'Hold did not advance the real pending route; use a mid-route fixture.');
        const travel = after.view.pose.traversal;
        measurements.traversal = { direction: route.direction, beforeM: route.distanceM, afterM: travel.distanceM };
        release(a, 'pointercancel'); await quiet('Cancelling the stair hold left progress running.');
      })) return;
      if (!await check('lost-capture retires stair hold; held move uses the pending route', async () => {
        const before = state(), a = down(control('traverse'), center(control('traverse')));
        await waitForTraversalProgress(before, 'Lost-capture stair precondition did not advance.');
        release(a, 'lostpointercapture'); await quiet('Lost stair capture left progress running.');
        const middle = state(), b = beginMove();
        await waitForTraversalProgress(middle, 'Held movement did not continue the existing host route.');
        release(b); await quiet('Releasing movement kept stairs running.');
      })) return;
      await check('Story pauses pending-route hold and resumes without advancing', storyCheck);
    } else {
      await check('available action uses latest moving offer, stable node and one activation', async () => {
        const first = state(), available = first.view.actions.filter(action => action.status === 'available');
        const offer = actionId === undefined ? available[0] : available.find(action => action.actionId === actionId);
        assert(offer, 'Load a QA fixture with the requested available action; blocked offers are never bypassed.');
        const a = beginMove(); await waitFor(movedFrom(first), 'Action fixture/vector did not permit an ordinary movement update.');
        const button = buttonFor(offer.actionId), b = down(button, center(button)), before = state();
        await waitFor(movedFrom(before), 'No ordinary movement update arrived during the action tap.');
        const latest = state();
        assert(buttonFor(offer.actionId) === button, 'An ordinary update replaced the pending action node.');
        assert(latest.view.actions.some(action => action.actionId === offer.actionId && action.status === 'available'), 'The fixture moved out of action range; reload with a suitable vector.');
        release(b); const activated = state();
        assert(activated.view.stateRevision > latest.view.stateRevision, 'The real host did not accept the action through the latest UI offer.');
        button.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
        assert(state().view.stateRevision === activated.view.stateRevision, 'A compatibility click duplicated the action.');
        release(a); await quiet('Action activation retained movement or stair input.');
        measurements.action = { label: offer.label, movingRevision: latest.view.stateRevision, activatedRevision: activated.view.stateRevision };
      });
    }
  }
  try {
    await execute();
  } finally {
    try {
      clearPointers();
      if (storyOpened) {
        const close = root.querySelector('[aria-label="Current story"] [data-phone-control="resume"]');
        if (visible(close)) tap(close);
      }
      await check('cleanup preserves borrowed canvas/chrome and leaves input quiet', async () => {
        assert(viewport.isConnected && viewport.parentNode === originalParent
          && viewport.getAttribute('style') === originalStyle && root.querySelector('[data-phone-ui="v1"]') === originalShell,
        'The borrowed canvas or mounted chrome was replaced during QA.');
        await quiet('Input was still active after the bounded sequence retired its pointers.');
      });
    } finally { activeRoots.delete(root); }
  }
  return finish();
  function finish() {
    const result = Object.freeze({ kind: 'u3-live-browser-checks-v1', mode,
      scope: 'Actual mounted C5 DOM/read effects; untrusted synthetic events, no physical-touch/native-capture proof',
      passed: checks.filter(check => check.status === 'passed').length,
      failed: checks.filter(check => check.status === 'failed').length,
      checks: Object.freeze([...checks]), measurements,
      limitations: Object.freeze(['No trusted physical two-finger input, native pointer capture or hit-testing proof.',
        'No real visibility/background, device notch or physical-phone performance proof.',
        'The harness owns real-map fixtures, isolated checkpoints, reload and app disposal.']),
    });
    try { report({ status: 'complete', result }); } catch {}
    return result;
  }
}
