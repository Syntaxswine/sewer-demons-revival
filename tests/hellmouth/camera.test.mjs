import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_PROFILE,lookFrom,cameraRelative,cameraFrame} from '../../apps/hellmouth-playtest/camera-math.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test('phone camera uses the declared human eye and query-to-Three axis order without another translation',()=>{
  const pose={x:9.325,y:17.05,h:1.3},before=structuredClone(pose),look={yaw:0,pitch:0};
  const frame=cameraFrame(pose,look);
  near(frame.eye.x,9.325);near(frame.eye.y,2.90);near(frame.eye.z,17.05);near(frame.target.z,18.05);assert.deepEqual(pose,before);
  assert.equal(CAMERA_PROFILE.verticalFovDeg,70);assert.equal(CAMERA_PROFILE.eyeHeightM,1.60);
});
test('camera-relative forward/right and diagonal inputs retain length, full turn and native plane',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,7])for(const v of [{x:1,y:0},{x:0,y:1},{x:.3,y:.4},{x:Math.SQRT1_2,y:Math.SQRT1_2}]) {
    const moved=cameraRelative(v,yaw);assert.ok(Math.hypot(moved.x,moved.y)<=1);near(Math.hypot(moved.x,moved.y),Math.hypot(v.x,v.y));
  }
  near(cameraRelative({x:0,y:1},Math.PI/2).x,1);near(cameraRelative({x:1,y:0},Math.PI/2).y,1);
  near(cameraRelative({x:1,y:0},0).x,-1);
  assert.deepEqual(cameraRelative({x:Infinity,y:0},0),{x:0,y:0});assert.deepEqual(cameraRelative({x:2,y:0},0),{x:0,y:0});
});
test('look is independent bounded presentation, with right/down drags matching phone expectations',()=>{
  const initial={yaw:0,pitch:0},look=lookFrom(initial,{dx:100,dy:100});assert.deepEqual(initial,{yaw:0,pitch:0});near(look.yaw,-.3);near(look.pitch,-.3);
  assert.equal(lookFrom(initial,{dx:0,dy:10000}).pitch,-CAMERA_PROFILE.pitchLimitRad);assert.equal(lookFrom(initial,{dx:NaN,dy:0}),initial);
});
