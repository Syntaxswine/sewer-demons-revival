// Read-only reproduction check; selection is a deliberate task-owned action.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {encodeRepairValue} from 'sewer-demons-revival/mesh-repair';import {fixedC30} from './fixed-c30.mjs';import {firstPacket} from './first-packet.mjs';
const packet=firstPacket(fixedC30()),text=encodeRepairValue(packet)+'\n';
if(process.argv.includes('--check'))assert.equal(text,readFileSync(new URL('../../docs/mesh-repair/first/c30.json',import.meta.url),'utf8'));
else if(process.argv.length!==2)throw Error('Use --check, or no arguments for JSON stdout.');
process.stdout.write(process.argv.includes('--check')?JSON.stringify({checked:true,bytes:Buffer.byteLength(text),summary:packet.summary})+'\n':text);
