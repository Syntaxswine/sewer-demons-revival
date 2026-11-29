import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import * as api from 'sewer-demons-revival/room-library/bindings/catalogue';
import {canonicalRoomData,ROOM_LIMITS} from 'sewer-demons-revival/room-library';
import {runCatalogueAssertions} from './binding-catalogue-checks.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
function metrics(value){let nodes=0,depth=0;function visit(v,d){nodes++;depth=Math.max(depth,d);if(v&&typeof v==='object')Object.values(v).forEach(c=>visit(c,d+1));}visit(value,0);return{nodes,depth};}
export function runCatalogueScenario(write){
 const d=api.getRoomBindingCatalogue(),artifacts=[];
 function emit(path,value){const text=api.encodeRoomBindingCatalogueArtifact(value),restored=api.decodeRoomBindingCatalogueArtifact(text);assert.equal(api.encodeRoomBindingCatalogueArtifact(restored),text);const bytes=Buffer.byteLength(text),m=metrics(value);assert.ok(bytes<=ROOM_LIMITS.bytes&&m.nodes<=ROOM_LIMITS.nodes&&m.depth<=ROOM_LIMITS.depth);artifacts.push({path,artifactId:value.artifactId,bytes,sha256:sha(text),...m});write(path,text);}
 emit('descriptor.json',d);d.templates.forEach((r,i)=>emit('template.'+String(i).padStart(2,'0')+'.json',api.createRoomBindingTemplateEvidence(r.archetypeId)));d.roots.forEach((r,i)=>emit('view.'+String(i).padStart(2,'0')+'.json',api.createRoomBindingSourceView(r.contentId)));
 const checks=runCatalogueAssertions(),report={schemaVersion:1,profile:'room-binding-catalogue-public-scenario-v1',descriptorId:d.artifactId,input:d.input,coverage:d.currentCoverage,sourceCoverage:d.sourceCoverage,sourceLedgerDigest:d.sourceLedgerDigest,templates:d.templates,roots:d.roots,totals:d.totals,artifacts,costs:{currentArtifacts:artifacts.length,currentArtifactBytes:artifacts.reduce((n,r)=>n+r.bytes,0),largestArtifactBytes:Math.max(...artifacts.map(r=>r.bytes)),largestArtifactNodes:Math.max(...artifacts.map(r=>r.nodes)),maximumDepth:Math.max(...artifacts.map(r=>r.depth)),inputBytes:d.input.bytes,queryUTF8CopiesInInput:1,queryUTF8CopiesInCurrentArtifacts:0,canonicalNewGeometryBytes:0,limits:ROOM_LIMITS},checks,sourceEvents:[],guarantees:d.guarantees};const text=JSON.stringify(report,null,2)+'\n';canonicalRoomData(text);write('report.json',text);return report;
}
