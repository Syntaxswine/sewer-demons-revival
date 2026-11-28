import test from 'node:test';
import assert from 'node:assert/strict';
import {createMotionPresentation} from '../../apps/hellmouth-playtest/motion.mjs';
const context={runId:'run',worldId:'world',mapId:'map',bindingDigest:'binding',bodyProfileId:'human-standing-175-v1'};
const p=(x,y)=>({x,y,h:4}),view=(revision,position)=>({context,stateRevision:revision,pose:{position,floorId:'floor',motion:'idle',traversal:null}});
const previous=view(0,p(0,0)),current=view(1,p(.2,.2));
const packet=()=>({schemaVersion:1,context,stateRevision:1,commandId:'movement',segments:[{from:p(0,0),to:p(.2,0)},{from:p(.2,0),to:p(.2,.2)}]});
test('presentation follows the accepted bent polyline instead of its endpoint chord, without writing caller data',()=>{
  const presentation=createMotionPresentation(),input=packet();assert.equal(presentation.accept(input,previous,current,0),true);
  assert.deepEqual(presentation.position(current,25),p(.1,0));assert.deepEqual(presentation.position(current,50),p(.2,0));const threeQuarters=presentation.position(current,75);assert.equal(threeQuarters.x,.2);assert.ok(Math.abs(threeQuarters.y-.1)<1e-12);assert.equal(threeQuarters.h,4);
  input.segments[0].to.x=99;assert.deepEqual(presentation.position(current,25),p(.1,0));assert.deepEqual(presentation.position(current,100),current.pose.position);
});
test('stale/foreign/broken/vertical motion refuses; pause/load/new-run clearing returns only confirmed feet',()=>{
  for(const mutate of [v=>{v.context={...context,runId:'old-run'};},v=>{v.stateRevision=0;},v=>{v.segments[1].from.x=.1;},v=>{v.segments[0].to.h=4.1;},v=>{v.segments[0]=null;}]){
    const input=packet();mutate(input);const presentation=createMotionPresentation();assert.equal(presentation.accept(input,previous,current,0),false);assert.deepEqual(presentation.position(current,50),current.pose.position);
  }
  const presentation=createMotionPresentation();assert.equal(presentation.accept(packet(),previous,current,0),true);presentation.clear();assert.deepEqual(presentation.position(current,20),current.pose.position);
  assert.equal(presentation.accept(packet(),previous,{...current,pose:{...current.pose,motion:'traversing'}},0),false);
});
