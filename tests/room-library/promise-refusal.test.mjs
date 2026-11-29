import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
for(const mode of ['resolved','rejected','async-rejected','later-rejected','shadowed-rejected','thenable'])test('synchronous room-set persistence refuses '+mode+' without escaping rejection or changing accepted save',()=>{
  const output=execFileSync(process.execPath,['--unhandled-rejections=strict',fileURLToPath(new URL('promise-refusal-child.mjs',import.meta.url)),mode],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:20000});
  assert.deepEqual(JSON.parse(output),{mode,code:'PERSISTENCE_REFUSED',eventLoopContinued:true,acceptedSaveStillUnchanged:true,observerGettersRead:0});
});
