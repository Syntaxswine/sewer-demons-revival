/** Pure pack builder. Caller supplies complete data; IO stays in the explicit capture tool. */
import {createHash} from 'node:crypto';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {renderRoomSetComparison,RoomSetReportError} from './room-set-report-render.mjs';
export {renderRoomSetComparison,RoomSetReportError};
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const data=(o,k)=>Object.getOwnPropertyDescriptor(o,k)?.value;
const compatible=p=>record(p)&&data(p,'reportVersion')===1&&data(p,'scope')==='development-six-form-offline-report'&&record(data(p,'identity'))&&typeof data(data(p,'identity'),'packetId')==='string'&&Array.isArray(data(p,'files'));
const sha=text=>createHash('sha256').update(text,'utf8').digest('hex');
const json=value=>JSON.stringify(value,null,2)+'\n';
// Exact notice selected from the fixed accepted baseline, embedded unchanged.
const SOURCE_NOTICE="# Source and runtime provenance\n\nSewer Demons story/rule adaptations derive from the owner's original Twine\nrepository, Syntaxswine/sewer-demons, commit\n0f3451fc69956d68219d75f6c40928527c88e0ae. Exact original bytes, Git identities,\nhashes and source documents are preserved in the source repository under\nsource/original/twine. source/adaptations.json identifies the explicit\nadaptations. The original snapshot supplied no additional root license grant;\nthis notice does not invent one or relicense that work.\n\nThe optional headless engine is the separately installed @nautilus-engine/core\nprofile at the exact Nautilus commit/tree/archive identity recorded in\nsource/nautilus-selection.json. It carries its own NOTICE.md, original notices\nand applicable third-party licenses. Those remain in that package. A matching\npackage version alone is not identity verification.\n\nThe optional phone playtest also selects the separately installed public\n@nautilus-engine/renderer profile at source/renderer-selection.json. Its shared\nThree entry carries the package's original notices and Three MIT license. The\nbrowser build preserves those notices alongside its reachable runtime closure.\nThe game-owned static glTF adapter renders the accepted Hellmouth A1/A2 asset\ncomposition selected in source/hellmouth-selection.json. No asset bytes or body\ndimensions are changed by this presentation adapter.\n\nThe older tactics snapshot is private reference evidence. Its original code is\nexcluded from this runtime package and Git delivery; only its provenance hashes\nare recorded in the source repository. Copied donor applications, editors and\nthe original Twine interpreter remain outside Revival's runtime distribution.\n";

export const ROOM_SET_REPORT_SOURCE=freeze({
 baseline:'5827a98c49d110f1d6ffc5df1e6fb7bb187eaee8',model:'d376a0ec3f9172f4f0315ec0b4e76b8cf926722f',
 producer:'836e27e87bcb3ac9e178188db8ec8b65cedabb42',
 notice:{commit:'5827a98c49d110f1d6ffc5df1e6fb7bb187eaee8',path:'source/NOTICE.md',bytes:1709,sha256:'ebc22b296e8437cc85369484fd28ca07aed859fce623fbde26d5a093fe989ea6',embeddedIn:'NOTICE.txt',byteOffset:0},
 packet:{packetId:'room-set-packet:77272e1c426eca5b118ceee0bad395ddd248553267c0d7a265bbaaa79f4924e7',path:'source/room-library/evidence/a5-six/packet.json',bytes:2998588,sha256:'7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8'},
});
const option=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d)return undefined;if(!Object.hasOwn(d,'value')||!d.enumerable)throw new RoomSetReportError('Options must be enumerable data.','invalid_report_options','/options/'+k);return d.value;};
const refusal=(error,pack)=>Object.freeze({ok:false,error,pack});
/** Complete public validation precedes rendering or acceptance of any file. */
export function createRoomSetReport(packet,options={}){
 let prior=null;
 try{
  if(!record(options))throw new RoomSetReportError('Supply plain report options.','invalid_report_options','/options');
  const p=option(options,'acceptedPack');if(p!==undefined&&p!==null&&!compatible(p))throw new RoomSetReportError('Supply a compatible prior report pack.','invalid_report_options','/options/acceptedPack');prior=p??null;
  if(Reflect.ownKeys(options).some(k=>!['acceptedPack','context'].includes(k)))throw new RoomSetReportError('Unknown report option.','invalid_report_options','/options');
  const context=option(options,'context'),result=projectRoomSetComparison(packet,{context});
  if(!result.ok)return refusal(result.error,prior);
  const v=result.view;
  if(v.identity.packetId!==ROOM_SET_REPORT_SOURCE.packet.packetId)throw new RoomSetReportError('This report requires the exact fixed complete packet.','report_artifact_mismatch','/identity/packetId');
  const rendered=renderRoomSetComparison(v),files=[];
  const add=(path,text,mediaType)=>files.push({path,text,mediaType,bytes:Buffer.byteLength(text),sha256:sha(text)});
  add('.gitattributes','.gitattributes text eol=lf\n*.html text eol=lf\n*.json text eol=lf\n*.svg text eol=lf\n*.txt text eol=lf\n','text/plain');
  add('index.html',rendered.html,'text/html');
  for(const plan of rendered.plans)add(plan.path,plan.svg,'image/svg+xml');
  add('geometry.json',json({schemaVersion:1,scope:'six-finite-local-query-geometries',identity:v.identity,
   forms:v.forms.map(f=>({archetypeId:f.archetypeId,geometryRef:f.geometryRef,frame:f.local.frame,geometry:f.local.geometry}))}),'application/json');
  add('local-evidence.json',json({schemaVersion:1,scope:'local-and-independent-comparison-query-witnesses',identity:v.identity,bodyProfile:v.bodyProfile,counts:v.counts,
   forms:v.forms.map(f=>{const {geometry,...local}=f.local;return {archetypeId:f.archetypeId,geometryRef:f.geometryRef,local,comparison:f.comparison};}),
   work:v.work,limits:v.limits,guarantees:v.guarantees}),'application/json');
  add('source-ledger.json',json({schemaVersion:1,scope:'retained-source-records-no-execution',identity:v.identity,sourceCoverage:v.sourceCoverage,levels:v.levels,
   contentBindings:v.resources.contentBindings,aliases:v.resources.aliases,relations:v.resources.relations,unresolved:v.resources.unresolved,
   sourceRoutes:v.resources.sourceRoutes,sourceLedger:v.resources.sourceLedger,sourceRouteCounts:v.sourceRouteCounts,campaign:v.campaign}),'application/json');
  add('NOTICE.txt',SOURCE_NOTICE+'\n---\n\n'+'Sewer Demons Revival — six-form development query review\n\n'+
   'This pack presents the accepted C6.5 v3 pure input/model at the fixed identities in provenance.json.\n'+
   'The six SVGs are original query-data diagrams, not adopted illustration/mesh/native views.\n'+
   'No original illustration, glTF, binary, texture or UV resource bytes are copied. Visual manifest/image hashes are references only.\n'+
   'The complete retained source ledger keeps original passage, condition/effect, source commit, path/span and notice identities; it executes nothing.\n'+
   'Source and selected-art attribution identities remain in source-ledger.json; no new content/publication licence is inferred.\n'+
   'Finite supports stay separate; no AABB floor, water/exterior support, source trigger or item is created.\n'+
   'The 1.75 m body slice and 2.0/2.4 m declared lane heights remain distinct.\n'+
   'Proper-turn comparisons are independent witnesses, not seed variation or a connected assembly.\n'+
   'Native/render/campaign/source-entry claims stay false for this packet. Browser layout is not reviewed by this capture.\n','text/plain');
  const outputs=files.map(({text,...file})=>file).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const provenance={schemaVersion:1,profile:'u44-six-form-offline-report-v1',scope:'development-presentation-only',source:ROOM_SET_REPORT_SOURCE,
   identity:v.identity,evidence:v.evidence,sourceCoverage:v.sourceCoverage,counts:v.counts,sourceRouteCounts:v.sourceRouteCounts,campaign:v.campaign,
   bodyProfile:v.bodyProfile,bodySlice:{rule:'blocker.max.h > localFloor.surfaceH && blocker.min.h < localFloor.surfaceH + 1.75; footprint only; no collision/support/headroom query',
    forms:v.forms.map(f=>{const g=f.local.geometry,h=g.floors[0].surfaceH;return {archetypeId:f.archetypeId,localFloorId:g.floors[0].floorId,minH:h,maxH:h+v.bodyProfile.heightM,totalBlockers:g.blockers.length,
     sliceBlockers:g.blockers.filter(b=>b.bounds.max.h>h&&b.bounds.min.h<h+v.bodyProfile.heightM).length,declaredPortHeightsM:[...new Set(f.local.ports.map(p=>p.clearHeightM))]};})},
   visualResources:[],visualManifestReferences:v.resources.visualReferences.map(({archetypeId,manifestRef,scope,visualFilesAdopted})=>({archetypeId,manifestRef,scope,visualFilesAdopted})),
   guarantees:v.guarantees,presentation:{scripts:false,externalResources:false,newGeometryQueries:false,browserLayoutReviewed:false,declarationsCompiled:false},
   portableClosure:{fileCount:outputs.length+1,outputs,self:'provenance.json'},limits:v.limitations};
  add('provenance.json',json(provenance),'application/json');
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return freeze({ok:true,pack:{reportVersion:1,scope:'development-six-form-offline-report',identity:v.identity,files}});
 }catch(error){
  if(!(error instanceof RoomSetReportError))throw error;
  return refusal(Object.freeze({code:error.code,path:error.path,message:error.message,diagnostics:Object.freeze([])}),prior);
 }
}
