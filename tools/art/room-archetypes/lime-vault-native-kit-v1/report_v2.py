"""A6-V1 visual child: real cost closure, comparison, usage and review routing."""
import copy,os
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from common import *
from geom import bounds
from visual import decoded
from visual_v2 import VOUT,VSRC,VDOC
from report_full import reachable,scene_cost
from placement_guides_v2 import main as placement_card
from check_placement_v2 import main as audit_placement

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
 (VDOC/'plan.svg').write_text(''.join(svg),encoding='utf-8',newline='\n')


def link(path):return os.path.relpath(path,VDOC).replace('\\','/')

def costs(manifest):
 scenes=[scene_cost(ROOT/a['scene']['path']) for a in manifest['arrangements']]
 scene_sets=[reachable(ROOT/a['scene']['path']) for a in manifest['arrangements']]
 assembled=set.union(*scene_sets);complete={ROOT/r['path'] for r in read(OUT/'kit-v2.visual-closure.json')['resources']}
 component_roots={ROOT/v['visual']['path'] for c in manifest['components'] for v in c['visualVariants']}
 need(complete==assembled|component_roots,'Every selected variant payload is reachable in the actual fixtures')
 common=scene_sets[0]&scene_sets[1];buffers={p for p in complete if p.suffix=='.bin'}
 old_buffers={p for p in read(OUT/'kit-v1.costs.json')['exactCommonGeometryBuffers'] for p in [ROOT/p['path']]}
 # Floor variants repeat physical streams with distinct UV accessors. Count all
 # encoded backing, while the dense/reduced shape count counts the form once.
 duplicated_uv_buffers=sum(p.stat().st_size for p in (VOUT/'components').glob('floor-*.bin'))-(VOUT/'components/floor-0-0.bin').stat().st_size
 required={ROOT/r['path'] for r in read(OUT/'kit-v2.minimum-consumer.json')['files']}
 inventory=dict(scope='Additive visual-v2 sources and tools plus exact reused v1 inventory; all pack overhead is separately raw-Git charged',sourcePaths=sorted({p.relative_to(ROOT).as_posix() for p in VSRC.rglob('*') if p.is_file()}|{(VSRC/'source-inventory.json').relative_to(ROOT).as_posix()}),toolPaths=sorted(p.relative_to(ROOT).as_posix() for p in Path(__file__).parent.iterdir() if p.is_file() and ('v2' in p.stem)),reusedV1Inventory=ref(SRC/'kit-v1.source-inventory.json'))
 dump(VSRC/'source-inventory.json',inventory)
 result=dict(scope='Exact complete encoded reachable closure. All UV variant backing is charged; no memory/CPU/FPS benefit is inferred.',scenes=scenes,combinedAssembledVisualResources=[ref(p) for p in sorted(assembled)],combinedAssembledVisualBytes=sum(p.stat().st_size for p in assembled),completeComponentEntryResources=[ref(p) for p in sorted(complete)],completeComponentEntryBytes=sum(p.stat().st_size for p in complete),standaloneEntryJsonOverheadBytes=sum(p.stat().st_size for p in component_roots),exactCommonResourcesBetweenFixtures=[ref(p) for p in sorted(common)],exactCommonBytesBetweenFixtures=sum(p.stat().st_size for p in common),allVisualBuffers=[ref(p) for p in sorted(buffers)],allVisualBufferBytes=sum(p.stat().st_size for p in buffers),additionalFloorUvVariantBackingBytes=duplicated_uv_buffers,unusedBackingBytes=sum(b['unusedBackingBytes'] for b in scenes[0]['buffers']),oldV1BuffersNotReachableInV2=[ref(p) for p in sorted(old_buffers-buffers)],oldV1PreservationBytesNotChargedAsV2Runtime=sum(p.stat().st_size for p in old_buffers-buffers),smallConsumerRequiredData=[ref(p) for p in sorted(required)],smallConsumerRequiredDataBytes=sum(p.stat().st_size for p in required),denseUniquePhysicalTriangles=sum(c['denseTriangles'] for c in manifest['components']),productionUniquePhysicalTriangles=sum(c['productionTriangles'] for c in manifest['components']),visualEntryCount=sum(len(c['visualVariants']) for c in manifest['components']),nativeDefinitionCount=12,requiredFamilies=8,physicalStreamIdentityUnchangedForms=10,newGeometryVersions=2,firstPhaseEdited=False,componentMetrics=manifest['components'],newEditableSourceBytes=sum((ROOT/p).stat().st_size for p in inventory['sourcePaths']),newReproductionToolBytes=sum((ROOT/p).stat().st_size for p in inventory['toolPaths']),externalCoreArchive=dict(commit=CORE_COMMIT,sha256=CORE_SHA,bytes=1927595,included=False),externalRenderer=ref(SRC/'render-dependency.json'),allReviewAndPreservedSourceBytes='Charged in the fixed raw-Git portable pack inventory, not hidden as runtime geometry.',estimatedCpuBenefit=None,estimatedFpsBenefit=None,wholeFormOrPerformanceReuseClaim=False)
 result['productionToDensePhysicalRatio']=result['productionUniquePhysicalTriangles']/result['denseUniquePhysicalTriangles'];dump(OUT/'kit-v2.costs.json',result);return result

def comparison(vp):
 old=read(DOC/'kit-v1.view-provenance.json');by={v['id']:v for v in vp['views']};original=old['views'][0]
 for key in ['position','target','fovDeg']:
  need(original[key]==by['kit-entry-eye'][key]==by['kit-entry-old-rig'][key],'Literal identical before/after entry framing')
 plan=read(VSRC/'render-plan.json');need(plan['originalLights']==read(SRC/'kit-v1.render-plan.json')['lights'],'Original lighting control exact')
 approved=DOC/'references/approved-lv2-entry.png'
 panels=[(approved,'Approved LV2 / separate 3.6 m shell'),(ROOT/original['path'],'544 before / 4 m grid / original rig'),(ROOT/by['kit-entry-old-rig']['path'],'Visual child / SAME original rig'),(ROOT/by['kit-entry-eye']['path'],'Visual child / preferred near-side rig')]
 poster=Image.new('RGB',(2048,1510),(231,223,205));d=ImageDraw.Draw(poster);font=ImageFont.load_default(size=23)
 for i,(path,label) in enumerate(panels):
  x=(i%2)*1024;y=(i//2)*735;d.text((x+15,y+14),label,fill=(42,49,44),font=font);poster.paste(Image.open(path).resize((1024,683),Image.Resampling.LANCZOS),(x,y+48))
 d.text((15,1480),'Actual exports. All grid entries: same eye h1.60 m, camera/target/FOV64. Exposure remains0.',fill=(42,49,44),font=ImageFont.load_default(size=19));poster.save(VDOC/'comparison.png')
 dump(VDOC/'comparison.json',dict(parentSource='5440842ce8861acab618be8e8c291cec45a34b35',before=original,afterSameRig=by['kit-entry-old-rig'],preferred=by['kit-entry-eye'],approvedReference=ref(approved),gridRoomProportionsChanged=False,gridWidthM=4,gridLengthM=12,analyticCrownM=4.4,geometryChanged=['Recessed mortar / two half-metre actual vault courses','Full-kit burst uses exact approved hero cloth and fill streams'],finishChanged=['Quiet4m floor atlas via16 unit-tile UV entries','Full-kit cap courses/voussoirs and quiet stone fields'],packingChanged='Near left bays start0.35m; one local rest-side gap; dense asymmetric actual-size loads plus3 ground loads',lightingChanged=dict(before=plan['originalLights'],after=plan['lights'],environmentBefore=plan['originalEnvironment'],environmentAfter=plan['environment']),limits=['The same-rig frame separates geometry/finish/packing changes from the preferred lighting change.','The approved LV2 panel has equivalent centred framing but different width/openings and its original lighting; it is the visual target, not the new grid measurement.','Offline renders supply no installed presenter or movement authority.']))

def material_sheet():
 sources=[VOUT/'materials/floor-atlas-v2.png',VOUT/'materials/cap-courses-v2.png',VOUT/'materials/stone-field-v2.png']
 image=Image.new('RGB',(1536,600),(231,223,205));d=ImageDraw.Draw(image);font=ImageFont.load_default(size=19)
 for i,p in enumerate(sources):image.paste(Image.open(p).resize((512,512)),(i*512,50));d.text((i*512+12,18),p.stem,fill=(42,49,44),font=font)
 d.text((12,572),'Original full-kit finish masters; no new displacement, floor support or first-bay material edit.',fill=(42,49,44),font=font);image.save(VDOC/'finishes.png')

def main():
 VDOC.mkdir(parents=True,exist_ok=True);manifest=read(OUT/'kit-v2.manifest.json');vp=read(VDOC/'view-provenance.json');clear=read(OUT/'kit-v2.clearance.json');proof=read(OUT/'kit-v2.public-proof.json')
 need(len(vp['views'])==9,'Nine actual final frames')
 for v in vp['views']:need(sha(ROOT/v['path'])==v['sha256'] and sha(ROOT/v['sourceScene']['path'])==v['sourceScene']['sha256'],'Current actual exported frame')
 comparison(vp);material_sheet();plan(manifest);cost=costs(manifest)
 sheet=Image.new('RGB',(1728,1338),(231,223,205));d=ImageDraw.Draw(sheet)
 for i,v in enumerate(vp['views']):
  x=(i%3)*576;y=(i//3)*446;sheet.paste(Image.open(ROOT/v['path']).resize((576,384)),(x,y));d.text((x+10,y+398),v['id'],font=ImageFont.load_default(size=18),fill=(42,49,44))
 sheet.save(VDOC/'contact.png')
 placement_card();audit_placement()
 intake=read(DOC/'kit-v1.intake.json');intake['phase']='complete-native-kit-visual-child';intake['publicInstalledAuthoringProof']=ref(OUT/'kit-v2.public-proof.json');intake['minimumDataConsumer']=ref(OUT/'kit-v2.minimum-consumer.json');intake['installedMovementOrPresentationAdoption']=False;dump(VDOC/'intake.json',intake)
 counts=[len(a['instances']) for a in [read(ROOT/x['recipe']['path']) for x in manifest['arrangements']]]
 usage=f'''# Full-kit visual child / A6-V1

This is a separate child of fixed5440842. The corrected first128 files and all twelve v1 definitions/default visuals remain available. The original 4 x 12 m and 4 x 4 m documents, views and named packs are preserved. No one-metre part is scaled or mirrored.

The active child still has twelve definitions across eight families. Vault-span4@1.1.0 has real two-course stone joints and a recessed continuous mortar backing, within the original custom spring/span/crown envelope. Weighted-burst@1.1.0 uses the exact approved LV2 hero cloth and load at their native size. The other ten native definitions and their physical streams are unchanged. Full-kit glTF entries/UVs/materials are separately named; the first bay's default materials are untouched. Sixteen UV entries map the one-metre floor to an explicit4 m finish atlas; every backing buffer is charged. No texture grants support.

The room has {counts[0]} instances; the independent neutral fixture has {counts[1]}. Both use all twelve identical selected definitions and the same exact finish resources. Packing is denser near the entry and unequal across sides. The current recipe separately proves real floor/load contact, the ordinary1.75 m/r0.25 body, the full1 x 2.4 m aisle/pads and the ordinary-only rest approach. Actual cloth, shelves and banks remain blockers. No exterior support or new floor is inferred.

## Small working consumer

Use the unchanged byte-verified core archive {CORE_COMMIT}, SHA256 {CORE_SHA}. Install offline with --ignore-scripts in an isolated project. Copy the declared data-only files from kit-v2.minimum-consumer.json plus consume_v2.mjs and visual-closure.mjs:

~~~text
node consume_v2.mjs KIT_ROOT assets/room-archetypes/{NAME}/kit-v2.manifest.json OUTPUT
node consume_v2.mjs KIT_ROOT assets/room-archetypes/{NAME}/kit-v2.manifest.json NEUTRAL_OUTPUT neutral-storage-v2
~~~

The public installed authoring proof is real: discovery/open, compile, a plain-document unit-tile translation/proper turn, serialize/reopen and independent stripped-data neutral loading pass. All465 installed core files are byte-verified. All declared finish glTFs, external buffers and images are verified before success. Changed/missing floor geometry and stale pass reports refuse. No editable mesh models, original game files, Blender or generator are required by the stripped consumer.

Nautilus Editor still owns workshop registration/select/edit/history/save/reopen UI. Presentation/UI still owns the actual curved mesh/material/mountH binding; glTF is not a strict native definition field. No installed movement/presentation adoption, player/campaign/source dispatch or performance claim is made. The LimeVault's two original associations and conditional REST_TIME then hp=maxhp remain separate inert data; the neutral fixture inherits none of them.

## Reproduction and costs

~~~text
python -B tools/art/run.py tools/art/room-archetypes/{NAME}/build_all_v2.py --core-archive CORE_TGZ --blender BLENDER_EXE
~~~

Actual-export preferred entry, far, clay, cloth/bank/rest close views and neutral reuse views accompany a same-camera/old-rig control. The explicit neutral cutaway alone hides recorded imported objects. No render-only geometry modifier, ground receiver or hidden exposure change is used. Each hidden Blender worker has an actual five-minute timeout and retires after its frame.

Full component-entry closure is{len(cost['completeComponentEntryResources'])} files/{cost['completeComponentEntryBytes']:,} bytes; combined assembled closure is{len(cost['combinedAssembledVisualResources'])} files/{cost['combinedAssembledVisualBytes']:,} bytes. Additional floor UV backing costs{cost['additionalFloorUvVariantBackingBytes']:,} bytes. All buffer ranges, images, standalone entries, source/pack overhead and preserved old resources are distinct. Shared component bytes do not establish whole-room reuse or CPU/FPS benefit.

Visual judgment: this pass restores a visible stone-vault rhythm, quiets the repeated floor stamp and brings warm near-side emphasis/deeper recession back toward the approved LV2. The fixed-module kit still has more regular shelf construction and packing than the freely composed approved room. Human fidelity/material/tiling review remains separate from the positive geometry and public authoring checks. Other rooms/Curdworks remain held.
'''
 (VDOC/'USAGE.md').write_text(usage,encoding='utf-8',newline='\n')
 html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LimeVault / native kit visual child</title><style>body{background:#e7dfcd;color:#303a35;font:19px/1.55 Georgia,serif;max-width:1440px;margin:auto;padding:32px}img{width:100%;display:block}figure{margin:32px 0}figcaption,.links{font:16px/1.6 system-ui}a{color:#356462}table{border-collapse:collapse;width:100%;font:16px system-ui}td,th{padding:9px;text-align:left;border-bottom:1px solid #bcb29d}</style><h1>Stone, cloth and recession</h1><p>A6-V1: a separate visual child of the complete native kit. Twelve definitions, eight families, unchanged4 x 12 m and4 x 4 m footprints. The corrected first bay and complete544 baseline remain fixed.</p><figure><img src="comparison.png" alt="Approved LV2, original native kit, controlled new old-light view and preferred child"><figcaption>All grid entry frames share the literal camera/target/FOV. The old-rig control separates finish/geometry/packing from lighting.</figcaption></figure>'
 for v in vp['views']:
  html+='<figure><a href="views/'+v['id']+'.png"><img loading="lazy" src="views/'+v['id']+'.png" alt="'+v['label']+'"></a><figcaption>'+v['label']+'</figcaption></figure>'
 html+='<h2>Finite populated layout</h2><img src="plan.svg" alt="Actual finite tiles and populated bounds, separate aisle/rest and unmatched edges"><h2>Quieter finish masters</h2><img src="finishes.png" alt="Floor atlas, end-cap courses and quiet stone field"><h2>Measured closure</h2><table>'
 for label,value in [('Definitions / families / finish entries','12 / 8 / '+str(cost['visualEntryCount'])),('Lime / independent neutral instances',str(counts[0])+' / '+str(counts[1])),('Full component-entry closure bytes',f"{cost['completeComponentEntryBytes']:,}"),('Combined assembled closure bytes',f"{cost['combinedAssembledVisualBytes']:,}"),('Dense / reduced unique physical triangles',f"{cost['denseUniquePhysicalTriangles']:,} / {cost['productionUniquePhysicalTriangles']:,}"),('Production / dense physical shapes',f"{cost['productionToDensePhysicalRatio']:.3%}"),('Exact common bytes between fixtures',f"{cost['exactCommonBytesBetweenFixtures']:,}"),('Installed movement / presentation adoption','No')]:html+='<tr><th>'+label+'</th><td>'+value+'</td></tr>'
 html+='</table><p>Geometry and authoring proofs do not establish visual fidelity. Fixed modules still read more regularly than the approved freely composed room. Human appearance review remains open. No other-room, source-action or engine implementation is included.</p><div class="links">'
 links=[('Usage',VDOC/'USAGE.md'),('Intake checklist',VDOC/'intake.json'),('Literal identity audit',OUT/'kit-v2.identity-audit.json'),('Actual populated clearance',OUT/'kit-v2.clearance.json'),('Public installed authoring',OUT/'kit-v2.public-proof.json'),('Independent neutral',OUT/'kit-v2.independent-neutral-proof.json'),('Stripped data consumer',OUT/'kit-v2.minimum-consumer.json'),('Changed/missing buffers',OUT/'kit-v2.visual-closure-controls.json'),('Full costs',OUT/'kit-v2.costs.json'),('Complete visual closure',OUT/'kit-v2.visual-closure.json'),('Native/finish manifest',OUT/'kit-v2.manifest.json'),('Actual Lime glTF',VOUT/'lime-vault-v2.gltf'),('Actual neutral glTF',VOUT/'neutral-storage-v2.gltf'),('Consumer code',Path(__file__).with_name('consume_v2.mjs')),('View provenance',VDOC/'view-provenance.json'),('Comparison record',VDOC/'comparison.json'),('Placement card',VDOC/'placement-card.json'),('Preserved complete544 gallery',DOC/'kit-v1.html'),('Preserved first bay',DOC/'index.html'),('Selected illustration',ROOT/'assets/illustrations/rooms/L3/TheLimeVault-v1.png'),('Sources and notices',DOC/'NOTICE.md')]
 links.append(('Placement audit',OUT/'kit-v2.placement-audit.json'))
 for label,path in links:html+='<a href="'+link(path)+'">'+label+'</a> | '
 html+='</div>'; (VDOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 print(json.dumps(dict(result='pass',actualViews=9,completeEntryBytes=cost['completeComponentEntryBytes'],assembledBytes=cost['combinedAssembledVisualBytes'],completeEntryResources=len(cost['completeComponentEntryResources']),physicalTriangleRatio=cost['productionToDensePhysicalRatio'])))
if __name__=='__main__':main()
