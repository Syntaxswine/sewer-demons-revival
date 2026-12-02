"""First native bay review/costs/preservation; no engine registration claim."""
import hashlib,json,subprocess
from pathlib import Path
from PIL import Image
from common import *

def frozen():
 p=SRC/'frozen-inputs.json'
 if p.exists():result=read(p)
 else:
  raw=subprocess.run(['git','ls-tree','-r','-z',BASE,'--',*[r+'/room-archetypes' for r in ['art-source','assets','docs/art','tools/art']]],cwd=ROOT,capture_output=True,check=True).stdout
  files=[]
  for row in raw.split(b'\0'):
   if not row:continue
   meta,path=row.split(b'\t');mode,kind,oid=meta.decode().split();name=path.decode();need(kind=='blob','Frozen ordinary file')
   data=(ROOT/name).read_bytes();need(hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==oid,'Prior Artist raw bytes differ '+name)
   files.append(dict(path=name,gitBlobId=oid,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data)))
  result=dict(baselineCommit=BASE,files=files,policy='Every earlier Artist path, approved LV2 scene/correction and canonical kit remains exact.');dump(p,result)
 for r in result['files']:need(sha(ROOT/r['path'])==r['sha256'],'Earlier Artist path changed '+r['path'])
 return len(result['files'])

def costs():
 scene=read(OUT/'bay-v1.gltf');paths={OUT/'bay-v1.gltf'}
 for row in scene['buffers']+scene['images']:paths.add(OUT/row['uri'])
 buffers=[]
 for i,b in enumerate(scene['buffers']):
  merged=[]
  for lo,hi in sorted((v.get('byteOffset',0),v.get('byteOffset',0)+v['byteLength']) for v in scene['bufferViews'] if v['buffer']==i):
   if merged and lo<=merged[-1][1]:merged[-1][1]=max(hi,merged[-1][1])
   else:merged.append([lo,hi])
  active=sum(y-x for x,y in merged);need((OUT/b['uri']).stat().st_size==b['byteLength'],'Declared buffer bytes')
  buffers.append(dict(**ref(OUT/b['uri']),activeAccessorBackingBytes=active,unusedBackingBytes=b['byteLength']-active))
 images=[]
 for p in sorted(paths):
  if p.suffix=='.png':
   with Image.open(p) as im:images.append(dict(**ref(p),resolution=list(im.size),decodedPixelBytes=im.width*im.height*len(im.getbands())))
 manifest=read(OUT/'bay-v1.manifest.json');inventory=read(SRC/'bay-v1.source-inventory.json');metadata=[OUT/'bay-v1.manifest.json',OUT/'bay-v1.parts.json',*(ROOT/c['definition']['path'] for c in manifest['components'])]
 d=dict(scope='Exact encoded asset/JSON/source costs; no CPU/FPS/memory inference',phase='first-bay-only',
  visualReachableResources=[ref(p) for p in sorted(paths)],fullVisualReachableBytes=sum(p.stat().st_size for p in paths),buffers=buffers,images=images,
  nativeMetadata=[ref(p) for p in metadata],nativeMetadataBytes=sum(p.stat().st_size for p in metadata),
  editableSourceBytes=sum((ROOT/p).stat().st_size for p in inventory['sourcePaths']),
  reproductionCodeBytes=sum((ROOT/p).stat().st_size for p in inventory['toolPaths']),
  denseUniqueTriangles=sum(c['denseTriangles'] for c in manifest['components']),productionUniqueTriangles=sum(c['productionTriangles'] for c in manifest['components']),
  drawnTriangles=sum(scene['accessors'][p['indices']]['count']//3 for m in scene['meshes'] for p in m['primitives']),
  componentMetrics=manifest['components'],unusedMaterialResources=[ref(p) for p in sorted((OUT/'materials').glob('*.png')) if p not in paths],
  reviewPackaging='Every fixed-pack file, including generated review/proof/cost JSON, is measured separately by the raw Git pack manifest. External engine/renderer archives are required inputs, not hidden kit runtime bytes.',
  estimatedCpuOrFps=None,wholeRoomReuseProved=False)
 d['productionToDenseUniqueRatio']=d['productionUniqueTriangles']/d['denseUniqueTriangles'];dump(OUT/'bay-v1.costs.json',d);return d

def main():
 prior=frozen();manifest=read(OUT/'bay-v1.manifest.json');public=read(OUT/'bay-v1.public-proof.json');clearance=read(OUT/'bay-v1.clearance.json');vp=read(DOC/'bay-v1.view-provenance.json')
 for v in vp['views']:
  need(v['sourceScene']['sha256']==sha(OUT/'bay-v1.gltf'),'Rendered current scene identity')
  need(sha(ROOT/v['path'])==v['sha256'],'Rendered PNG identity')
 usage=dict(id=NAME,phase='representative-bay',units='metres',horizontalGridM=1,coordinateConversion=manifest['coordinateConversion'],bodyProfile=manifest['bodyProfile'],fullLaneProfile=manifest['laneProfile'],coreCommit=CORE_COMMIT,coreArchiveSha256=CORE_SHA,
  publicImports=['@nautilus-engine/core/parts','@nautilus-engine/core/world'],
  supportedOperations=['discover/open exact definitions','compile strict document','plain supported transform edit then public open','serialize/reopen/recompile','package-relative actual mesh/material loading'],
  requiredBindings=[dict(owner='Nautilus Editor',missing='Workshop library selection, edit/history and save/reopen UI'),dict(owner='Nautilus presentation/UI with Artist map',missing='Engine curved mesh/material presenter',actualInput='Separate glTF/component map plus mountH translation')],
  limits=['First four definitions/eight placed instances only; complete kit and neutral fixture remain pending.','No source action, rest/HP, exterior support, gameplay or performance adoption.','Headless plain-data edit is not a live workshop operation.'],
  consumer='node consume.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/bay-v1.manifest.json OUTPUT')
 dump(DOC/'bay-v1.usage.json',usage)
 dump(DOC/'bay-v1.intake.json',dict(phase='first-bay',corePinUnchanged=True,
  completed=[dict(step='Strict public definitions',evidence='Four exact versions and compiler locks'),dict(step='Installed isolated consumer',evidence='All465 installed archive files byte-checked outside source ancestry'),dict(step='Headless edit/save/reopen',evidence=public['supportedEdit']),dict(step='Actual offline meshes and populated clearance',evidence='33 imported meshes; ordinary and full lane separate')],
  pending=[dict(step='Workshop registry and editor commands/history',owner='Nautilus Editor',status='not implemented'),dict(step='Engine mesh/material presenter',owner='Nautilus presentation/UI with Artist map',actualUnsupportedInput=public['intakeGap']['unsupportedInput'],status='Strict gltf field refuses; separate actual visual map is provided, engine binding unimplemented'),dict(step='Complete kit and 4x4 neutral reuse fixture',owner='Artist',status='Next bounded phase after this local contract check'),dict(step='Game/native movement/performance/source entry',owner='Architect selects later integration',status='Not assigned or proved')]))
 (DOC/'NOTICE.md').write_text('''# Sources and notices

Original Artist construction and painterly materials for Sewer Demons Revival. Selected approved LV2 cloth streams and material masters keep their recorded original identities. No supplied photographs or outside-art pixels enter this kit.

Recovered story is separately identified in lime-source.json and the repository source/NOTICE.md; it is not generic part behavior. The external pinned Nautilus core retains its package NOTICE.md and provenance. No licensing or publication decision is changed by this technical handoff.
''',encoding='utf-8',newline='\n')
 (DOC/'USAGE.md').write_text(f'''# Native masonry/storage kit: first bay

This fixed checkpoint supplies four definitions and eight instances, not the complete eight-family kit or a new source-location binding. The later 4 x 12 m room and 4 x 4 m neutral fixture remain pending here.

The native floor is 1 x 1 m with a 0.12 m slab. The wall is 1 x 2 m and 0.16 m thick. The custom shelf bay is 2 m wide with 3 m posts. Cloth and load keep their measured full native sizes. No geometry or instance is scaled or mirrored.

## Smallest working consumer

Use the exact {CORE_COMMIT} core archive, SHA256 {CORE_SHA}. Install with npm --offline --ignore-scripts in a consumer outside source ancestry. Copy kit data and consume.mjs; only public /parts and /world imports are used, with no worker or Revival runtime dependency.

~~~text
node consume.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/bay-v1.manifest.json OUTPUT
~~~

The consumer discovers/opens exact definitions, compiles, translates and quarter-turns a unit tile while retaining its footprint, serializes/reopens and recompiles. Versions, compiler locks, resources and floor meanings survive. This supported headless plain-document edit is not a live editor command or history demonstration.

## Frames, mounting and support

Native (x,y,h) maps to glTF (x,h,y). The axis swap reverses handedness; exported winding is reversed. Exact integer matrices express proper quarter turns. Authored UV scale belongs to each fixed mesh.

All functional parts stay bound to the one explicit ground floor. A raised instance without a matching world floor refuses MISSING_PART_FLOOR. Bounded mountH offsets the prop solids and its separate visual map without inventing a walking floor. Here it equals the actual decoded board top, 1.2000000476837158 m, distinct from nominal 1.2 m. Only real tile tops support standing. Loaded bases and the full lane are checked without a gap-bridging epsilon.

## Nautilus intake boundary

The selected public compiler produces conservative AABB solids and generic box bindings. Actual curved art is provided through a separate resource map; compiler boxes are not substituted for it in these pictures. A strict definition with a gltf field refuses. Nautilus Editor owns workshop selection/edit/history/save/reopen integration. Presentation/UI owns the curved mesh/material binding with the Artist map. These workshop/presenter steps remain unimplemented here.

The original LimeVault return/far associations and automatic rest/HP remain inert data outside generic definitions in lime-source.json. No source action, extra exterior floor, player movement, reward or campaign effect is executed.

## Reproduce

Use Python3.12 / NumPy2.3.5 / Pillow13.0.0 and the byte-pinned external Blender4.5.17 LTS tool in render-dependency.json. The renderer is not embedded in the kit.

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/build_bay.py
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/prove_parts.py --core-archive CORE_TGZ
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/check_bay.py
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/render.py --blender BLENDER_EXE
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/report_bay.py
~~~

Selected editable meshes/material masters are self-contained. Full older-path preservation also requires the full fixed game archive. Offline views import actual glTF, with no geometry modifiers or extra ground receiver. The hidden worker has a real 15-minute timeout and retains no service. Every reachable buffer/texture and unused backing is charged; no memory, CPU, draw-call or FPS benefit is inferred.
''',encoding='utf-8',newline='\n')
 cost=costs();base='../../../../';asset=base+'assets/room-archetypes/'+NAME+'/'
 html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Native LimeVault kit / first bay</title><style>body{background:#e7dfcb;color:#303530;font:19px/1.55 Georgia,serif;max-width:1250px;margin:auto;padding:30px}img{display:block;width:100%;height:auto}figure{margin:30px 0}figcaption{font:15px system-ui;color:#5b6258}a{color:#3b6260}table{border-collapse:collapse;font:16px system-ui}td,th{padding:9px;border-bottom:1px solid #c9bda6;text-align:left}</style><h1>A native masonry and storage bay</h1><p>Four reusable definitions at actual native sizes. This checkpoint proves a public headless document workflow and a small dressed bay; the complete kit and neutral fixture follow separately.</p>'
 for v in vp['views']:html+='<figure><a href="views/'+v['id']+'.png"><img src="views/'+v['id']+'.png" alt="'+v['label']+'"></a><figcaption>'+v['label']+'</figcaption></figure>'
 html+='<h2>What is concrete here</h2><p>The tiles, panels, shelf and full-size burst sack are actual meshes. Ordinary-body and full 1 x 2.4 m lane checks are separate. The shelf carries its load without becoming an extra walking floor.</p><table>'
 for label,value in [('Definitions / instances','4 / 8'),('Actual mesh objects',str(clearance['meshCount'])),('Reachable visual bytes',f"{cost['fullVisualReachableBytes']:,}"),('Dense / production unique triangles',f"{cost['denseUniqueTriangles']:,} / {cost['productionUniqueTriangles']:,}"),('Native metadata bytes',f"{cost['nativeMetadataBytes']:,}"),('Earlier Artist paths preserved',str(prior))]:html+='<tr><th>'+label+'</th><td>'+value+'</td></tr>'
 html+='</table><h2>Engine intake remains explicit</h2><p>Definition discovery, compilation and headless edit/save/reopen pass. Workshop registration/editor commands and the engine curved-mesh/material presenter are still required. Core boxes are not the pictured art.</p><p>'
 for label,url in [('Usage','USAGE.md'),('Intake checklist','bay-v1.intake.json'),('Public round trip',asset+'bay-v1.public-proof.json'),('Installed archive bytes',asset+'bay-v1.installed-core.json'),('Actual clearance',asset+'bay-v1.clearance.json'),('Complete costs',asset+'bay-v1.costs.json'),('Component map',asset+'bay-v1.manifest.json'),('Native document',asset+'bay-v1.parts.json'),('Actual glTF',asset+'bay-v1.gltf'),('Source/notice','NOTICE.md')]:html+='<a href="'+url+'">'+label+'</a> | '
 html+='</p><p>Source effects, exterior support, gameplay and performance adoption remain separate.</p>'
 (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 print(json.dumps(dict(result='pass',priorArtistPathsPreserved=prior,visualBytes=cost['fullVisualReachableBytes'],uniqueProductionTriangles=cost['productionUniqueTriangles'],productionToDenseRatio=cost['productionToDenseUniqueRatio'])))
if __name__=='__main__':main()
