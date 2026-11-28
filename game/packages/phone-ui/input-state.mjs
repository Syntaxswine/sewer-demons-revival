/** Input ownership only. The caller supplies accepted U2 views and owns simulation. */
import { projectLocation } from '../location-view/index.mjs';
const KEYS = ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId'];
const stamp = view => JSON.stringify(KEYS.map(key => view.context[key]));
const route = view => view?.pose.traversal && JSON.stringify([view.pose.traversal.routeId, view.pose.traversal.direction]);
const point = event => Number.isFinite(event?.clientX) && Number.isFinite(event?.clientY);
const pointer = event => Number.isSafeInteger(event?.pointerId) && point(event) && (event.button ?? 0) === 0;
const noop = () => {};

export function createPhoneInputState(options = {}) {
  const call = Object.fromEntries(['onMove', 'onLook', 'onInteract', 'onTraverse', 'onControl', 'onChange']
    .map(key => [key, typeof options[key] === 'function' ? options[key] : noop]));
  let view = null, signature = '', paused = false, invalid = false, disposed = false;
  let move = null, look = null, tap = null, traversal = null, vector = { x: 0, y: 0 };
  const blocked = () => disposed || paused || invalid || !view;
  const owns = id => [move, look, tap, traversal].some(value => value?.id === id);
  const changed = () => call.onChange();
  function emitVector(next) {
    if (next.x === vector.x && next.y === vector.y) return;
    vector = next;
    call.onMove(Object.freeze({ ...vector }));
  }
  function stopTraversal() {
    if (!traversal) return;
    traversal = null;
    call.onTraverse(Object.freeze({ held: false, view }));
  }
  function resetInputs() {
    if (disposed) return;
    const moving = !!move || vector.x !== 0 || vector.y !== 0, held = !!traversal;
    move = look = tap = traversal = null;
    vector = { x: 0, y: 0 };
    let failure;
    // Retire all owned latches even if a consumer callback throws.
    for (const fn of [moving ? () => call.onMove(Object.freeze({ x: 0, y: 0 })) : noop,
      held ? () => call.onTraverse(Object.freeze({ held: false, view })) : noop, changed]) {
      try { fn(); } catch (error) { failure ??= error; }
    }
    if (failure) throw failure;
  }
  function acceptView(candidate) {
    if (disposed) return { ok: false, reset: false };
    if (view && candidate === view && !invalid) return { ok: true, reset: false, view };
    const result = candidate?.viewVersion === 1 ? projectLocation(candidate) : { ok: false };
    if (!result.ok || candidate.canWalk !== result.view?.canWalk || candidate.canAdvanceTraversal !== result.view?.canAdvanceTraversal) {
      invalid = true;
      resetInputs();
      return { ok: false, reset: true, view };
    }
    const next = result.view, serialized = JSON.stringify(next);
    // A caller-approved checkpoint may rewind in the same run. It is a new input
    // boundary, not a reason to overrule the host's accepted load.
    const replacement = !!view && (stamp(view) !== stamp(next)
      || next.stateRevision < view.stateRevision
      || next.stateRevision === view.stateRevision && serialized !== signature);
    if (replacement) resetInputs();
    else if (traversal && route(view) !== route(next)) stopTraversal();
    view = Object.isFrozen(candidate) ? candidate : next;
    signature = serialized;
    invalid = false;
    if (tap?.kind === 'action' && !view.actions.some(action => action.actionId === tap.key && action.status === 'available')) tap = null;
    changed();
    return { ok: true, reset: replacement, view };
  }
  function setPaused(value) {
    if (disposed) return;
    const next = !!value;
    if (next === paused) return;
    paused = next;
    if (paused) resetInputs();
    else changed();
  }
  function updateMove(event) {
    const dx = event.clientX - move.x, dy = event.clientY - move.y;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) { move = null; emitVector({ x: 0, y: 0 }); changed(); return; }
    const length = Math.hypot(dx, dy);
    const scale = Math.max(move.radius, length);
    const guard = length >= move.radius ? 1 - Number.EPSILON : 1;
    emitVector(length <= 6 ? { x: 0, y: 0 } : { x: dx === 0 ? 0 : dx / scale * guard, y: dy === 0 ? 0 : -dy / scale * guard });
    changed();
  }
  function activate(kind, key) {
    if (disposed || !view) return false;
    if (kind === 'control') { call.onControl(key); return true; }
    if (kind !== 'action' || blocked()) return false;
    const action = view.actions.find(action => action.actionId === key);
    if (action?.status !== 'available') return false;
    call.onInteract(Object.freeze({ actionId: key, view }));
    return true;
  }
  function beginTraversal(id) {
    if (blocked() || traversal || !view.canAdvanceTraversal || owns(id)) return false;
    traversal = { id };
    call.onTraverse(Object.freeze({ held: true, view }));
    changed();
    return true;
  }
  function pointerDown(kind, event, detail = {}) {
    if (!pointer(event) || owns(event.pointerId) || disposed || !view) return false;
    const id = event.pointerId;
    if (kind === 'action' || kind === 'control') {
      if (tap || kind === 'action' && (blocked() || !view.actions.some(action => action.actionId === detail.key && action.status === 'available'))) return false;
      if (typeof detail.key !== 'string') return false;
      tap = { id, kind, key: detail.key, x: event.clientX, y: event.clientY };
      return true;
    }
    if (blocked()) return false;
    if (kind === 'traverse') return beginTraversal(id);
    if (!['touch', 'pen'].includes(event.pointerType)) return false;
    if (kind === 'move') {
      if (move) return false;
      const x = detail.x ?? event.clientX, y = detail.y ?? event.clientY, radius = detail.radius ?? 52;
      if (![x, y, radius].every(Number.isFinite) || radius <= 6) return false;
      move = { id, x, y, radius, type: event.pointerType };
      updateMove(event);
      return true;
    }
    if (kind === 'look') {
      if (look) return false;
      look = { id, x: event.clientX, y: event.clientY, type: event.pointerType };
      return true;
    }
    return false;
  }
  function pointerMove(event) {
    if (!point(event) || disposed) return false;
    if (move?.id === event.pointerId) {
      if (move.type !== 'touch' && event.buttons === 0) return pointerCancel(event.pointerId);
      updateMove(event); return true;
    }
    if (look?.id === event.pointerId) {
      if (look.type !== 'touch' && event.buttons === 0) return pointerCancel(event.pointerId);
      const dx = event.clientX - look.x, dy = event.clientY - look.y;
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) { look = null; return true; }
      look.x = event.clientX; look.y = event.clientY;
      if (dx || dy) call.onLook(Object.freeze({ dx, dy }));
      return true;
    }
    if (tap?.id === event.pointerId) {
      if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 12) tap = null;
      return true;
    }
    return traversal?.id === event.pointerId;
  }
  function pointerUp(event, { inside = true } = {}) {
    if (disposed) return false;
    const id = event.pointerId;
    if (move?.id === id) { move = null; emitVector({ x: 0, y: 0 }); changed(); return true; }
    if (look?.id === id) { look = null; return true; }
    if (traversal?.id === id) { stopTraversal(); changed(); return true; }
    if (tap?.id === id) {
      const pending = tap; tap = null;
      if (inside && point(event)) activate(pending.kind, pending.key);
      return true;
    }
    return false;
  }
  function pointerCancel(id) {
    if (tap?.id === id) { tap = null; return true; }
    return pointerUp({ pointerId: id }, { inside: false });
  }
  return Object.freeze({ acceptView, setPaused, resetInputs, pointerDown, pointerMove, pointerUp, pointerCancel, activate,
    beginTraversalKey: () => beginTraversal('keyboard'),
    endTraversalKey() { if (traversal?.id === 'keyboard') { stopTraversal(); changed(); } },
    snapshot: () => Object.freeze({ view, paused: blocked(), invalid, disposed, moving: !!move, looking: !!look,
      traversalHeld: !!traversal, vector: Object.freeze({ ...vector }) }),
    dispose() { if (disposed) return; try { resetInputs(); } finally { disposed = true; view = null; } },
  });
}
