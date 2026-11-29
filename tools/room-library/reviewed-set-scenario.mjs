import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getReviewedRoomSetInput,createReviewedRoomSetPacket,encodeReviewedRoomSetPacket,decodeReviewedRoomSetPacket,createReviewedRoomSetStore,canonicalRoomData} from 'sewer-demons-revival/room-library';
import {hashBytes} from '../../packages/room-library/data.mjs';
const args=process.argv.slice(2);assert.ok(args.length<=1&&args.every(a=>a==='--check'));
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),check=args.includes('--check');
const input=getReviewedRoomSetInput(),packet=createReviewedRoomSetPacket(input),save=encodeReviewedRoomSetPacket(packet);
assert.equal(encodeReviewedRoomSetPacket(decodeReviewedRoomSetPacket(save)),save);
const declined=createReviewedRoomSetStore({saved:save,persist:()=>false}),store=createReviewedRoomSetStore({saved:save});
const refusalCases=[];
function refused(name,result,expected,subject=store){assert.equal(result.ok,false);assert.equal(result.code,expected);assert.equal(subject.save(),save);refusalCases.push({name,code:result.code,acceptedPacketUnchanged:true});}
refused('persistence-declined',declined.load(save),'PERSISTENCE_REFUSED',declined);
refused('path-work-507',store.generate({pathCheckLimit:507}),'PATH_WORK_BUDGET');
refused('oversized-constructor-and-load',store.load(' '.repeat(8_000_001)),'DATA_BUDGET');
assert.throws(()=>createReviewedRoomSetStore({saved:' '.repeat(8_000_001)}),e=>e.code==='DATA_BUDGET');
const changed=structuredClone(packet);changed.context.libraryId='room-library:wrong';refused('context-changed',store.load(canonicalRoomData(changed)),'ROOM_SET_CONTEXT');
const report={schemaVersion:1,profile:'reviewed-six-form-pure-evidence-v1',scope:'individual-local-query-only',packetId:packet.packetId,inputId:input.inputId,selectionId:input.selection.selectionId,libraryId:input.library.libraryId,
  packet:{path:'source/room-library/evidence/a5-six/packet.json',sha256:hashBytes(save),bytes:Buffer.byteLength(save)},
  sourceCoverage:packet.sourceCoverage,originalFiles:input.originalFiles.map(({role,archetypeId,source,bytes})=>({role,...(archetypeId?{archetypeId}:{}),source,bytes})),
  forms:packet.forms.map(f=>({archetypeId:f.archetypeId,querySHA256:f.geometryRef.sha256,localPaths:f.local.paths.length,checkedLocalPaths:f.local.paths.filter(p=>p.status==='checked').length,
    properTurns:f.placements.map(p=>p.quarterTurn),rotatedPathWitnesses:f.placements.reduce((n,p)=>n+p.paths.length,0),declaredLanes:f.local.ports.map(p=>({portId:p.portId,widthM:p.clearWidthM,heightM:p.clearHeightM,ownSideLaneReady:p.ownSideLaneReady,isolatedPlaneBodyReady:p.isolatedPlaneBodyReady})),localFloors:input.library.geometryFiles.find(g=>g.path===f.geometryRef.path).geometry.floors})),
  sourceRouteStatuses:Object.fromEntries(['story-only','co-located','unbound'].map(s=>[s,packet.sourceRoutes.filter(r=>r.status===s).length])),
  pathChecks:packet.work.pathChecks,pathCheckLimit:packet.limits.pathCheckLimit,exactCompleteRestore:true,refusalCases,
  guarantees:packet.guarantees,limitations:['Pure conservative local paths and declared lanes; no installed SDK movement or visual-resource adoption.','Zero campaign instances and source-route bindings. Rotations are independent comparison placements, not seed variation or a connected arrangement.','Gauge hatch/low choke are not standing ports. No Sump exterior/flood, Drain water, Crawl inlet, or unbuilt neighbor support.','All source gates/effects/actions/endings and protected relations remain data, without new host execution.']};
const outputs=[[report.packet.path,save],['source/room-library/evidence/a5-six/report.json',JSON.stringify(report,null,2)+'\n']];
for(const [path,text]of outputs){const target=resolve(root,path);if(check)assert.equal(readFileSync(target,'utf8'),text,path+' differs');else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,text);}}
console.log(JSON.stringify({check,packetId:packet.packetId,packet:report.packet,localPaths:report.forms.reduce((n,f)=>n+f.checkedLocalPaths,0),rotatedPaths:report.forms.reduce((n,f)=>n+f.rotatedPathWitnesses,0),refusals:refusalCases.length,sourceRouteStatuses:report.sourceRouteStatuses}));
