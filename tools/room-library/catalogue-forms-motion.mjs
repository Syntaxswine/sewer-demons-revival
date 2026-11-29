// Actual public SDK parity plus independent exact segment measurements, proof-only.
import assert from 'node:assert/strict';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {compileWorld} from '@nautilus-engine/core/world';
import {createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {contactShape,boundsContactShape,moveWithContacts} from '@nautilus-engine/core/traversal';
import {auditFormSegment} from './catalogue-form-native-audit.mjs';
export const motionDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createCatalogueMotionEvidence(d,probe){
 const index=compileWorld(d.world),raw=createInteractionQueries(d.world,{movementProfile:'disc-slide-v1'}),box=createInteractionQueries(d.world),traces=[],laneTraces=[];
 raw.validateBindings(d.interactions);box.validateBindings(d.interactions);
 function step(active,actor,options){
  const before=canonicalRoomData(actor);let direct=null;const literal=walkActor(d.interactions,actor,options,{...raw,move:v=>{const result=raw.move(v);direct={from:v.from,to:v.to,result};return result;}}),result=active.walk(actor,options);
  assert.equal(canonicalRoomData(actor),before);assert.deepEqual(result.events,[]);
  if(result.ok){assert.equal(literal.ok,true,JSON.stringify({literal,result}));assert.deepEqual(result.actor,literal.actor);assert.deepEqual(result.movement,literal.movement);assert.equal(active.stand(result.actor).ok,true);
   const {from,to}=direct,delta={x:to.x-from.x,y:to.y-from.y},reach=motionDistance(from,to),shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM}),bounds={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}},solver=moveWithContacts(shape,delta,index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds))),segments=solver.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    assert.deepEqual(result.movement.contacts,solver.contacts);direct.publicSolver={...solver,absoluteSegments:segments};const committed=['x','y','h'].some(k=>result.actor.position[k]!==actor.position[k]);
    if(committed){assert.ok(Object.isFrozen(result.motion.segments));assert.deepEqual(result.motion.segments,segments);assert.deepEqual(segments[0].from,actor.position);assert.deepEqual(segments.at(-1).to,result.actor.position);for(let i=1;i<segments.length;i++)assert.deepEqual(segments[i-1].to,segments[i].from);}else{assert.equal(result.motion,undefined);assert.equal(result.actor.revision,actor.revision);}
    const independent=(result.motion?.segments??[]).map(s=>auditFormSegment(d.queryGeometry,s.from,s.to,actor.floorId,.25,1.75));assert.ok(independent.every(c=>c.roundClear));traces.push({actor,options,result,literalPublicWalk:{actor:literal.actor,movement:literal.movement},directPublicMove:direct,independent,solverCandidateCommitted:committed});
  }else{assert.equal(result.motion,undefined);traces.push({actor,options,result,literalPublicWalk:literal,directPublicMove:direct,admitted:false});}
  return result;
 }
 function to(active,actor,target,afterFirst){let n=0;
  while(motionDistance(actor.position,target)>1e-12){assert.ok(++n<=128);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),r=step(active,actor,{direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4,afterFirst?len/4.8:Infinity)});assert.equal(r.ok,true,JSON.stringify({target,r}));assert.ok(motionDistance(actor.position,r.actor.position)>1e-12,'Target path stalled');actor=r.actor;if(afterFirst){const v=afterFirst(actor);active=v.probe;actor=v.actor;afterFirst=null;}}
  assert.ok(motionDistance(actor.position,target)<=1e-12);assert.equal(actor.position.h,target.h);return actor;
 }
 function laneTo(actor,target){let n=0;while(motionDistance(actor.position,target)>1e-12){assert.ok(++n<=128);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),options={direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4)},r=walkActor(d.interactions,actor,options,box);assert.equal(r.ok,true,JSON.stringify({target,r}));assert.deepEqual(r.events,[]);const exact=auditFormSegment(d.queryGeometry,actor.position,r.actor.position,actor.floorId,actor.radiusM,actor.heightM);assert.equal(exact.clear,true,JSON.stringify(exact));laneTraces.push({actor,options,result:r,exact});actor=r.actor;}assert.ok(motionDistance(actor.position,target)<=1e-12);return actor;}
 return{step,to,laneTo,traces,laneTraces,raw,box};
}
