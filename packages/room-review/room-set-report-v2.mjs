/** Opt-in v2 pack; the existing v1 factory and default output stay independent. */
import {createHash} from 'node:crypto';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {createRoomSetReport} from './room-set-report.mjs';
import {renderRoomSetComparisonV2,ROOM_SET_REPORT_V2_PRESENTATION} from './room-set-report-v2-render.mjs';
import {RoomSetReportError} from './room-set-report-render.mjs';
export {renderRoomSetComparisonV2,ROOM_SET_REPORT_V2_PRESENTATION,RoomSetReportError};
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const data=(o,k)=>Object.getOwnPropertyDescriptor(o,k)?.value;
const compatible=p=>record(p)&&data(p,'reportVersion')===2&&data(p,'scope')==='development-six-form-offline-report-v2'&&record(data(p,'identity'))&&typeof data(data(p,'identity'),'packetId')==='string'&&Array.isArray(data(p,'files'));
const option=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d)return undefined;if(!Object.hasOwn(d,'value')||!d.enumerable)throw new RoomSetReportError('Options must be enumerable data.','invalid_report_options','/options/'+k);return d.value;};
const sha=text=>createHash('sha256').update(text,'utf8').digest('hex');
const json=x=>JSON.stringify(x,null,2)+'\n';
const refusal=(error,pack)=>Object.freeze({ok:false,error,pack});
export function createRoomSetReportV2(packet,options={}){
 let prior=null;
 try{
  if(!record(options))throw new RoomSetReportError('Supply plain v2 report options.','invalid_report_options','/options');
  const p=option(options,'acceptedPack');if(p!==undefined&&p!==null&&!compatible(p))throw new RoomSetReportError('Supply a compatible prior v2 pack.','invalid_report_options','/options/acceptedPack');prior=p??null;
  if(Reflect.ownKeys(options).some(k=>!['acceptedPack','context'].includes(k)))throw new RoomSetReportError('Unknown v2 report option.','invalid_report_options','/options');
  const context=option(options,'context'),base=createRoomSetReport(packet,{context});
  if(!base.ok)return refusal(base.error,prior);
  // Both calls use the public model boundary. Reusing the v1 factory's exact
  // ledgers avoids a second source intake or normalization adapter.
  const projected=projectRoomSetComparison(packet,{context});
  if(!projected.ok)return refusal(projected.error,prior);
  if(JSON.stringify(projected.view.identity)!==JSON.stringify(base.pack.identity))throw new RoomSetReportError('Authenticated report identity changed between projections.','report_artifact_mismatch','/identity');
  const rendered=renderRoomSetComparisonV2(projected.view),files=[];
  const add=(path,text,mediaType)=>files.push({path,text,mediaType,bytes:Buffer.byteLength(text),sha256:sha(text)});
  for(const f of base.pack.files){
   if(f.path==='provenance.json')continue;
   if(f.path==='index.html')add(f.path,rendered.html,f.mediaType);
   else if(f.path.startsWith('plans/'))add(f.path,rendered.plans.find(p=>p.path===f.path).svg,f.mediaType);
   else if(f.path==='NOTICE.txt')add(f.path,f.text+'\n---\n\nOpt-in presentation v2 revision 3: readable ordered-path table scrolling.\nAll six SVGs and their diagram layouts retain exact revision-2 bytes.\nThe accepted v1, vault/query, a30 and revision-2 outputs remain unchanged.\nActual browser acceptance evidence is separate from this deterministic export.\nMeasured query positions, source identities and all false authority flags remain unchanged.\n','text/plain');
   else files.push({...f});
  }
  add('layout.json',json({schemaVersion:2,scope:'presentation-coordinate-layout-only',identity:base.pack.identity,presentation:ROOM_SET_REPORT_V2_PRESENTATION,forms:rendered.layouts}),'application/json');
  const original=JSON.parse(base.pack.files.find(f=>f.path==='provenance.json').text);
  const provenance={...original,schemaVersion:2,profile:'u45-six-form-offline-report-v2-r2',
   presentation:{...original.presentation,version:2,revision:3,diagramRevision:2,layout:ROOM_SET_REPORT_V2_PRESENTATION,layoutRecord:'layout.json',geometryPositionsChanged:false,worldQueryTolerancesChanged:false},
   presentationSource:{baseline:'e8a6db5363192dfb0a8524fb8a6af6209bdcb796',entry:'packages/room-review/room-set-report-v2.mjs'},
   preservedRevision2:{commit:'06247f397b5de673b0a4207ed72306e261dfdbde',folder:'docs/ui/room-review/six-form-comparison-v2-r2',provenanceSHA256:'e593da36c6406feb4da84e9ee5168b488a26991381463516beda0644a21dd3e7',zipSHA256:'692fe4b50258133f94d05627ff5e8ed6163785d01364592e98397d03c15d741f'},
   previousPresentation:{commit:'a30bb68090e509b32a354c63a5bc3cb9976bf709',folder:'docs/ui/room-review/six-form-comparison-v2',provenanceSHA256:'64577b69e0275f2b45b81adf930efd297946ab9fb4e867b551173c0541089109',zipSHA256:'b82f3c412ba595715192889f1ca6abc1b15ef0f2f0a9648cd705a6fad14fa411'},
   preservedV1:{scope:base.pack.scope,files:base.pack.files.map(({text,...f})=>f)},
   portableClosure:{fileCount:files.length+1,outputs:files.map(({text,...f})=>f).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),self:'provenance.json'}};
  add('provenance.json',json(provenance),'application/json');files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return freeze({ok:true,pack:{reportVersion:2,scope:'development-six-form-offline-report-v2',identity:base.pack.identity,files}});
 }catch(error){
  if(!(error instanceof RoomSetReportError))throw error;
  return refusal(Object.freeze({code:error.code,path:error.path,message:error.message,diagnostics:Object.freeze([])}),prior);
 }
}
