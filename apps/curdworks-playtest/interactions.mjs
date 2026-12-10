import {
  advanceTraversal, applyInteraction, createInteractionActor, createInteractionQueries, DEFAULT_WALK_SPEED_MPS,
  previewInteraction, walkActor,
} from '@nautilus-engine/map-core/interactions';

export const ACTOR = 'robed-traveller';
export const MOVEMENT_PROFILE = 'disc-slide-v1';
export const BODY = Object.freeze({ radiusM: .45, heightM: 1.8 });

const receipt = (ok, committed, code = null, reason = null) => ({ version: 1, ok, committed, code, reason });
const unavailable = () => receipt(false, false, 'WORLD_RETIRED', 'The room preview is closed.');

const propDescriptions = [
  { id: 'cutting-bench', label: 'cutting bench', approachY: [7.2, 8.3],
    description: 'The split rind has sagged onto the board. Grey-green mould runs through the exposed curd.' },
  { id: 'wash-station', label: 'wash trough', approachY: [5.85, 6.6],
    description: 'A metal spout hangs over the stone wash trough.' },
];
const pallet = { id: 'larder-pallet', label: 'spoiled pallet',
  description: 'Split wheels, mould and torn wrap have settled into one mass over the broken slats.' };

export function createCurdworksWorld({ identity, scene, start, curdworksOffset }) {
  const { world } = scene;
  let state = scene.interactions;
  const grade = state.stairs[0];
  let actor = createInteractionActor({ id: ACTOR, floorId: grade.from.floorId, position: start,
    ...BODY, speedMps: DEFAULT_WALK_SPEED_MPS });
  let retired = false, inspection = null, movement = null;
  const listeners = new Set();
  const queries = createInteractionQueries(world, { actors: () => [actor], movementProfile: MOVEMENT_PROFILE });
  queries.validateBindings(state);
  const admission = queries.walk({ state, actor, from: start, to: start });
  if (!admission.ok) throw new Error('Curdworks spawn could not be admitted: ' + admission.reason);

  const door = () => state.doors[0];
  const offer = () => JSON.stringify([state.revision, actor.revision]);
  function nearbyProps() {
    const { x, y } = actor.position;
    if (actor.traversal) return [];
    if (actor.floorId === grade.to.floorId) {
      return x >= 6.4 && x <= 7.28 && y >= .83 && y <= 2.12 ? [pallet] : [];
    }
    const sourceY = y - curdworksOffset.y;
    return x < 6.52 || x > 7.48 ? [] : propDescriptions.filter(p => sourceY >= p.approachY[0] && sourceY <= p.approachY[1]);
  }
  function publish() {
    for (const listener of listeners) listener();
  }
  function commit(result) {
    if (!result.ok) return receipt(false, false, result.code, result.reason);
    const changed = result.actor.revision !== actor.revision || result.state.revision !== state.revision;
    actor = result.actor;
    state = result.state;
    if (inspection && !nearbyProps().includes(inspection)) inspection = null;
    if (changed) publish();
    return receipt(true, changed);
  }
  function requestTarget(id) {
    const candidate = previewInteraction(state, actor, { targetId: id }, queries);
    if (!candidate.ok) return receipt(false, false, candidate.code, candidate.reason);
    return commit(applyInteraction(state, actor, candidate.command, queries));
  }
  function approachesGrade(vector) {
    const fromTop = actor.floorId === grade.from.floorId;
    const anchor = fromTop ? grade.from.position : grade.to.position;
    return vector.y*(fromTop ? -1 : 1) > .2 && Math.abs(vector.x) < Math.abs(vector.y)*.4 &&
      Math.abs(actor.position.x-anchor.x) < .24 && Math.abs(actor.position.y-anchor.y) < .45;
  }
  function readActions() {
    const actions = [];
    if (actor.traversal) return { context: offer(), actions };
    for (const target of [door(), grade]) {
      const candidate = previewInteraction(state, actor, { targetId: target.id }, queries);
      if (candidate.code === 'OUT_OF_REACH') continue;
      const [verb, label] = target === grade
        ? ['traverse-stairs', actor.floorId === grade.from.floorId ? 'Descend to Larder' : 'Climb to Curdworks']
        : target.open ? ['close-door', 'Close Larder door'] : ['open-door', 'Open Larder door'];
      actions.push({ id: target.id, target: { id: target.id }, verb, label, enabled: candidate.ok, reason: candidate.reason ?? null });
    }
    for (const prop of nearbyProps()) {
      actions.push({ id: prop.id, target: { id: prop.id }, verb: 'inspect', label: 'Inspect ' + prop.label, enabled: true });
    }
    return { context: offer(), actions };
  }
  return {
    readPose: () => ({ actorId: ACTOR, revision: actor.revision, position: { ...actor.position }, mode: 'on-foot' }),
    readOpen: () => door().open,
    readInspection: () => inspection?.description ?? '',
    readReview: () => structuredClone({ actor, door: door(), grade, movement, interactionRevision: state.revision }),
    scene: {
      content: identity,
      actorIds: [ACTOR],
      read: () => ({ version: 1, actorId: ACTOR, mode: 'on-foot', contextId: ACTOR, walkingAllowed: !actor.traversal,
        position: { ...actor.position }, status: [{ id: 'room', label: 'Room',
          value: actor.traversal ? 'Stone descent' : actor.floorId === grade.from.floorId ? 'Curdworks' : 'Larder' }] }),
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    },
    walking: {
      request(intent) {
        if (retired) return unavailable();
        if (intent.version !== 1 || intent.actorId !== ACTOR) {
          return receipt(false, false, 'WALK_UNAVAILABLE', 'Bind the current Curdworks actor.');
        }
        const result = walkActor(state, actor, { direction: intent.vector, seconds: intent.seconds }, queries);
        movement = result.movement ?? null;
        if (result.code === 'NO_SUPPORT' && approachesGrade(intent.vector)) return requestTarget(grade.id);
        return commit(result);
      },
    },
    advance(seconds) {
      if (!retired && actor.traversal) return commit(advanceTraversal(state, actor, { seconds }, queries));
    },
    actions: {
      id: 'curdworks.interactions',
      read: () => retired ? { context: 'retired', actions: [] } : readActions(),
      request(id, currentOffer) {
        if (retired) return unavailable();
        if (currentOffer !== offer()) return receipt(false, false, 'STALE_ACTION', 'Choose the current interaction again.');
        if (id === door().id || id === grade.id) return requestTarget(id);
        const prop = nearbyProps().find(target => target.id === id);
        if (!prop) return receipt(false, false, 'OUT_OF_REACH', 'Move to the aisle beside the object.');
        inspection = prop;
        return receipt(true, true);
      },
    },
    dispose() { retired = true; listeners.clear(); },
  };
}
