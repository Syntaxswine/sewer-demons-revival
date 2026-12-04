// TEST ONLY: induce the second staged result-file write failure in an owned consumer.
// Never packed or used by the normal CLI. Geometry and caller inputs are untouched.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join,sep} from 'node:path';
import {syncBuiltinESMExports,registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=fs.realpathSync(process.cwd()),prefix=join(root,'tmp','mesh-repair-generate-');
const original=fs.writeFileSync;let resultWrites=0;
fs.writeFileSync=function(path,...args){
 if(typeof path==='string'&&path.startsWith(prefix)&&path.endsWith('.result.json')&&++resultWrites===2)throw Error('TEST_ONLY_OUTPUT_FAILURE');
 return original.call(this,path,...args);
};
syncBuiltinESMExports();
registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:'))assert.ok(fs.realpathSync(fileURLToPath(result.url)).startsWith(root+sep));return result;}});
