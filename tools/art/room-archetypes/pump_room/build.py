
"""Empty tall masonry PumpRoom. New architecture; exact extracted fixed paving."""
from pathlib import Path
import copy,hashlib,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/pump-room-v1';OUT=ROOT/'assets/room-archetypes/pump-room-v1';DOC=ROOT/'docs/art/room-archetypes/pump-room-v1';HERE=Path(__file__).parent
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
def load_tool(name,path):
 s=importlib.util.spec_from_file_location(name,ROOT/path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
old=load_tool('pump_fixed_solids','tools/art/room-archetypes/service_cells/build.py')
convex=load_tool('pump_convex_cells','tools/art/room-archetypes/l6_frontages/build.py')
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','masonry','arch-band'];MATERIALS=['l2-honest-dust','l2-long-masonry','l2-vault-band']
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def ref(p):
 q=p.resolve()
 if not q.is_relative_to(ROOT.resolve()):raise ValueError('Reference outside repository')
 return dict(path=q.relative_to(ROOT.resolve()).as_posix(),sha256=sha(q))

def extracted():
 """Copy exact raw accessor streams, never decode/re-encode or retain unused buffers."""
 origins=[('paving.metre','assets/room-archetypes/gauge-house-service-cell-v1/production.gltf','floor.tile'),
          ('threshold.1200','assets/room-archetypes/cooling-iron-store-v1/production.gltf','floor-collar-column')]
 blob=bytearray();views=[];acc=[];records={};provenance=[]
 for mid,path,part in origins:
  g=read(ROOT/path);pr=next(m['primitives'][0] for m in g['meshes'] if m['name']==part);record={};streams=[]
  for semantic,i in list(pr['attributes'].items())+[('indices',pr['indices'])]:
   a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];p=(ROOT/path).parent/g['buffers'][v['buffer']]['uri'];data=p.read_bytes();assert 'byteStride' not in v and not a.get('sparse')
   start=v.get('byteOffset',0)+a.get('byteOffset',0);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]*a['count']*4;raw=data[start:start+n]
   while len(blob)%4:blob.append(0)
   offset=len(blob);blob.extend(raw);j=len(acc);vnew=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=n));aa={k:copy.deepcopy(x) for k,x in a.items() if k not in ['bufferView','byteOffset']};aa['bufferView']=vnew;acc.append(aa);record[semantic]=j
   streams.append(dict(semantic=semantic,originAccessorId=i,originBuffer=ref(p),originByteRange=[start,start+n],componentType=a['componentType'],type=a['type'],count=a['count'],normalized=a.get('normalized',False),sha256=hashlib.sha256(raw).hexdigest(),newAccessorId=j,newByteRange=[offset,len(blob)]))
  records[mid]=dict(primitive=dict(attributes={k:record[k] for k in ['POSITION','NORMAL','TEXCOORD_0']},indices=record['indices']),geometrySha256=hashlib.sha256(b''.join(bytes(blob[s['newByteRange'][0]:s['newByteRange'][1]]) for s in streams)).hexdigest())
  provenance.append(dict(moduleId=mid,originalGltf=ref(ROOT/path),originalPartId=part,streams=streams,selectedBytes=sum(s['newByteRange'][1]-s['newByteRange'][0] for s in streams),geometryUnchanged=True,containerNew=True))
 return blob,views,acc,records,provenance

def architecture(q):
 n=CFG['curves']['sourceAcrossSegments' if q=='source' else 'productionAcrossSegments'];capn=CFG['curves']['sourceCapPerSpan' if q=='source' else 'productionCapPerSpan'];parts={}
 parts['masonry.side-panel']=[box('side.panel',[0,0,0],[.24,2,4.5],'masonry')]
 roof=[]
 for i in range(n):
  a,b=math.pi*i/n,math.pi*(i+1)/n
  def v(t,y,outer):return [(3.24 if outer else 3)*math.cos(t),y,4.5+(1.74 if outer else 1.5)*math.sin(t)]
  roof.append(convex.hexahedron('vault.cell-%03d'%i,[v(t,y,o) for o in [False,True] for t,y in [(a,0),(b,0),(b,2),(a,2)]],'masonry'))
 parts['masonry.vault-bay']=roof
 cap=[]
 for span,(a,b) in enumerate([(-3.24,-.9),(-.9,.9),(.9,3.24)]):
  aa,bb=math.acos(a/3.24),math.acos(b/3.24);xs=[3.24*math.cos(aa+(bb-aa)*i/capn) for i in range(capn+1)];xs[0]=a;xs[-1]=b
  for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
   top=lambda x:4.5+1.74*math.sqrt(max(0,1-(x/3.24)**2))
   h=2.9 if span==1 else 0
   cap.append(old.prism('end.strip-%d-%03d'%(span,i),[(x0,h),(x1,h),(x1,top(x1)),(x0,top(x0))],-.24,0,'masonry'))
 parts['masonry.open-end-cap']=cap
 # Actual shallow structural arch bands: source curved144 -> production48.
 ribs=[]
 for i in range(n):
  a,b=math.pi*i/n,math.pi*(i+1)/n
  def v(t,y,o):return [(3.0 if o else 2.9)*math.cos(t),y,4.5+(1.5 if o else 1.4)*math.sin(t)]
  ribs.append(convex.hexahedron('rib.cell-%03d'%i,[v(t,y,o) for o in [False,True] for t,y in [(a,-.10),(b,-.10),(b,.10),(a,.10)]],'arch-band'))
 for side,x in [('left',-3),('right',2.9)]:ribs.append(box('rib.pilaster.'+side,[x,-.10,0],[x+.10,.10,4.5],'arch-band'))
 parts['masonry.arch-band']=ribs
 return parts

def assembled(q):
 groups=architecture(q);groups['paving.metre']=old.modules('production')['floor.tile'];groups['threshold.1200']=[box('floor-collar-column',[-.6,-.24,-.18],[.6,0,0],'floor')]
 inst=[]
 def put(mid,name,p,turn=0):inst.append(dict(moduleId=mid,instanceId=name,position=pt(*p),quarterTurn=turn))
 for col in range(6):
  for row in range(12):put('paving.metre','paving.%d-%02d'%(col,row),[col-2.5,row+.5,0])
 for end,y,turn in [('return',0,0),('far',12,2)]:
  put('threshold.1200','threshold.'+end,[0,y,0],turn);put('masonry.open-end-cap','cap.'+end,[0,y,0],turn)
 for bay in range(6):
  y=bay*2;put('masonry.vault-bay','vault.%d'%bay,[0,y,0]);put('masonry.side-panel','wall.right-%d'%bay,[3,y,0]);put('masonry.side-panel','wall.left-%d'%bay,[-3,y+2,0],2)
 for i,y in enumerate([.10,3,6,9,11.9]):put('masonry.arch-band','arch.%d'%i,[0,y,0])
 meshes=[old.transformed(m,t) for t in inst for m in groups[t['moduleId']]]
 return groups,inst,meshes


def paint():
 from PIL import Image,ImageDraw,ImageFilter
 import random
 (SRC/'materials').mkdir(exist_ok=True);(OUT/'materials').mkdir(exist_ok=True)
 palettes=[[(130,122,110),(152,137,117),(105,116,122),(128,112,131),(145,137,117)],[(113,81,64),(156,112,75),(85,99,111),(129,99,124),(153,130,101)],[(120,97,72),(157,126,86),(99,111,119),(128,104,126),(149,139,114)]]
 for index,name in enumerate(MATERIALS):
  rng=random.Random(721+index);im=Image.new('RGB',(512,512),palettes[index][0]);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">','<rect width="512" height="512" fill="rgb%s"/>'%str(palettes[index][0])]
  # A few broad, irregular translucent strokes, deliberately quieter than camouflage.
  for i in range(16):
   x,y=rng.randrange(-180,450),rng.randrange(-100,470);w,h=rng.randrange(120,360),rng.randrange(40,200)
   pts=[(x,y+int(h*.33)),(x+int(w*.18),y+int(h*.07)),(x+int(w*.63),y),(x+w,y+int(h*.17)),(x+int(w*.89),y+int(h*.73)),(x+int(w*.44),y+h),(x+int(w*.07),y+int(h*.82))]
   colour=palettes[index][rng.randrange(1,len(palettes[index]))];opacity=rng.randrange(24,55) if index==0 else rng.randrange(30,85)
   layer=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(layer).polygon(pts,fill=colour+(opacity,));layer=layer.filter(ImageFilter.GaussianBlur(2.2));im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB')
   svg.append('<polygon points="%s" fill="rgb%s" opacity="%.9f"/>'%(' '.join('%d,%d'%p for p in pts),str(colour),opacity/255))
  d=ImageDraw.Draw(im)
  if index>0:
   for row,y in enumerate(range(0,513,96)):
    # Shallow, worn mortar hints, not raised geometry or dense noise.
    d.line((0,y,512,y+1),fill=(94,78,67),width=1);svg.append('<path d="M0 %dl512 1" stroke="#5e4e43" stroke-width="1"/>'%y)
    for x in range(-256+(row%2)*144,768,288):
     d.line((x,y,x+2,y+96),fill=(94,78,67),width=1);svg.append('<path d="M%d %dl2 96" stroke="#5e4e43" stroke-width="1"/>'%(x,y))
  im=im.filter(ImageFilter.GaussianBlur(.55));im.save(OUT/'materials'/(name+'.png'));svg.append('</svg>');(SRC/'materials'/(name+'.svg')).write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n')
 dump(SRC/'materials/paint-source.json',dict(originalProceduralSkins=True,sourcePixelsSampled=False,privateInputsUsed=False,broadAsymmetricalNeutralPatches=True,shallowDetailOnly=True,geometryOnlyComponentReuseDoesNotReuseDonorSkin=True,palettes=palettes,seedPolicy='721+material index;16 large varied translucent neutral strokes;2.2px softened edges then0.55px final worn-line soften; no hidden noise texture'))

def build():
 OUT.mkdir(exist_ok=True);paint();versions={};parts={}
 for q in ['source','production']:
  groups,inst,meshes=assembled(q);versions[q]=dict(instances=inst,meshes=meshes);parts[q]=groups;target=SRC if q=='source' else OUT
  dump(target/(q+'-mesh.json'),dict(frame='x-y-horizontal-h-up;metres',meshes=meshes));old.export_obj(target/(q+'.obj'),meshes)
  (target/'materials.mtl').write_text('\n'.join('newmtl '+role+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(OUT/'materials'/(name+'.png'),target).replace('\\','/')+'\n' for role,name in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
 ex=extracted();(OUT/'reused-extracted.bin').write_bytes(ex[0]);unique=[m for mid,group in parts['production'].items() if mid not in ['paving.metre','threshold.1200'] for m in group];pack=old.packed(unique);(OUT/'unique-architecture.bin').write_bytes(pack[0])
 views=copy.deepcopy(ex[1]);acc=copy.deepcopy(ex[2]);offset=len(views);ai=len(acc)
 for v in pack[1]:views.append({**v,'buffer':1})
 for a in pack[2]:acc.append({**a,'bufferView':a['bufferView']+offset})
 records=copy.deepcopy(ex[3])
 for mid,group in parts['production'].items():
  if mid in records:continue
  for m in group:
   rec=copy.deepcopy(pack[3][m['id']]);p=rec['primitive'];p['attributes']={k:v+ai for k,v in p['attributes'].items()};p['indices']+=ai;records[m['id']]=rec
 doc=dict(asset={'version':'2.0','generator':'SDR A5 measured empty PumpRoom configuration'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'ThePumpRoom.empty-authoring','children':[]}],meshes=[],buffers=[dict(uri='reused-extracted.bin',byteLength=len(ex[0])),dict(uri='unique-architecture.bin',byteLength=len(pack[0]))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.95)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 exactly once',sourceContentId='ThePumpRoom',scope='New tall dry empty configuration; no machines/door state/contents/source execution/exterior/native authority'))
 cache={}
 for t in versions['production']['instances']:
  for m in parts['production'][t['moduleId']]:
   key=t['moduleId'] if t['moduleId'] in ex[3] else m['id'];rec=records[key]
   if key not in cache:
    cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[{**rec['primitive'],'material':ROLES.index(m['role'])}]))
   x,y,h=vec(t['position']);q=t['quarterTurn'];quat=[0,0,0,1] if q==0 else [0,1,0,0]
   node=dict(name=t['instanceId']+'.'+m['id'],mesh=cache[key],translation=[x,h,-y],rotation=quat,extras=dict(sourceElementId=t['instanceId']+'.'+m['id'],moduleId=t['moduleId'],geometrySha256=rec['geometrySha256']))
   doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
 dump(OUT/'production.gltf',doc);dump(OUT/'construction.json',dict(assignmentCommit=CFG['assignmentCommit'],instances=versions['production']['instances'],newMeasuredConfiguration=True,componentOnlyReuse=True))
 dump(OUT/'extraction-provenance.json',dict(policy='Exact selected accessor bytes copied from immutable donor buffers; new container identities charged; no donor skin or semantics copied.',newBuffer=ref(OUT/'reused-extracted.bin'),modules=ex[4],wholeShellReuse=False))
 counts={q:dict(triangles=sum(len(m['triangles']) for m in v['meshes']),meshes=len(v['meshes']),bounds=bounds([p for m in v['meshes'] for p in m['vertices']])) for q,v in versions.items()}
 flat={q:sum(len(m['triangles']) for m in v['meshes'] if m.get('moduleId') in ['paving.metre','threshold.1200','masonry.side-panel'] or 'pilaster' in m['id']) for q,v in versions.items()}
 dump(OUT/'complexity.json',dict(**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],unchangedFlatTriangles=flat,curvedSourceSegments=144,curvedProductionSegments=48,method='Real curved vault/band/cap sampling reduced3:1; all genuine flat paving/panels/pilasters unchanged, no subdivision quota.',dimensionsAreNewAuthoredInterpretation=True))
 print(json.dumps(dict(result='built',triangles=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],newExtractedBytes=len(ex[0]),uniqueBufferBytes=len(pack[0]))))
if __name__=='__main__':build()
