
"""Room-only visual review, exact closure/cost accounting and populated dimension plans."""
from pathlib import Path
from html import escape
import json,sys,hashlib,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from common import ROOT,SRC,OUT,DOC,BASE,OLD,NAME,sha,dump,read
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p),bytes=p.stat().st_size)
def costs():
 doc=read(OUT/'room.gltf');active={n['mesh'] for n in doc['nodes'] if 'mesh' in n};accessors=set();materials=set()
 for m in active:
  for p in doc['meshes'][m]['primitives']:accessors.update(p['attributes'].values());accessors.add(p['indices']);materials.add(p['material'])
 used_views={doc['accessors'][i]['bufferView'] for i in accessors};intervals={}
 for i in used_views:
  v=doc['bufferViews'][i];intervals.setdefault(v['buffer'],[]).append([v.get('byteOffset',0),v.get('byteOffset',0)+v['byteLength']])
 buffers=[]
 for i,b in enumerate(doc['buffers']):
  merged=[]
  for lo,hi in sorted(intervals.get(i,[])):
   if merged and lo<=merged[-1][1]:merged[-1][1]=max(hi,merged[-1][1])
   else:merged.append([lo,hi])
  active_bytes=sum(b-a for a,b in merged);buffers.append(dict(**ref(OUT/b['uri']),declaredBytes=b['byteLength'],activeAccessorBackingBytes=active_bytes,unusedBackingBytes=b['byteLength']-active_bytes,origin='New study architecture/contents plus explicit c1 bone-stream reuse; no old shell buffer.'))
 per_mesh=[]
 for mi,m in enumerate(doc['meshes']):
  av=set()
  for p in m['primitives']:av.update(p['attributes'].values());av.add(p['indices'])
  views={doc['accessors'][a]['bufferView'] for a in av}
  n=sum(n.get('mesh')==mi for n in doc['nodes'])
  per_mesh.append(dict(meshId=m['name'],encodedGeometryBytes=sum(doc['bufferViews'][i]['byteLength'] for i in views),instances=n,active=n>0,source='Copied exact c1 bone streams, charged as new buffer backing' if m['name'].startswith(('rat.','bird.')) else 'New authored geometry'))
 used_images=set()
 for i in materials:
  m=doc['materials'][i]
  for t in [m['pbrMetallicRoughness'].get('baseColorTexture'),m.get('normalTexture')]:
   if t:used_images.add(doc['textures'][t['index']]['source'])
 images=[]
 for i,v in enumerate(doc['images']):
  p=OUT/v['uri'];im=Image.open(p);images.append(dict(**ref(p),resolution=list(im.size),channels=len(im.getbands()),decodedPixelBytes=im.width*im.height*len(im.getbands()),referencedByActivePrimitive=i in used_images))
 reach=[OUT/'room.gltf',*(OUT/v['uri'] for v in doc['buffers']),*(OUT/v['uri'] for v in doc['images'])]
 comp=read(OUT/'complexity.json');a=comp['source'];b=comp['production']
 old=read(ROOT/'assets/room-archetypes/lime-vault-detailed-v1/resource-costs.json')
 data=dict(baselineCost=dict(source=ref(ROOT/'assets/room-archetypes/lime-vault-detailed-v1/resource-costs.json'),fullReachableResourceBytes=old['fullReachableResourceBytes'],totalInstancedTriangles=old['totalDrawnTriangleCount'],meaning='Different room scale/contents and renderer; no normalized performance claim'),scope='Complete actual glTF closure; encoded bytes and drawn indices, not CPU/FPS/RAM',scene=ref(OUT/'room.gltf'),buffers=buffers,images=images,reachableFiles=[ref(p) for p in reach],fullReachableResourceBytes=sum(p.stat().st_size for p in reach),uniqueArchitectureTriangles=b['architecturalTriangles'],uniqueContentTriangles=b['uniqueContentTriangles'],totalInstancedTriangles=b['architecturalTriangles']+b['instancedContentTriangles'],denseArchitectureTriangles=a['architecturalTriangles'],denseUniqueContentTriangles=a['uniqueContentTriangles'],productionUniqueToSourceRatio=(b['architecturalTriangles']+b['uniqueContentTriangles'])/(a['architecturalTriangles']+a['uniqueContentTriangles']),perAsset=comp['perAsset'],perMeshBytes=per_mesh,copiedBoneGeometryBytes=sum(m['encodedGeometryBytes'] for m in per_mesh if m['meshId'].startswith(('rat.','bird.'))),unusedMeshBacking=[m for m in per_mesh if not m['active']],queryOverlay=ref(OUT/'populated-query-overlay.json'),normalMapsAreShadingOnly=True,oldCanonicalBytesChanged=False,estimatedCpuOrFps=None)
 dump(OUT/'resource-costs.json',data);return data
def plans():
 c=read(SRC/'composition.json');q=read(OUT/'clearance-report.json');W,H=1150,1630;im=Image.new('RGB',(W,H),(233,227,211));d=ImageDraw.Draw(im)
 font=lambda n:ImageFont.truetype('C:/Windows/Fonts/arial.ttf',n)
 xy=lambda p:(int(560+p[0]*91),int(820-p[1]*91))
 def rect(lo,hi,color,line=None,width=1):d.rectangle([xy([lo[0],hi[1]]),xy([hi[0],lo[1]])],fill=color,outline=line,width=width)
 d.text((42,28),'THE LIMEVAULT / REVISED POPULATED STUDY',font=font(28),fill=(46,51,49))
 d.text((42,76),'3.6 x 12 m / spring 2.85 m / crown 4.25 m — new authored measurements',font=font(20),fill=(75,79,72))
 evidence=read(OUT/'support-boundary-evidence.json');poly=evidence['decodedFloorOutline']
 d.polygon([xy(p) for p in poly],fill=(205,204,184),outline=(100,106,92),width=3)
 for o in q['objects']:
  lo=o['bounds']['min'];hi=o['bounds']['max']
  if o['collisionTreatment']=='support' or lo['h']>=2.4:continue
  solid=o['collisionTreatment']=='solid'
  color=(161,148,123) if 'board' in o['instanceId'] or 'post' in o['instanceId'] else (211,204,183) if any(k in o['instanceId'] for k in ['bank','powder','crust']) else (183,163,127)
  if o['instanceId'].startswith(('wall','pier','end','near-pier','door')):color=(124,128,119)
  rect([lo['x'],lo['y']],[hi['x'],hi['y']],color if solid else None,(112,106,92) if solid else (155,154,134))
 route=c['route']['waypoints']
 for a,b in zip(route,route[1:]):
  rect([min(a[0],b[0])-.5,min(a[1],b[1])-.5],[max(a[0],b[0])+.5,max(a[1],b[1])+.5],None,(49,112,91),3)
  d.line([xy(a),xy(b)],fill=(49,112,91),width=4)
 for p in evidence['measuredPlanes']:
  a=p['inwardApproach'];rect([a[0]-.5,a[1]-.5],[a[0]+.5,a[1]+.5],None,(34,120,94),4)
  d.line([xy(a),xy(p['decodedSupportedPlane'])],fill=(34,120,94),width=4)
  x,y=xy(p['decodedSupportedPlane']);d.ellipse([x-5,y-5,x+5,y+5],fill=(34,120,94))
 p=c['standingPoints']['rest'];x,y=xy(p);d.ellipse([x-23,y-23,x+23,y+23],outline=(94,83,138),width=3)
 d.text((42,1248),'RETURN exit 1',font=font(21),fill=(43,100,80));d.text((42,1278),'ChokedArch',font=font(19),fill=(43,100,80))
 d.line([(218,1273),xy(evidence['measuredPlanes'][0]['decodedSupportedPlane'])],fill=(43,100,80),width=2)
 d.text((745,215),'FAR exit 0',font=font(21),fill=(43,100,80));d.text((745,245),'DeadLetterDrain',font=font(19),fill=(43,100,80))
 d.text((790,1060),'Shelf-backed\nrest access\nordinary body',font=font(18),fill=(94,83,138))
 d.text((42,1460),'Green: full continuous 1 x 2.4 m lane, inward pads and owned corridors.',font=font(21),fill=(49,85,68))
 d.text((42,1496),'Body: 1.75 m / radius .25 m. No exterior landing or source crossing.',font=font(21),fill=(66,76,68))
 d.text((42,1532),'All substantive sacks, banks, crust, racks and masonry are blockers.',font=font(21),fill=(66,76,68))
 d.text((42,1568),'Only small bones are cosmetic. Actual finite floor provides all support.',font=font(21),fill=(66,76,68))
 p=DOC/'views/layout-clearance.png';im.save(p,compress_level=6)
 # Equal-scale floor and vault diagrams, explicitly different geometry.
 im2=Image.new('RGB',(1500,950),(233,227,211));a=ImageDraw.Draw(im2)
 a.text((35,25),'NEW METRES, NOT A RESCALED CANONICAL SHELL',font=font(29),fill=(46,51,49))
 for xx,label,w,L,spring,crown in [(350,'Old c1 study / unchanged',4,6,2.2,3.4),(1060,'New v2 study',3.6,12,2.85,4.25)]:
  scale=35
  a.rectangle([xx-w/2*scale,120,xx+w/2*scale,120+L*scale],fill=(202,200,181),outline=(83,91,82),width=3)
  a.text((xx-180,580),label,font=font(23),fill=(46,51,49));a.text((xx-180,615),f'{w:g} x {L:g} m floor / crown {crown:g} m',font=font(20),fill=(70,79,70))
  base=865;scale=46;points=[(xx-w/2*scale,base),(xx-w/2*scale,base-spring*scale)]
  points += [(xx-w/2*scale*math.cos(t),base-(spring+(crown-spring)*math.sin(t))*scale) for t in np.linspace(0,math.pi,81)]
  points += [(xx+w/2*scale,base)]
  a.line(points,fill=(105,99,86),width=4)
 a.text((35,903),'Local floor datum h0 in each independent study. Assembly/native mappings remain null.',font=font(21),fill=(64,78,67))
 p2=DOC/'views/old-new-dimensions.png';im2.save(p2,compress_level=6)
 dump(DOC/'plan-provenance.json',dict(scene=ref(OUT/'room.gltf'),query=ref(OUT/'populated-query-overlay.json'),clearance=ref(OUT/'clearance-report.json'),supportBoundaryEvidence=ref(OUT/'support-boundary-evidence.json'),plans=[ref(p),ref(p2)],method='Actual decoded bounds below lane height, decoded finite floor outline/supported planes and tested route; old/new dimensions remain nominal authoring measurements. Subpixel boundary corrections preserve plan pixels. No exterior topology or source execution.'))
def manifest(cost):
 source=[p for p in SRC.rglob('*') if p.is_file()]+[p for p in (ROOT/'tools/art/room-archetypes/lime_visual_v2').glob('*') if p.is_file()]
 dump(OUT/'visual-manifest.json',dict(schemaVersion=1,profile='artist-room-study-visual-closure-v2',studyId=NAME,assignmentCommit=BASE,oldComparisonCommit=OLD,visualEntry=ref(OUT/'room.gltf'),reachableResources=cost['reachableFiles'],populatedOverlay=ref(OUT/'populated-query-overlay.json'),supportBoundaryEvidence=ref(OUT/'support-boundary-evidence.json'),productionArchitecture=ref(OUT/'production-architecture.json'),productionAssets=ref(OUT/'production-assets.json'),productionEditableObj=ref(OUT/'production.obj'),meshAndMaterialSources=[ref(p) for p in sorted(source)],queryIdentityIsVisualIdentity=False,sourceEffectsImplemented=False,canonicalKitChanged=False,limits=['Separate measured visual study, no new catalogue/native/provider/source-entry authority.','All reachable buffers/base-colour/normal images bind the visual identity.','Normal maps shade only; actual finite floor supports and all substantial blockers are tested separately.']))
def page(cost):
 q=read(OUT/'clearance-report.json');base='../../../../';asset=base+'assets/room-archetypes/'+NAME+'/';source=base+'art-source/room-archetypes/'+NAME+'/';old=base+'docs/art/room-archetypes/lime-vault-detailed-v1/views/'
 def fig(file,caption):return '<figure><a href="views/'+file+'"><img loading="lazy" src="views/'+file+'" alt="'+escape(caption)+'"></a><figcaption>'+escape(caption)+'</figcaption></figure>'
 figures=''.join(fig(file,caption) for file,caption in [
 ('02-return-eye.png','From the far approach, looking back toward the distinct side return.'),
 ('03-weighted-sacks.png','Torn mouths, weighted sewn envelopes, folded cloth and set-in-the-load hardened bags.'),
 ('04-dry-accumulation.png','Dry volume around the rack feet, interrupted crust and small preserved remains.'),
 ('05-bay-clay.png','Neutral clay: silhouette, collapse and contact are visible without the authored skins.'),
 ('06-rest-space.png','The shelf-backed supported rest access. Original automatic rest/HP remains inert data.')])
 css='*{box-sizing:border-box}body{margin:0;background:#e8e1cf;color:#303633;font:19px/1.55 Georgia,serif}main{max-width:1400px;margin:auto;padding:36px 24px}h1{font-size:clamp(34px,5vw,60px);line-height:1.08;font-weight:normal;margin:12px 0}h2{font-size:31px;font-weight:normal;margin-top:48px}a{color:#446462;text-underline-offset:3px}img{display:block;width:100%;height:auto}figure{margin:28px 0}figcaption,.small{font:15px/1.5 system-ui,sans-serif;color:#586057;margin-top:10px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px}.pair figure{margin:8px 0}nav{display:flex;gap:22px;flex-wrap:wrap;font:16px system-ui,sans-serif}.kicker{font:14px system-ui,sans-serif;letter-spacing:.13em;text-transform:uppercase;color:#686554}table{border-collapse:collapse;width:100%;font:16px/1.5 system-ui,sans-serif}th,td{padding:11px;border-bottom:1px solid #c6bca7;text-align:left;vertical-align:top}details{border-top:1px solid #b6aa94;padding:18px 0}code{overflow-wrap:anywhere}@media(max-width:800px){.pair{grid-template-columns:1fr}}'
 html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The LimeVault / revised room study</title><style>'+css+'</style><main><header><div class="kicker">The Old Drains / actual exported visual study v2</div><h1>Lime, cloth and the long dark</h1><p>A taller, longer room, densely occupied shelves and dry material gone hard. This is a separately measured revision; the first room remains intact.</p><nav><a href="#reference">Reference</a><a href="#room">The room</a><a href="#comparison">Old and new</a><a href="#space">Measured space</a><a href="#files">Files</a></nav></header>'
 html+=fig('01-entry-eye.png','Revised room at eye height 1.60 m. Warm side light, a darker roof and receding shelf masses.')
 html+='<section id="reference"><h2>The visual target</h2><div class="pair"><figure><img src="'+base+'assets/illustrations/rooms/L3/TheLimeVault-v1.png" alt="Exact unchanged selected LimeVault A3 reference"><figcaption>Selected A3 v1, unchanged. Its shapes and composition guide the new study; no pixels enter the skins.</figcaption></figure><figure><img src="views/01-entry-eye.png" alt="Actual revised glTF room"><figcaption>Actual revised glTF under the declared offline review rig.</figcaption></figure></div><p>The depth, vertical occupancy, loaded cloth and connected deposits are substantially revised. The construction remains cleaner and more regular than the painting, and some growth and cloth patterns repeat. This is a concrete visual comparison for human feedback.</p></section>'
 html+='<section id="room">'+figures+'</section><section id="comparison"><h2>What changed, and what is held constant</h2><div class="pair"><figure><img src="'+old+'01-near-eye.png" alt="Untouched original c1 rendered view"><figcaption>Original c1 PNG under its original renderer/light. The old scene and named pack are untouched.</figcaption></figure><figure><img src="views/01-entry-eye.png" alt="New comparable entry framing"><figcaption>New entry framing, revised metres, assets, materials and light. This pair changes several variables.</figcaption></figure></div>'
 html+='<h2>The same camera and light</h2><div class="pair"><figure><img src="views/old-common-pose-light.png" alt="Old actual scene rerendered at common pose/light"><figcaption>Old exact c1 glTF, rerendered with the common Blender review rig.</figcaption></figure><figure><img src="views/new-common-pose-light.png" alt="New actual scene at identical common pose/light"><figcaption>New glTF, identical camera/FOV/resolution and common rig. Longer geometry changes the falloff and enclosure.</figcaption></figure></div>'
 html+='<h2>The same new room, with and without contents</h2><div class="pair"><figure><img src="views/empty-new-entry.png" alt="New architecture with contents removed"><figcaption>New actual architecture, contents removed. Same pose, skins and light as the dressed view.</figcaption></figure><figure><img src="views/01-entry-eye.png" alt="Complete new dressed room"><figcaption>Complete dressed room. This empty comparison does not reuse the old empty-room clearance certificate.</figcaption></figure></div>'+fig('new-entry-clay.png','The complete revised room in neutral clay, with the same new entry camera and rig.')+'</section>'
 html+='<section id="space"><h2>Space left to move</h2>'+fig('layout-clearance.png','Actual populated support and blockers, the bent full lane and two distinct inward approaches.')+fig('old-new-dimensions.png','Equal-scale dimensions: new interpretation, not a resized old canonical form.')+'<p>The actual finite floor provides support. All substantial bags, drifts, crust, rack and masonry enter the obstruction evidence. Only the small bones are cosmetic. Own-side corridors end at actual decoded finite-support planes; nominal authoring targets are recorded separately. No exterior landing or source crossing is proved.</p></section>'
 html+='<section id="files"><h2>The original room and the measured files</h2><p>The far association remains DeadLetterDrain and the return remains ChokedArch. The original conditional REST_TIME and hp=maxhp code stays unexecuted. The side return, new room dimensions, shelf packing and review lighting are authored interpretation.</p><p><a href="'+base+'art-source/room-illustrations/source-passages/L3-TheLimeVault.twee">Complete original passage</a> · <a href="'+source+'source-evidence.json">Exact source and interpretation ledger</a></p><table>'
 rows=[('Complete scene','<a href="'+asset+'room.gltf">Actual room glTF</a> with all reachable buffers and base-colour/normal textures.'),
 ('Drawn geometry',f"{cost['totalInstancedTriangles']:,} triangles; {cost['uniqueArchitectureTriangles']:,} unique architecture and {cost['uniqueContentTriangles']:,} unique contents."),
 ('Real simplification',f"{cost['denseArchitectureTriangles']+cost['denseUniqueContentTriangles']:,} dense unique source → {cost['uniqueArchitectureTriangles']+cost['uniqueContentTriangles']:,} production ({cost['productionUniqueToSourceRatio']*100:.2f}%). Flat construction retained."),
 ('Old / new export cost',f"{cost['baselineCost']['totalInstancedTriangles']:,} → {cost['totalInstancedTriangles']:,} drawn triangles; {cost['baselineCost']['fullReachableResourceBytes']:,} → {cost['fullReachableResourceBytes']:,} reachable bytes. Detail and longer proportions increase cost; no native/mobile performance claim."),
 ('Visual resource cost',f"{cost['fullReachableResourceBytes']:,} encoded reachable bytes. Full active/unused backing and decoded image sizes are in the cost record; no performance benefit is inferred."),
 ('Populated evidence',f"{q['decodedStreamScalarChecks']:,} actual stream scalar checks; {len(q['paths'])} separate body/lane route/pad cases, 16 directed transformed sweeps and {len(q['sackContacts'])} load-base contacts."),
 ('Limits','Offline art renderer and declared review rig. Final human material/tiling, installed rendering/movement, source entry, campaign and after-any-new-contents clearance remain separate.')]
 for k,v in rows:html+='<tr><th>'+k+'</th><td>'+v+'</td></tr>'
 html+='</table><details><summary>Exact sources, costs and reproduction</summary><p class="small">'
 for label,url in [('Visual closure',asset+'visual-manifest.json'),('Resource / per-asset costs',asset+'resource-costs.json'),('Actual populated clearance',asset+'clearance-report.json'),('Separate query overlay',asset+'populated-query-overlay.json'),('Exact support / LV2-F1 regression',asset+'support-boundary-evidence.json'),('Public shape evidence',asset+'public-geometry-check.json'),('Composition',source+'composition.json'),('Exact c1 bone-stream reuse',source+'reuse-provenance.json'),('Editable dense OBJ',source+'source.obj'),('Editable production OBJ',asset+'production.obj'),('Actual camera/light/import record','view-provenance.json'),('Reproduction and remaining differences','README.md')]:html+='<a href="'+url+'">'+label+'</a> · '
 html+='</p></details></section></main></html>'
 (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 readme=f"""# LimeVault visual pass v2

One complete separately measured furnished study from fixed brief {BASE}. The original complete c1 scene ({OLD}), all 1114 earlier Artist files, canonical empty kits, catalogues and named packs stay byte-identical. Curdworks remains held.

[Open the actual room gallery](index.html). The reference is exact TheLimeVault A3 v1. Read the complete original passage and source-evidence.json. No A3, private/supplied-photo or outside-art pixels enter these original skins.

## What changed

New authored shell: 3.6 x 12 m, spring2.85/crown4.25 m, side return and distinct far arch. Old interior was4 x6m with spring2.2/crown3.4m. None of the new metres are recovered image dimensions; this study inherits no old bundle/native/source-entry authority.

New architecture, uneven-height packing, loaded envelope sacks, torn open horizontal cloth, folded empties, irregular hardened forms and solid interrupted deposits replace the old orderly stockroom. Real banks join rack feet; crust is broken rather than a continuous liner. Original large neutral patches, dry scumble and exported normal maps replace repeated diagonal stamps. Normal maps shade only. Small bones deliberately preserve c1 geometry with new placements; no live cast.

Warm side-lit near construction and darker shelf/roof recesses are a declared offline rig. Clay views isolate shapes. Original c1 PNGs remain original. Both old/new common-pose pictures are rerendered in the same pinned Blender with exactly the same common camera/light. The new hero framing/light differs and is labelled separately. Empty/dressed v2 uses identical new pose/light.

The revision moves closer in depth, vertical mass, loaded cloth and accumulation, but its construction is still cleaner/more regular than the painted target. Repeated cloth/stone details remain. Human visual/material/tiling approval is open; mechanical counts do not establish fidelity.

## Populated space and source boundary

Ordinary body1.75m/r.25 and full1 x2.4m route are checked separately against actual decoded final geometry, including substantial powder/crust/sacks. Two fully inward pads and owned corridors reach the actual decoded supported planes, with no exterior landing. Nominal authoring targets are kept separate. Actual finite floor is the only support. Only small bones are cosmetic; they supply no support.

LV2-F1 is an evidence-only child of fixed465cd9ae3c513bbf269cdb0c3f5a91305e865686. All mesh/UV/skin/lighting/composition/render PNG bytes remain fixed. [Support boundary and regression evidence](../../../../assets/room-archetypes/lime-vault-visual-v2/support-boundary-evidence.json) audits every nominal support rectangle against the unchanged decoded floor. The main and side nominal rectangles overclaimed positive strips; the nominal far rectangle was supported. The current overlay uses decoded boundaries throughout: main x +/-1.7999999523162842, return plane x=-2.049999952316284 (nominal -2.05), side lower y=-5.474999904632568 (nominal -5.475), far x +/-0.675000011920929 and far plane y=6.25. These are binary export measurements, not revised authored dimensions.

Support is rectangle minus the union of closed actual triangles, with exact rational values of binary input coordinates. Every positive uncovered region refuses; overlaps cannot compensate for a hole. No area or coordinate tolerance bridges a gap. The historical nominal body/lane stripes are reproduced and refused, as is a positive interior 2^-40 m gap. Route, inward pads and all 58 load bases are rechecked; actual load/support heights admit no positive vertical gap. The older shared checker and all 1114 earlier Artist files remain fixed.

TheLimeVault:exit:1 returns ChokedArch; exit:0 is the far DeadLetterDrain association. Both external counterparts/crossings remain unbound. The static open door leaf is this clearance-study presentation, not a closed-door traversal grant. Source automatic conditional REST_TIME then hp=maxhp remains exact unexecuted data. Local floor is distinct from null assembly/native mappings.

## Reproduce from a complete fixed checkout

Use Python3.12 / NumPy2.3.5 / Pillow13.0.0 per tools/art/requirements.txt and Node per package.json. Plans use Windows Arial. Actual views require the exact public Blender4.5.17 LTS tool pinned in render-dependency.json; supply --blender PATH or SEWER_ART_BLENDER. The tool is external and is not copied into Git or the room pack.

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime_visual_v2/check_support.py
python -B tools/art/run.py tools/art/room-archetypes/lime_visual_v2/build_all.py --blender PATH
npm run check
npm test
python -B tools/art/run.py tools/art/check_art.py
~~~

The build writes dense/editable JSON+OBJ, genuine simplified production streams, original material SVG/JSON recipes and PNGs, glTF and the populated overlay. Public validateRoomGeometry checks shape only; continuous support/clearance is independently actual-mesh backed. Pinned Cycles CPU uses fixed seed, threads and sample count. PNG wall-clock/render-time text and Exif are removed by a lossless container step; IDAT pixels and colour chunks remain byte-for-byte unchanged. No renderer-only modifiers, external image retouch, server or sibling builder checkout is used. The Blender import is checked against decoded per-node triangle counts and world bounds; float32 observations are not physical gap tolerance.

Run verify_rebuild.py in an exact Git-free full archive. It must reproduce every tracked file including all PNGs. Frozen-inputs.json is created once from raw Git, then serves Git-free preservation checks. Portable bundle extraction explicitly sets core.autocrlf=false and compares each resource with raw Git blob bytes/IDs. Both ambient true/false exports must yield the same ZIP. The room-only pack carries the new scene, its full visual closure, editable sources, relevant old comparison resources and exact source reference. Complete preservation/project checks require the full fixed checkout.

No shared catalogue/query/native/engine/renderer/Pages or source dispatch changes are part of this study. Costs are encoded reachable bytes and indexed triangles, with unused backing charged explicitly. No CPU/FPS, memory, installed rendering, gameplay or exterior navigation claim is made. No helper needs retention.
"""
 (DOC/'README.md').write_text(readme,encoding='utf-8',newline='\n')
def main():
 cost=costs();plans();page(cost)
 vp=read(DOC/'view-provenance.json')
 old=read(ROOT/'docs/art/room-archetypes/lime-vault-detailed-v1/view-provenance.json')
 dump(DOC/'camera-light-comparison.json',dict(oldProducer=OLD,newAssignment=BASE,oldOriginalProvenance=ref(ROOT/'docs/art/room-archetypes/lime-vault-detailed-v1/view-provenance.json'),oldOriginalEye=old['views'][0],newHero=vp['views'][0],controlledViews=[v for v in vp['views'] if v['rig']=='common'],newReviewLights=vp['lights'],commonReviewLights=vp['commonLights'],changes=['Old original versus new hero changes architecture, contents, skins, camera, renderer and lighting together.','The common pair changes only actual scene geometry/materials; camera, renderer, rig, resolution, samples and colour management are identical.','The new empty/dressed pair changes only contents presence; architecture, camera, skins and lighting are identical.','Old4x6m and new3.6x12m dimensions remain separate authored local frames.'],sourceEffectsImplemented=False))
 manifest(cost)
 sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
 from review_page import check_html
 n=check_html(DOC/'index.html',ROOT);dump(DOC/'review-links.json',dict(result='pass',htmlLinks=n,browserLayoutClaim=False))
 print(json.dumps(dict(result='pass',htmlLinks=n,reachableBytes=cost['fullReachableResourceBytes'],drawnTriangles=cost['totalInstancedTriangles'])))
if __name__=='__main__':main()
