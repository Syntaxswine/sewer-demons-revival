// Test-only fixed native snapshots. This is a renderer/camera preparation view,
// not the production touch UI or a gameplay teleport API.
import {createHellmouthRenderer} from '../game/apps/hellmouth-playtest/renderer.mjs';
const canvas=document.querySelector('canvas'),assets=await (await fetch(new URL('../asset-manifest.json',import.meta.url))).json(),input=await (await fetch(new URL('./snapshots.json',import.meta.url))).json();
const snapshots=Array.isArray(input)?input:input.snapshots;if(!Array.isArray(snapshots)||!snapshots.length)throw Error('FIXED_SNAPSHOT_INPUT');
const scene=await createHellmouthRenderer({canvas,assets,baseURL:new URL('../game/',import.meta.url)});
addEventListener('pagehide',()=>scene.dispose(),{once:true});
let state=snapshots[0].snapshot,look={yaw:0,pitch:0};
function draw(){scene.draw(state.pose.position,look);}
const controls=document.createElement('aside');controls.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;padding:8px;background:#15120fe8;display:flex;gap:6px;flex-wrap:wrap;font:12px system-ui';
function select(label,options,change) {const wrapper=document.createElement('label'),field=document.createElement('select');wrapper.textContent=label+' ';field.setAttribute('aria-label',label);for(const [value,text] of options){const item=document.createElement('option');item.value=value;item.textContent=text;field.append(item);}field.addEventListener('change',()=>{change(field.value);draw();});wrapper.append(field);controls.append(wrapper);return field;}
select('Fixed frame',snapshots.map(s=>[s.id,s.id]),id=>{state=snapshots.find(s=>s.id===id).snapshot;});
select('Look direction',[['0','inward'],[String(Math.PI/2),'right'],[String(Math.PI),'back'],[String(-Math.PI/2),'left'],[String(Math.atan2(-.15,-.546)),'primer']],value=>{look.yaw=Number(value);});
select('Look pitch',[['0','level'],['49','up to primer'],['30','up 30°'],['-30','down 30°']],value=>{look.pitch=Number(value)*Math.PI/180;});document.body.append(controls);
globalThis.rendererFixture={
  inspect:()=>({snapshot:state,look,...scene.inspect()}),dispose(){scene.dispose();}
};
draw();addEventListener('resize',draw);document.querySelector('p').textContent='Fixed accepted Hellmouth camera — renderer preparation only';
