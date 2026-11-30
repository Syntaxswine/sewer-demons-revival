"""Room-only gallery, exact resource accounting and actual-bounds plan."""
from pathlib import Path
from html import escape
import json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,OUT,DOC,BASE,NAME,dump,sha
from raster import scene,VIEWS
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def ref(p):return dict(path=p.resolve().relative_to(ROOT).as_posix(),sha256=sha(p),bytes=p.stat().st_size)
def costs():
 doc=read(OUT/'room.gltf');active={n['mesh'] for n in doc['nodes'] if 'mesh' in n};accs=set();mats=set()
 for mi in active:
  for p in doc['meshes'][mi]['primitives']:accs.update(p['attributes'].values());accs.add(p['indices']);mats.add(p['material'])
 intervals={}
 for ai in accs:
  a=doc['accessors'][ai];v=doc['bufferViews'][a['bufferView']];intervals.setdefault(v['buffer'],[]).append((v.get('byteOffset',0),v.get('byteOffset',0)+v['byteLength']))
 buffers=[]
 for i,b in enumerate(doc['buffers']):
  merged=[]
  for lo,hi in sorted(intervals.get(i,[])):
   if merged and lo<=merged[-1][1]:merged[-1][1]=max(hi,merged[-1][1])
   else:merged.append([lo,hi])
  activeBytes=sum(b-a for a,b in merged);p=(OUT/b['uri']).resolve()
  buffers.append(dict(**ref(p),declaredBytes=b['byteLength'],activeAccessorBackingBytes=activeBytes,unusedDeclaredBackingBytes=b['byteLength']-activeBytes,origin='unchanged accepted shell' if i==0 else 'new custom geometry'))
 used={doc['textures'][doc['materials'][m]['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in mats};images=[]
 for i,x in enumerate(doc['images']):
  p=(OUT/x['uri']).resolve();im=Image.open(p);images.append(dict(**ref(p),resolution=list(im.size),channels=len(im.getbands()),decodedPixelBytes=im.width*im.height*len(im.getbands()),referencedByActivePrimitive=i in used))
 reach=[OUT/'room.gltf',*(OUT/x['uri'] for x in doc['buffers']),*(OUT/x['uri'] for x in doc['images'])];c=read(OUT/'complexity.json')
 d=dict(scope='Complete reachable glTF closure; encoded files, not RAM/draw-call/FPS',scene=ref(OUT/'room.gltf'),buffers=buffers,textures=images,reachableFiles=[ref(p) for p in reach],fullReachableResourceBytes=sum(p.stat().st_size for p in reach),newGeometryBufferBytes=buffers[1]['bytes'],unchangedSharedShellBufferBytes=buffers[0]['bytes'],uniqueTriangleCount=c['productionUniqueTriangles'],instancedContentTriangleCount=c['productionInstancedTriangles'],shellTriangleCount=2196,totalDrawnTriangleCount=c['productionInstancedTriangles']+2196,denseCustomSourceTriangles=c['sourceTriangles'],productionToDenseCustomRatio=c['productionUniqueTriangles']/c['sourceTriangles'],perAsset=c['assets'],canonicalOldTexturesChanged=False,sceneSkinPolicy='Nine new original room-study materials; all canonical old textures remain fixed.',estimatedPerformance=None)
 dump(OUT/'resource-costs.json',d);return d
def plan():
 c=read(SRC/'composition.json');q=read(OUT/'clearance-report.json');im=Image.new('RGB',(1000,1300),(233,227,211));d=ImageDraw.Draw(im);font=lambda n:ImageFont.truetype('C:/Windows/Fonts/arial.ttf',n)
 xy=lambda p:(int(500+p[0]*124),int(650-p[1]*124))
 def rect(lo,hi,color,line=None,width=1):d.rectangle([xy([lo[0],hi[1]]),xy([hi[0],lo[1]])],fill=color,outline=line,width=width)
 d.text((35,28),'LIMEVAULT / POPULATED CLEARANCE',font=font(31),fill=(46,51,49));d.text((35,74),'Unchanged 4 x 6 m shell / separate room-study contents',font=font(20),fill=(75,79,72))
 for lo,hi in [([-.8,-2.8],[.8,2.8]),([-2,-3],[-.8,3]),([.8,-3],[2,3]),([-.8,-4],[.8,-2.8]),([-.8,2.8],[.8,4])]:rect(lo,hi,(204,205,184),(144,149,132))
 for x in [-2,2]:d.line([xy([x,-3]),xy([x,3])],fill=(79,79,75),width=12)
 for a in q['contents']:
  lo=a['bounds']['min'];hi=a['bounds']['max'];solid=a['collisionTreatment']=='solid';col=(135,118,93) if a['assetId'].startswith('shelf') else (197,178,142) if solid else (220,216,194)
  rect([lo['x'],lo['y']],[hi['x'],hi['y']],col if solid else None,(105,98,87) if solid else (178,177,154))
 rect([-.5,-3.95],[.5,3.95],None,(49,107,88),3)
 for y in [-3.45,3.45]:
  rect([-.5,y-.5],[.5,y+.5],None,(43,119,99),4);x0,y0=xy([0,y]);d.ellipse([x0-6,y0-6,x0+6,y0+6],fill=(43,119,99))
 for a,b in zip(c['route']['waypoints'],c['route']['waypoints'][1:]):d.line([xy(a),xy(b)],fill=(43,119,99),width=4)
 x,y=xy(c['standingPoints']['restByHardenedShelf']);d.ellipse([x-31,y-31,x+31,y+31],outline=(90,89,139),width=3)
 d.text((785,790),'Shelf-backed\nstanding point',font=font(20),fill=(74,71,113))
 for p,t in [((355,115),'FAR: exit0 / DeadLetterDrain'),((295,1167),'RETURN: exit1 / ChokedArch'),((36,1212),'Green: continuous 1 m x 2.4 m envelope + inward pads.'),((36,1242),'Support only from real floor panels. No exterior crossing.')]:d.text(p,t,font=font(20),fill=(55,75,65))
 p=DOC/'views/layout-clearance.png';im.save(p,compress_level=6);dump(DOC/'plan-provenance.json',dict(scene=ref(OUT/'room.gltf'),clearance=ref(OUT/'clearance-report.json'),plan=ref(p),method='Actual decoded instance bounds, original five finite floor panels and tested route/pads. No new source crossing.'))
def manifest(cost):
 sources=[p for p in SRC.rglob('*') if p.is_file()]+[p for p in (ROOT/'tools/art/room-archetypes/lime_room').glob('*') if p.is_file()]
 dump(OUT/'visual-manifest.json',dict(schemaVersion=1,profile='artist-detailed-room-visual-closure-v1',studyId=NAME,roomId='TheLimeVault',assignmentCommit=BASE,visualEntry=ref(OUT/'room.gltf'),reachableResources=cost['reachableFiles'],canonicalShell=dict(querySha256='221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215',visualManifestSha256='29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794',buffer=cost['reachableFiles'][1],unchanged=True),populatedOverlay=ref(OUT/'populated-query-overlay.json'),meshAndMaterialSources=[ref(p) for p in sorted(sources)],productionAssetLibrary=ref(OUT/'asset-library.json'),productionEditableObj=ref(OUT/'production-assets.obj'),queryIdentityIsVisualIdentity=False,sourceDispatchImplemented=False,limits=['Separate furnished study. Canonical empty forms/materials/queries/catalogues remain fixed.','Exact scene plus all reachable buffers/images are required for visual identity.','No native/renderer/source-entry authority.']))
def page(cost):
 q=read(OUT/'clearance-report.json')
 captions=['From the near approach: long shelves flank a continuous dry aisle. Eye 1.60 m; the far opening remains distinct.','Looking toward the return: the different sack profiles change the rhythm inside the same fixed shell.','Tied, settled, burst and hardened bags on real boards. Shallow wear is paint; bulk is actual geometry.','A small curled rat and a laced bird, kept rather than rotted. Hollow bone openings; no living cast.','A supported shelf-backed space remains accessible. Source rest and HP behavior are data, unexecuted.']
 figures=''.join('<figure><a href="views/'+v['id']+'.png"><img src="views/'+v['id']+'.png" alt="'+escape(v['label'])+'"></a><figcaption>'+cap+'</figcaption></figure>' for v,cap in zip(VIEWS,captions))
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LimeVault / furnished room test</title>
<style>*{box-sizing:border-box}body{margin:0;background:#e9e2d0;color:#303633;font:18px/1.6 Georgia,serif}main{max-width:1200px;margin:auto;padding:40px 24px}h1{font-size:clamp(32px,5vw,54px);line-height:1.13;font-weight:normal}h2{font-size:29px;font-weight:normal;margin-top:45px}a{color:#496263;text-underline-offset:3px}figure{margin:28px 0}img{display:block;width:100%;height:auto}figcaption{font:15px/1.5 system-ui,sans-serif;margin-top:9px;color:#555e55}nav{display:flex;flex-wrap:wrap;gap:22px;font:16px system-ui,sans-serif}header{border-bottom:1px solid #b6ac98;padding-bottom:28px}.kicker{font:14px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#62635b}table{border-collapse:collapse;width:100%;font:16px/1.5 system-ui,sans-serif}td,th{border-bottom:1px solid #c5bba5;padding:10px;text-align:left;vertical-align:top}.small{font:15px/1.6 system-ui,sans-serif}details{border-top:1px solid #b6ac98;padding:18px 0}code{font-size:.86em;overflow-wrap:anywhere}@media print{main{max-width:none;padding:0}figure{break-inside:avoid}}</style>
<main><header><div class="kicker">The Old Drains / TheLimeVault / actual exported room study</div><h1>A store where nothing wet grows</h1><p>Long shelves, sacks gone hard and white powder. A brief reprieve through dryness, with small remains that the lime keeps from rot.</p><nav><a href="#room">The room</a><a href="#comparison">Empty / dressed</a><a href="#space">Measured space</a><a href="#source">Source</a><a href="#evidence">Files and evidence</a></nav></header><section id="room">'''+figures+'''</section><section id="comparison"><h2>The same shell, pose and light</h2><figure><a href="views/comparison.png"><img src="views/comparison.png" alt="Actual empty and furnished scene at the same pose and light"></a><figcaption>Same fixed shell, room-study skins, camera and lighting parameters. Only the new contents are removed on the left. Canonical empty-shell geometry and textures remain untouched.</figcaption></figure></section>
<section id="space"><h2>Space left to move</h2><p>The central route and inward pads are checked against the populated export. Substantial shelves and sacks block the query. Low powder and small bones are cosmetic; the five unchanged shell floor panels provide all support.</p><figure><a href="views/layout-clearance.png"><img src="views/layout-clearance.png" alt="Populated bounds, continuous route and separate near/far pads"></a><figcaption>Green: 1 m width and 2.4 m headroom. Separate ordinary body: 1.75 m height and 0.25 m radius. Outer seams supply no exterior landing.</figcaption></figure></section>
<section id="source"><h2>The original room</h2><p>The former lime store has long shelves, burst and hardened sacks, pale bag shadows, clean small bones and sharp dry air. The near return remains ChokedArch; the far opening remains DeadLetterDrain. Construction, placement and new skin colours are interpretation inside the accepted 4 × 6 m shell.</p><p><a href="../../../../art-source/room-illustrations/source-passages/L3-TheLimeVault.twee">Full original passage</a> · <a href="../../../../art-source/room-illustrations/L3/TheLimeVault/v1.record.json">Selected A3 request / QA</a></p><figure><a href="../../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png"><img src="../../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png" alt="Unchanged selected A3 reference"></a><figcaption>Original A3 v1. No reference-image or supplied-photo pixels were used as skins.</figcaption></figure></section><section id="evidence"><h2>Measured files and limits</h2><table>'''
 asset='../../../../assets/room-archetypes/'+NAME+'/'
 source='../../../../art-source/room-archetypes/'+NAME+'/'
 rows=[('Scene','<a href="'+asset+'room.gltf">Complete room glTF</a>; all buffers/textures accompany the portable room pack.'),('Triangles',f"{cost['uniqueTriangleCount']:,}"+' unique content triangles; '+f"{cost['instancedContentTriangleCount']:,}"+' instanced contents + 2,196 unchanged shell triangles.'),('Simplification',str(cost['denseCustomSourceTriangles'])+' dense custom source → '+str(cost['uniqueTriangleCount'])+' production ('+f"{100*cost['productionToDenseCustomRatio']:.2f}"+'% retained). Flat members unchanged.'),('Reachable visual cost',f"{cost['fullReachableResourceBytes']:,}"+' encoded bytes. Geometry backing: '+f"{cost['unchangedSharedShellBufferBytes']:,}"+' unchanged shell + '+f"{cost['newGeometryBufferBytes']:,}"+' new contents bytes.'),('Clearance',str(len(q['paths']))+' body/lane route and pad checks; 16 transformed continuous sweeps; '+str(len(q['sackContacts']))+' sack base contacts; '+str(len(q['negatives']))+' focused authoring refusals.'),('Story','Conditional REST_TIME then hp=maxhp stays inert. No rest button, inventory, source dispatch, clock/RNG or actors.'),('Review limits','Offline actual-buffer CPU views under a declared review rig. Installed movement, runtime rendering, gameplay, exterior crossings, human material/tiling approval and RAM/draw-call/FPS remain unproved.')]
 for k,v in rows:html+='<tr><th>'+k+'</th><td>'+v+'</td></tr>'
 html+='</table><details><summary>Exact files, provenance and reproduction</summary><p class="small">'
 for label,url in [('Visual closure',asset+'visual-manifest.json'),('Per-asset / resource costs',asset+'resource-costs.json'),('Populated clearance',asset+'clearance-report.json'),('Query overlay',asset+'populated-query-overlay.json'),('Public shape evidence',asset+'public-geometry-check.json'),('Composition / collision',source+'composition.json'),('Editable dense OBJ',source+'dense-assets.obj'),('Production assets OBJ',asset+'production-assets.obj'),('Camera / material / light provenance','view-provenance.json'),('Reproduction / limits','README.md')]:html+='<a href="'+url+'">'+label+'</a> · '
 html+='</p><p class="small">Query and visual identities are separate. Shared empty catalogues and reserved zones are unchanged. The portable pack carries this room and its reachable resources; full preservation/project checks require the complete fixed Git checkout.</p></details></section></main></html>'
 (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 readme=f"""# Detailed LimeVault room test

One actual furnished room from fixed brief {BASE}. The accepted4×6m shell, all1043 prior Artist files, source image and source bytes stay fixed. Curdworks is held separately. This study is not a new shared template, catalogue or runtime input.

[Open the room gallery](index.html). Original contents include long boards/supports, five sack forms, dry drifts/bag shadows, a small curled rat and laced bird skeleton with hollow bone openings. No A3/private/supplied-photo pixels enter the skins. Near TheLimeVault:exit:1 remains ChokedArch; far exit0 remains DeadLetterDrain. Original conditional REST_TIME then hp=maxhp stays unexecuted data.

All substantial shelves/sacks use actual-mesh-backed conservative blockers in the separate room overlay. Cosmetic low powder, chalk-outline ribbons, tiny bones and ties provide no step, support or walking grant. Five unchanged shell panels provide floor. The1×2.4m route/inward pads are separately tested from the1.75m/r.25 body. Own-side lanes stop at the outer planes; no isolated seam landing/exterior/crossing is granted. Local, assembly and native floor maps remain distinct.

The complete scene references the exact original shell buffer with nine new room-study skin bindings. Canonical original textures/query/manifest/catalogues remain exact. Actual views decode all glTF buffers and rigid placements. Invisible review lights, gamma approximation, shadow filtering and ambient art shading are recorded in view-provenance.json; no story lamp or photometric/provider conformance is implied.

## Reproduce in the full fixed checkout

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime_room/build_all.py
npm run check
npm test
python -B tools/art/run.py tools/art/check_art.py
~~~

Python3 + NumPy2.3.5/Pillow13.0.0 per tools/art/requirements.txt; Node per package.json. Raster text uses WindowsArial at C:/Windows/Fonts/arial.ttf. No Blender, network service or sibling checkout is used. The pipeline regenerates native sources, geometry, paint, public geometry evidence, actual views and reports deterministically. The frozen-input manifest is prepared once from raw Git; subsequent Git-free rebuild reads that fixed manifest.

The room-only portable pack carries the complete glTF closure, editable custom source/material recipes, views and original reference. It can be viewed/imported independently of other room studies. Full-project preservation/source checks intentionally require the complete exact Git archive. No browser layout, installed-native movement, source entry, campaign, renderer conformance or performance claim is made. Final human material/tiling approval stays open.

Measured resource/triangle counts are in resource-costs.json. Flat members were not subdivided for a quota. Curved sacks/bones have genuine dense/production sampling. No shell, aperture, metre or exterior is resized. No server/helper needs retention.
"""
 (DOC/'README.md').write_text(readme,encoding='utf-8',newline='\n')
def main():
 cost=costs();plan();manifest(cost);page(cost)
 sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
 from review_page import check_html
 links=check_html(DOC/'index.html',ROOT);dump(DOC/'review-links.json',dict(result='pass',htmlLinks=links,browserLayoutClaim=False))
 print(json.dumps(dict(result='pass',htmlLinks=links,reachableVisualBytes=cost['fullReachableResourceBytes'],triangles=cost['totalDrawnTriangleCount'])))
if __name__=='__main__':main()
