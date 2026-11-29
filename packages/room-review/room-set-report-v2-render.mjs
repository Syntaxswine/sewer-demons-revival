/** Opt-in, fixed CSS scale presentation. No world queries or measured-point movement. */
import {routeCallouts,CALLOUT_ROUTING} from './room-set-callouts.mjs';
import {copyRoomSetReportPresentation,renderRoomSetComparison,RoomSetReportError} from './room-set-report-render.mjs';
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const need=(ok,message)=>{if(!ok)throw new RoomSetReportError(message);};
const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>{need(Number.isFinite(x),'Finite diagram coordinates required.');return String(x===0?0:x);};
const decimal=x=>Number(x.toFixed(4)).toString();
export const ROOM_SET_REPORT_V2_PRESENTATION=freeze({
 profile:'fixed-css-scale-callout-rail-v2-r2',revision:3,diagramRevision:2,leaderRouting:CALLOUT_ROUTING,canvas:{width:1000,height:580},cssScale:1,
 plottedFontPx:14,ordinaryTextMinimumPx:14,maximumCallouts:16,
 orderedPathTable:{minimumCssWidth:920,keyboardFocusable:true,recordAndStatusWrap:false,pointObjectWrap:false},
 calloutRail:{x:620,width:72,firstY:92,rowStep:27,height:22},
 layoutBoundsScope:'SVG/CSS presentation bounds only; no world-query tolerance or geometry certification',
});
const pointText=p=>`(${decimal(p.x)}, ${decimal(p.y)}, ${decimal(p.h)})`;
const code=x=>`<code>${e(x)}</code>`;
function diagram(f,body,index){
 const g=f.local.geometry,floor=g.floors[0],b=g.bounds,id=`readable-plan-${index+1}`;
 const scale=Math.min(500/(b.max.x-b.min.x),305/(b.max.y-b.min.y),115);
 const ox=315-scale*(b.min.x+b.max.x)/2,oy=285+scale*(b.min.y+b.max.y)/2;
 const x=q=>ox+scale*q,y=q=>oy-scale*q;
 const rect=(cls,bounds,attrs='')=>`<rect class="${cls}" x="${n(x(bounds.min.x))}" y="${n(y(bounds.max.y))}" width="${n((bounds.max.x-bounds.min.x)*scale)}" height="${n((bounds.max.y-bounds.min.y)*scale)}" data-local-bounds="${e(JSON.stringify(bounds))}" ${attrs}/>`;
 const line=(cls,x1,y1,x2,y2,attrs='')=>`<line class="${cls}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${attrs}/>`;
 const t=(x,y,value,cls='qp-small')=>`<text class="${cls}" x="${n(x)}" y="${n(y)}">${e(value)}</text>`;
 const markers=[...f.local.anchors.map((a,i)=>({key:`A${i+1}`,kind:'anchor',sourceId:a.anchorId,localPoint:a.position})),
  ...f.local.ports.map((p,i)=>({key:`P${i+1}`,kind:'port',sourceId:p.portId,localPoint:p.position}))];
 need(markers.length<=ROOM_SET_REPORT_V2_PRESENTATION.maximumCallouts,'V2 supports at most 16 callouts per finite form.');
 const located=markers.map((m,order)=>({...m,order,marker:{x:x(m.localPoint.x),y:y(m.localPoint.y)}}))
  .sort((a,b)=>a.marker.y-b.marker.y||a.marker.x-b.marker.x||a.order-b.order);
 const r=ROOM_SET_REPORT_V2_PRESENTATION.calloutRail;
 const callouts=routeCallouts(located.map((m,i)=>{const box={x:r.x,y:r.firstY+i*r.rowStep,width:r.width,height:r.height};
  return {...m,box,text:{x:box.x+10,y:box.y+16,fontPx:14},
   sameProjectedPointKeys:located.filter(other=>other.marker.x===m.marker.x&&other.marker.y===m.marker.y).map(other=>other.key)};
 }));
 const supports=g.supports.map(s=>rect('qp-support',s.bounds,`data-support-id="${e(s.id)}"`)).join('');
 const slice=g.blockers.filter(b=>b.bounds.max.h>floor.surfaceH&&b.bounds.min.h<floor.surfaceH+body.heightM);
 const blockers=slice.map(s=>rect('qp-blocker',s.bounds,`data-blocker-id="${e(s.id)}" data-slice-min-h="${n(Math.max(s.bounds.min.h,floor.surfaceH))}" data-slice-max-h="${n(Math.min(s.bounds.max.h,floor.surfaceH+body.heightM))}"`)).join('');
 const reserved=f.local.reservedZones.map(z=>rect('qp-reserved',z.bounds,`data-zone-id="${e(z.zoneId)}" data-contents="[]"`)).join('');
 const leaders=callouts.map(c=>`<polyline class="qp-leader" data-callout-key="${c.key}" data-marker-point="${e(JSON.stringify(c.marker))}" points="${c.leader.map(p=>`${n(p.x)},${n(p.y)}`).join(' ')}"/>`).join('');
 const anchors=f.local.anchors.map((a,i)=>`<g data-anchor-id="${e(a.anchorId)}" data-local-point="${e(JSON.stringify(a.position))}" data-key="A${i+1}"><circle class="${a.bodyReady?'qp-anchor':'qp-landmark'}" cx="${n(x(a.position.x))}" cy="${n(y(a.position.y))}" r="4"/></g>`).join('');
 const ports=f.local.ports.map((p,i)=>{const nx=p.normal.x,ny=p.normal.y,dx=-ny*p.clearWidthM/2,dy=nx*p.clearWidthM/2,a=f.local.anchors.find(a=>a.anchorId===p.approachAnchorId);
  return `<g data-port-id="${e(p.portId)}" data-local-point="${e(JSON.stringify(p.position))}" data-key="P${i+1}">${line('qp-plane',x(p.position.x-dx),y(p.position.y-dy),x(p.position.x+dx),y(p.position.y+dy),'data-role="outer-plane"')}${line('qp-normal',x(p.position.x),y(p.position.y),x(p.position.x+nx*.4),y(p.position.y+ny*.4),`marker-end="url(#${id}-normal)" data-role="outward-normal"`)}${line('qp-approach',x(p.position.x),y(p.position.y),x(a.position.x),y(a.position.y),'data-role="inward-approach"')}</g>`;
 }).join('');
 const labels=callouts.map(c=>`<g data-label-key="${c.key}" data-label-source-id="${e(c.sourceId)}" data-label-box="${e(JSON.stringify(c.box))}"><rect class="qp-label-box" x="${c.box.x}" y="${c.box.y}" width="${c.box.width}" height="${c.box.height}"/><text class="qp-callout" x="${c.text.x}" y="${c.text.y}">${c.key}</text></g>`).join('');
 const path=f.local.paths[0],points=path.points.map(p=>`${n(x(p.x))},${n(y(p.y))}`).join(' ');
 const headrooms=[...new Set(f.local.ports.map(p=>p.clearHeightM))],widths=[...new Set(f.local.ports.map(p=>p.clearWidthM))];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="580" viewBox="0 0 1000 580" role="img" aria-labelledby="${id}-title ${id}-desc" data-form-id="${e(f.archetypeId)}" data-local-floor-h="${n(floor.surfaceH)}" data-origin-x="${n(ox)}" data-origin-y="${n(oy)}" data-pixels-per-metre="${n(scale)}" data-presentation-version="2" data-presentation-revision="2" data-minimum-css-width="1000">
<title id="${id}-title">${e(f.archetypeId)} — local query plan, fixed-scale v2 revision 2</title><desc id="${id}-desc">Finite query regions; local metre axes; 1.75 m body slice, separate declared headroom. Leaders connect exact projected positions to separate stable keys. Coincident points retain distinct identities in the adjacent key. No mesh, movement, campaign or source-entry proof.</desc>
<defs><marker id="${id}-normal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="#97422a"/></marker><marker id="${id}-path" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="#254d67"/></marker></defs>
<style>.qp-backdrop{fill:#f1e6cf}.qp-title{font:600 18px system-ui;fill:#33291f}.qp-small{font:14px system-ui;fill:#342f27}.qp-key{font:600 14px system-ui;fill:#33291f}.qp-callout{font:600 14px ui-monospace,monospace;fill:#302a22}.qp-label-box{fill:#f8f2df;stroke:#596d69;stroke-width:1}.qp-bounds{fill:none;stroke:#86765f;stroke-dasharray:4 4}.qp-support{fill:#c4bea4;stroke:#6a7359;stroke-width:1}.qp-blocker{fill:#6b4b3a;fill-opacity:.7;stroke:#513b31;stroke-width:.5}.qp-reserved{fill:none;stroke:#9a6f3b;stroke-dasharray:5 3;stroke-width:2}.qp-anchor{fill:#f8f2df;stroke:#305044;stroke-width:2}.qp-landmark{fill:#f8f2df;stroke:#305044;stroke-width:2;stroke-dasharray:2 1}.qp-plane{stroke:#335a76;stroke-width:3}.qp-normal{stroke:#97422a;stroke-width:2}.qp-approach{stroke:#335a76;stroke-dasharray:3 3;stroke-width:1.5}.qp-path{fill:none;stroke:#254d67;stroke-width:2;stroke-dasharray:6 3}.qp-leader{fill:none;stroke:#596d69;stroke-width:1;stroke-opacity:.8}.qp-axis{stroke:#3b3931;stroke-width:1.5}</style>
<rect class="qp-backdrop" width="1000" height="580"/>${t(24,30,f.archetypeId,'qp-title')}${t(24,55,`Local floor h=${decimal(floor.surfaceH)} m · x/y horizontal, h up · finite query regions`)}
${rect('qp-bounds',g.bounds,'data-role="bounds-outline-only"')}${supports}${blockers}${reserved}<polyline class="qp-path" points="${points}" marker-end="url(#${id}-path)" data-role="ordered-query-example" data-record-number="${n(path.recordNumber)}" data-local-points="${e(JSON.stringify(path.points))}"/>${leaders}${ports}${anchors}${labels}
${line('qp-axis',70,480,170,480)}${line('qp-axis',70,480,70,430)}${t(180,485,'+x local metres')}${t(35,420,'+y')}${line('qp-axis',300,480,300+scale,480)}${t(300,505,'1 m scale')}${t(620,80,'Point keys','qp-key')}
${t(720,115,'Body-height slice','qp-key')}${t(720,141,`h ∈ (${decimal(floor.surfaceH)}, ${decimal(floor.surfaceH+body.heightM)}) m`)}${t(720,165,`${slice.length}/${g.blockers.length} footprints`)}${t(720,189,`Body ${body.heightM} m; radius ${body.radiusM} m`)}
${t(720,235,'Separate lane declarations','qp-key')}${t(720,261,`Headroom: ${headrooms.map(h=>h.toFixed(1)).join(' / ')} m`)}${t(720,285,`Usable width: ${widths.join(' / ')} m`)}${t(720,309,'No full-headroom proof.')}
${t(720,355,'P: outer plane + normal','qp-key')}${t(720,381,'Dotted: inward approach')}${t(720,405,'A: separate anchor identities')}${t(720,429,'Dashed: empty reservation')}${t(720,453,`L01: one of ${f.local.paths.length} ordered paths`)}
${t(24,543,'Only finite support panels are filled. Blank gaps, water and exterior remain unsupplied.')}${t(24,567,'Query-only · no mesh/native render, source trigger, campaign position or movement trace.')}
</svg>\n`;
 const items=callouts.map(c=>{const coincident=c.sameProjectedPointKeys.filter(k=>k!==c.key);
  const info=c.kind==='anchor'?f.local.anchors.find(a=>a.anchorId===c.sourceId):f.local.ports.find(p=>p.portId===c.sourceId);
  const detail=c.kind==='anchor'?`${e(info.role)}; body ready: ${e(info.bodyReady)}; support ${code(info.supportId)}`:
   `outer normal ${code(JSON.stringify(info.normal))}; inward pad ${code(info.approachAnchorId)}; ${e(info.clearWidthM)} m wide × ${e(info.clearHeightM.toFixed(1))} m high; source entry: false`;
  return `<li data-legend-key="${c.key}"><strong>${c.key}</strong> · ${code(c.sourceId)}<br>${e(c.kind)} at ${code(pointText(c.localPoint))} m<br>${detail}${coincident.length?`<br>Same top-view point as ${e(coincident.join(', '))}; distinct identities/heights retained.`:''}</li>`;
 }).join('');
 const legend=`<section class="diagram-key-section" aria-label="Complete port and anchor key"><h3>Port and anchor key</h3><p>Keys follow the measured source order; the callout rail is sorted by projected y/x. Leaders move labels only. All point coordinates and identity rows remain unchanged.</p><ul class="diagram-key">${items}</ul></section>`;
 const wrapped=`<p id="${id}-hint" class="diagram-hint">Fixed-scale diagram: focus this scroll region and use Left/Right, or swipe horizontally. Text stays 14 CSS pixels at 100% zoom. Full port and anchor key follows below.</p><div class="query-plan-scroll" tabindex="0" role="region" aria-label="${e(f.archetypeId)} fixed-scale local query diagram" aria-describedby="${id}-hint">${svg}</div>${legend}`;
 return {path:`plans/form-${String(index+1).padStart(2,'0')}.svg`,svg,wrapped,layout:{archetypeId:f.archetypeId,canvas:ROOM_SET_REPORT_V2_PRESENTATION.canvas,cssScale:1,
  plottedFontPx:14,projection:{originX:ox,originY:oy,pixelsPerMetre:scale,localFloorId:floor.floorId,localFloorH:floor.surfaceH},
  bodySlice:{minH:floor.surfaceH,maxH:floor.surfaceH+body.heightM},declaredPortHeightsM:headrooms,callouts,
  boundsScope:ROOM_SET_REPORT_V2_PRESENTATION.layoutBoundsScope}};
}
const css=`code,figcaption,.small{font-size:14px}.query-plan-scroll{max-width:100%;overflow-x:auto;overflow-y:hidden;border:1px solid #968367;overscroll-behavior-x:contain}.query-plan-scroll>svg{display:block;width:1000px;min-width:1000px;max-width:none;height:580px}.query-plan-scroll:focus-visible{outline:3px solid #335d72;outline-offset:4px}.diagram-hint{font-size:14px}.diagram-key{display:grid;gap:8px;list-style:none;padding:0;font-size:14px}.diagram-key li{min-width:0;padding:10px;border:1px solid #ad9a7a;overflow-wrap:anywhere}.diagram-key code{font-size:14px}.diagram-key-section h3{margin-bottom:8px}@media(min-width:850px){.diagram-key{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
const tableCss=`.ordered-path-scroll{max-width:100%;overscroll-behavior-x:contain}.ordered-path-scroll table.local-paths{min-width:${ROOM_SET_REPORT_V2_PRESENTATION.orderedPathTable.minimumCssWidth}px}.ordered-path-scroll th:first-child,.ordered-path-scroll td:first-child,.ordered-path-scroll th:last-child,.ordered-path-scroll td:last-child{white-space:nowrap;overflow-wrap:normal}.ordered-path-scroll td:nth-child(3) code{white-space:nowrap;overflow-wrap:normal}.ordered-path-scroll:focus-visible{outline:3px solid #335d72;outline-offset:4px}`;
function replaceOnce(html,needle,value){need(html.split(needle).length===2,'Expected frozen v1 report structure.');return html.replace(needle,()=>value);}
function readablePathTables(html,forms){
 let count=0;
 // Change only the known v1 table container. Its semantic table/cells and every
 // source point string are retained as-is, after the shared presentation guard.
 const result=html.replace(/<details><summary>All ([0-9]+) ordered local path records<\/summary>(<p>[\s\S]*?<\/p>)<div class="table-wrap">(<table class="local-paths">[\s\S]*?<\/table>)<\/div><\/details>/g,(_all,records,intro,table)=>{
  const f=forms[count],id=`ordered-paths-${++count}-hint`;
  need(f&&Number(records)===f.local.paths.length,'Expected retained ordered-path table.');
  return `<details><summary>All ${records} ordered local path records</summary>${intro}<p id="${id}" class="small">Wide table: focus this region and use Left/Right, or scroll horizontally. Record/status words and each ordered point stay whole; producer row and point order are unchanged.</p><div class="table-wrap ordered-path-scroll" tabindex="0" role="region" aria-label="${e(f.archetypeId)} ordered local path records" aria-describedby="${id}">${table}</div></details>`;
 });
 need(count===forms.length,'Expected all six ordered-path tables.');return result;
}
/** Same guarded presentation boundary as v1; authentication stays in the factory/model. */
export function renderRoomSetComparisonV2(input){
 let v;try{v=copyRoomSetReportPresentation(input);}catch(error){if(error instanceof RoomSetReportError)throw error;if(error instanceof TypeError)throw new RoomSetReportError('Malformed comparison presentation.');throw error;}
 for(const f of v.forms)for(const a of f.local.anchors)need(typeof a.role==='string'&&a.role.length>0&&(a.supportId===null||typeof a.supportId==='string'&&a.supportId.length>0),'Retain plain anchor role/support identities for the v2 key.');
 const original=renderRoomSetComparison(v);
 const diagrams=v.forms.map((f,i)=>diagram(f,v.bodyProfile,i));let html=original.html;
 for(let i=0;i<6;i++)html=replaceOnce(html,original.plans[i].svg,diagrams[i].wrapped);
 html=readablePathTables(html,v.forms);
 html=replaceOnce(html,'<h1>Six measured forms</h1>','<h1>Six measured forms · readable v2, revision 3</h1><p class="warning">Opt-in presentation v2, revision 3. Ordered-path tables have labelled keyboard scrolling; diagrams retain their exact revision-2 bytes. Earlier reports are preserved. Browser checks remain separately recorded acceptance evidence.</p>');
 html=replaceOnce(html,'</head>',`<style>${css}${tableCss}</style></head>`);
 html=replaceOnce(html,'<title>Six measured forms · offline query comparison</title>','<title>Six measured forms · readable query comparison v2 revision 3</title>');
 return freeze({html,plans:diagrams.map(({path,svg})=>({path,svg})),layouts:diagrams.map(d=>d.layout)});
}
