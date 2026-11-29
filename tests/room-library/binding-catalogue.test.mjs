import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalogueAssertionCases} from '../../tools/room-library/binding-catalogue-checks.mjs';
for(const [name,run]of Object.entries(catalogueAssertionCases))test(name,run);
test('the complete retained packet has every declared bounded shard with exact bytes',()=>{
 const root=new URL('../../source/room-library/evidence/binding-catalogue/',import.meta.url),report=JSON.parse(readFileSync(new URL('report.json',root)));assert.equal(report.artifacts.length,34);assert.equal(readdirSync(root).length,35);for(const f of report.artifacts){const b=readFileSync(new URL(f.path,root));assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);assert.ok(f.bytes<=8_000_000&&f.nodes<=250_000&&f.depth<=28);}assert.equal(report.coverage.bindingViewEvidenceCount,17);assert.equal(report.costs.queryUTF8CopiesInCurrentArtifacts,0);assert.equal(report.totals.newRoutes,0);assert.deepEqual(report.sourceEvents,[]);
});
