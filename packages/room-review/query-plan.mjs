/** Local query-plan presentation only. No geometry queries, IO, clock or RNG. */
export {renderLocalQueryPlanSvg,renderLocalQueryPlanPage} from './query-plan-export.mjs';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const id=x=>typeof x==='string'&&x.trim().length>0;
const point=x=>record(x)&&['x','y','h'].every(k=>Number.isFinite(x[k])&&Math.abs(x[k])<=1024);
const box=x=>record(x)&&point(x.min)&&point(x.max)&&['x','y','h'].every(k=>x.min[k]<=x.max[k])&&x.min.x<x.max.x&&x.min.y<x.max.y;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sorted=(rows,key)=>[...rows].sort((a,b)=>cmp(a[key],b[key]));
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
class Refusal extends Error{constructor(code,message){super(message);this.code=code;}}
const need=(ok,code,message)=>{if(!ok)throw new Refusal(code,message);};
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);need(d&&Object.hasOwn(d,'value'),'invalid_plan_input','Consumed properties must be plain data.');return d.value;};
function copyJson(input){let nodes=0,characters=0;const ancestors=new Set();function copy(x,depth){
 need(++nodes<=40000&&depth<=28,'invalid_plan_input','Plan presentation JSON budget exceeded.');
 if(x===null||typeof x==='boolean')return x;if(typeof x==='string'){characters+=x.length;need(characters<=2000000,'invalid_plan_input','Plan text budget exceeded.');return x;}
 if(typeof x==='number'){need(Number.isFinite(x),'invalid_plan_input','Plan numbers must be finite.');return x;}
 need((record(x)||Array.isArray(x))&&!ancestors.has(x),'invalid_plan_input','Supply acyclic plain data.');ancestors.add(x);
 const out=Array.isArray(x)?[]:Object.create(null);need(!Array.isArray(x)||x.length<=4096,'invalid_plan_input','Plan collection limit exceeded.');
 for(const key of Array.isArray(x)?Array.from({length:x.length},(_,i)=>String(i)):Object.keys(x).sort())Object.defineProperty(out,key,{value:copy(own(x,key),depth+1),enumerable:true,writable:true,configurable:true});
 ancestors.delete(x);return out;
}return copy(input,0);}
function index(rows,key,name){need(Array.isArray(rows),'invalid_plan_input',`${name} must be an array.`);const result=new Map();for(const r of rows){need(record(r)&&id(r[key])&&!result.has(r[key]),'invalid_plan_input',`${name} must retain distinct identities.`);result.set(r[key],r);}return result;}
const data=(x,k)=>Object.getOwnPropertyDescriptor(x,k)?.value;
const accepted=x=>record(x)&&data(x,'planVersion')===1&&data(x,'scope')==='development-local-query-plan'&&record(data(x,'identity'))&&id(data(data(x,'identity'),'inputId'))&&Array.isArray(data(x,'supports'))&&Array.isArray(data(x,'blockerSlice'))&&record(data(x,'selectedPath'));
/** Consume only the existing vault view's presentation fields, never its large ledgers. */
export function projectLocalQueryPlan(vaultView,options={}){
 let prior=null;
 try{
  need(record(options),'invalid_options','Supply plain plan options.');
  const optionValue=key=>{const d=Object.getOwnPropertyDescriptor(options,key);if(!d)return undefined;need(Object.hasOwn(d,'value'),'invalid_options','Plan options must be data, not accessors.');return d.value;};
  const suppliedPrior=optionValue('acceptedView');need(suppliedPrior===undefined||suppliedPrior===null||accepted(suppliedPrior),'invalid_options','Supply a compatible prior plan view.');prior=suppliedPrior??null;
  const requestedFrom=optionValue('fromAnchorId'),requestedTo=optionValue('toAnchorId');
  need(record(vaultView),'invalid_plan_input','Supply an accepted first-vault review.');
  const fields=['reviewVersion','scope','identity','form','anchors','ports','paths'],consumed={};for(const k of fields)consumed[k]=own(vaultView,k);
  const v=copyJson(consumed),{form}=v,g=form?.geometryDetails;
  need(v.reviewVersion===1&&v.scope==='development-vault-input-review'&&record(v.identity)&&id(v.identity.inputId)&&id(v.identity.libraryId)&&id(v.identity.localEvidenceId)&&v.identity.bodyProfileId==='human-standing-175-v1','plan_context_mismatch','Expected the fixed vault review and standing-human profile.');
  need(record(form)&&id(form.archetypeId)&&record(form.geometryRef)&&/^[a-f0-9]{64}$/.test(form.geometryRef.sha256)&&id(form.geometryRef.path)&&record(g)&&g.schemaVersion===1&&g.profile==='room-aabb-flat-v1'&&g.units==='metres'&&g.frame==='x-y-horizontal-h-up'&&box(g.bounds)&&g.bounds.max.x-g.bounds.min.x<=8&&g.bounds.max.y-g.bounds.min.y<=12,'invalid_plan_input','Expected finite local query geometry in metres.');
  const floors=index(g.floors,'floorId','floors'),supports=index(g.supports,'id','supports'),blockers=index(g.blockers,'id','blockers'),anchors=index(v.anchors,'anchorId','anchors'),ports=index(v.ports,'portId','ports'),zones=index(form.reservedZones,'zoneId','reserved zones');
  need(floors.size===1,'unsupported_plan_scope','This presentation shows one explicit local floor.');const floor=[...floors.values()][0];need(Number.isFinite(floor.surfaceH),'invalid_plan_input','A finite local floor height is required.');
  const inside=p=>['x','y','h'].every(k=>p[k]>=g.bounds.min[k]&&p[k]<=g.bounds.max[k]);
  for(const s of supports.values())need(box(s.bounds)&&inside(s.bounds.min)&&inside(s.bounds.max)&&s.floorId===floor.floorId&&s.surfaceH===floor.surfaceH&&s.bounds.min.h===floor.surfaceH&&s.bounds.max.h===floor.surfaceH&&Array.isArray(s.sourceIds)&&s.sourceIds.every(id),'invalid_plan_input','Support panels must retain finite bounds on the explicit local floor.');
  for(const b of blockers.values())need(box(b.bounds)&&b.bounds.min.h<b.bounds.max.h&&inside(b.bounds.min)&&inside(b.bounds.max)&&Array.isArray(b.sourceIds)&&b.sourceIds.every(id),'invalid_plan_input','Blockers must retain finite bounded source AABBs.');
  for(const a of anchors.values())need(point(a.position)&&inside(a.position)&&a.position.h===floor.surfaceH&&supports.has(a.supportId)&&['standing','story','item-reserved'].includes(a.role)&&typeof a.bodyReady==='boolean'&&!Object.hasOwn(a,'itemId'),'invalid_plan_input','Anchors must retain finite local positions and empty reservations.');
  for(const z of zones.values())need(z.role==='item-reserved'&&box(z.bounds)&&inside(z.bounds.min)&&inside(z.bounds.max)&&Array.isArray(z.contents)&&z.contents.length===0,'invalid_plan_input','Reserved regions must remain finite and empty.');
  for(const p of ports.values())need(point(p.position)&&inside(p.position)&&p.position.h===floor.surfaceH&&record(p.normal)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>p.normal.x===x&&p.normal.y===y)&&Number.isFinite(p.clearWidthM)&&p.clearWidthM>0&&p.clearWidthM<=16&&Number.isFinite(p.clearHeightM)&&p.clearHeightM>0&&p.clearHeightM<=g.bounds.max.h-floor.surfaceH&&supports.has(p.supportId)&&anchors.has(p.approachAnchorId)&&anchors.get(p.approachAnchorId).role==='standing'&&p.sourceEntryBound===false&&typeof p.ownSideLaneReady==='boolean'&&typeof p.isolatedPlaneBodyReady==='boolean'&&Array.isArray(p.sourceExitIds)&&p.sourceExitIds.every(id),'invalid_plan_input','Ports must distinguish finite outer planes/normals and inward approaches.');
  for(const p of ports.values()){const dx=-p.normal.y*p.clearWidthM/2,dy=p.normal.x*p.clearWidthM/2;need(inside({x:p.position.x-dx,y:p.position.y-dy,h:p.position.h})&&inside({x:p.position.x+dx,y:p.position.y+dy,h:p.position.h}),'invalid_plan_input','The displayed port-lane plane must stay within its declared local frame.');}
  need(Array.isArray(v.paths)&&v.paths.length>0,'invalid_plan_input','Retain the local ordered path records.');const pairs=new Set();
  for(const p of v.paths){const a=anchors.get(p?.fromAnchorId),b=anchors.get(p?.toAnchorId),key=JSON.stringify([p?.fromAnchorId,p?.toAnchorId]);
   need(record(p)&&a&&b&&a!==b&&['standing','story'].includes(a.role)&&['standing','story'].includes(b.role)&&!pairs.has(key)&&p.localFloorId===floor.floorId&&['checked','unbound'].includes(p.status)&&Array.isArray(p.points)&&p.points.every(q=>point(q)&&inside(q)&&q.h===floor.surfaceH)&&Array.isArray(p.diagnosticCodes)&&p.diagnosticCodes.every(id),'invalid_plan_input','Local paths must retain explicit endpoints, floor and finite ordered points.');pairs.add(key);
   if(p.status==='checked')need(p.points.length>=2&&['x','y','h'].every(k=>p.points[0][k]===a.position[k]&&p.points.at(-1)[k]===b.position[k]),'plan_context_mismatch','A checked local path changed its ordered endpoint positions.');
  }
  const from=requestedFrom??'approach.return',to=requestedTo??'approach.far';need(id(from)&&id(to),'invalid_options','Choose two retained local path endpoints.');
  const pathIndex=v.paths.findIndex(p=>p.fromAnchorId===from&&p.toAnchorId===to);need(pathIndex>=0&&v.paths[pathIndex].status==='checked','path_unavailable','The selected query example is absent or unbound.');
  const scale=Math.min(75,360/(g.bounds.max.x-g.bounds.min.x),600/(g.bounds.max.y-g.bounds.min.y));
  const body={profileId:'human-standing-175-v1',heightM:1.75,radiusM:.25,footprintWidthM:.5,minH:floor.surfaceH,maxH:floor.surfaceH+1.75};
  const slice=sorted([...blockers.values()].filter(b=>b.bounds.max.h>body.minH&&b.bounds.min.h<body.maxH),'id').map(b=>({...b,sliceMinH:Math.max(b.bounds.min.h,body.minH),sliceMaxH:Math.min(b.bounds.max.h,body.maxH)}));
  return freeze({ok:true,view:{planVersion:1,scope:'development-local-query-plan',identity:{...v.identity,archetypeId:form.archetypeId,geometryRef:form.geometryRef},frame:'archetype-local-x-y-horizontal-h-up-metres',floor,body,bounds:g.bounds,
   supports:sorted(supports.values(),'id'),blockerSlice:slice,totalBlockers:blockers.size,excludedBlockers:blockers.size-slice.length,anchors:sorted(anchors.values(),'anchorId'),ports:sorted(ports.values(),'portId'),reservedZones:sorted(zones.values(),'zoneId'),
   selectedPath:{...v.paths[pathIndex],recordNumber:pathIndex+1,label:`P${String(pathIndex+1).padStart(2,'0')}`},pathRecordCount:v.paths.length,
   projection:{originX:410-scale*(g.bounds.min.x+g.bounds.max.x)/2,originY:530+scale*(g.bounds.min.y+g.bounds.max.y)/2,pixelsPerMetre:scale,screenXSign:1,screenYSign:-1},
   limits:['Local query-plan presentation only; no new geometry or native validation.','Support panels remain separate finite rectangles; unfilled regions are not supplied as floor.','Blocker footprints meet the open 1.75 m standing-body interval; blockers outside it are omitted.','Declared port headroom is separate from this slice. Normals are direction annotations, not routes.','Ordered local points are a query witness, not movement, source triggers or campaign positions.','Reserved anchors/zones remain empty; no source effects or items are executed.']}});
 }catch(error){if(error instanceof Refusal)return Object.freeze({ok:false,error:Object.freeze({code:error.code,message:error.message}),view:prior});throw error;}
}
