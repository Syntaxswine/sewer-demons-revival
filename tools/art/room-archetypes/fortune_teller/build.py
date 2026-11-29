
"""Measured empty heavy-cloth enclosure; exact fixed timber streams, new drape geometry."""
from pathlib import Path
import copy,hashlib,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/fortune-teller-v1';OUT=ROOT/'assets/room-archetypes/fortune-teller-v1';DOC=ROOT/'docs/art/room-archetypes/fortune-teller-v1';HERE=Path(__file__).parent
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
def load_tool(name,path):
 s=importlib.util.spec_from_file_location(name,ROOT/path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
old=load_tool('fortune_fixed_solids','tools/art/room-archetypes/service_cells/build.py')
convex=load_tool('fortune_fixed_frontage','tools/art/room-archetypes/l6_frontages/build.py')
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','wood','velvet'];MATERIALS=['l6-tent-boards','l6-tent-frame','l6-heavy-star-velvet']
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def ref(p):
 q=p.resolve()
 if not q.is_relative_to(ROOT.resolve()):raise ValueError('Reference outside repository')
 return dict(path=q.relative_to(ROOT.resolve()).as_posix(),sha256=sha(q))

def extracted():
 """Exact raw POSITION/NORMAL/UV/index streams; new compact encoding container."""
 origins=[('frame.post','frontage.post'),('frame.beam-3600','frontage.front-beam')]
 path='assets/room-archetypes/quiet-booth-frontage-v1/production.gltf';g=read(ROOT/path)
 blob=bytearray();views=[];acc=[];records={};provenance=[]
 for mid,part in origins:
  pr=next(m['primitives'][0] for m in g['meshes'] if m['name']==part);record={};streams=[]
  for semantic,i in list(pr['attributes'].items())+[('indices',pr['indices'])]:
   a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];p=(ROOT/path).parent/g['buffers'][v['buffer']]['uri'];data=p.read_bytes();assert 'byteStride' not in v and not a.get('sparse')
   start=v.get('byteOffset',0)+a.get('byteOffset',0);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]*a['count']*4;raw=data[start:start+n]
   while len(blob)%4:blob.append(0)
   offset=len(blob);blob.extend(raw);j=len(acc);vi=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=n));aa={k:copy.deepcopy(x) for k,x in a.items() if k not in ['bufferView','byteOffset']};aa['bufferView']=vi;acc.append(aa);record[semantic]=j
   streams.append(dict(semantic=semantic,originAccessorId=i,originBuffer=ref(p),originByteRange=[start,start+n],componentType=a['componentType'],type=a['type'],count=a['count'],normalized=a.get('normalized',False),sha256=hashlib.sha256(raw).hexdigest(),newAccessorId=j,newByteRange=[offset,len(blob)]))
  records[mid]=dict(primitive=dict(attributes={k:record[k] for k in ['POSITION','NORMAL','TEXCOORD_0']},indices=record['indices']),geometrySha256=hashlib.sha256(b''.join(bytes(blob[s['newByteRange'][0]:s['newByteRange'][1]]) for s in streams)).hexdigest())
  provenance.append(dict(moduleId=mid,originalGltf=ref(ROOT/path),originalPartId=part,streams=streams,selectedBytes=sum(s['newByteRange'][1]-s['newByteRange'][0] for s in streams),geometryUnchanged=True,containerNew=True))
 return blob,views,acc,records,provenance

def wedge(name,top,thick,role='velvet'):
 raw=np.array([[x,y,h-thick] for x,y,h in top]+top);centre=raw.mean(0);faces=[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]];p=[];n=[];uv=[];tri=[]
 for face in faces:
  a=raw[face];nn=np.cross(a[1]-a[0],a[2]-a[0])
  if np.dot(nn,a.mean(0)-centre)<0:a=a[::-1];nn=-nn
  nn/=np.linalg.norm(nn);offset=len(p);p.extend(a.tolist());n.extend([nn.tolist()]*len(a));axis=int(np.argmax(abs(nn)));axes={0:(1,2),1:(0,2),2:(0,1)}[axis];uv.extend((a[:,axes]/2).tolist());tri.extend([[offset,offset+i,offset+i+1] for i in range(1,len(a)-1)])
 return dict(id=name,role=role,vertices=p,normals=n,uv=uv,triangles=tri,bounds=bounds(raw))

def cloth(quality):
 C=CFG['curves'];walln=C['sourceWallSegments' if quality=='source' else 'productionWallSegments'];frontn=C['sourceFrontSegments' if quality=='source' else 'productionFrontSegments'];headn=C['sourceHeaderSegments' if quality=='source' else 'productionHeaderSegments'];roofn=C['sourceRoofEdgeSegments' if quality=='source' else 'productionRoofEdgeSegments'];vertical=C['heightSegments'];thick=.035;parts=[]
 # Two-dimensional pleat curvature: both horizontal folds and the hanging belly.
 for side in ['left','right','back']:
  def vertex(t,v,inner):
   wave=.09*math.sin(4*math.pi*t)**2+.04*math.sin(math.pi*v)**2;inset=wave+(thick if inner else 0)
   if side=='left':return [-1.8+inset,3.6*t,2.82*v]
   if side=='right':return [1.8-inset,3.6*t,2.82*v]
   return [-1.8+3.6*t,3.6-inset,2.82*v]
  for i in range(walln):
   for j in range(vertical):
    corners=[(i/walln,j/vertical),((i+1)/walln,j/vertical),((i+1)/walln,(j+1)/vertical),(i/walln,(j+1)/vertical)]
    parts.append(convex.hexahedron('cloth.'+side+'.%03d-%d'%(i,j),[vertex(t,v,inner) for inner in [False,True] for t,v in corners],'velvet'))
 for side,x0,x1 in [('left',-1.8,-.75),('right',.75,1.8)]:
  def vertex(t,v,inner):return [x0+(x1-x0)*t,.08*math.sin(4*math.pi*t)**2+.03*math.sin(math.pi*v)**2+(thick if inner else 0),2.82*v]
  for i in range(frontn):
   for j in range(vertical):
    corners=[(i/frontn,j/vertical),((i+1)/frontn,j/vertical),((i+1)/frontn,(j+1)/vertical),(i/frontn,(j+1)/vertical)]
    parts.append(convex.hexahedron('cloth.front-'+side+'.%03d-%d'%(i,j),[vertex(t,v,inner) for inner in [False,True] for t,v in corners],'velvet'))
 for i in range(headn):
  def vertex(t,v,inner):
   hem=2.58+.05*math.cos(2*math.pi*t)
   return [-.75+1.5*t,.04*math.sin(4*math.pi*t)**2+.025*math.sin(math.pi*v)**2+(thick if inner else 0),hem+(2.82-hem)*v]
  corners=[(i/headn,0),((i+1)/headn,0),((i+1)/headn,1),(i/headn,1)]
  parts.append(convex.hexahedron('cloth.front-header.%03d'%i,[vertex(t,v,inner) for inner in [False,True] for t,v in corners],'velvet'))
 # Four radial hanging roof panels. Apex cells are genuine triangular prisms.
 def edge(side,t):return [(-1.8+3.6*t,0),(1.8,3.6*t),(1.8-3.6*t,3.6),(-1.8,3.6-3.6*t)][side]
 def roof_vertex(side,t,r):
  x,y=edge(side,t);return [x*r,1.8+(y-1.8)*r,3.1-.28*r-.035*math.sin(math.pi*r)**2*math.sin(math.pi*t)**2]
 radial=C['radialSegments']
 for side in range(4):
  for i in range(roofn):
   a,b=i/roofn,(i+1)/roofn
   parts.append(wedge('cloth.roof-%d.%03d-0'%(side,i),[roof_vertex(side,a,0),roof_vertex(side,a,1/radial),roof_vertex(side,b,1/radial)],thick))
   for j in range(1,radial):
    top=[roof_vertex(side,t,r) for t,r in [(a,j/radial),(b,j/radial),(b,(j+1)/radial),(a,(j+1)/radial)]]
    parts.append(convex.hexahedron('cloth.roof-%d.%03d-%d'%(side,i,j),[[x,y,h-thick] for x,y,h in top]+top,'velvet'))
 return parts

def assembled(quality):
 shared=convex.modules('production');groups={'floor.panel':[box('floor.panel',[-1.8,0,-.12],[1.8,3.6,0],'floor')],'frame.post':shared['frontage.post'],'frame.beam-3600':shared['frontage.front-beam'],'cloth.enclosure':cloth(quality)};inst=[]
 def put(mid,name,p,q=0):inst.append(dict(moduleId=mid,instanceId=name,position=pt(*p),quarterTurn=q))
 put('floor.panel','floor',[0,0,0]);put('cloth.enclosure','enclosure',[0,0,0])
 for side,x in [('left',-1.72),('right',1.72)]:
  for end,y in [('front',.08),('back',3.52)]:put('frame.post','post.'+side+'-'+end,[x,y,0])
  put('frame.beam-3600','beam.'+side,[x,1.8,2.65],1)
 for end,y in [('front',.08),('back',3.52)]:put('frame.beam-3600','beam.'+end,[0,y,2.65])
 return groups,inst,[old.transformed(m,t) for t in inst for m in groups[t['moduleId']]]

def paint():
 from PIL import Image,ImageDraw,ImageFilter
 import random
 (SRC/'materials').mkdir(exist_ok=True);(OUT/'materials').mkdir(exist_ok=True)
 palettes=[[(113,88,63),(145,112,75),(96,105,108),(124,96,115)],[(94,69,47),(132,94,55),(76,86,90),(110,78,97)],[(68,30,45),(112,48,62),(44,48,69),(96,59,85)]]
 for index,name in enumerate(MATERIALS):
  rng=random.Random(1760+index);im=Image.new('RGB',(512,512),palettes[index][0]);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb%s"/>'%str(palettes[index][0])]
  for i in range(16):
   x,y=rng.randrange(-140,440),rng.randrange(-120,450);w,h=rng.randrange(120,350),rng.randrange(45,210);points=[(x,y+h//3),(x+w//4,y),(x+w,y+h//6),(x+int(w*.84),y+h),(x+w//9,y+int(h*.81))];colour=palettes[index][1+i%3];alpha=rng.randrange(28,78);layer=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(layer).polygon(points,fill=colour+(alpha,));im=Image.alpha_composite(im.convert('RGBA'),layer.filter(ImageFilter.GaussianBlur(2.1))).convert('RGB');svg.append('<polygon points="%s" fill="rgb%s" opacity="%.9f"/>'%(' '.join('%d,%d'%p for p in points),str(colour),alpha/255))
  d=ImageDraw.Draw(im)
  if index<2:
   for row,x in enumerate([40,192,374]):
    d.line((x,0,x+7,512),fill=(77,61,48),width=1);svg.append('<path d="M%d 0l7 512" stroke="#4d3d30"/>'%x)
  else:
   # Painted stars are original skin detail, with no geometric stock or landmark claim.
   for x,y,r,turn in [(92,110,32,.1),(364,80,21,.4),(260,314,38,-.2),(457,430,23,.15),(63,424,16,.6)]:
    pts=[(x+(r if j%2==0 else r*.42)*math.cos(turn+j*math.pi/5-math.pi/2),y+(r if j%2==0 else r*.42)*math.sin(turn+j*math.pi/5-math.pi/2)) for j in range(10)]
    d.polygon(pts,fill=(153,111,61));svg.append('<polygon points="%s" fill="#996f3d"/>'%' '.join('%.6f,%.6f'%p for p in pts))
  im.filter(ImageFilter.GaussianBlur(.45)).save(OUT/'materials'/(name+'.png'));(SRC/'materials'/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
 dump(SRC/'materials/paint-source.json',dict(originalProceduralSkins=True,privateInputsUsed=False,sourcePixelsSampled=False,broadAsymmetricalNeutralPatches=True,palettes=palettes,seedPolicy='1760+material index;16 varied translucent patches;five original unequal stars on velvet',componentReuseIsGeometryOnly=True))

def build():
 OUT.mkdir(exist_ok=True);paint();versions={};parts={}
 for q in ['source','production']:
  groups,inst,meshes=assembled(q);parts[q]=groups;versions[q]=dict(instances=inst,meshes=meshes);target=SRC if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='x-y-horizontal-h-up;metres',meshes=meshes));old.export_obj(target/(q+'.obj'),meshes)
  (target/'materials.mtl').write_text('\n'.join('newmtl '+role+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(OUT/'materials'/(name+'.png'),target).replace('\\','/')+'\n' for role,name in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
 ex=extracted();(OUT/'reused-timber.bin').write_bytes(ex[0]);unique=[m for mid,g in parts['production'].items() if mid not in ex[3] for m in g];pack=old.packed(unique);(OUT/'unique-enclosure.bin').write_bytes(pack[0]);views=copy.deepcopy(ex[1]);acc=copy.deepcopy(ex[2]);vi,ai=len(views),len(acc)
 views.extend({**v,'buffer':1} for v in pack[1]);acc.extend({**a,'bufferView':a['bufferView']+vi} for a in pack[2]);records=copy.deepcopy(ex[3])
 for m in unique:
  rec=copy.deepcopy(pack[3][m['id']]);p=rec['primitive'];p['attributes']={k:v+ai for k,v in p['attributes'].items()};p['indices']+=ai;records[m['id']]=rec
 doc=dict(asset={'version':'2.0','generator':'SDR A5 empty FortuneTeller heavy-cloth configuration'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'TheFortuneTeller.empty-withdrawn-flap','children':[]}],meshes=[],buffers=[dict(uri='reused-timber.bin',byteLength=len(ex[0])),dict(uri='unique-enclosure.bin',byteLength=len(pack[0]))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.97)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheFortuneTeller',constructionState=CFG['constructionState'],scope='Enclosing velvet shell only; movable flap/teller/table/glass/chair/candle and source effects unbuilt; no closed-flap travel, acoustic/cloth-physics/native authority'))
 cache={}
 for t in versions['production']['instances']:
  for m in parts['production'][t['moduleId']]:
   key=t['moduleId'] if t['moduleId'] in ex[3] else m['id'];rec=records[key]
   if key not in cache:cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[{**rec['primitive'],'material':ROLES.index(m['role'])}]))
   x,y,h=vec(t['position']);q=t['quarterTurn'];quat=[0,0,0,1] if q==0 else [0,math.sqrt(.5),0,math.sqrt(.5)]
   node=dict(name=t['instanceId']+'.'+m['id'],mesh=cache[key],translation=[x,h,-y],rotation=quat,extras=dict(sourceElementId=t['instanceId']+'.'+m['id'],moduleId=t['moduleId'],geometrySha256=rec['geometrySha256']));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
 dump(OUT/'production.gltf',doc);dump(OUT/'construction.json',dict(assignmentCommit=CFG['assignmentCommit'],instances=versions['production']['instances'],newMeasuredConfiguration=True,componentOnlyReuse=True,constructionState=CFG['constructionState']))
 dump(OUT/'extraction-provenance.json',dict(policy='Exact selected timber accessor bytes copied from immutable donor;new container/cloth/floor/skins charged separately. No donor source semantics copied.',newBuffer=ref(OUT/'reused-timber.bin'),modules=ex[4],wholeShellReuse=False))
 counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([p for m in g['meshes'] for p in m['vertices']])) for q,g in versions.items()};flat={q:sum(len(m['triangles']) for m in g['meshes'] if m['role']!='velvet') for q,g in versions.items()}
 dump(OUT/'complexity.json',dict(**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],unchangedFlatTriangles=flat,method='Genuine horizontal cloth/roof curves96->32/48->16;four vertical belly/radial bands retained. Apex cells are closed triangular prisms. Floor/posts/beams unpadded.',dimensionsAreNewAuthoredInterpretation=True))
 print(json.dumps(dict(result='built',counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],extractedTimberBytes=len(ex[0]),uniqueGeometryBytes=len(pack[0]))))
if __name__=='__main__':build()
