/** Portrait touch chrome. The borrowed root/viewport and all game state stay with the app. */
import { createPhoneInputState } from './input-state.mjs';
import { phoneUiCss } from './styles.mjs';

export function mountPhoneUi(options = {}) {
  const { root, viewport } = options, doc = root?.ownerDocument, win = doc?.defaultView;
  if (!doc?.createElement || !root?.append || !viewport?.addEventListener || !viewport?.getBoundingClientRect || !win?.addEventListener) {
    throw new TypeError('mountPhoneUi needs a borrowed DOM root and viewport.');
  }
  const off = new Set(), captures = new Map(), actionNodes = new Map();
  let disposed = false, mode = null, externalPaused = false, returnFocus = null, pendingFocus = false;
  let checkpoint = { available: false, status: 'unsaved' }, feedback = '', input;
  const unavailable = () => disposed || doc.hidden || doc.visibilityState === 'hidden';
  const call = key => typeof options[key] === 'function' ? options[key]() : undefined;
  const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  function el(tag, className, content, attrs = {}) {
    const node = doc.createElement(tag);
    node.className = className;
    if (content !== undefined) node.textContent = content;
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }
  function listen(node, type, fn, settings) {
    node.addEventListener(type, fn, settings);
    const remove = () => { node.removeEventListener(type, fn, settings); off.delete(remove); };
    off.add(remove); return remove;
  }
  const style = el('style', '', phoneUiCss);
  const shell = el('div', 'sdr-phone-ui', undefined, { 'data-phone-ui': 'v1' });
  const top = el('div', 'sdr-top'), location = el('div', '');
  const title = el('h1', 'sdr-title', 'Preparing your journey…');
  const checkpointText = el('p', 'sdr-checkpoint', 'No saved checkpoint');
  const topButtons = el('div', 'sdr-top-buttons');
  const feedbackNode = el('p', 'sdr-feedback', '', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  feedbackNode.hidden = true;
  const movePad = el('div', 'sdr-move', undefined, { role: 'group', 'aria-label': 'Touch movement pad', 'data-phone-role': 'move' });
  const stick = el('div', 'sdr-stick', undefined, { 'aria-hidden': 'true' });
  const thumb = el('span', 'sdr-thumb'); stick.append(thumb);
  const moveCaption = el('span', 'sdr-move-caption', 'Move'); movePad.append(stick, moveCaption);
  const actions = el('div', 'sdr-actions', undefined, { role: 'group', 'aria-label': 'Current actions' });
  const lookHint = el('span', 'sdr-look-hint', 'Drag right to look');
  const storyPanel = el('section', 'sdr-panel', undefined, { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Current story' });
  const storyTitle = el('h2', '', ''), storyText = el('div', 'sdr-story-text', '', { tabindex: '0' });
  const menuPanel = el('section', 'sdr-panel sdr-menu', undefined, { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' });
  const menuTitle = el('h2', '', 'Paused'), menuCheckpoint = el('p', '', '');
  storyPanel.hidden = menuPanel.hidden = true;
  function capture(node, event, kind) {
    captures.set(event.pointerId, { node, kind });
    try { node.setPointerCapture(event.pointerId); } catch { /* Document handlers still release outside. */ }
  }
  function releaseCapture(id) {
    const owned = captures.get(id); captures.delete(id);
    if (owned) try { if (owned.node.hasPointerCapture?.(id)) owned.node.releasePointerCapture(id); } catch { /* Already retired. */ }
  }
  function dropCaptures() { for (const id of [...captures.keys()]) releaseCapture(id); }
  function resetInputs() { try { input.resetInputs(); } finally { dropCaptures(); } }
  function button(label, kind, key) {
    const node = el('button', '', label, { type: 'button', 'data-phone-control': key });
    const removers = [];
    removers.push(listen(node, 'pointerdown', event => {
      if (node.disabled || unavailable()) return;
      if (input.pointerDown(kind, event, { key })) capture(node, event, 'tap');
    }));
    // Pointer-up handles secondary touch even when a compatibility click is absent.
    // Native keyboard/assistive activation still gets a fresh accepted view.
    removers.push(listen(node, 'click', event => {
      if (unavailable()) return;
      if (event.detail === 0 && !['touch', 'pen'].includes(event.pointerType) && !node.disabled) input.activate(kind, key);
      else event.preventDefault();
    }));
    return { node, dispose: () => removers.forEach(remove => remove()) };
  }
  const storyButton = button('Story', 'control', 'story').node;
  const menuButton = button('Menu', 'control', 'menu').node;
  const closeStory = button('Back to walking', 'control', 'resume').node;
  const resume = button('Resume', 'control', 'resume').node;
  const save = button('Save checkpoint', 'control', 'save').node;
  const load = button('Load checkpoint', 'control', 'load').node;
  const newRun = button('New journey', 'control', 'new-run').node;
  const traverse = el('button', '', undefined, { type: 'button', 'data-phone-control': 'traverse', 'aria-pressed': 'false' });
  const traverseLabel = el('span', '', 'Hold to continue stairs');
  const traverseReason = el('span', 'sdr-reason', 'Release to pause');
  traverse.append(traverseLabel, traverseReason); traverse.hidden = true;
  actions.append(traverse);
  storyPanel.append(storyTitle, storyText, closeStory);
  menuPanel.append(menuTitle, menuCheckpoint, resume, save, load, newRun);
  location.append(title, checkpointText); topButtons.append(storyButton, menuButton);
  top.append(location, topButtons);
  shell.append(top, feedbackNode, movePad, lookHint, actions, storyPanel, menuPanel);
  root.append(style, shell);
  function panelMode() { return mode ?? (externalPaused ? 'menu' : null); }
  function focusReturn() {
    if (!pendingFocus || panelMode()) return;
    pendingFocus = false;
    const target = returnFocus?.isConnected ? returnFocus : menuButton;
    target.focus?.({ preventScroll: true }); returnFocus = null;
  }
  function panel(next) {
    resetInputs();
    if (next) { if (!panelMode()) returnFocus = doc.activeElement; mode = next; }
    else { mode = null; pendingFocus = true; }
    input.setPaused(!!panelMode());
    if (typeof options.onPause === 'function') options.onPause(next !== null);
    if (disposed) return;
    redraw();
    if (next === 'story') closeStory.focus({ preventScroll: true });
    else if (next === 'menu') resume.focus({ preventScroll: true });
    else focusReturn();
  }
  function control(key) {
    if (key === 'story' || key === 'menu') { panel(mode === key ? null : key); return; }
    if (key === 'resume') { panel(null); return; }
    if (key === 'load' && !checkpoint.available) return;
    if (['save', 'load', 'new-run'].includes(key)) {
      resetInputs();
      call(key === 'save' ? 'onSave' : key === 'load' ? 'onLoad' : 'onNewRun');
    }
  }
  function updateThumb() {
    if (!input || disposed) return;
    const state = input.snapshot();
    thumb.style.transform = `translate(${state.vector.x * 52}px,${-state.vector.y * 52}px)`;
    traverse.setAttribute('aria-pressed', String(state.traversalHeld));
  }
  input = createPhoneInputState({ ...options, onControl: control, onChange: updateThumb });
  function checkpointLabel() {
    if (checkpoint.status === 'error') return checkpoint.available ? 'Checkpoint failed; earlier save available' : 'Checkpoint could not be saved';
    if (checkpoint.status === 'saved' && checkpoint.available) return 'Checkpoint saved';
    return checkpoint.available ? 'Checkpoint available; changes not saved' : 'No saved checkpoint';
  }
  function redraw() {
    if (disposed) return;
    const state = input.snapshot(), view = state.view, activePanel = panelMode();
    text(title, view?.story.title ?? 'Preparing your journey…');
    text(checkpointText, checkpointLabel()); text(menuCheckpoint, checkpointLabel());
    text(storyTitle, view?.story.title ?? 'Current story'); text(storyText, view?.story.description ?? '');
    text(feedbackNode, feedback); feedbackNode.hidden = !feedback;
    storyButton.disabled = menuButton.disabled = !view;
    save.disabled = !view; load.disabled = !checkpoint.available;
    storyPanel.hidden = activePanel !== 'story'; menuPanel.hidden = activePanel !== 'menu';
    movePad.hidden = actions.hidden = lookHint.hidden = state.paused;
    topButtons.hidden = !!activePanel;
    traverse.hidden = !view?.canAdvanceTraversal;
    text(moveCaption, view?.canAdvanceTraversal ? 'Hold to continue' : 'Move');
    if (view?.pose.traversal) {
      const progress = Math.round(100 * view.pose.traversal.distanceM / view.pose.traversal.totalLengthM);
      text(traverseReason, `Release to pause · ${progress}%`);
    }
    const retained = new Set();
    for (const action of view?.actions ?? []) {
      retained.add(action.actionId);
      let entry = actionNodes.get(action.actionId);
      if (!entry) {
        entry = button('', 'action', action.actionId);
        entry.label = el('span', '', ''); entry.reason = el('span', 'sdr-reason', '');
        entry.node.setAttribute('data-action-id', action.actionId);
        entry.node.append(entry.label, entry.reason); actionNodes.set(action.actionId, entry);
      }
      text(entry.label, action.label);
      const reason = action.reason?.trim() || (action.status === 'blocked' ? 'Currently unavailable.' : action.status === 'unsupported' ? 'Not available here yet.' : '');
      text(entry.reason, reason); entry.reason.hidden = !reason;
      entry.node.disabled = action.status !== 'available' || state.paused;
    }
    for (const [id, entry] of actionNodes) if (!retained.has(id)) { entry.dispose(); entry.node.remove(); actionNodes.delete(id); }
    // Keep captured/focused buttons in place through ordinary movement renders.
    let index = 1;
    for (const action of view?.actions ?? []) {
      const node = actionNodes.get(action.actionId).node;
      if (actions.children[index] !== node) actions.insertBefore(node, actions.children[index] ?? null);
      index++;
    }
    updateThumb(); focusReturn();
  }
  listen(movePad, 'pointerdown', event => {
    if (unavailable()) return;
    const box = stick.getBoundingClientRect();
    if (input.pointerDown('move', event, { x: box.left + box.width / 2, y: box.top + box.height / 2, radius: 52 })) {
      event.preventDefault(); capture(movePad, event, 'move');
    }
  }, { passive: false });
  listen(viewport, 'pointerdown', event => {
    if (unavailable() || shell.contains(event.target)) return;
    const box = viewport.getBoundingClientRect();
    if (event.clientX < box.left + box.width / 2 || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return;
    if (input.pointerDown('look', event)) { event.preventDefault(); capture(viewport, event, 'look'); }
  }, { passive: false });
  listen(traverse, 'pointerdown', event => {
    if (unavailable()) return;
    if (input.pointerDown('traverse', event)) { event.preventDefault(); capture(traverse, event, 'traverse'); }
  }, { passive: false });
  listen(traverse, 'keydown', event => {
    if (unavailable()) return;
    if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); if (!event.repeat) input.beginTraversalKey(); }
  });
  listen(traverse, 'keyup', event => { if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); input.endTraversalKey(); } });
  listen(traverse, 'blur', () => input.endTraversalKey());
  listen(traverse, 'click', event => event.preventDefault());
  listen(doc, 'pointermove', event => {
    const held = captures.get(event.pointerId);
    if (input.pointerMove(event) && held?.kind !== 'tap') event.preventDefault();
    const current = input.snapshot();
    if (held?.kind === 'move' && !current.moving || held?.kind === 'look' && !current.looking) releaseCapture(event.pointerId);
  }, { passive: false });
  listen(doc, 'pointerup', event => {
    const held = captures.get(event.pointerId), box = held?.node.getBoundingClientRect();
    const inside = !!box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    try { input.pointerUp(event, { inside }); } finally { releaseCapture(event.pointerId); }
  });
  listen(doc, 'pointercancel', event => { try { input.pointerCancel(event.pointerId); } finally { releaseCapture(event.pointerId); } });
  listen(doc, 'lostpointercapture', event => { try { input.pointerCancel(event.pointerId); } finally { captures.delete(event.pointerId); } });
  listen(win, 'blur', resetInputs); listen(win, 'pagehide', resetInputs);
  listen(doc, 'visibilitychange', () => { if (doc.hidden || doc.visibilityState === 'hidden') resetInputs(); });
  listen(doc, 'keydown', event => {
    const active = panelMode();
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); panel(null); return; }
    if (event.key !== 'Tab') return;
    const focusable = (active === 'story' ? [storyText, closeStory] : [resume, save, load, newRun]).filter(node => !node.disabled);
    const first = focusable[0], last = focusable.at(-1), current = doc.activeElement;
    if (event.shiftKey && (current === first || !focusable.includes(current))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (current === last || !focusable.includes(current))) { event.preventDefault(); first.focus(); }
  });
  redraw();
  return Object.freeze({
    render(view, state = {}) {
      if (disposed) return;
      if (!state || typeof state !== 'object') state = {};
      const accepted = input.acceptView(view);
      if (accepted.reset) { dropCaptures(); mode = null; pendingFocus = true; }
      externalPaused = !!state.paused;
      checkpoint = { available: state.checkpoint?.available === true,
        status: ['saved', 'unsaved', 'error'].includes(state.checkpoint?.status) ? state.checkpoint.status : 'unsaved' };
      feedback = accepted.ok ? (typeof state.feedback === 'string' ? state.feedback : '') : 'The location update could not be displayed.';
      input.setPaused(!!panelMode());
      if (panelMode()) dropCaptures();
      else if (!input.snapshot().traversalHeld) for (const [id, held] of captures) if (held.kind === 'traverse') releaseCapture(id);
      redraw();
    },
    resetInputs,
    dispose() {
      if (disposed) return;
      try { input.dispose(); } finally {
        disposed = true; dropCaptures();
        for (const remove of [...off]) remove();
        shell.remove(); style.remove();
        if (returnFocus?.isConnected) returnFocus.focus?.({ preventScroll: true });
      }
    },
  });
}
