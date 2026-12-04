"""Deterministic resources, preservation and actual-view gallery."""
from candidate_lib import *
from html import escape
from PIL import Image,ImageDraw

def freeze():
 path=SRC/'prior-paths.json'
 if (ROOT/'.git').exists():
  prefixes=[x+'/room-archetypes' for x in ['art-source','assets','tools/art','docs/art']];rows=[]
  for line in subprocess.check_output(['git','ls-tree','-r',JOINT,*prefixes],cwd=ROOT).decode().splitlines():
   meta,p=line.split('\t');b=(ROOT/p).read_bytes();oid=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();need(oid==meta.split()[2],'Prior Artist Git bytes '+p);rows.append(dict(path=p,gitBlobId=oid))
  summary=dict(commit=JOINT,pathsChecked=len(rows),pathBlobManifestSha256=hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest(),changedOldPaths=0)
  if path.exists():need(read(path)==summary,'Prior path summary stable')
  else:dump(path,summary)
 else:need(path.exists(),'Fixed prior preservation receipt required in small pack')
 return read(path)

def validate_resources(root,manifest):
 for row in manifest['completeReachableResources']:
  p=root/row['path'];need(p.is_file(),'VISUAL_RESOURCE_MISSING '+row['path']);need(sha(p)==row['sha256'] and p.stat().st_size==row['bytes'],'VISUAL_RESOURCE_HASH '+row['path'])
 return len(manifest['completeReachableResources'])

def resources():
 entries=[OUT/x for x in ['bag-decoded.gltf','room-after.gltf','duct-before.gltf','duct.gltf','duct-nudged.gltf']];rr=sorted(set(p for x in entries for p in closure(x)))
 manifest=dict(candidateIdentity='mesh-seam:closed-bag-candidate-1',toolSelection=ref(SRC/'tool-selection.json'),policy=ref(SRC/'candidate-policy.json'),closedInstancesInRoom=21,entries=[ref(p) for p in entries],completeReachableResources=[ref(p) for p in rr],resourceBytes=sum(p.stat().st_size for p in rr),candidateNotAcceptedReplacement=True)
 dump(OUT/'visual-manifest.json',manifest);validate_resources(ROOT,manifest)
 costs=[]
 for e in entries:
  cc=closure(e);costs.append(dict(entry=ref(e),reachableFiles=len(cc),reachableBytes=sum(p.stat().st_size for p in cc)))
 proof=[]
 for c in read(OUT/'application-report.json')['carriers']:
  label=c['label'];proof.append(dict(carrier=label,inputFaces=c['inputFaces'],addedFaces=c['addedFaces'],addedCorners=sum(x['addedCorners'] for x in c['steps']),movedPoints=sum(x['movedPoints'] for x in c['steps']),maximumMovementM=max(x['maximumDisplacementM'] for x in c['steps']),sourceCarrier=ref(A/'fixtures'/(c['inputCarrier']+'.preview-mesh.json')),candidateJson=ref(OUT/(label+'.candidate.json')),resultFiles=[ref(OUT/'results'/(label+'-'+x['seam']+'.json')) for x in c['steps']]))
 dump(OUT/'costs.json',dict(result='measured file/face costs; timing is separate historical measurement',carriers=proof,visualEntries=costs,completeEntryUnion=dict(files=len(rr),bytes=manifest['resourceBytes']),newBagPatchBinaryBytes=(OUT/'bag-decoded.patch.bin').stat().st_size,newBagFaces=120,patchPrimitivesInRoom=21,additionalRoomTriangles=2520,originalInputBuffersChanged=0,rawSourceSnapshots=[ref(p) for p in sorted((S/'originals').iterdir()) if p.is_file()],reviewedToolFiles=read(SRC/'tool-selection.json')['files'],ramOrFpsBenefitMeasured=False,stockOrNativeAdoption=False))

def gallery():
 plan=read(SRC/'render-plan.json');rows=[];groups=[]
 for v in plan['views']:
  p=DOC/'view-records'/(v['id']+'.json');need(p.exists(),'Missing actual view '+v['id']);row=read(p);need(row['image']['sha256']==sha(ROOT/row['image']['path']),'Actual view bytes');need(row['sceneIdentity']['sha256']==sha(ROOT/v['scene']),'Actual scene for view');rows.append(row)
 for pair in dict.fromkeys(v['pair'] for v in plan['views']):
  vv=[v for v in rows if v['pair']==pair];need(len(vv)==2 and vv[0]['position']==vv[1]['position'] and vv[0]['target']==vv[1]['target'] and vv[0]['lights']==vv[1]['lights'] and vv[0]['environment']==vv[1]['environment'],'Exact pair framing/light')
  groups.append('<section><h2>'+escape(pair)+'</h2><div class="pair">'+''.join('<figure><figcaption>'+v['state']+'</figcaption><a href="views/'+v['id']+'.png"><img src="views/'+v['id']+'.png" alt="'+escape(v['id'])+'"></a></figure>' for v in vv)+'</div></section>')
 dump(DOC/'view-provenance.json',dict(renderer='Pinned Blender4.5.17LTS/Cycles CPU',rendererSource=ref(Path(__file__).with_name('render_scene.py')),plan=ref(SRC/'render-plan.json'),views=rows,retouch=False,geometryRepairModifiers=False,wireShaderDisplaysActualTriangleEdges=True,lightingIsReviewOnly=True))
 text='<!doctype html><html lang="en"><meta charset="utf-8"><title>Selected seam repair candidate</title><style>body{background:#e9e2d0;color:#2b302f;font:18px/1.45 system-ui;margin:2rem;max-width:1500px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:1rem}img{width:100%}figure{margin:0}h2{font-size:1.3rem}a{color:#304f65}</style><h1>Selected seam repair candidate</h1><p>Four explicit closed-bag corner strips, zero bag movement. Burst mouths and other boundaries are protected. Same camera and lights within each pair; actual exported meshes.</p><p><a href="../CANDIDATE.md">Commands, source identities and limits</a> / <a href="../../../../../assets/room-archetypes/mesh-seam-fill-v1/candidate-v1/costs.json">Complete costs</a></p>'+''.join(groups)+'</html>'
 (DOC/'index.html').write_text(text,encoding='utf-8',newline='\n')
 wanted=['entry-textured','load2-C30-textured','load50-C01-textured','duct-textured'];sheet=Image.new('RGB',(1200,len(wanted)*488),(233,226,208));draw=ImageDraw.Draw(sheet)
 for i,pair in enumerate(wanted):
  for j,state in enumerate(['before','after']):
   im=Image.open(DOC/'views'/(pair+'-'+state+'.png')).convert('RGB');im.thumbnail((600,450));draw.text((j*600+10,i*488+8),pair+' / '+state,fill=(38,45,43));sheet.paste(im,(600*j,i*488+38))
 sheet.save(DOC/'comparison.png')

def main():
 prior=freeze();resources();gallery();print(json.dumps(dict(result='pass',priorPaths=prior['pathsChecked'],actualViews=len(read(DOC/'view-provenance.json')['views']))))
if __name__=='__main__':main()
