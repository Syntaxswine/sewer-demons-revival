/** Local query-data presentation only; no geometry/body/path queries. */
import {routeCallouts,CALLOUT_ROUTING} from './room-set-callouts.mjs';
export const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const formTitle=v=>(v.sourceForm.referenceContentIds[0]??v.identity.archetypeId).replace(/^The(?=[A-Z])/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
const n=x=>{if(!Number.isFinite(x))throw Error('Finite presentation coordinate required.');return String(x===0?0:x);};
export function buildCataloguePlan(v,slot,profile,reuse){
 const g=v.query.geometry,floor=g.floors[0];
 if(g.floors.length!==1||!['body','lane'].includes(profile))throw Error('One explicitly declared local floor required.');
 const slice={minH:floor.surfaceH,maxH:floor.surfaceH+(profile==='body'?v.policy.body.heightM:v.local.laneProfile.heightM)};
 // The long Gallery/Cold Store use local+y to the right and local+x down. This is an
 // explicit isotropic plot basis, not a source transform/comparison or teleport.
 const turned=slot==='08'||slot==='14',wide=slot==='14',plotWidth=wide?560:500,plotHeight=wide?400:305,scale=Math.min(plotWidth/(turned?g.bounds.max.y-g.bounds.min.y:g.bounds.max.x-g.bounds.min.x),plotHeight/(turned?g.bounds.max.x-g.bounds.min.x:g.bounds.max.y-g.bounds.min.y),115);
 const projection={originX:315-scale*(turned?g.bounds.min.y+g.bounds.max.y:g.bounds.min.x+g.bounds.max.x)/2,originY:285+(turned?-scale*(g.bounds.min.x+g.bounds.max.x):scale*(g.bounds.min.y+g.bounds.max.y))/2,pixelsPerMetre:scale,basis:turned?'local-y-right-local-x-down':'local-x-right-local-y-up',matrix:turned?{xx:0,xy:1,yx:1,yy:0}:{xx:1,xy:0,yx:0,yy:-1},localFloorId:floor.floorId,localFloorH:floor.surfaceH,frame:v.local.frame};
 const point=p=>({x:projection.originX+(projection.matrix.xx*p.x+projection.matrix.xy*p.y)*scale,y:projection.originY+(projection.matrix.yx*p.x+projection.matrix.yy*p.y)*scale});
 const box=b=>{const points=[point(b.min),point(b.max),point({x:b.min.x,y:b.max.y}),point({x:b.max.x,y:b.min.y})],xs=points.map(p=>p.x),ys=points.map(p=>p.y);return {x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};};
 const id=`f${slot}-${profile}`,path=`plans/form-${slot}-${profile}.svg`,texts=[];
 const text=(x,y,s,size=14,bold=false)=>{const value=String(s),tid=id+'-t'+(texts.length+1);texts.push({id:tid,text:value,x,baselineY:y,fontPx:size,fontFamily:'Verdana',weight:bold?700:400,extent:{x:x-1,y:y-size*1.1,width:value.length*size*.78+4,height:size*1.4}});return `<text data-layout-text-id="${tid}" x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${bold?700:400}">${esc(value)}</text>`;};
 const rect=(cls,b,attrs='')=>{const q=box(b);return `<rect class="${cls}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.width)}" height="${n(q.height)}" ${attrs}/>`;};
 const line=(cls,a,b,attrs='')=>`<line class="${cls}" x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" ${attrs}/>`;
 const located=[...v.local.anchors.map((a,i)=>({key:'A'+(i+1),kind:'anchor',sourceId:a.anchorId,localPoint:a.position})),...v.local.ports.map((p,i)=>({key:'P'+(i+1),kind:'port',sourceId:p.portId,localPoint:p.position}))].map((a,order)=>({...a,order,marker:point(a.localPoint)})).sort((a,b)=>a.marker.y-b.marker.y||a.marker.x-b.marker.x||a.order-b.order);
 const pending=located.map((a,i)=>({...a,box:{x:620,y:92+i*27,width:72,height:22},samePlanPointKeys:located.filter(b=>a.marker.x===b.marker.x&&a.marker.y===b.marker.y).map(b=>b.key)}));
 const callouts=reuse??routeCallouts(pending);
 const supports=g.supports.map(s=>({...s,svg:box(s.bounds)}));
 const blockers=g.blockers.map(b=>({...b,svg:box(b.bounds),positiveSliceOverlap:b.bounds.min.h<slice.maxH&&b.bounds.max.h>slice.minH,aboveSlice:b.bounds.min.h>=slice.maxH}));
 const shown=blockers.filter(b=>b.positiveSliceOverlap),higher=blockers.filter(b=>b.aboveSlice);
 const reserved=v.sourceForm.reservedZones.map(z=>({...z,svg:box(z.bounds)}));
 const records=profile==='body'?v.local.ordinaryPaths:v.local.fullLanePaths;
 // Retain an actual bent witness when supplied; never replace its point list.
 let selectedIndex=records.findIndex(p=>p.status==='checked'&&p.points.length>2);
 if(selectedIndex<0)selectedIndex=records.findIndex(p=>p.status==='checked'&&p.points.length>=2);
 const selectedPath=selectedIndex<0?null:{recordId:(profile==='body'?'B':'F')+String(selectedIndex+1).padStart(2,'0'),index:selectedIndex,...records[selectedIndex],svgPoints:records[selectedIndex].points.map(point)};
 const ports=v.local.ports.map((p,i)=>{const a=v.local.anchors.find(a=>a.anchorId===p.approachAnchorId),perp={x:-p.normal.y*p.clearWidthM/2,y:p.normal.x*p.clearWidthM/2};return {...p,key:'P'+(i+1),plane:[point({x:p.position.x-perp.x,y:p.position.y-perp.y}),point({x:p.position.x+perp.x,y:p.position.y+perp.y})],normalArrow:[point(p.position),point({x:p.position.x+.4*p.normal.x,y:p.position.y+.4*p.normal.y})],inwardApproach:a?{anchorId:a.anchorId,position:a.position,line:[point(p.position),point(a.position)]}:null};});
 const title=formTitle(v)+' · '+(profile==='body'?'body slice':'declared-lane slice');
 const supportSvg=supports.map(s=>rect('support',s.bounds,`data-support-id="${esc(s.id)}" data-floor-id="${esc(s.floorId)}" data-local-bounds="${esc(JSON.stringify(s.bounds))}"`)).join('');
 const blockerSvg=shown.map(b=>rect('blocker',b.bounds,`data-blocker-id="${esc(b.id)}" data-source-ids="${esc(JSON.stringify(b.sourceIds))}"`)).join('');
 const overheadSvg=profile==='lane'?higher.map(b=>rect('overhead',b.bounds,`data-above-slice="true" data-blocker-id="${esc(b.id)}" data-min-h="${n(b.bounds.min.h)}" data-max-h="${n(b.bounds.max.h)}"`)).join(''):'';
 const reserves=reserved.map(z=>rect('reserve',z.bounds,`data-zone-id="${esc(z.zoneId)}" data-contents="${esc(JSON.stringify(z.contents))}"`)).join('');
 const witness=selectedPath?`<polyline class="witness" data-record-id="${selectedPath.recordId}" data-source-index="${selectedPath.index}" data-local-points="${esc(JSON.stringify(selectedPath.points))}" points="${selectedPath.svgPoints.map(p=>n(p.x)+','+n(p.y)).join(' ')}"/>`:'';
 const leaders=callouts.map(c=>`<polyline class="annotation" data-callout-key="${c.key}" points="${c.leader.map(p=>n(p.x)+','+n(p.y)).join(' ')}"/>`).join('');
 const portSvg=ports.map(p=>`<g data-port-key="${p.key}" data-port-id="${esc(p.portId)}" data-local-point="${esc(JSON.stringify(p.position))}">${line('plane',...p.plane,'data-role="outer-mating-plane"')}${line('normal',...p.normalArrow,`marker-end="url(#${id}-normal)" data-role="outward-normal-annotation"`)}${p.inwardApproach?line('pad',...p.inwardApproach.line,'data-role="plane-to-inward-pad-annotation"'):''}</g>`).join('');
 const markers=v.local.anchors.map((a,i)=>{const p=point(a.position);return `<circle class="${a.ordinaryBodyReady?'anchor':'landmark'}" data-anchor-key="A${i+1}" data-anchor-id="${esc(a.anchorId)}" data-local-point="${esc(JSON.stringify(a.position))}" cx="${n(p.x)}" cy="${n(p.y)}" r="4"/>`;}).join('');
 const labels=callouts.map(c=>`<g data-label-key="${c.key}"><rect class="keybox" x="${c.box.x}" y="${c.box.y}" width="${c.box.width}" height="${c.box.height}"/>${text(c.box.x+10,c.box.y+16,c.key,14,true)}</g>`).join('');
 const higherBand=higher.length?{minH:Math.min(...higher.map(b=>b.bounds.min.h)),maxH:Math.max(...higher.map(b=>b.bounds.max.h))}:null;
 const bandText=higherBand?`${n(higherBand.minH)} to ${n(higherBand.maxH)} m`:'No separate upper band.';
 const shortBandText=bandText.length<=23?bandText:'Exact band: height ledger';
 const axes=wide?{horizontal:[{x:740,y:540},{x:840,y:540}],vertical:[{x:740,y:490},{x:740,y:540}],horizontalText:{x:850,y:545,label:'+y m'},verticalText:{x:704,y:478,label:'+x down'}}:{horizontal:[{x:60,y:490},{x:160,y:490}],vertical:turned?[{x:60,y:440},{x:60,y:490}]:[{x:60,y:490},{x:60,y:440}],horizontalText:{x:170,y:495,label:turned?'+y local metres':'+x local metres'},verticalText:{x:24,y:430,label:turned?'+x down':'+y'}};
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="660" viewBox="0 0 1000 660" role="img" aria-labelledby="${id}-title ${id}-desc" data-profile="${profile}">
<title id="${id}-title">${esc(title)}</title><desc id="${id}-desc">Finite support panels and supplied query blocker footprints. Staff, water, void, unbuilt counterparts and empty reservations add no floor. Body and lane slices are separate. No mesh/native/movement/source-entry proof.</desc>
<defs><marker id="${id}-normal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="#94452e"/></marker></defs>
<style>text{font-family:Verdana,sans-serif;fill:#302c25}.background{fill:#f2ead8}.extent{fill:none;stroke:#8c7b64;stroke-dasharray:4 4}.support{fill:#c6ccb6;stroke:#60745d;stroke-width:1}.blocker{fill:#6f5547;fill-opacity:.65;stroke:#534336;stroke-width:.4}.overhead{fill:none;stroke:#a0702c;stroke-width:.6;stroke-dasharray:3 3}.reserve{fill:none;stroke:#805f8b;stroke-width:2;stroke-dasharray:5 3}.witness{fill:none;stroke:#244e6e;stroke-width:2;stroke-dasharray:6 3}.annotation{fill:none;stroke:#586d68;stroke-width:1}.plane{stroke:#244e6e;stroke-width:3}.normal{stroke:#94452e;stroke-width:2}.pad{stroke:#244e6e;stroke-dasharray:3 3;stroke-width:1.5}.anchor,.landmark{fill:#fffaf0;stroke:#305747;stroke-width:2}.landmark{stroke-dasharray:2 1}.keybox{fill:#fff9eb;stroke:#586d68;stroke-width:1}.axis{stroke:#3d3c31;stroke-width:1.5}</style>
<rect class="background" width="1000" height="660"/>${text(24,30,title,18,true)}${text(24,55,`Local x/y metres; h up; floor h=${n(floor.surfaceH)} m`)}
${rect('extent',g.bounds,'data-role="unfilled-query-extent"')}${supportSvg}${blockerSvg}${overheadSvg}${reserves}${witness}${leaders}${portSvg}${markers}${labels}
${text(620,80,'Point keys',14,true)}${text(720,115,'Exact height slice',14,true)}${text(720,141,`h in (${n(slice.minH)}, ${n(slice.maxH)}) m`)}${text(720,167,`${shown.length}/${g.blockers.length} footprints`)}
${text(720,211,'Separate body / lane',14,true)}${text(720,237,`Body ${v.policy.body.heightM} m; r ${v.policy.body.radiusM} m`)}${text(720,263,`Lane ${v.local.laneProfile.widthM} x ${v.local.laneProfile.heightM} m`)}
${text(720,307,profile==='body'?'Higher bands: lane plan':'Above slice: dashed')}${text(720,333,profile==='body'?'Body slice only.':shortBandText)}
${text(720,377,'P: plane + normal',14,true)}${text(720,403,'Dotted: inward pad')}${text(720,429,`${selectedPath?.recordId??'No'}: ordered witness`)}${text(720,455,'No inferred floor')}
${line('axis',...axes.horizontal,'data-axis="horizontal-local"')}${line('axis',...axes.vertical,'data-axis="vertical-local"')}${text(axes.horizontalText.x,axes.horizontalText.y,axes.horizontalText.label)}${text(axes.verticalText.x,axes.verticalText.y,axes.verticalText.label)}${line('axis',{x:350,y:515},{x:350+scale,y:515},'data-axis="metre-scale"')}${text(350,540,'1 metre scale')}
${text(24,588,'Only literal finite support is filled. Water/void/caps add no standing floor.')}${text(24,614,'Distinct IDs/heights and every ordered point remain in the linked tables.')}${text(24,640,'Query-only: no mesh/native render, movement, source trigger or campaign binding.')}
</svg>\n`;
 return {path,svg,layout:{profile,resourcePath:path,sourceModelId:v.identity.localId,canvas:{width:1000,height:660,cssScale:1,fontFamily:'Verdana',minimumFontPx:14},projection,axes,slice,body:v.policy.body,declaredLane:v.local.laneProfile,higherBand,supports,blockers,reservedZones:reserved,ports,callouts,selectedPath,texts,leaderRouting:CALLOUT_ROUTING,boundsScope:'SVG/CSS presentation only; no room query tolerance or geometry certification.'}};
}
