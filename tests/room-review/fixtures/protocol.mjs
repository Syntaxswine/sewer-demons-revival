/** UI protocol fixture only. No accepted A5 geometry or production map. */
export const FIXTURE_NOTICE='UI PROTOCOL FIXTURE ONLY — no accepted room/native/gameplay evidence';
const sha='a'.repeat(64),digest='fixture-source-content';
const xyz=(x=0,y=0,h=0)=>({x,y,h});
export function fixture(seed='fixture-seed-a') {
  const rows=[['FixtureHall','L1','FixtureHall'],['FixtureDesk','L1','FixtureHall'],['FixtureRemote','L2','FixtureRemote'],['FixtureVentField','L9','FixtureVentField'],['FixtureVentRing','L9','FixtureVentField'],['FixtureVentLip','L9','FixtureVentRing']];
  const levels=Array.from({length:9},(_,i)=>({levelId:`L${i+1}`,title:`Fixture level ${i+1}`,band:i<3?'sewer':i<6?'between':'hell',places:[]}));
  for(const [name,level] of rows)levels[Number(level.slice(1))-1].places.push({placeId:`place:${name}`,contentId:name,passageIds:name==='FixtureDesk'?[name,'FixtureDeskAfter']: [name],tags:[],layout:{x:0,y:0}});
  const world={schemaVersion:1,worldId:`world:${seed}`,seed,contentDigest:digest,generatorVersion:'fixture-generator',generationProfile:'fixture-only',levels,routes:[
    {routeId:'route:cross',fromPlaceId:'place:FixtureHall',toPlaceId:'place:FixtureRemote',kind:'physical',gateId:'fixture:gate'},
    {routeId:'route:desk',fromPlaceId:'place:FixtureHall',toPlaceId:'place:FixtureDesk',kind:'story',gateId:null},
    {routeId:'route:vent',fromPlaceId:'place:FixtureVentField',toPlaceId:'place:FixtureVentLip',kind:'physical',gateId:null},
  ]};
  const artSelection={schemaVersion:1,profile:'accepted-room-art-reference-v1',artistCommit:'FIXTURE-ART-NOT-A5',catalogue:{contentDigest:digest},counts:{selected:6,sourcePassageDispositions:7},selected:rows.map(([name,level,physical])=>({contentId:name,levelId:level,physicalLocationId:physical,passageIds:levels.flatMap(l=>l.places).find(p=>p.contentId===name).passageIds,image:{path:`tests/room-review/fixtures/${name}.png`,sha256:sha},source:{commit:'FIXTURE-SOURCE',path:'fixture-only.txt',span:{startLine:1,endLine:2}}}))};
  const library={schemaVersion:1,libraryId:'library:fixture-only',libraryVersion:'fixture-v1',catalogueDigest:digest,artSelectionCommit:artSelection.artistCommit,
    materialProfiles:levels.map(l=>({levelId:l.levelId,profileId:`fixture-material:${l.levelId}`,label:`${FIXTURE_NOTICE} ${l.levelId}`,roles:['test-role']})),
    archetypes:[{archetypeId:'form:fixture',revision:1,levelIds:levels.map(l=>l.levelId),referenceContentIds:['FixtureHall','FixtureRemote'],geometryRef:{path:'tests/room-review/fixtures/not-native-geometry.json',sha256:sha},allowedQuarterTurns:[0,1,2,3],materialRoles:['test-role'],
      ports:[{portId:'near',kind:'walk',position:xyz(0,-1),normal:xyz(0,-1),clearWidthM:1,clearHeightM:2,supportId:'fixture-support',approachAnchorId:'inward'}],
      anchors:[{anchorId:'story',role:'story',position:xyz(),supportId:'fixture-support'},{anchorId:'future-item',role:'item-reserved',position:xyz(.5),supportId:'fixture-support'},{anchorId:'inward',role:'standing',position:xyz(0,-.5),supportId:'fixture-support'}],
      supports:[{id:'fixture-support',floorId:'fixture-floor',surfaceH:0,bounds:{min:xyz(-1,-1),max:xyz(1,1)}}],reservedZones:[],limits:[FIXTURE_NOTICE]}],
    contentBindings:rows.map(([name,,physical])=>({contentId:name,passageIds:artSelection.selected.find(r=>r.contentId===name).passageIds,physicalLocationId:physical,archetypeId:'form:fixture',status:physical===name?'archetype':'co-located',reason:FIXTURE_NOTICE})),relations:[{relationId:'fixture-alias',kind:'co-location',reason:FIXTURE_NOTICE}],unresolved:[{code:'fixture-only',message:FIXTURE_NOTICE}]};
  const roots=['FixtureHall','FixtureRemote','FixtureVentField'];
  const assembly={schemaVersion:1,profile:'room-assembly-v1',assemblyId:`assembly:${seed}`,worldId:world.worldId,seed,libraryId:library.libraryId,assemblerVersion:'fixture-assembler',bodyProfileId:'fixture-body',
    instances:roots.map((name,i)=>({instanceId:`instance:${name}`,archetypeId:'form:fixture',transform:{translation:xyz(i*10+(seed==='fixture-seed-a'?0:3)),quarterTurns:seed==='fixture-seed-a'?0:1}})),
    placeBindings:rows.map(([name])=>({placeId:`place:${name}`,contentId:name,passageIds:artSelection.selected.find(r=>r.contentId===name).passageIds,instanceId:`instance:${name==='FixtureDesk'?'FixtureHall':name.startsWith('FixtureVent')?'FixtureVentField':name}`,anchorId:'story',reason:FIXTURE_NOTICE})),
    routeBindings:[{routeId:'route:cross',status:'unbound',gateId:'fixture:gate',sourceExitId:'fixture:exit-cross',reason:'Fixture cross-level route has no connector.',diagnosticCodes:['fixture-unbound']},{routeId:'route:desk',status:'story-only',gateId:null,sourceExitId:'fixture:exit-desk',reason:FIXTURE_NOTICE},{routeId:'route:vent',status:'co-located',gateId:null,sourceExitId:'fixture:exit-vent',reason:FIXTURE_NOTICE}],
    diagnostics:[{code:'producer-fixture-only',message:FIXTURE_NOTICE,severity:'warning',routeIds:['route:cross'],placeIds:['place:FixtureHall'],levelIds:['L1','L2']}]};
  return {world,library,assembly,artSelection};
}
