// Creates only a labelled schema fixture, never an accepted art/native map.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {hashBytes} from '../../packages/room-library/data.mjs';
import {validateRoomGeometry,validateArchetypeGeometry} from '../../packages/room-library/geometry.mjs';
const bounds=(x0,y0,h0,x1,y1,h1)=>({min:{x:x0,y:y0,h:h0},max:{x:x1,y:y1,h:h1}});
const supports=[0,1,2].map(i=>({id:'support.bay.'+i,floorId:'floor.ground',surfaceH:0,bounds:bounds(0,i*2,0,4,(i+1)*2,0),sourceIds:['construction.floor.'+i]}));
const blocks=[['west',0,0,0,.2,6,2.2],['east',3.8,0,0,4,6,2.2],['near-left',.2,0,0,1.5,.2,2.2],['near-right',2.5,0,0,3.8,.2,2.2],['far-left',.2,5.8,0,1.5,6,2.2],['far-right',2.5,5.8,0,3.8,6,2.2],['ceiling',0,0,2.2,4,6,3.4]];
const blockers=blocks.map(([name,...coords])=>({id:'blocker.'+name,bounds:bounds(...coords),sourceIds:['construction.'+name]}));
const geometry={schemaVersion:1,profile:'room-aabb-flat-v1',units:'metres',frame:'x-y-horizontal-h-up',bounds:bounds(0,0,0,4,6,3.4),
  floors:[{floorId:'floor.ground',surfaceH:0}],sourceElements:[...supports,...blockers].flatMap(s=>s.sourceIds.map(sourceId=>({sourceId,kind:'construction'}))),supports,blockers};
const geometryUTF8=JSON.stringify(geometry,null,2)+'\n';
const archetype={archetypeId:'test-only.bay',revision:1,levelIds:['L3'],referenceContentIds:['TheLimeVault','TheDeadLetterDrain'],geometryRef:{path:'test-only/bay.json',sha256:hashBytes(geometryUTF8)},allowedQuarterTurns:[0,1,2,3],materialRoles:['floor','wall','ceiling'],
  ports:[{portId:'near',kind:'walk',position:{x:2,y:0,h:0},normal:{x:0,y:-1},clearWidthM:1,clearHeightM:2.2,supportId:'support.bay.0',approachAnchorId:'approach.near'},
    {portId:'far',kind:'walk',position:{x:2,y:6,h:0},normal:{x:0,y:1},clearWidthM:1,clearHeightM:2.2,supportId:'support.bay.2',approachAnchorId:'approach.far'}],
  anchors:[{anchorId:'approach.near',role:'standing',position:{x:2,y:.5,h:0},supportId:'support.bay.0'},
    {anchorId:'story.main',role:'standing',position:{x:2,y:3,h:0},supportId:'support.bay.1'},
    {anchorId:'approach.far',role:'standing',position:{x:2,y:5.5,h:0},supportId:'support.bay.2'}],reservedZones:[],
  limits:['Test-only rectangular validator fixture. Not accepted A5 geometry or a reconstruction of the LimeVault vault.','Source identities test the ledger; no cast, items, hazards or source effects are implemented.']};
validateArchetypeGeometry(archetype,validateRoomGeometry(geometry));
const example={schemaVersion:1,scope:'test-only',label:'C6 schema example: two outer planes and separate supported inward approaches',geometryUTF8,archetype};
const target=resolve(dirname(fileURLToPath(import.meta.url)),'examples/test-only-bay.json');
if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(target)),example);
else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,JSON.stringify(example,null,2)+'\n');}
console.log(JSON.stringify({example:'test-only-bay',profile:geometry.profile,portPlanes:archetype.ports.map(p=>p.position),approaches:archetype.anchors.filter(a=>a.anchorId.startsWith('approach.')).map(a=>a.position),geometrySHA256:archetype.geometryRef.sha256}));
