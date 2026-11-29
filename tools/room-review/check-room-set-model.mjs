/** Read-only headless check, not an HTML report or acceptance certificate. */
import {loadFixedRoomSetPacket} from './room-set-input.mjs';
import {projectRoomSetComparison} from '../../packages/room-review/room-set.mjs';
const {packet,file,producer}=loadFixedRoomSetPacket(),result=projectRoomSetComparison(packet);
if(!result.ok)throw Error(`${result.error.code} at ${result.error.path}: ${result.error.message}`);
const v=result.view;
console.log(JSON.stringify({scope:v.scope,producer,file,identity:v.identity,counts:v.counts,
 forms:v.forms.map(f=>({archetypeId:f.archetypeId,sourceContentIds:f.contentBindings.map(b=>b.contentId),
  supports:f.local.geometry.supports.length,ports:f.local.ports.length,localPaths:f.local.paths.length,
  laneHeightsM:[...new Set(f.local.ports.map(p=>p.clearHeightM))],comparisonPlacements:f.comparison.placements.length})),
 sourceCoverage:v.sourceCoverage,sourceRouteCounts:v.sourceRouteCounts,campaign:v.campaign,
 guarantees:v.guarantees},null,2));
