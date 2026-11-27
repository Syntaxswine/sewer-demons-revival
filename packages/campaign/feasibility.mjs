import {catalogue, copy, placeIdFor, sourceExits, requireThat} from './data.mjs';
import {generationPolicy} from './generation.mjs';
import {compilePredicate, evaluatePredicate} from './predicates.mjs';
import {validateSourceWorld} from './index.mjs';

export function analyzeCampaign(world, {stepLimit = 4096} = {}) {
  validateSourceWorld(world);
  requireThat(Number.isInteger(stepLimit) && stepLimit >= 1 && stepLimit <= 16_384, 'FEASIBILITY_BUDGET');
  let steps = 0;
  const places = new Map(world.levels.flatMap(level => level.places.map(place => [place.placeId, {...place, levelId: level.levelId}])));
  const edges = new Map([...places.keys()].map(id => [id, world.routes.filter(route => route.fromPlaceId === id)]));
  const tick = () => requireThat(++steps <= stepLimit, 'FEASIBILITY_EXHAUSTED');
  function reach(start, allow = () => true) {
    const seen = new Set([start]), queue = [start];
    for (let i = 0; i < queue.length; i++) {
      tick();
      for (const route of edges.get(queue[i])) if (allow(route) && !seen.has(route.toPlaceId)) {seen.add(route.toPlaceId); queue.push(route.toPlaceId);}
    }
    return seen;
  }
  const start = placeIdFor('Hellmouth'), reachable = reach(start);
  const providerChecks = generationPolicy.progression.requirements.map(requirement => {
    const provider = placeIdFor(requirement.provider), gate = placeIdFor(requirement.gate);
    // Optimistic other predicates; remove this gate's outgoing transitions
    // except the authored direction toward its own control/provider.
    const beforeGate = reach(start, route => route.fromPlaceId !== gate || route.toPlaceId === provider);
    return {...requirement, reachableBeforeOwnGateCrossing: beforeGate.has(provider), guarantee: 'structural-provider-order-with-other-predicates-abstracted'};
  });
  const initial = {flags: copy(catalogue.initialScalars), items: [], marks: [], sigils: []};
  const gates = world.routes.filter(route => route.gateId).map(route => {
    const exit = sourceExits.get(route.routeId), predicates = exit.conditions.map(compilePredicate);
    const values = predicates.map(predicate => evaluatePredicate(predicate, initial));
    const variant = exit.passageId !== exit.fromContentId;
    return {gateId: route.gateId, routeId: route.routeId, sourceExitId: exit.exitId, predicates, initialStatus: variant || values.some(value => !value.known) ? 'unknown' : values.every(value => value.value) ? 'open' : 'blocked', variantHandlerRequired: variant};
  });
  function lowerBoundPath(from, to) {
    const distance = new Map([[from,0]]), previous = new Map(), pending = new Set([from]);
    while (pending.size) {
      tick(); let current;
      for (const id of pending) if (!current || distance.get(id) < distance.get(current)) current = id;
      pending.delete(current); if (current === to) break;
      for (const route of edges.get(current)) {
        // Entry costs are depth, never connector drawing distance. A variant
        // route also needs the source lander's additional depth entry.
        const exit = sourceExits.get(route.routeId), variantCost = exit && exit.passageId !== exit.fromContentId ? Number(places.get(current).levelId.slice(1)) : 0;
        const cost = Number(places.get(route.toPlaceId).levelId.slice(1)) + variantCost;
        if (distance.get(route.toPlaceId) === undefined || distance.get(current) + cost < distance.get(route.toPlaceId)) {distance.set(route.toPlaceId, distance.get(current) + cost); previous.set(route.toPlaceId, route); pending.add(route.toPlaceId);}
      }
    }
    if (!distance.has(to)) return null;
    const routes = []; let current = to;
    while (current !== from) {const route = previous.get(current); routes.unshift(route.routeId); current = route.fromPlaceId;}
    return {fromPlaceId: from, toPlaceId: to, movementClockLowerBound: distance.get(to), routeIds: routes};
  }
  const objectives = ['Hellmouth','HellMarket','TheBurningTree','Outfall','Maintenance','ExitShaft'];
  const segments = objectives.slice(1).map((name, index) => lowerBoundPath(placeIdFor(objectives[index]), placeIdFor(name)));
  const lowerBound = segments.every(Boolean) ? 5 + segments.reduce((total, segment) => total + segment.movementClockLowerBound, 0) : null;
  return {
    schemaVersion: 1, profile: generationPolicy.progression.profile, worldId: world.worldId,
    structural: {allNineLevelsPresent: world.levels.length === 9, reachablePlaceCount: reachable.size, unreachablePlaceIds: [...places.keys()].filter(id => !reachable.has(id)), protectedSourceSemantics: true},
    authoredDependencies: {providerChecks, gateCount: gates.length, unknownInitialGateCount: gates.filter(gate => gate.initialStatus === 'unknown').length, gates},
    clock: {profile: 'ordinary-rope-brand-escape-movement-lower-bound-v1', sealLimit: 440, movementClockLowerBound: lowerBound, lowerBoundWithinSealLimit: lowerBound !== null && lowerBound < 440, segments,
      proven: 'Only an optimistic movement lower bound with gates/combat/resources abstracted. It is not an executable escape or an upper bound on run cost.', omitted: ['Ambient encounter rolls and detours', 'Combat, wounds, death, forced work', 'Rope affordability or corruption payment', 'Optional rests, lessons and gambles', 'Form-switch resets', 'Conditional entry/choice effects not adopted by the headless story profile']},
    guarantees: {structural: providerChecks.every(check => check.reachableBeforeOwnGateCrossing), abstractDependencyPreservation: true, completeAuthoredGateExecution: false, resourceViability: false, combatViability: false, fullClockViability: false, physicalNavigation: false},
    search: {steps, stepLimit}, unresolvedSourceExits: catalogue.unresolved,
    alternativeEndings: catalogue.exits.filter(exit => exit.targetPassageId?.startsWith('Ending')).map(exit => ({exitId: exit.exitId, targetPassageId: exit.targetPassageId, conditions: exit.conditions}))
  };
}
