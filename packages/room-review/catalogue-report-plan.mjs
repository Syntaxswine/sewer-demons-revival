/** Presentation of accepted local query data only; no body/path/geometry queries. */
import {routeCallouts,CALLOUT_ROUTING} from './room-set-callouts.mjs';
export const PLAN_CANVAS=Object.freeze({width:1000,height:660,cssScale:1,fontFamily:'Verdana',minimumFontPx:14});
export const escapeReportText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeReportText,n=value=>{if(!Number.isFinite(value))throw Error('Finite presentation coordinate required.');return String(value===0?0:value);};
const counterSources=new Set(['unique.counter-apron','unique.counter-top']);
/** The inherited annotation router operates in SVG pixels, never source metres. */
export function buildLostAndFoundPlan(view,profile,annotationCallouts){
 const g=view.query.geometry,body=view.policy.body,lane=view.local.laneProfile,floor=g.floors[0];
 if(!['body','full-lane'].includes(profile)||!floor||!lane)throw Error('Supported local plan profile required.');
 const height=profile==='body'?body.heightM:lane.heightM,slice={minH:floor.surfaceH,maxH:floor.surfaceH+height};
 const bounds=g.bounds,scale=Math.min(500/(bounds.max.x-bounds.min.x),305/(bounds.max.y-bounds.min.y),115);
 const projection={originX:315-scale*(bounds.min.x+bounds.max.x)/2,originY:285+scale*(bounds.min.y+bounds.max.y)/2,pixelsPerMetre:scale,
  localFloorId:floor.floorId,localFloorH:floor.surfaceH,frame:view.local.frame};
 const point=p=>({x:projection.originX+p.x*scale,y:projection.originY-p.y*scale});
 const box=b=>({x:point({x:b.min.x,y:b.max.y}).x,y:point({x:b.min.x,y:b.max.y}).y,width:(b.max.x-b.min.x)*scale,height:(b.max.y-b.min.y)*scale});
 const id='laf-'+profile,path='plans/lost-and-found-'+profile+'.svg',texts=[];
 const t=(x,y,text,size=14,bold=false)=>{
  // Conservative layout rectangles, separately checked against installed-font
  // outlines by the headless tool. These are not browser glyph measurements.
  const extent={x:x-1,y:y-size*1.1,width:String(text).length*size*.78+4,height:size*1.4};
  const textId=id+'-text-'+(texts.length+1);
  texts.push({id:textId,text:String(text),x,baselineY:y,fontPx:size,fontFamily:'Verdana',weight:bold?700:400,extent});
  return `<text data-layout-text-id="${textId}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}" font-weight="${bold?700:400}">${e(text)}</text>`;
 };
 const r=(cls,b,attrs='')=>{const q=box(b);return `<rect class="${cls}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.width)}" height="${n(q.height)}" ${attrs}/>`;};
 const line=(cls,a,b,attrs='')=>`<line class="${cls}" x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" ${attrs}/>`;
 const located=[...view.local.anchors.map((a,i)=>({key:'A'+(i+1),kind:'anchor',sourceId:a.anchorId,localPoint:a.position})),
  ...view.local.ports.map((p,i)=>({key:'P'+(i+1),kind:'port',sourceId:p.portId,localPoint:p.position}))]
  .map((m,order)=>({...m,order,marker:point(m.localPoint)})).sort((a,b)=>a.marker.y-b.marker.y||a.marker.x-b.marker.x||a.order-b.order);
 const callouts=annotationCallouts??routeCallouts(located.map((m,i)=>({...m,box:{x:620,y:92+i*27,width:72,height:22},
  samePlanPointKeys:located.filter(o=>o.marker.x===m.marker.x&&o.marker.y===m.marker.y).map(o=>o.key)})));
 const blockers=g.blockers.map(b=>({id:b.id,sourceIds:b.sourceIds,bounds:b.bounds,svg:box(b.bounds),
  positiveSliceOverlap:b.bounds.min.h<slice.maxH&&b.bounds.max.h>slice.minH,
  aboveSlice:b.bounds.min.h>=slice.maxH,counter:b.sourceIds.some(s=>counterSources.has(s))}));
 const shown=blockers.filter(b=>b.positiveSliceOverlap),higher=blockers.filter(b=>b.aboveSlice);
 const supports=g.supports.map(s=>({id:s.id,floorId:s.floorId,surfaceH:s.surfaceH,bounds:s.bounds,svg:box(s.bounds)}));
 const records=profile==='body'?view.local.ordinaryPaths:view.local.fullLanePaths;
 const index=records.findIndex(p=>p.status==='checked'&&p.points.length>=2),record=index<0?null:records[index];
 const selected=record?{recordId:(profile==='body'?'B':'F')+String(index+1).padStart(2,'0'),index,
  fromAnchorId:record.fromAnchorId,toAnchorId:record.toAnchorId,localFloorId:record.localFloorId,
  points:record.points,svgPoints:record.points.map(point)}:null;
 const ports=view.local.ports.map((p,i)=>{
  const perpendicular={x:-p.normal.y*p.clearWidthM/2,y:p.normal.x*p.clearWidthM/2};
  const approach=view.local.anchors.find(a=>a.anchorId===p.approachAnchorId);
  return {key:'P'+(i+1),portId:p.portId,localPoint:p.position,normal:p.normal,clearWidthM:p.clearWidthM,clearHeightM:p.clearHeightM,
   plane:[point({x:p.position.x-perpendicular.x,y:p.position.y-perpendicular.y}),point({x:p.position.x+perpendicular.x,y:p.position.y+perpendicular.y})],
   normalArrow:[point(p.position),point({x:p.position.x+p.normal.x*.4,y:p.position.y+p.normal.y*.4})],
   inwardApproach:approach?{anchorId:approach.anchorId,localPoint:approach.position,line:[point(p.position),point(approach.position)]}:null,
   isolatedPlaneBodyReady:p.isolatedPlaneBodyReady,sourceExitIds:p.sourceExitIds,sourceEntryBound:p.sourceEntryBound};
 });
 const title=profile==='body'?'Lost and Found · body-height slice':'Lost and Found · full-lane height slice';
 const supportSvg=supports.map(s=>r('cp-support',s.bounds,`data-support-id="${e(s.id)}" data-floor-id="${e(s.floorId)}" data-local-bounds="${e(JSON.stringify(s.bounds))}"`)).join('');
 const blockerSvg=shown.map(b=>r(b.counter?'cp-counter':'cp-blocker',b.bounds,`data-blocker-id="${e(b.id)}" data-local-bounds="${e(JSON.stringify(b.bounds))}" data-source-ids="${e(JSON.stringify(b.sourceIds))}"`)).join('');
 const aboveSvg=profile==='full-lane'?higher.map(b=>r('cp-overhead',b.bounds,`data-above-slice="true" data-blocker-id="${e(b.id)}" data-min-h="${n(b.bounds.min.h)}" data-max-h="${n(b.bounds.max.h)}"`)).join(''):'';
 const reserveSvg=view.sourceForm.reservedZones.map(z=>r('cp-reserve',z.bounds,`data-zone-id="${e(z.zoneId)}" data-contents="[]"`)).join('');
 const pathSvg=selected?`<polyline class="cp-witness" data-record-id="${selected.recordId}" data-source-index="${selected.index}" data-local-points="${e(JSON.stringify(selected.points))}" points="${selected.svgPoints.map(p=>n(p.x)+','+n(p.y)).join(' ')}"/>`:'';
 const leaders=callouts.map(c=>`<polyline class="cp-annotation" data-callout-key="${c.key}" points="${c.leader.map(p=>n(p.x)+','+n(p.y)).join(' ')}"/>`).join('');
 const portSvg=ports.map(p=>`<g data-port-key="${p.key}" data-port-id="${e(p.portId)}" data-local-point="${e(JSON.stringify(p.localPoint))}">${line('cp-plane',...p.plane,'data-role="outer-mating-plane"')}${line('cp-normal',...p.normalArrow,`marker-end="url(#${id}-normal)" data-role="outward-normal-annotation"`)}${p.inwardApproach?line('cp-pad',...p.inwardApproach.line,'data-role="plane-to-inward-pad-annotation"'):''}</g>`).join('');
 const anchorSvg=view.local.anchors.map((a,i)=>{const p=point(a.position);return `<circle class="${a.ordinaryBodyReady?'cp-anchor':'cp-landmark'}" data-anchor-key="A${i+1}" data-anchor-id="${e(a.anchorId)}" data-local-point="${e(JSON.stringify(a.position))}" cx="${n(p.x)}" cy="${n(p.y)}" r="4"/>`;}).join('');
 const labelSvg=callouts.map(c=>`<g data-label-key="${c.key}"><rect class="cp-keybox" x="${c.box.x}" y="${c.box.y}" width="${c.box.width}" height="${c.box.height}"/>${t(c.box.x+10,c.box.y+16,c.key,14,true)}</g>`).join('');
 const higherBand=higher.length?{minH:Math.min(...higher.map(b=>b.bounds.min.h)),maxH:Math.max(...higher.map(b=>b.bounds.max.h))}:null;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="660" viewBox="0 0 1000 660" role="img" aria-labelledby="${id}-title ${id}-desc" data-plan-profile="${profile}" data-local-floor-h="${n(floor.surfaceH)}" data-origin-x="${n(projection.originX)}" data-origin-y="${n(projection.originY)}" data-pixels-per-metre="${n(scale)}">
<title id="${id}-title">${title}</title><desc id="${id}-desc">Literal finite customer support and query blocker footprints in local metres. ${profile==='body'?'Body-height footprints do not prove full headroom.':'Dashed upper footprints retain obstructions above the declared lane slice.'} Staff/exterior support is absent. Annotation leaders and normals are not movement paths.</desc>
<defs><marker id="${id}-normal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="#94452e"/></marker></defs>
<style>text{font-family:Verdana,sans-serif;fill:#302c25}.cp-background{fill:#f2ead8}.cp-extent{fill:none;stroke:#8c7b64;stroke-dasharray:4 4}.cp-support{fill:#c6ccb6;stroke:#60745d;stroke-width:1}.cp-blocker{fill:#6f5547;fill-opacity:.65;stroke:#534336;stroke-width:.4}.cp-counter{fill:#8c4b2e;fill-opacity:.85;stroke:#4c3025;stroke-width:1}.cp-overhead{fill:none;stroke:#a0702c;stroke-width:.6;stroke-dasharray:3 3}.cp-reserve{fill:none;stroke:#805f8b;stroke-width:2;stroke-dasharray:5 3}.cp-witness{fill:none;stroke:#244e6e;stroke-width:2;stroke-dasharray:6 3}.cp-annotation{fill:none;stroke:#586d68;stroke-width:1}.cp-plane{stroke:#244e6e;stroke-width:3}.cp-normal{stroke:#94452e;stroke-width:2}.cp-pad{stroke:#244e6e;stroke-dasharray:3 3;stroke-width:1.5}.cp-anchor,.cp-landmark{fill:#fffaf0;stroke:#305747;stroke-width:2}.cp-landmark{stroke-dasharray:2 1}.cp-keybox{fill:#fff9eb;stroke:#586d68;stroke-width:1}.cp-axis{stroke:#3d3c31;stroke-width:1.5}</style>
<rect class="cp-background" width="1000" height="660"/>${t(24,30,title,18,true)}${t(24,55,`Local x/y metres; h up; floor h=${n(floor.surfaceH)} m`)}
${r('cp-extent',g.bounds,'data-role="unfilled-query-extent"')}${supportSvg}${blockerSvg}${aboveSvg}${reserveSvg}${pathSvg}${leaders}${portSvg}${anchorSvg}${labelSvg}
${t(620,80,'Point keys',14,true)}${t(720,115,'Exact height slice',14,true)}${t(720,141,`h in (${n(slice.minH)}, ${n(slice.maxH)}) m`)}${t(720,167,`${shown.length}/${g.blockers.length} footprints`)}
${t(720,211,'Separate body / lane',14,true)}${t(720,237,`Body ${body.heightM} m; r ${body.radiusM} m`)}${t(720,263,`Lane ${lane.widthM} x ${lane.heightM} m`)}
${t(720,307,profile==='body'?'Higher bands: next plan':'Above slice: dashed')}${t(720,333,profile==='body'?'Body slice only.':higherBand?`${n(higherBand.minH)} to ${n(higherBand.maxH)} m`:'No separate upper band.')}
${t(720,377,'P: plane + normal',14,true)}${t(720,403,'Dotted: inward pad')}${t(720,429,`${selected?.recordId??'No'}: ordered witness`)}${t(720,455,'Staff: no support')}
${line('cp-axis',{x:60,y:490},{x:160,y:490})}${line('cp-axis',{x:60,y:490},{x:60,y:440})}${t(170,495,'+x local metres')}${t(24,430,'+y')}
${line('cp-axis',{x:350,y:515},{x:350+scale,y:515})}${t(350,540,'1 metre scale')}
${t(24,588,'Only literal support is filled. Counter/staff/exterior add no standing floor.')}${t(24,614,'Distinct IDs/heights and every ordered point remain in the linked tables.')}${t(24,640,'Query-only: no mesh/native render, movement, source trigger or campaign binding.')}
</svg>\n`;
 return {path,svg,layout:{profile,resourcePath:path,sourceModelId:view.identity.localId,canvas:PLAN_CANVAS,projection,slice,
  sliceMeaning:'Positive vertical overlap of supplied blocker boxes; presentation filtering only, not a new query.',
  body:{heightM:body.heightM,radiusM:body.radiusM},declaredLane:lane,higherBand,supports,blockers,
  reservedZones:view.sourceForm.reservedZones.map(z=>({...z,svg:box(z.bounds)})),ports,callouts,selectedPath:selected,texts,
  leaderRouting:CALLOUT_ROUTING,boundsScope:'SVG/CSS layout bounds only; no world-query allowance or added geometry certification'}};
}
