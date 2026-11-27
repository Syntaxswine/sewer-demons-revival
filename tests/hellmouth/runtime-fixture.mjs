// Test-only geometry for transactions/API semantics. Never production art evidence.
import {createWorld} from '@nautilus-engine/core/world';
import {bindHellmouthDefinition} from '../../packages/hellmouth/runtime.mjs';
const box=(x0,y0,h0,x1,y1,h1)=>({min:{x:x0,y:y0,h:h0},max:{x:x1,y:y1,h:h1}});
const world=createWorld({id:'test-only-hellmouth-kernel',name:'Test-only kernel geometry',widthM:20,depthM:20,floorCount:3,storyHeightM:1,groundHeightM:2,heightM:8});
world.surfaces=[
  ['main','floor-2',box(1,1,4,18,8.5,4)],['turn','floor-1',box(3,11.5,3,5,13,3)],['low','floor-0',box(7.5,11.5,2,8.5,12.5,2)]
].map(([id,floorId,bounds])=>({id,floorId,bounds,role:'floor',supports:true,supportFloorId:floorId}));
world.surfaces.push(...[['wall',box(6,1,4,6.1,3,6.5)],['low-beam',box(3.5,5.5,5.6,4.5,5.8,6)]].map(([id,bounds])=>({id,floorId:'floor-2',bounds,role:'solid',supports:false,supportFloorId:null})));
const portal=(id,point,normal,positivePlaceId,forwardExitId,backExitIds)=>({id,point,normal,floorId:'floor-2',bounds:box(1,1,4,18,8.5,4),negativePlaceId:'place:Hellmouth',positivePlaceId,forwardExitId,backExitIds});
const landing=(floorId,surfaceId,x,y,h)=>({floorId,surfaceId,position:{x,y,h}});
const route=(id,label,from,to,path)=>({id,label,from,to,path,widthM:1,clearanceM:2,bidirectional:true,reachM:0.4});
export const fixtureDefinition={mapId:'test-only-hellmouth-kernel',world,spawn:landing('floor-2','main',4,4,4),boundaries:[],
  anchors:[{actionId:'Hellmouth:learn-inscription',floorId:'floor-2',position:{x:4,y:4,h:5.4},approachBounds:box(3.5,3.5,4,4.5,4.5,4),reachM:1,originHeightM:1.4}],
  passages:[portal('side',{x:10,y:4,h:4},{x:1,y:0},'place:TheArrivals','Hellmouth:exit:2',['TheArrivals:exit:0','TheArrivals:exit:2']),portal('rear',{x:4,y:7,h:4},{x:0,y:1},'place:TheThroat','Hellmouth:exit:0',['TheThroat:exit:2'])],
  stairRoutes:[route('flight-a','First stair flight',landing('floor-2','main',4,8,4),landing('floor-1','turn',4,12,3),[{x:4,y:8,h:4},{x:4,y:8.9,h:4},{x:4,y:11.1,h:3},{x:4,y:12,h:3}]),
    route('flight-b','Second stair flight',landing('floor-1','turn',4,12,3),landing('floor-0','low',8,12,2),[{x:4,y:12,h:3},{x:5.5,y:12,h:3},{x:7.2,y:12,h:2},{x:8,y:12,h:2}])]
};
export const createFixtureHost=bindHellmouthDefinition(fixtureDefinition);
