// Opt-in Hellmouth contact provider. Uses the reviewed SDK's public contact
// solver and world index, retaining its actual segments for source transactions.
import {compileWorld} from '@nautilus-engine/core/world';
import {createInteractionQueries} from '@nautilus-engine/core/interactions';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';
import {crossedPortals} from './protocol.mjs';

const bad=(code,reason)=>({ok:false,code,reason});
export const SLIDING_PROFILE='disc-slide-v1';
export function createHellmouthSlidingQueries(world,boundaries=[]) {
  const index=compileWorld(world),base=createInteractionQueries(world,{movementProfile:SLIDING_PROFILE});
  const limits=world.bounds;
  return Object.freeze({...base,
    move(value) {
      const {state,actor,from,to}=value;
      if(state.doors.length)return bad('MOVEMENT_BINDING_UNSUPPORTED','This map does not bind moving doors.');
      if(Math.abs(to.h-from.h)>1e-7)return bad('UNSUPPORTED_WALK_HEIGHT','Use the stairs to change height.');
      const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y);
      const bounds={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}};
      const shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM});
      const obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds));
      const initial=obstacles.find(obstacle=>contactOverlap(shape,obstacle));
      if(initial)return bad('BLOCKED','The body overlaps '+initial.id+'.');
      const moved=moveWithContacts(shape,delta,obstacles);
      const segments=moved.segments.map(segment=>({from:{x:from.x+segment.from.x,y:from.y+segment.from.y,h:from.h},to:{x:from.x+segment.to.x,y:from.y+segment.to.y,h:from.h}}));
      for(const segment of segments) {
        // A semantic destination refusal is never retried as another direction.
        // Check the actual bent path before asking for support beyond the stop.
        for(const {portal,direction} of crossedPortals(boundaries,segment.from,segment.to,actor.floorId))
          if(direction===portal.outwardDirection)return bad('MAP_DESTINATION_UNSUPPORTED','The passage beyond this map is not yet connected.');
        const p=segment.to;
        if(p.x-actor.radiusM<0||p.y-actor.radiusM<0||p.h<limits.minHeightM||p.x+actor.radiusM>limits.widthM||p.y+actor.radiusM>limits.depthM||p.h+actor.heightM>limits.heightM)
          return bad('OUTSIDE_WORLD','Stay within the authored world.');
        // Public SDK walk validates full square swept-foot support and disc
        // contact/headroom for EACH accepted segment, not an endpoint chord.
        const checked=base.walk({...value,from:segment.from,to:segment.to});
        if(!checked.ok)return checked;
      }
      return {ok:true,position:{x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h},distanceM:moved.distanceM,contacts:moved.contacts,segments};
    }
  });
}
