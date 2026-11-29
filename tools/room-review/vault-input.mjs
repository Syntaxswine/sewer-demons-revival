/** Offline fixed-byte intake for the compact accepted first-vault review. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const VAULT_PRODUCER='07ed3fcde4bffcc2b018753b5c9d481533f543d7';
export const VAULT_BASELINE='c4ed2533dcb5bd6fee566ff29ead2c5fd1904ebd';
export const ART_COMMIT='99a453321b27103f3a2c590e74ccb62502a57869';
export const sha256=x=>createHash('sha256').update(x).digest('hex');
const HASHES={input:'3e2ebb80cf17c0bc26e4ff3d3b30995875c341f695d4acadbce6dd73debdd529',library:'37209bdcb10a8ecc3c2d5bc299330266db414e6bb0f5b35cc93226f7743518eb',world:'0f1fe0f1c50e562d2411ee0a6b1acb458b41990368ad54cf305e939127b443b6',assembly:'efc2836b0f39c47652607ee93b42925457ecfa76cddf153f11c23e1990a9bcb4','local-shell':'99046351a089fad93b32fb38061921beff557cff6f0b56cff48a976a52cee48c',report:'cedeab687239d61cbfe25ac46c91e5c48853745ee0115fad58c543ebfc69588c'};
export function loadFixedVault(){const data={},files=[];
 for(const [name,hash] of Object.entries(HASHES)){const path=`source/room-library/evidence/a5-first/${name}.json`,text=readFileSync(new URL(`../../${path}`,import.meta.url),'utf8').replace(/\r\n/g,'\n');if(sha256(text)!==hash)throw Error(`Fixed vault input mismatch: ${path}`);data[name]=JSON.parse(text);files.push({path,sha256:hash,gitLFBytes:Buffer.byteLength(text)});}
 if(JSON.stringify(data.library)!==JSON.stringify(data.input.library))throw Error('Input and separate library disagree.');
 return {packet:{input:data.input,world:data.world,assembly:data.assembly,local:data['local-shell'].local},producerReport:data.report,files};
}
