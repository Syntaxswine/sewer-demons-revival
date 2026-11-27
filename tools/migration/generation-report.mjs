import {mkdirSync, writeFileSync} from 'node:fs';
import {generateCampaign, analyzeCampaign, connectorLedger, catalogue} from '../../packages/campaign/index.mjs';
import {digest} from '../../packages/campaign/data.mjs';
const samples = [];
for (let i = 0; i < 12; i++) {
  const world = generateCampaign({seed: `sewer-${i}`}), report = analyzeCampaign(world);
  samples.push({seed: world.seed, worldId: world.worldId, levels: world.levels.map(level => ({levelId: level.levelId, placeCount: level.places.length,
    placementDigest: digest(level.places.map(place => place.layout)), connectorRouteCount: world.routes.filter(route => route.routeId.startsWith(`connector:${level.levelId}:`)).length})),
    providerOrderChecks: report.authoredDependencies.providerChecks.map(check => ({fact: check.fact, passed: check.reachableBeforeOwnGateCrossing})),
    unreachablePlaceIds: report.structural.unreachablePlaceIds, movementClockLowerBound: report.clock.movementClockLowerBound, originalSealLimit: report.clock.sealLimit,
    unknownInitialGates: report.authoredDependencies.unknownInitialGateCount, guarantees: report.guarantees, search: report.search});
  if (i === 0) {
    mkdirSync('source/evidence', {recursive: true});
    writeFileSync('source/evidence/c2-world.json', JSON.stringify(world, null, 2) + '\n');
    writeFileSync('source/evidence/c2-connectors.json', JSON.stringify(connectorLedger(world), null, 2) + '\n');
  }
}
writeFileSync('source/evidence/c2.json', JSON.stringify({schemaVersion: 1, generatorVersion: 'run-overmap-1.0.0', profile: 'constrained-nine-overmaps-v1',
  sourcePlaces: catalogue.places.length, testCommands: ['npm run check','npm test'], samples,
  scope: 'All nine drawing arrangements and eligible optional connector topology vary. Original directed source routes/gates and cross-level endpoints stay protected. Structural/abstract evidence only; no full gate/resource/combat/clock/physical proof.'}, null, 2) + '\n');
console.log(`Recorded ${samples.length} reproducible nine-level samples and one concrete UI manifest.`);
