/** Reproduce a text-only review of the fixed accepted C6.1 TEST-ONLY packet. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {validateRoomLibrary,validateRoomAssembly,assembleCampaignRooms,canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectAssemblyReview,compareAssemblyReviews,renderAssemblyReport} from '../../packages/room-review/index.mjs';
import {loadFixedC6Fixture,C6_PRODUCER_COMMIT,U4_INPUT_BASELINE,sha256} from './c6-fixture-input.mjs';
const directory=new URL('../../docs/ui/room-review/c6-1-test-only/',import.meta.url);
const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try {
  const args=process.argv.slice(2);
  assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-c6-fixture.mjs [--check]');
  const check=args.length===1,{packet,producerReport,files}=loadFixedC6Fixture();
  const inputs={world:packet.world,library:packet.library};
  validateRoomLibrary(inputs.library);validateRoomAssembly(packet.assembly,inputs);
  const variant=assembleCampaignRooms({...inputs,seed:'variation-0'});
  validateRoomAssembly(variant,inputs);
  assert.equal(variant.assemblyId,'assembly:c77af24259c59b4975517e5e8b7f81a76511f705abfdfa7c5ca001a6c2a2de8f');
  const projected=projectAssemblyReview(packet),compared=compareAssemblyReviews(packet,{...inputs,assembly:variant});
  assert.equal(projected.ok,true,JSON.stringify(projected.error));assert.equal(compared.ok,true,JSON.stringify(compared.error));
  const view=projected.view,comparison=compared.view;
  assert.deepEqual(comparison.totals,{changes:10,sourceIdentityChanges:0});
  assert.equal(view.totals.canonicalPlaces,187);assert.equal(view.totals.sourceReferences,187);
  assert.equal(view.totals.sourceDispositionsDeclared,245);assert.equal(view.totals.sourceExits,688);assert.equal(view.totals.dynamicExits,42);
  const placements=a=>a.instances.map(i=>({physicalLocationId:i.physicalLocationId,position:i.position,quarterTurn:i.quarterTurn,chunkId:i.chunkId,floorBindings:i.floorBindings}));
  const provenance={
    schemaVersion:1,profile:'u4-fixed-c6-fixture-review-v1',scope:'test-only',
    label:'Development review of the accepted C6.1 TEST-ONLY producer fixture. Two rectangular bays; no adopted A5 geometry, rendered mesh, SDK provider or authored gameplay.',
    producerCommit:C6_PRODUCER_COMMIT,adoptedBaseline:U4_INPUT_BASELINE,
    inputHashPolicy:'SHA256 of fixed UTF-8/LF Git blob text. Only Git Windows-checkout CRLF is normalized; JSON content and both original seeds are unchanged.',
    inputFiles:files,
    world:{worldId:packet.world.worldId,seed:packet.world.seed},libraryId:packet.library.libraryId,
    originalAssembly:{assemblyId:packet.assembly.assemblyId,seed:packet.assembly.seed,placements:placements(packet.assembly)},
    comparisonAssembly:{assemblyId:variant.assemblyId,seed:variant.seed,canonicalCompleteSHA256:sha256(canonicalRoomData(variant)),placements:placements(variant)},
    sourceAccounting:{selectedReferences:187,canonicalPlaces:187,passageDispositions:245,sourcePassages:245,campaignPlacePassages:205,sourceExits:688,dynamicExits:42,sourceEffects:950,campaignRoutes:544},
    perLevel:view.levels.map(l=>({levelId:l.levelId,title:l.title,canonicalPlaces:l.canonicalPlaceCount,boundPlaces:l.boundPlaceCount,outgoing:l.outgoingRouteCounts})),
    queryEvidence:{...producerReport.geometry,boundDirectedPaths:view.routes.filter(r=>r.status==='bound').length,pathMeaning:producerReport.pathMeaning,limits:packet.assembly.limits},
    diagnostics:{producer:view.totals.producerDiagnostics,reviewTotal:view.totals.diagnostics},
    comparison:{...comparison.totals,placeChanges:comparison.changes.filter(c=>c.kind==='place').length,routeContextChanges:comparison.changes.filter(c=>c.kind==='route').length,
      note:'Two bound route paths and six still-unbound endpoint-context rows differ. Changed endpoint metadata is not an additional connection.'},
    limitations:[
      'The actual fixed producer input is a labelled test fixture; its bay does not stand in for accepted LimeVault/A5 geometry.',
      'World routes (544), full source exits (688), dynamic exits (42) and passage dispositions (245) are distinct ledgers, not geometric door counts.',
      'geometryPath is an ordered conservative query witness in assembly metres. physicalFloorId and endpoint chunk/local-floor records are declared references, not SDK movement or a source-entry trigger.',
      'Projection checks consumed shapes/references; the offline capture separately calls public C6 validators. Neither constitutes installed native validation, rendered-geometry proof or gameplay.',
      'Complete development knowledge is separate from the spoiler-safe player overmap. No travel, gates, items, story effects or phone/Pages changes.',
      'No images or active browser content. Static text output has not been visually or browser-layout reviewed.',
    ],
  };
  const provenanceBlock=`<section><h2>Fixed TEST-ONLY producer provenance</h2><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${escape(JSON.stringify(provenance,null,2))}</pre></section>`;
  const html=v=>renderAssemblyReport(v).replace('</header>',`</header>${provenanceBlock}`);
  const outputs=[{path:'overview.html',text:html(view)},{path:'seed-comparison.html',text:html(comparison)}];
  const receipt={...provenance,outputs:outputs.map(({path,text})=>({path,gitLFBytes:Buffer.byteLength(text,'utf8'),sha256:sha256(text)}))};
  outputs.push({path:'provenance.json',text:JSON.stringify(receipt,null,2)+'\n'});
  if(!check)mkdirSync(directory,{recursive:true});
  // Compute and validate all output before any write. Never write source fixtures.
  for(const output of outputs){const target=new URL(output.path,directory);
    if(check)assert.equal(readFileSync(target,'utf8').replace(/\r\n/g,'\n'),output.text,`Retained report differs: ${output.path}`);
    else writeFileSync(target,output.text,'utf8');
  }
  process.stdout.write(JSON.stringify({ok:true,mode:check?'check':'write',scope:'test-only',outputDirectory:'docs/ui/room-review/c6-1-test-only',sourceAccounting:receipt.sourceAccounting,comparison:receipt.comparison,outputs:receipt.outputs})+'\n');
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:String(error.message)})+'\n');process.exitCode=1;}
