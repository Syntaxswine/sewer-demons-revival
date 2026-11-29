// Complete source-bound TEST-ONLY catalogue. No accepted A5 geometry is used.
import exampleJSON from './examples/test-only-bay.json' with {type:'json'};
import {roomSourceIndex,sourceLedger} from '../../packages/room-library/index.mjs';
export function createTestOnlyCatalogue(){
  const example=structuredClone(exampleJSON),roots=new Map([['TheLimeVault',[{sourceExitId:'TheLimeVault:exit:0',portId:'far'},{sourceExitId:'TheLimeVault:exit:1',portId:'near'}]],
    ['TheDeadLetterDrain',[{sourceExitId:'TheDeadLetterDrain:exit:0',portId:'far'},{sourceExitId:'TheDeadLetterDrain:exit:1',portId:'near'}]]]);
  return {design:{schemaVersion:1,profile:'room-archetypes-v1',libraryVersion:'test-only-0.1',catalogueDigest:sourceLedger.catalogueDigest,artSelectionCommit:roomSourceIndex.artSelectionCommit,
    evidence:{kind:'test-only',label:'Schema/ledger fixture only; neither measured A5 forms nor a playable campaign.',authoringCommit:null},
    materialProfiles:Array.from({length:9},(_,i)=>({levelId:'L'+(i+1),profileId:'test-only.material.'+(i+1),label:'Test-only material assignment L'+(i+1),roles:['floor','wall','ceiling']})),
    archetypes:[example.archetype],contentBindings:roomSourceIndex.artReferences.map(a=>({contentId:a.contentId,passageIds:[...a.passageIds],physicalLocationId:a.physicalLocationId,
      archetypeId:roots.has(a.contentId)?example.archetype.archetypeId:null,
      status:a.physicalLocationId!==a.contentId?'co-located':roots.has(a.contentId)?'archetype':['Hellmouth','TheArrivals','TheThroat'].includes(a.contentId)?'protected-native':'requires-special',
      reason:'Test-only fixture; unresolved/special/protected geometry is not substituted.',storyAnchorId:roots.has(a.contentId)?'story.main':null,portBindings:roots.get(a.contentId)||[]})),
    relations:[],unresolved:[]},geometryFiles:{[example.archetype.geometryRef.path]:example.geometryUTF8}};
}
