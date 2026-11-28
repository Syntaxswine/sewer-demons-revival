import {byteLength as __browserByteLength} from "../../apps/hellmouth-playtest/platform.mjs";
import {copy, requireThat} from '../campaign/data.mjs';
export const NATIVE_PROFILE = 'hellmouth-authored-aabb-route-v1';
export const SLIDING_NATIVE_PROFILE = 'hellmouth-authored-disc-slide-route-v1';
export const BODY_PROFILE = Object.freeze({id:'human-standing-175-v1',heightM:1.75,radiusM:0.25,speedMps:2.4});
export const MAX_SAVE_BYTES = 8_000_000;
export const MAX_RECEIPTS = 4096;
export const MAX_SLIDING_RECEIPTS = 12288;
export const fields = (value, keys, code) => requireThat(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).sort().join('|') === keys.slice().sort().join('|'),code);
export const POINT_TOLERANCE=1e-7;
export const pointIn = (point, bounds, epsilon=POINT_TOLERANCE) => ['x','y','h'].every(axis=>point[axis]>=bounds.min[axis]-epsilon && point[axis]<=bounds.max[axis]+epsilon);
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h);
export const pathLength = path => path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0);
export function checkedCommand(value, context) {
  requireThat(__browserByteLength(JSON.stringify(value) || '') <= 2048,'COMMAND_BUDGET');
  const command=copy(value);
  fields(command,['commandId','runId','worldId','mapId','bindingDigest','stateRevision','kind','payload'],'COMMAND_FIELDS');
  requireThat(typeof command.commandId==='string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(command.commandId) && Number.isSafeInteger(command.stateRevision) && command.stateRevision>=0,'COMMAND_FIELDS');
  requireThat(['runId','worldId','mapId','bindingDigest'].every(key=>command[key]===context[key]),'COMMAND_CONTEXT');
  requireThat(['walk','interact','advance-traversal'].includes(command.kind),'UNSUPPORTED_ACTION');
  const payload=command.payload;
  if(command.kind==='interact') {
    fields(payload,['actionId'],'COMMAND_PAYLOAD');
    requireThat(typeof payload.actionId==='string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(payload.actionId),'COMMAND_PAYLOAD');
  } else {
    fields(payload,command.kind==='walk'?['direction','seconds']:['seconds'],'COMMAND_PAYLOAD');
    requireThat(Number.isFinite(payload.seconds) && payload.seconds>0 && payload.seconds<=0.25,'COMMAND_SECONDS');
    if(command.kind==='walk') {
      fields(payload.direction,['x','y'],'COMMAND_DIRECTION');
      const {x,y}=payload.direction, length=Math.hypot(x,y);
      requireThat(Number.isFinite(x) && Number.isFinite(y) && length>0 && length<=1,'COMMAND_DIRECTION');
    }
  }
  return command;
}
// A declared portal plane is distinct from an art seam. Endpoint equality is
// handled using the current source place, so stopping/retrying at a plane is quiet.
export function crossedPortals(portals, from, to, floorId) {
  const epsilon=POINT_TOLERANCE, result=[];
  for(const portal of portals) {
    if(portal.floorId!==floorId) continue;
    const signed=p=>(p.x-portal.point.x)*portal.normal.x+(p.y-portal.point.y)*portal.normal.y;
    const a=signed(from),b=signed(to),delta=b-a;
    if(delta===0) continue;
    const direction=delta>0?1:-1;
    if(direction===1 ? !(a<=epsilon && b>=-epsilon) : !(a>=-epsilon && b<=epsilon)) continue;
    const t=Math.min(1,Math.max(0,-a/delta));
    const at=Object.fromEntries(['x','y','h'].map(axis=>[axis,from[axis]+(to[axis]-from[axis])*t]));
    if(pointIn(at,portal.bounds)) result.push({portal,direction,t});
  }
  requireThat(result.length<=8,'PASSAGE_CROSSING_BUDGET');
  return result.sort((a,b)=>a.t-b.t || a.portal.id.localeCompare(b.portal.id));
}
export function canReachAnchor(actor, anchor) {
  return !actor.traversal && actor.floorId===anchor.floorId && pointIn(actor.position,anchor.approachBounds) &&
    distance({...actor.position,h:actor.position.h+anchor.originHeightM},anchor.position)<=anchor.reachM+1e-7;
}
