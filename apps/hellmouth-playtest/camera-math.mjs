// Presentation only: confirmed query x/y/h -> Three x/h/y. No actor, clock,
// source entry, collision response or traversal authority is created here.
export const CAMERA_PROFILE=Object.freeze({eyeHeightM:1.60,verticalFovDeg:70,nearM:.04,farM:80,pitchLimitRad:Math.PI*5/12,radiansPerPixel:.003});
const finite=value=>Number.isFinite(value);
export function lookFrom(current,{dx,dy}) {
  if(!finite(dx)||!finite(dy)||!finite(current.yaw)||!finite(current.pitch))return current;
  const yaw=current.yaw-Math.max(-1000,Math.min(1000,dx))*CAMERA_PROFILE.radiansPerPixel;
  return {yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:Math.max(-CAMERA_PROFILE.pitchLimitRad,Math.min(CAMERA_PROFILE.pitchLimitRad,current.pitch-Math.max(-1000,Math.min(1000,dy))*CAMERA_PROFILE.radiansPerPixel))};
}
export function cameraRelative({x,y},yaw) {
  if(!finite(x)||!finite(y)||!finite(yaw)||Math.hypot(x,y)>1.000001)return {x:0,y:0};
  // Looking along +query-y is looking along +Three-z. The camera's screen
  // right is forward cross world-up: (-cos(yaw), 0, sin(yaw)).
  const result={x:-Math.cos(yaw)*x+Math.sin(yaw)*y,y:Math.sin(yaw)*x+Math.cos(yaw)*y};
  const length=Math.hypot(result.x,result.y),scale=Math.min(1,1/(length||1))*(1-Number.EPSILON*2);
  return {x:result.x*scale,y:result.y*scale};
}
export function cameraFrame(queryPosition,look) {
  const x=queryPosition.x,y=queryPosition.y,h=queryPosition.h+CAMERA_PROFILE.eyeHeightM;
  const ground=Math.cos(look.pitch);
  return {eye:{x,y:h,z:y},target:{x:x+Math.sin(look.yaw)*ground,y:h+Math.sin(look.pitch),z:y+Math.cos(look.yaw)*ground}};
}
