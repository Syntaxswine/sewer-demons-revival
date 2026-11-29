// Runs outside source ancestry, with ONLY the packed game installed, offline.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const game=resolve('node_modules/sewer-demons-revival'),payload=JSON.parse(readFileSync('proof-input.json','utf8')).gameFiles;
const hash=text=>createHash('sha256').update(text).digest('hex'),approved=new Map(payload.map(f=>[f.path,f])),resolutions=[];
const walk=path=>{assert.equal(lstatSync(path).isSymbolicLink(),false);return readdirSync(path,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(path,e.name)):[relative(game,resolve(path,e.name)).replaceAll('\\','/')]);};
assert.deepEqual(walk(game).sort(),payload.map(f=>f.path).sort());
for(const f of payload){assert.ok(f.path.split('/').every(p=>p&&p!=='.'&&p!=='..'));const path=resolve(game,f.path);assert.ok(path.startsWith(game+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const bytes=readFileSync(path);assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);}
registerHooks({resolve(specifier,context,next){
  const result=next(specifier,context);if(result.url.startsWith('file:')){
    const path=fileURLToPath(result.url);assert.ok(path.startsWith(game+sep),'Import escaped installed GAME package.');assert.equal(realpathSync(path),path);
    const key=relative(game,path).replaceAll('\\','/');assert.ok(approved.has(key));assert.ok(!/nautilus|native-spec|phone|renderer|browser/.test(key),'Optional runtime reached by pure closure.');
    resolutions.push({specifier,path:'node_modules/sewer-demons-revival/'+key,sha256:approved.get(key).sha256});
  }else assert.ok(result.url.startsWith('node:'));return result;
}});
const {getReviewedRoomSetInput,validateReviewedRoomSetInput,createReviewedRoomSetPacket,encodeReviewedRoomSetPacket,decodeReviewedRoomSetPacket,createReviewedRoomSetStore,canonicalRoomData,reviewedRoomSetSelection,getReviewedRoomInput}=await import('sewer-demons-revival/room-library');
for(const dependency of ['@nautilus-engine/core','@nautilus-engine/core/world','@nautilus-engine/renderer','three'])assert.throws(()=>import.meta.resolve(dependency),{code:'ERR_MODULE_NOT_FOUND'});
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const save=read('packet.json'),reference=JSON.parse(read('report.json')),input=getReviewedRoomSetInput(),packet=decodeReviewedRoomSetPacket(save);
assert.equal(encodeReviewedRoomSetPacket(packet),save);assert.equal(packet.packetId,reference.packetId);assert.equal(packet.input.inputId,input.inputId);
assert.equal(validateReviewedRoomSetInput(packet.input).inputId,input.inputId);assert.equal(canonicalRoomData(createReviewedRoomSetPacket(input)),save);
assert.equal(Buffer.byteLength(save),reference.packet.bytes);assert.equal(hash(save),reference.packet.sha256);
assert.equal(packet.forms.length,6);assert.equal(input.originalFiles.length,14);assert.equal(packet.sourceCoverage.protectedRelations,42);assert.equal(packet.sourceCoverage.directAliases,15);
assert.deepEqual(packet.campaignInstances,[]);assert.deepEqual(packet.sourceRouteBindings,[]);assert.equal(packet.forms.reduce((n,f)=>n+f.local.paths.filter(p=>p.status==='checked').length,0),72);
assert.equal(packet.forms.reduce((n,f)=>n+f.placements.reduce((m,p)=>m+p.paths.length,0),0),288);
assert.equal(getReviewedRoomInput().library.design.archetypes.length,1); // legacy default remains v1
const store=createReviewedRoomSetStore({saved:save,persist:()=>false});assert.equal(store.load(save).code,'PERSISTENCE_REFUSED');assert.equal(store.save(),save);
assert.equal(store.generate({pathCheckLimit:507}).code,'PATH_WORK_BUDGET');assert.equal(store.save(),save);
const report={schemaVersion:1,profile:'c6-six-form-pure-public-package-proof-v1',scope:'six-individual-local-query-only',sdkInstalled:false,rendererInstalled:false,
  imports:['sewer-demons-revival/room-library'],selectionId:reviewedRoomSetSelection.selectionId,inputId:input.inputId,libraryId:input.library.libraryId,packetId:packet.packetId,
  originalFiles:14,forms:6,checkedLocalPaths:72,properTurnPathWitnesses:288,declaredLaneChecks:40,exactCompleteRestore:true,failedCandidatePreserved:true,campaignInstances:0,boundSourceRoutes:0,
  nativeProviderProved:false,renderedGeometryProved:false,authoredGameplayProved:false,gamePayloadFiles:payload.length,reachableResolutions:resolutions};
writeFileSync(new URL('proof.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,reachableResolutions:resolutions.length}));
