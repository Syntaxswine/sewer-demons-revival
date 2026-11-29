import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getReviewedRoomSetInput} from 'sewer-demons-revival/room-library';
import {ROOM_SET_NATIVE_FORM_IDS} from 'sewer-demons-revival/room-library/set';
import {roomSetNativeSpec,nativePrecedingEffectIds} from '../../packages/room-library/set-native-spec.mjs';
const ledger=getReviewedRoomSetInput().library.sourceLedger;
const sump=roomSetNativeSpec({archetypeId:'dry-service-cell.sump-vaulted'});

test('Sump retains the two exact incoming SluiceFork action records, not the combat or entry-label records',()=>{
  const wanted=['TheSluiceFork:effect:1','TheSluiceFork:effect:3'];
  const actual=sump.sourceContext.sourceEffects.filter(e=>e.passageId==='TheSluiceFork');
  assert.deepEqual(actual,ledger.sourceEffects.filter(e=>wanted.includes(e.effectId)));
  assert.deepEqual(actual.map(e=>({id:e.effectId,macro:e.macro,source:e.source,conditions:e.conditions,trigger:e.trigger,line:e.line})),[
    {id:wanted[0],macro:'set',source:'$coins to $coins - 12',conditions:['not ($sumpVaultLooted)','$coins gte 12'],trigger:'action',line:950},
    {id:wanted[1],macro:'corrupt',source:'"legL" "filth" 16',conditions:['not ($sumpVaultLooted)','not (setup.has("waders"))'],trigger:'action',line:959}
  ]);
  assert.equal(sump.guarantees.storyExecuted,false);assert.equal(sump.guarantees.sourceEntryBound,false);
});

test('preceding effect association is scoped and refuses ambiguity rather than importing same-text records',()=>{
  // Test-only extra records exercise the resolver, not a selected native input.
  const exit=ledger.sourceExits.find(e=>e.exitId==='TheSluiceFork:exit:2'),effect=ledger.sourceEffects.find(e=>e.effectId==='TheSluiceFork:effect:1');
  const unrelated=[{...effect,effectId:'test-only:other-passage',passageId:'Elsewhere'},{...effect,effectId:'test-only:entry',trigger:'entry'},{...effect,effectId:'test-only:earlier-action',line:946},{...effect,effectId:'test-only:later-action',line:951},{...effect,effectId:'test-only:other-branch',conditions:[]}];
  assert.deepEqual([...nativePrecedingEffectIds({...ledger,sourceEffects:[...ledger.sourceEffects,...unrelated]},[exit],[])],[effect.effectId]);
  const ambiguous={...effect,effectId:'test-only:ambiguous-action'};
  assert.throws(()=>nativePrecedingEffectIds({...ledger,sourceEffects:[...ledger.sourceEffects,ambiguous]},[exit],[]),e=>e.code==='ROOM_SET_NATIVE_ACTION_CONTEXT');
});

test('all five other form definitions keep every pure field of their fixed full evidence across four turns',()=>{
  for(const [i,id]of ROOM_SET_NATIVE_FORM_IDS.entries())if(id!=='dry-service-cell.sump-vaulted'){
    const {definitions}=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/native-set-full/set-form-'+i+'-checkpoints.json',import.meta.url),'utf8'));
    for(const d of definitions){const current=roomSetNativeSpec(d.request);for(const[k,v]of Object.entries(current))assert.deepEqual(v,d[k],id+':'+k);}
  }
});
