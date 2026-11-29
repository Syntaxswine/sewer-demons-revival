// File buffers only. Never expand complete unequal worlds/images in diagnostics.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export function assertBindingMatrixBytes(actual,expected,path){
 if(actual.equals(expected))return;
 const sha=b=>createHash('sha256').update(b).digest('hex');
 assert.fail('Byte drift: '+path+'; actual '+actual.length+' B/'+sha(actual)+'; expected '+expected.length+' B/'+sha(expected));
}
