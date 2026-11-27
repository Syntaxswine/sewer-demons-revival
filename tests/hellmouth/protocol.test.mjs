import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedCommand,crossedPortals,canReachAnchor,BODY_PROFILE} from '../../packages/hellmouth/protocol.mjs';
const context={runId:'r',worldId:'w',mapId:'m',bindingDigest:'d'};
const command={...context,commandId:'one',stateRevision:0,kind:'walk',payload:{direction:{x:0,y:1},seconds:0.25}};
test('native input rejects context, fields and timestep violations before receipt handling',()=>{
  assert.deepEqual(checkedCommand(command,context),command);
  for(const change of [{mapId:'other'},{runId:'other'},{worldId:'other'},{bindingDigest:'other'},{extra:true},{commandId:'x/y'},{stateRevision:-1},
    {payload:{direction:{x:0,y:0},seconds:0.25}},{payload:{direction:{x:1,y:1},seconds:0.25}},
    ...[0,-1,0.251,Infinity].map(seconds=>({payload:{direction:{x:0,y:1},seconds}}))]) assert.throws(()=>checkedCommand({...command,...change},context));
  const clone=checkedCommand(command,context); clone.payload.direction.x=1; assert.equal(command.payload.direction.x,0);
});
test('continuous passage crossing is ordered, aperture/floor constrained, and bounded',()=>{
  const portal={id:'side',floorId:'main',point:{x:3,y:4,h:0},normal:{x:1,y:0},bounds:{min:{x:3,y:3,h:0},max:{x:3,y:5,h:0}}};
  const from={x:2.8,y:4,h:0},to={x:3.3,y:4,h:0};
  assert.equal(crossedPortals([portal],from,to,'main')[0].direction,1);
  assert.equal(crossedPortals([portal],to,from,'main')[0].direction,-1);
  assert.equal(crossedPortals([portal],from,to,'other').length,0);
  assert.equal(crossedPortals([portal],{...from,y:6},{...to,y:6},'main').length,0);
  assert.equal(crossedPortals([portal],to,to,'main').length,0);
  assert.equal(crossedPortals([portal],{...from,x:3+5e-8},{...to,x:3.01},'main').length,1); // Same tie window as restore regions.
  assert.equal(crossedPortals([portal],{...from,x:3-5e-10},{...to,x:3+5e-10},'main').length,1); // Real tiny crossing is not discarded.
  assert.throws(()=>crossedPortals(Array.from({length:9},(_,i)=>({...portal,id:String(i)})),from,to,'main'),{code:'PASSAGE_CROSSING_BUDGET'});
});
test('primer reach uses a declared upper-body origin and inward standing volume',()=>{
  const actor={...BODY_PROFILE,position:{x:-2.6,y:0.7,h:-0.1},floorId:'jaw',traversal:null};
  const anchor={position:{x:-3.3,y:0.49,h:2},floorId:'jaw',reachM:1.25,originHeightM:1.4,
    approachBounds:{min:{x:-2.9,y:0.3,h:-0.1},max:{x:-2.3,y:1.2,h:-0.1}}};
  assert.equal(canReachAnchor(actor,anchor),true); // Feet-to-anchor would incorrectly refuse.
  assert.equal(canReachAnchor({...actor,position:{x:-3.5,y:0.1,h:-0.1}},anchor),false);
  assert.equal(canReachAnchor({...actor,traversal:{}},anchor),false);
});
