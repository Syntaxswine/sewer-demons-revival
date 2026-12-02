"""Complete kit review, exact resource costs and explicit Nautilus intake gaps."""
import copy,hashlib,json,shutil
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from common import *
from visual import decoded
from geom import bounds
from placement_guides import main as placement_guides

def linked(path):return path.relative_to(ROOT).as_posix()

def reachable(path):
 doc=read(path);result={path}
 for row in doc['buffers']+doc['images']:result.add((path.parent/row['uri']).resolve())
 return result

def scene_cost(path):
 d=read(path);resources=reachable(path);buffers=[]
 for i,b in enumerate(d['buffers']):
  intervals=[]
  for v in d['bufferViews']:
   if v['buffer']==i:intervals.append((v.get('byteOffset',0),v.get('byteOffset',0)+v['byteLength']))
  merged=[]
  for lo,hi in sorted(intervals):
   if merged and lo<=merged[-1][1]:merged[-1][1]=max(hi,merged[-1][1])
   else:merged.append([lo,hi])
  active=sum(hi-lo for lo,hi in merged);p=(path.parent/b['uri']).resolve();need(p.stat().st_size==b['byteLength'],'Actual complete backing bytes')
  buffers.append(dict(**ref(p),activeAccessorBackingBytes=active,unusedBackingBytes=p.stat().st_size-active))
 return dict(scene=ref(path),reachableResources=[ref(p) for p in sorted(resources)],fullReachableBytes=sum(p.stat().st_size for p in resources),buffers=buffers,drawnTriangles=sum(d['accessors'][p['indices']]['count']//3 for m in d['meshes'] for p in m['primitives']),meshPrimitives=sum(len(m['primitives']) for m in d['meshes']),textureCount=len({(path.parent/i['uri']).resolve() for i in d['images']}))

def costs(manifest):
 # This is the fixed v1 inventory, not an invitation to absorb future children.
 # A visual child carries its own source/tool inventory and costs separately.
 inventory=read(SRC/'kit-v1.source-inventory.json') if (SRC/'kit-v1.source-inventory.json').exists() else dict(schemaVersion=1,scope='Complete kit source/tool closure, including fixed first phase; no future files inferred',sourcePaths=sorted({linked(p) for p in SRC.rglob('*') if p.is_file()}|{linked(SRC/'kit-v1.source-inventory.json')}),toolPaths=sorted(linked(p) for p in Path(__file__).parent.iterdir() if p.is_file()))
 dump(SRC/'kit-v1.source-inventory.json',inventory)
 scene_rows=[scene_cost(ROOT/a['scene']['path']) for a in manifest['arrangements']]
 assembled=set().union(*(reachable(ROOT/a['scene']['path']) for a in manifest['arrangements']))
 entries=assembled|{ROOT/c['visual']['path'] for c in manifest['components']}
 declared=read(OUT/'kit-v1.visual-closure.json')['resources'];need({r['path'] for r in declared}=={linked(p) for p in entries},'Complete component-entry versus assembled closure accounting')
 for r in declared:need(sha(ROOT/r['path'])==r['sha256'] and (ROOT/r['path']).stat().st_size==r['bytes'],'Exact closure identity')
 definitions={ROOT/c['definition']['path'] for c in manifest['components']};native=definitions|{OUT/'kit-v1.manifest.json',OUT/'kit-v1.visual-closure.json'}|{OUT/(a['id']+'.parts.json') for a in manifest['arrangements']}
 required=entries|definitions|{OUT/'kit-v1.manifest.json',OUT/'kit-v1.visual-closure.json'}|{ROOT/a['recipe']['path'] for a in manifest['arrangements']}|{ROOT/r['copy']['path'] for r in manifest['materialOrigins']}
 images=[]
 for p in sorted(entries):
  if p.suffix=='.png':
   with Image.open(p) as im:images.append(dict(**ref(p),resolution=list(im.size),decodedPixelBytes=im.width*im.height*len(im.getbands())))
 old=set(c['id'] for c in read(OUT/'bay-v1.manifest.json')['components']);common_buffers={OUT/'components'/(c['id'].split(':')[1]+'.bin') for c in manifest['components']};new_buffers={p for p in common_buffers if 'lime-kit:'+p.stem not in old}
 install=read(OUT/'kit-v1.installed-core.json')
 result=dict(scope='Exact encoded data, actual accessor backing and source overhead; no CPU/GPU/draw-call/FPS benefit inferred',
  scenes=scene_rows,combinedAssembledVisualResources=[ref(p) for p in sorted(assembled)],combinedAssembledVisualBytes=sum(p.stat().st_size for p in assembled),completeComponentEntryResources=[ref(p) for p in sorted(entries)],completeComponentEntryBytes=sum(p.stat().st_size for p in entries),standaloneComponentGltfEntryOverheadBytes=sum((ROOT/c['visual']['path']).stat().st_size for c in manifest['components']),
  exactCommonGeometryBuffers=[ref(p) for p in sorted(common_buffers)],exactCommonGeometryBufferBytes=sum(p.stat().st_size for p in common_buffers),newEightDefinitionBufferBytes=sum(p.stat().st_size for p in new_buffers),preservedFirstFourBufferBytes=sum(p.stat().st_size for p in common_buffers-new_buffers),
  allTwelveDefinitionsUsedByBoth=True,geometryOrMaterialInstancesScaled=False,wholeRoomReuseClaimed=False,componentResourcesOnlyReused=True,
  nativeMetadata=[ref(p) for p in sorted(native)],nativeMetadataBytes=sum(p.stat().st_size for p in native),smallConsumerRequiredData=[ref(p) for p in sorted(required)],smallConsumerRequiredDataBytes=sum(p.stat().st_size for p in required),
  images=images,unusedMaterialResources=[ref(p) for p in sorted((OUT/'materials').glob('*.png')) if p not in entries],
  editableSourceBytes=sum((ROOT/p).stat().st_size for p in inventory['sourcePaths']),reproductionCodeBytes=sum((ROOT/p).stat().st_size for p in inventory['toolPaths']),
  denseUniqueTriangles=sum(c['denseTriangles'] for c in manifest['components']),productionUniqueTriangles=sum(c['productionTriangles'] for c in manifest['components']),
  componentMetrics=manifest['components'],externalRequiredCore=dict(commit=CORE_COMMIT,archiveSha256=CORE_SHA,archiveBytes=1927595,installedFiles=len(install['installedFiles']),installedPayloadBytes=sum(r['bytes'] for r in install['installedFiles']),includedInKit=False),
  externalRenderer=ref(SRC/'render-dependency.json'),reviewArtifacts='PNG/SVG/compiled proof/OBJ/source files and all other pack resources are charged by the fixed raw-Git pack manifest separately; none are hidden runtime geometry.',estimatedCpuBenefit=None,estimatedFpsBenefit=None)
 result['productionToDenseUniqueRatio']=result['productionUniqueTriangles']/result['denseUniqueTriangles'];dump(OUT/'kit-v1.costs.json',result);return result

def plan(manifest):
 svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1410" viewBox="0 0 1200 1410"><rect width="1200" height="1410" fill="#e8dfcd"/><g fill="#303b38" font-family="sans-serif"><text x="35" y="40" font-size="27">Two independent local contexts, the same twelve definitions</text><text x="35" y="72" font-size="17">Actual decoded bounds in plan. Roof omitted. Outside support is unbuilt.</text></g>']
 for index,a in enumerate(manifest['arrangements']):
  recipe=read(ROOT/a['recipe']['path']);length=recipe['localFootprint']['lengthM'];scale=88;xbase=90 if index==0 else 700;ybase=190
  def point(x,y):return (xbase+(x-4)*scale,ybase+(4+length-y)*scale)
  def rect(lo,hi,fill,opacity=1,stroke='none'):
   x,y=point(lo[0],hi[1]);return f'<rect x="{x:.4f}" y="{y:.4f}" width="{(hi[0]-lo[0])*scale:.4f}" height="{(hi[1]-lo[1])*scale:.4f}" fill="{fill}" fill-opacity="{opacity}" stroke="{stroke}"/>'
  svg.append(f'<text x="{xbase}" y="120" font-family="sans-serif" font-size="22">'+('LimeVault 4 x 12 m' if index==0 else 'Neutral storage 4 x 4 m')+'</text>')
  svg.append(f'<text x="{xbase}" y="148" font-family="sans-serif" font-size="16">'+('Original source views remain inert' if index==0 else 'No recovered room identity or rest effect')+'</text>')
  svg.append(rect([4,4],[8,4+length],'#d1c3a8',1,'#776950'))
  for m in decoded(ROOT/a['scene']['path']):
   b=bounds(m['vertices']);lo=b['min'];hi=b['max'];name=m['id'].split('/',1)[0]
   if name.startswith('f') and m['extras']['queryPartId']=='deck':continue
   if name.startswith('roof'):continue
   color='#8c7257' if name.startswith(('left','right','neutral')) else '#d6c49f' if name.startswith(('load','cloth','bank')) else '#746b5c'
   svg.append(rect([lo['x'],lo['y']],[hi['x'],hi['y']],color,.65))
  route=recipe['ordinaryAndLaneRoute'];svg.append(rect([route[0][0]-.5,route[0][1]-.5],[route[-1][0]+.5,route[-1][1]+.5],'#6e9b98',.36))
  for p in recipe['pads']:
   xx,yy,h=p['point'];svg.append(rect([xx-.5,yy-.5],[xx+.5,yy+.5],'none',1,'#356563'))
  for y,label in [(4,'near / unmatched'),(4+length,'far / unmatched')]:
   x0,y0=point(5.25,y);x1,y1=point(6.75,y);svg.append(f'<path d="M{x0},{y0} L{x1},{y1}" stroke="#ae6746" stroke-width="4" stroke-dasharray="7 4"/>')
   svg.append(f'<text x="{xbase+10}" y="{y0-12 if y>4 else y0+25}" font-family="sans-serif" font-size="14">{label}</text>')
  if recipe.get('ordinaryRestRoute'):
   coords=[point(p[0],p[1]) for p in recipe['ordinaryRestRoute']];svg.append('<path d="M'+' L'.join(f'{x},{y}' for x,y in coords)+'" fill="none" stroke="#a45b48" stroke-width="7"/>')
   x,y=coords[-1];svg.append(f'<circle cx="{x}" cy="{y}" r="10" fill="#a45b48"/><text x="{xbase}" y="{y+35}" font-family="sans-serif" font-size="14">ordinary-body rest pocket; no effect executed</text>')
 svg.append('<g font-family="sans-serif" font-size="17" fill="#303b38"><text x="700" y="650">Teal: full 1 x 2.4 m lane and pads</text><text x="700" y="680">Red: separate ordinary-body approach</text><text x="700" y="710">Orange: unmatched opening planes, no crossing</text><text x="700" y="760">Floor labels are local to each document.</text><text x="700" y="790">Assembly/native mappings stay null.</text><text x="700" y="840">Shelf tops support their loads only.</text><text x="700" y="870">No extra standing floors are created.</text><text x="35" y="1370">All measurements are new authored interpretation; exact mesh/query proofs are separate from this diagram.</text></g></svg>')
 (DOC/'kit-v1.plan.svg').write_text(''.join(svg),encoding='utf-8',newline='\n')

def compare(vp):
 origin=ROOT/'docs/art/room-archetypes/lime-vault-visual-v2/views/01-entry-eye.png';copy_path=DOC/'references/approved-lv2-entry.png';copy_path.parent.mkdir(exist_ok=True);shutil.copyfile(origin,copy_path)
 inputs=dict(approvedAppearance=dict(origin=ref(origin),copy=ref(copy_path),acceptedProducer='465cd9ae3c513bbf269cdb0c3f5a91305e865686',supportCorrection='09367b18d699901566b4072e2861a7d406a8a9b8',shellWidthM=3.6,lengthM=12,nominalInnerCrownM=4.25,entryEye=[-.5,-5.65,1.6],entryTarget=[0,4.7,1.7],fovDeg=64),newGridView=vp['views'][0],comparisonScope='Same resolution/FOV and equivalent room-centred eye/target framing, not identical geometry/openings/lighting. New width4m/crown4.4m and near-end return are authored variants; no old shell is scaled.',selectedIllustration=read(SRC/'lime-source.json')['selectedImage'])
 dump(DOC/'kit-v1.comparison-inputs.json',inputs)
 poster=Image.new('RGB',(3072,1200),(231,223,205));d=ImageDraw.Draw(poster);font=ImageFont.load_default(size=25)
 d.text((24,20),'APPROVED LV2 / 3.6 x 12 m',font=font,fill=(44,52,49));d.text((1560,20),'NEW NATIVE GRID / 4 x 12 m',font=font,fill=(44,52,49))
 poster.paste(Image.open(copy_path),(0,70));poster.paste(Image.open(ROOT/vp['views'][0]['path']),(1536,70))
 d.text((24,1110),'Equivalent h1.60m entry framing / FOV64. Geometry, opening layout and review lighting differ.',font=font,fill=(44,52,49));d.text((24,1150),'Actual exports on both sides. No resized old shell and no concept-image substitution.',font=font,fill=(44,52,49))
 poster.save(DOC/'kit-v1.approved-comparison.png')

def main():
 manifest=read(OUT/'kit-v1.manifest.json');proof=read(OUT/'kit-v1.public-proof.json');clear=read(OUT/'kit-v1.clearance.json');vp=read(DOC/'kit-v1.view-provenance.json')
 need(len(vp['views'])==8,'Complete actual view set')
 for v in vp['views']:
  need(sha(ROOT/v['path'])==v['sha256'] and sha(ROOT/v['sourceScene']['path'])==v['sourceScene']['sha256'],'Actual rendered current identity')
 compare(vp);plan(manifest);placement_guides()
 sheet=Image.new('RGB',(2304,892),(231,223,205));draw=ImageDraw.Draw(sheet);font=ImageFont.load_default(size=16)
 for i,v in enumerate(vp['views']):
  x=(i%4)*576;y=(i//4)*446;sheet.paste(Image.open(ROOT/v['path']).resize((576,384),Image.Resampling.LANCZOS),(x,y));draw.text((x+8,y+396),v['id'],font=font,fill=(44,52,49))
 sheet.save(DOC/'kit-v1.contact.png')
 measures=dict(units='metres',oneMetreHorizontalGrid=True,standardFloorSpacingM=2.12,standardFloorTile=dict(widthM=1,lengthM=1,nominalSlabM=.12),standardWall=dict(widthM=1,heightM=2,nominalThicknessM=.16),customVault=dict(lengthM=1,nominalInnerSpringSpanM=4,springM=3,analyticInnerCrownM=4.4,measuredOuterBounds=next(c['decodedVisualBounds'] for c in manifest['components'] if c['id']=='lime-kit:vault-span4')),customClosure=dict(clearRectangularWidthM=1.5,nominalMinimumRectangularHeadroomM=2.6,decodedMinimumRectangularHeadroomM=float(np.float32(2.6)),nominalArchCrownM=3.15),shelves=dict(standardWidthM=2,standardPostsM=3,customTallPostsM=3.6,decodedMountPlanes=[float(np.float32(x)) for x in [.2,1.2,2.2,3.0]]),componentBounds=[dict(id=c['id'],bounds=c['decodedVisualBounds'],nativePivot=c['nativePivot'],mountParameter=c['mountParameter']) for c in manifest['components']],standingSupport='Only exact finite floor tile tops; shelf and roof solids are not floor levels',sourceMeasurementsRecoveredFromPicture=False)
 selected=read(SRC/'selected-full-mesh-inputs.json')
 measures['emptyClothBottomPivotTranslationsH']={phase:-min(v[2] for v in selected[phase]['bag.empty.0']['vertices']) for phase in ['dense','production']}
 measures['depositSeating']=dict(nominalPerimeterBaseH=-.002,decodedPerimeterBaseH=float(np.float32(-.002)),upperMassHeightUnchanged=True,standingSupport=False)
 dump(DOC/'kit-v1.native-measures.json',measures)
 intake=dict(phase='complete-native-kit',completed=[dict(step='Twelve exact public part definitions',evidence='Strict accepted profile, 8MB/64/128/256 unchanged limits'),dict(step='Actual open/compile/headless edit/save/reopen',evidence='Both complete documents plus independent neutral invocation'),dict(step='Installed byte-verified consumer outside source ancestry',evidence='All465 exact accepted core package files; no worker checkout'),dict(step='Complete reachable geometry/image closure',evidence='Changed/missing-buffer and stale-report controls refuse'),dict(step='Actual populated mesh/body and full-lane proof',evidence='Both scenes, exact support union, proper turns/+height, real loaded contacts')],pending=[dict(step='Nautilus workshop registration/select/edit/history/save/reopen UI',owner='Nautilus Editor',actualInput='Strict definitions plus separate visual map; no public registry/editor operation executed'),dict(step='Engine curved mesh/material presenter',owner='Nautilus presentation/UI with Artist map',actualUnsupportedInput=proof['intakeGap']['unsupportedInput'],requirement='Bind actual component glTF, fixed buffers/images, proper transforms and mountH; compiler boxes are not the art'),dict(step='Independent actual rendered engine consumer',owner='Nautilus presentation/editor integration',status='Offline exported fixture render exists; installed engine presentation is unimplemented'),dict(step='Source entry/gameplay/native player/performance adoption',owner='Architect selects later',status='Not assigned or proved')],sourceEffectsExecuted=False,enginePinUnchanged=True)
 dump(DOC/'kit-v1.intake.json',intake)
 usage=dict(id=NAME,phase='complete-eight-family-kit',definitionCount=12,units='metres',gridM=1,body=manifest['bodyProfile'],fullLane=manifest['laneProfile'],coordinateConversion=manifest['coordinateConversion'],coreCommit=CORE_COMMIT,coreArchiveSha256=CORE_SHA,sourceContentSeparateFromGenericDefinitions=True,sourceEffectsExecuted=False,sourceAndNeutralPhysicalContextsIndependent=True,globalFloorMappings=None,publicImports=['@nautilus-engine/core/parts','@nautilus-engine/core/world'],smallestConsumer='node consume_full.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/kit-v1.manifest.json OUTPUT [neutral-storage-v1]',requiredEditorPresenterBindings=intake['pending'][:3],externalPlacementGuides='kit-v1.placement-guides.json',supportedEdit='Translate + proper quarter turn a unit floor in a plain document; same footprint, no scaling',rawDefinitionSourceCommit=None,afterContentsClearance='Measured for these exact arrangements only; moving/replacing content requires rechecking')
 dump(DOC/'kit-v1.usage.json',usage)
 (DOC/'COMPLETE-USAGE.md').write_text(f'''# Complete LimeVault native masonry/storage kit

Eight required families are supplied through twelve stable definitions. The twelve exact definitions, buffers and painterly materials are used in a new 4 x 12 m LimeVault and an independent 4 x 4 m neutral storage fixture. The original four-part bay, its F1 correction and the approved LV2 are preserved separately.

The one-metre floor tile has a nominal 0.12 m slab. Standard panels are 1 x 2 x 0.16 m. The separately named upper course occupies h2..3; a four-metre inner-span vault has one-metre length, spring3 and analytic crown4.4 m. Decoded float32 bounds and actual chord clearances are recorded separately in the measures and clearance reports. The custom arch guarantees a measured rectangular 1.5 m by 2.5999999046325684 m opening. No old component is stretched or mirrored. Shelf widths are2 m; standard3 m and custom3.6 m posts remain distinct.

## Small working consumer

Use the unchanged exact {CORE_COMMIT} / SHA256 {CORE_SHA} package archive. In an isolated project outside source ancestry, install it with npm --offline --ignore-scripts and copy the package-relative kit plus consume_full.mjs and visual-closure.mjs. Run:

~~~text
node consume_full.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/kit-v1.manifest.json OUTPUT
node consume_full.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/kit-v1.manifest.json NEUTRAL_OUTPUT neutral-storage-v1
~~~

Only public /parts and /world imports are used. Exact definitions are discovered/opened, both arrangements compile, a supported unit tile translation/quarter turn is serialized/reopened/recompiled, and versions, locks, materials and floor meaning survive. The second invocation loads the neutral document independently with no source identity, rest or game runtime. Complete reachable glTF/buffer/image hashes are verified before success. Altered or missing geometry refuses, including replay into an output that once contained a pass report.

## Frames, support and body

Use [the external placement card](kit-v1.placement-guides.json) for native grid pivots, actual board loading planes and custom opening guides. These are Artist documentation outside strict engine records. They do not register an editor tool, create a travel port or grant standing support.

Native(x,y,h) maps to glTF(x,h,y), with reversed triangle winding for the reflected basis. Instance matrices are exact proper quarter turns with translation. No scale or mirror is used. All native instances keep ground floor binding at transform.h0. Bounded mountH translates prop solids and the separate actual visual map together. Actual decoded board tops provide load contacts; they do not create walking floors. Standard2.12 m floor spacing is retained as a convention, with only one explicit floor in each fixture.

The actual populated meshes separately admit the 1.75 m/r0.25 body and the full1 m-square/2.4 m-high aisle and inward pads. The LimeVault shelf-backed pocket is ordinary-body access only. Significant cloth, shelf and dry-bank projections are blockers. The new banks' measured perimeter/base is seated2 mm into the actual slab to remove coplanar contact faces; the mass supplies no standing support. Floors have exact finite support; a positive2^-40 m gap refuses without an area epsilon. Exteriors remain unbuilt. Roof/stock bounding proof and real load contacts describe geometry, not structural load capacity.

## Source and intake boundaries

The LimeVault near ChokedArch return and far DeadLetterDrain associations remain distinct inert metadata outside generic definitions. Original conditional REST_TIME followed by hp=maxhp is preserved without execution. Neutral storage acquires none of that behavior or adjacency. The new 4 x 12 m grid room is authored interpretation, not a scaled approved3.6 x 12 m shell or a claimed source-derived measurement.

The selected strict parts contract does not accept glTF fields. Nautilus Editor owns workshop registry/select/edit/history/save/reopen UI. Presentation/UI owns the actual curved mesh/material/mountH binding. These steps remain unimplemented; the compiler's generic AABB render bindings are not the pictured art. The installed public authoring proof above is real. No installed movement/presentation adoption, player, source dispatch, campaign, runtime selector, performance or publication claim is made.

## Reproduce and inspect

Use the recorded Python/NumPy/Pillow requirements and exact external Blender4.5.17 LTS pin. Every frame imports the actual glTF. The one declared neutral cutaway hides a recorded set of roof/near/right-wall objects only; all other views retain every scene mesh. There is no added ground receiver or render-only geometry modifier.

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/build_all_full.py --core-archive CORE_TGZ --blender BLENDER_EXE
~~~

Each hidden Blender worker has an actual five-minute deadline and retires on frame completion. Cost records distinguish assembled closures from standalone component-entry JSON, charge all backing including unused ranges, and separate editable/proof/review overhead. Sharing bytes proves component reuse, with no CPU/FPS/draw-call benefit inferred. Repeated native tile marks and final human material/fidelity feedback remain visible review matters. Contents rearrangements need new populated checks.
''',encoding='utf-8',newline='\n')
 cost=costs(manifest);asset='../../../../assets/room-archetypes/'+NAME+'/';tool='../../../../tools/art/room-archetypes/'+NAME+'/'
 html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LimeVault / native masonry and storage kit</title><style>body{background:#e7dfcd;color:#303a35;font:19px/1.55 Georgia,serif;max-width:1400px;margin:auto;padding:32px}img{display:block;width:100%;height:auto}figure{margin:30px 0}figcaption{font:15px system-ui;margin-top:8px;color:#586058}a{color:#356462}table{border-collapse:collapse;font:16px system-ui;width:100%}th,td{text-align:left;padding:9px;border-bottom:1px solid #cbbfa8}.links{font:16px/1.8 system-ui}</style><h1>A native masonry and storage kit</h1><p>Twelve stable definitions across eight component families. A new 4 x 12 m LimeVault and an independent 4 x 4 m neutral storage fixture use the same full-size parts and materials.</p>'
 for v in vp['views']:
  html+='<figure><a href="views/'+v['id']+'.png"><img loading="lazy" src="views/'+v['id']+'.png" alt="'+v['label']+'"></a><figcaption>'+v['label']+'</figcaption></figure>'
 html+='<h2>The approved appearance and the new grid room</h2><p>Same field of view and equivalent room-centred eye framing. New geometry, opening layout and review lighting are declared separately. The approved scene is preserved.</p><a href="kit-v1.approved-comparison.png"><img src="kit-v1.approved-comparison.png" alt="Approved LV2 and new grid assembly actual exports"></a><h2>Finite populated layout</h2><img src="kit-v1.plan.svg" alt="Independent finite support, actual bounds, full aisle, inward pads and ordinary rest pocket"><h2>Measured resources</h2><table>'
 for label,value in [('Definitions / required families','12 / 8'),('LimeVault / neutral placed instances','193 / 60'),('Combined assembled visual bytes',f"{cost['combinedAssembledVisualBytes']:,}"),('Complete standalone component-entry closure bytes',f"{cost['completeComponentEntryBytes']:,}"),('Common geometry buffer bytes',f"{cost['exactCommonGeometryBufferBytes']:,}"),('Dense / production unique triangles',f"{cost['denseUniqueTriangles']:,} / {cost['productionUniqueTriangles']:,}"),('Production / dense',f"{cost['productionToDenseUniqueRatio']:.3%}"),('Earlier Artist + corrected-bay paths fixed',str(clear['priorArtistAndCorrectedBayPathsPreserved']))]:html+='<tr><th>'+label+'</th><td>'+value+'</td></tr>'
 html+='</table><p>All backing ranges, textures, JSON and source overhead are charged. Shared bytes are component reuse; no whole-room, memory, CPU, draw-call or FPS advantage is inferred.</p><h2>Public workflow and engine intake</h2><p>Exact definitions, public compile, supported plain-document edit, serialization/reopen and independent neutral loading pass in a byte-verified isolated package. Actual curved views and mesh checks are separate from native AABB solids.</p><p>Nautilus Editor still owns workshop registration and edit/history/save/reopen UI. Presentation/UI still owns the curved glTF/material binding. No source action, exterior floor, campaign or player runtime is adopted.</p><div class="links">'
 for label,url in [('Usage','COMPLETE-USAGE.md'),('Intake checklist','kit-v1.intake.json'),('Native measures','kit-v1.native-measures.json'),('Placement card','kit-v1.placement-guides.json'),('Public proof',asset+'kit-v1.public-proof.json'),('Independent neutral proof',asset+'kit-v1.independent-neutral-proof.json'),('Changed/missing buffers',asset+'kit-v1.visual-closure-controls.json'),('Actual populated clearance',asset+'kit-v1.clearance.json'),('Complete cost ledger',asset+'kit-v1.costs.json'),('Component map',asset+'kit-v1.manifest.json'),('Exact visual closure',asset+'kit-v1.visual-closure.json'),('LimeVault document',asset+'lime-vault-v1.parts.json'),('Neutral document',asset+'neutral-storage-v1.parts.json'),('Actual LimeVault glTF',asset+'lime-vault-v1.gltf'),('Actual neutral glTF',asset+'neutral-storage-v1.gltf'),('Smallest working consumer',tool+'consume_full.mjs'),('Actual view provenance','kit-v1.view-provenance.json'),('Comparison scope','kit-v1.comparison-inputs.json'),('Selected original illustration','../../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png'),('Fixed first bay','index.html'),('Sources / notices','NOTICE.md')]:html+='<a href="'+url+'">'+label+'</a> | '
 html+='</div>';(DOC/'kit-v1.html').write_text(html,encoding='utf-8',newline='\n')
 print(json.dumps(dict(result='pass',completeEntryBytes=cost['completeComponentEntryBytes'],assembledBytes=cost['combinedAssembledVisualBytes'],productionTriangles=cost['productionUniqueTriangles'],denseTriangles=cost['denseUniqueTriangles'],ratio=cost['productionToDenseUniqueRatio'])))
if __name__=='__main__':main()
