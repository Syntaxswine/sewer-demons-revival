// One-shot isolated regression. Strict rejection mode makes later failures
// observable as a nonzero child exit, not just a synchronous assertion.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReviewedRoomSetStore} from 'sewer-demons-revival/room-library';
const saved=readFileSync(new URL('../../source/room-library/evidence/a5-six/packet.json',import.meta.url),'utf8');
const mode=process.argv[2];let reads=0;
const callbacks={
  resolved:()=>Promise.resolve(true),
  rejected:()=>Promise.reject(new Error('test-only-rejected-write')),
  'async-rejected':async()=>{throw new Error('test-only-async-write');},
  'later-rejected':()=>new Promise((resolve,reject)=>setTimeout(()=>reject(new Error('test-only-later-write')),0)),
  'shadowed-rejected':()=>{const p=Promise.reject(new Error('test-only-shadowed-write'));for(const name of ['then','catch'])Object.defineProperty(p,name,{get(){reads++;throw new Error('test-only-overridden-observer');}});return p;},
  thenable:()=>Object.defineProperty({},'then',{get(){reads++;throw new Error('test-only-thenable-getter');}})
};
assert.ok(Object.hasOwn(callbacks,mode));
const store=createReviewedRoomSetStore({saved,persist:callbacks[mode]}),result=store.load(saved);
assert.equal(result.ok,false);assert.equal(result.code,'PERSISTENCE_REFUSED');assert.equal(store.save(),saved);
await new Promise(resolve=>setTimeout(resolve,10));
await new Promise(resolve=>setImmediate(resolve));
assert.equal(store.save(),saved);assert.equal(reads,0);
console.log(JSON.stringify({mode,code:result.code,eventLoopContinued:true,acceptedSaveStillUnchanged:true,observerGettersRead:reads}));
