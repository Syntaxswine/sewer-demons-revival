import { compileParts } from '@nautilus-engine/map-core/parts';
import {
  applyInteraction, createInteractionActor, createInteractionQueries, DEFAULT_WALK_SPEED_MPS,
  previewInteraction, walkActor,
} from '@nautilus-engine/map-core/interactions';

export const ACTOR = 'robed-traveller';
export const MOVEMENT_PROFILE = 'disc-slide-v1';
export const BODY = Object.freeze({ radiusM: .45, heightM: 1.8 });

export function compilePlaytestEntry(document, definitions, definition) {
  const arch = document.instances.find(instance => instance.id === 'entry-arch');
  const landing = ['tile-2-0', 'tile-3-0'].map(sourceId => {
    const source = document.instances.find(instance => instance.id === sourceId);
    const transform = { ...source.transform, y: source.transform.y - 1 };
    return { source, instance: { ...source, id: 'landing-' + sourceId, transform } };
  });
  const entry = { ...arch, id: 'larder-return', definition: { id: definition.id, version: definition.contentVersion } };
  const compiled = compileParts({ ...document, revision: document.revision + 1,
    instances: [...document.instances, entry, ...landing.map(row => row.instance)],
  }, { definitions: [...definitions, definition], bodyProfile: BODY });
  if (!compiled.ok) throw new Error('Curdworks entry could not be compiled: ' + JSON.stringify(compiled.diagnostics));
  const { renderBindings, interactions } = compiled.scene;
  const bindings = renderBindings.filter(binding => binding.instanceId === entry.id);
  const leaf = bindings.find(binding => binding.type === 'door-leaf');
  if (interactions.doors.length !== 1 || interactions.doors[0].id !== leaf?.doorId || interactions.stairs.length) {
    throw new Error('The Curdworks playtest requires exactly one compiled door and no stairs.');
  }
  return { scene: compiled.scene, leaf, frame: bindings.filter(binding => binding.type === 'box'), landing };
}

const receipt = (ok, committed, code = null, reason = null) => ({ version: 1, ok, committed, code, reason });
const unavailable = () => receipt(false, false, 'WORLD_RETIRED', 'Curdworks is closed.');

const propDescriptions = [
  { id: 'cutting-bench', label: 'cutting bench', approachY: [7.2, 8.3],
    description: 'A cut wheel and an intact wheel sit on the board.' },
  { id: 'wash-station', label: 'wash trough', approachY: [5.85, 6.6],
    description: 'A metal spout hangs over the stone wash trough.' },
];

export function createCurdworksWorld({ identity, scene, start }) {
  const { world } = scene;
  let state = scene.interactions;
  let actor = createInteractionActor({ id: ACTOR, floorId: world.floors[0].id, position: start,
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
    // Use the supported central approach to each prop. Neither can be inspected through its back or a wall.
    return x < 6.52 || x > 7.48 ? [] : propDescriptions.filter(p => y >= p.approachY[0] && y <= p.approachY[1]);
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
  function readActions() {
    const actions = [];
    const target = door();
    const candidate = previewInteraction(state, actor, { targetId: target.id }, queries);
    if (candidate.code !== 'OUT_OF_REACH') {
      const verb = target.open ? 'close-door' : 'open-door';
      actions.push({ id: target.id, target: { id: target.id }, verb, label: target.open ? 'Close Larder door' : 'Open Larder door',
        enabled: candidate.ok, reason: candidate.reason ?? null });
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
    readReview: () => structuredClone({ actor, door: door(), movement, interactionRevision: state.revision }),
    scene: {
      content: identity,
      actorIds: [ACTOR],
      read: () => ({ version: 1, actorId: ACTOR, mode: 'on-foot', contextId: ACTOR, walkingAllowed: true,
        position: { ...actor.position }, status: [] }),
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
        return commit(result);
      },
    },
    actions: {
      id: 'curdworks.interactions',
      read: () => retired ? { context: 'retired', actions: [] } : readActions(),
      request(id, currentOffer) {
        if (retired) return unavailable();
        if (currentOffer !== offer()) return receipt(false, false, 'STALE_ACTION', 'Choose the current interaction again.');
        if (id === door().id) {
          const candidate = previewInteraction(state, actor, { targetId: id }, queries);
          return candidate.ok ? commit(applyInteraction(state, actor, candidate.command, queries)) :
            receipt(false, false, candidate.code, candidate.reason);
        }
        const prop = nearbyProps().find(target => target.id === id);
        if (!prop) return receipt(false, false, 'OUT_OF_REACH', 'Move to the aisle beside the object.');
        inspection = prop;
        return receipt(true, true);
      },
    },
    dispose() { retired = true; listeners.clear(); },
  };
}
