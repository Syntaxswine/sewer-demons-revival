"""Finite dressed-slab dry islet with curved worn edge; no water or crypt geometry."""
from pathlib import Path
import copy,hashlib,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/tomb-islet-v1';OUT=ROOT/'assets/room-archetypes/tomb-islet-v1';DOC=ROOT/'docs/art/room-archetypes/tomb-islet-v1';HERE=Path(__file__).parent
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
def load_tool(name,path):
 s=importlib.util.spec_from_file_location(name,ROOT/path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
old=load_tool('tomb_fixed_solids','tools/art/room-archetypes/service_cells/build.py')
scene=load_tool('tomb_scene','tools/art/room-archetypes/service_cells/scene_io.py')
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','laid-tomb','edge'];MATERIALS=['l4-dressed-stone','l4-worn-tomb-slab','l4-dark-worn-edge']
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def ref(p):
 p=p.resolve()
 if not p.is_relative_to(ROOT.resolve()):raise ValueError('Reference outside repository')
 return dict(path=p.relative_to(ROOT.resolve()).as_posix(),sha256=sha(p))
def extracted():
 path='assets/room-archetypes/cooling-iron-store-v1/production.gltf';g=read(ROOT/path);module=read(ROOT/'assets/room-archetypes/industrial-store-kit-v1/modules.json')['modules'][0]
 module=next(m for m in read(ROOT/'assets/room-archetypes/industrial-store-kit-v1/modules.json')['modules'] if m['moduleId']=='industrial.floor-1200');pr=module['primitiveRecords'][0]['primitive'];blob=bytearray();views=[];acc=[];streams=[];record={}
 for semantic,i in list(pr['attributes'].items())+[('indices',pr['indices'])]:
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];p=(ROOT/path).parent/g['buffers'][v['buffer']]['uri'];raw=p.read_bytes();assert not a.get('sparse') and 'byteStride' not in v
  start=v.get('byteOffset',0)+a.get('byteOffset',0);size={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]*a['count']*4;data=raw[start:start+size];j=len(acc);offset=len(blob);blob.extend(data);views.append(dict(buffer=0,byteOffset=offset,byteLength=size));aa={k:copy.deepcopy(x) for k,x in a.items() if k not in ['bufferView','byteOffset']};aa['bufferView']=j;acc.append(aa);record[semantic]=j
  streams.append(dict(semantic=semantic,originAccessorId=i,originBuffer=ref(p),originByteRange=[start,start+size],componentType=a['componentType'],type=a['type'],count=a['count'],normalized=a.get('normalized',False),sha256=hashlib.sha256(data).hexdigest(),newAccessorId=j,newByteRange=[offset,len(blob)]))
 primitive=dict(attributes={k:record[k] for k in ['POSITION','NORMAL','TEXCOORD_0']},indices=record['indices'])
 record=dict(primitive=primitive,geometrySha256=hashlib.sha256(blob).hexdigest())
 provenance=dict(moduleId='industrial.floor-1200',originalGltf=ref(ROOT/path),originalPartId='floor-1200',streams=streams,selectedBytes=len(blob),geometryUnchanged=True,containerNew=True)
 def values(semantic):
  a=acc[primitive['attributes'][semantic]];v=views[a['bufferView']];return np.frombuffer(bytes(blob),dtype='<f4',count=a['count']*{'VEC2':2,'VEC3':3}[a['type']],offset=v['byteOffset']).reshape(a['count'],-1).astype(float)
 p=values('POSITION');n=values('NORMAL');uv=values('TEXCOORD_0');a=acc[primitive['indices']];v=views[a['bufferView']];tri=np.frombuffer(bytes(blob),dtype='<u4',count=a['count'],offset=v['byteOffset']).reshape(-1,3).astype(int)
 p=np.column_stack([p[:,0],-p[:,2],p[:,1]]);n=np.column_stack([n[:,0],-n[:,2],n[:,1]])
 mesh=dict(id='floor-1200',role='floor',vertices=p.tolist(),normals=n.tolist(),uv=uv.tolist(),triangles=tri.tolist(),bounds=bounds(p))
 return blob,views,acc,record,provenance,mesh
def prism(name,a,b):
 raw=np.array(a+b,float);centre=raw.mean(0);p=[];n=[];uv=[];tri=[]
 for face in [[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]]:
  poly=raw[face]
  for j in range(1,len(poly)-1):
   t=poly[[0,j,j+1]].copy();nn=np.cross(t[1]-t[0],t[2]-t[0])
   if np.dot(nn,t.mean(0)-centre)<0:t=t[::-1];nn=-nn
   nn/=np.linalg.norm(nn);k=len(p);p.extend(t.tolist());n.extend([nn.tolist()]*3);uv.extend([[v[1]/1.2,(v[2]+.18)/.3] for v in t]);tri.append([k,k+1,k+2])
 return dict(id=name,role='edge',vertices=p,normals=n,uv=uv,triangles=tri,bounds=bounds(raw))
def cells():return {(c,r) for c in range(6) for r in range(5)}-{(0,0),(5,0),(0,4),(5,4)}
def modules(quality):
 n=CFG['curves']['sourceEdgeSegments' if quality=='source' else 'productionEdgeSegments'];edge=[]
 for i in range(n):
  a,b=-math.pi/2+math.pi*i/n,-math.pi/2+math.pi*(i+1)/n
  def section(y):return [[0,y,-.12],[.12*math.cos(a),y,-.12+.12*math.sin(a)],[.12*math.cos(b),y,-.12+.12*math.sin(b)]]
  edge.append(prism('worn-edge-%03d'%i,section(-.6),section(.6)))
 slab=box('laid-cover-2400',[-1.2,-.6,-.18],[1.2,.6,0],'laid-tomb')
 slab['uv']=[[(v[0]+1.2)/2.4,(v[1]+.6)/1.2] for v in slab['vertices']]
 return {'industrial.floor-1200':[extracted()[5]],'tomb.laid-cover-2400':[slab],'tomb.worn-edge-1200':edge}
def assembled(quality):
 groups=modules(quality);inst=[];grid=cells();replaced={(2,1),(3,1),(1,2),(2,2),(3,3),(4,3)}
 def put(mid,name,p,q=0):inst.append(dict(moduleId=mid,instanceId=name,position=pt(*p),quarterTurn=q))
 for c,r in sorted(grid-replaced):put('industrial.floor-1200','paving.%d-%d'%(c,r),[-3+.0+1.2*c,.6+1.2*r,0])
 for i,p in enumerate([(0,1.8,0),(-1.2,3,0),(1.2,4.2,0)]):put('tomb.laid-cover-2400','laid-tomb.'+str(i),p)
 perimeter=[]
 for c,r in sorted(grid):
  x,y=-3+1.2*c,.6+1.2*r
  for dc,dr,q,p in [(1,0,0,[x+.6,y,0]),(0,1,1,[x,y+.6,0]),(-1,0,2,[x-.6,y,0]),(0,-1,3,[x,y-.6,0])]:
   if (c+dc,r+dr) not in grid:
    name='edge.%d-%d-%d'%(c,r,q);put('tomb.worn-edge-1200',name,p,q);perimeter.append(dict(id=name,cell=[c,r],outwardQuarterTurn=q,position=pt(*p),lengthM=1.2))
 return groups,inst,[old.transformed(m,t) for t in inst for m in groups[t['moduleId']]],perimeter

def paint():
 from PIL import Image,ImageDraw,ImageFilter
 import random
 (SRC/'materials').mkdir(exist_ok=True);(OUT/'materials').mkdir(exist_ok=True)
 palettes=[[(86,97,103),(134,114,91),(102,104,128),(76,115,113)],[(103,105,107),(150,130,100),(122,111,137),(93,128,122)],[(63,78,83),(112,99,81),(87,87,113),(61,103,101)]]
 records=[]
 for index,name in enumerate(MATERIALS):
  rng=random.Random(2419+index);im=Image.new('RGB',(512,512),palettes[index][0]);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb%s"/>'%str(palettes[index][0])];marks=[]
  for i in range(11):
   centre=np.array([rng.uniform(0,512),rng.uniform(0,512)]);length=rng.uniform(270,620);width=rng.uniform(54,148);angle=rng.uniform(-math.pi,math.pi);t=np.linspace(0,1,9);axis=np.array([math.cos(angle),math.sin(angle)]);normal=np.array([-axis[1],axis[0]]);bend=rng.uniform(-100,100);phase=rng.uniform(-1,1)
   centres=centre+(t[:,None]-.5)*length*axis+(bend*np.sin(math.pi*t+phase))[:,None]*normal
   widths=width*(.48+.52*np.sin(math.pi*t));left=widths*np.array([rng.uniform(.55,1.4) for _ in t]);right=widths*np.array([rng.uniform(.42,1.3) for _ in t]);points=np.concatenate([centres+left[:,None]*normal,(centres-right[:,None]*normal)[::-1]]);colour=palettes[index][1+i%3];alpha=rng.randrange(42,115);mask=Image.new('L',(512,512));md=ImageDraw.Draw(mask)
   # A few long notches expose the broad underlying patches; no pixel noise.
   notch=np.concatenate([centres[2:7]+normal*width*.18,(centres[2:7]+normal*width*.30)[::-1]])
   for dx in [-512,0,512]:
    for dy in [-512,0,512]:
     shift=np.array([dx,dy]);poly=[tuple(p) for p in points+shift];md.polygon(poly,fill=alpha)
     if i%3==1:md.polygon([tuple(p) for p in notch+shift],fill=0)
     svg.append('<polygon points="%s" fill="rgb%s" opacity="%.9f"/>'%(' '.join('%.6f,%.6f'%tuple(p) for p in points+shift),str(colour),alpha/255))
   mask=mask.filter(ImageFilter.GaussianBlur(2.4));layer=Image.new('RGB',(512,512),colour);im=Image.composite(layer,im,mask)
   marks.append(dict(points=points.tolist(),longNotch=notch.tolist() if i%3==1 else None,rgb=colour,alpha=alpha,periodicCopies=[-512,0,512]))
  im.filter(ImageFilter.GaussianBlur(.4)).save(OUT/'materials'/(name+'.png'));(SRC/'materials'/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n');records.append(dict(material=name,marks=marks,rasterEdgeSofteningPixels=2.4,svgRole='Editable mark layout; exact notch/feather recipe is this build program and paint-source.json, not a byte-equivalent alternate SVG rasterizer.'))
 dump(SRC/'materials/paint-source.json',dict(originalProceduralSkins=True,privateInputsUsed=False,sourcePixelsSampled=False,broadAsymmetricalNeutralPatches=True,palettes=palettes,seedPolicy='2419+index;11 long unequal wavy brush polygons;occasional broad longitudinal notch;periodic copies;no pixel noise',materials=records,gravesCorpsesLampOrWaterDrawn=False,componentReuseIsGeometryOnly=True,humanTilingApproval='open'))

def build():
 OUT.mkdir(exist_ok=True);paint();versions={};parts={}
 for q in ['source','production']:
  groups,inst,meshes,perimeter=assembled(q);parts[q]=groups;versions[q]=dict(instances=inst,meshes=meshes,perimeter=perimeter);target=SRC if q=='source' else OUT
  dump(target/(q+'-mesh.json'),dict(frame='x-y-horizontal-h-up;metres',meshes=meshes));old.export_obj(target/(q+'.obj'),meshes)
  (target/'materials.mtl').write_text('\n'.join('newmtl '+role+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(OUT/'materials'/(name+'.png'),target).replace('\\','/')+'\n' for role,name in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
 ex=extracted();(OUT/'reused-paving.bin').write_bytes(ex[0]);unique=[m for k,ms in parts['production'].items() if k!='industrial.floor-1200' for m in ms];pack=old.packed(unique);(OUT/'unique-tomb-edge.bin').write_bytes(pack[0]);views=copy.deepcopy(ex[1]);acc=copy.deepcopy(ex[2]);vi,ai=len(views),len(acc);views.extend({**v,'buffer':1} for v in pack[1]);acc.extend({**a,'bufferView':a['bufferView']+vi} for a in pack[2]);records={'industrial.floor-1200':ex[3]}
 for m in unique:
  rec=copy.deepcopy(pack[3][m['id']]);p=rec['primitive'];p['attributes']={k:v+ai for k,v in p['attributes'].items()};p['indices']+=ai;records[m['id']]=rec
 doc=dict(asset={'version':'2.0','generator':'SDR A5 finite bare dry TombIsland'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'TheTombIsland.bare-dry-support','children':[]}],meshes=[],buffers=[dict(uri='reused-paving.bin',byteLength=len(ex[0])),dict(uri='unique-tomb-edge.bin',byteLength=len(pack[0]))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.96)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheTombIsland',constructionState=CFG['constructionState'],scope='Finite bare dressed-stone support, no water/crypt/causeway/exterior/corpses/graves/lamp or source effect.'))
 cache={};quats=[[0,0,0,1],[0,math.sqrt(.5),0,math.sqrt(.5)],[0,1,0,0],[0,-math.sqrt(.5),0,math.sqrt(.5)]]
 for t in versions['production']['instances']:
  for m in parts['production'][t['moduleId']]:
   key=t['moduleId'] if t['moduleId']=='industrial.floor-1200' else m['id'];rec=records[key]
   if key not in cache:cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[{**rec['primitive'],'material':ROLES.index(m['role'])}]))
   x,y,h=vec(t['position']);node=dict(name=t['instanceId']+'.'+m['id'],mesh=cache[key],translation=[x,h,-y],rotation=quats[t['quarterTurn']],extras=dict(sourceElementId=t['instanceId']+'.'+m['id'],moduleId=t['moduleId'],geometrySha256=rec['geometrySha256']));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
 dump(OUT/'production.gltf',doc);dump(OUT/'construction.json',dict(assignmentCommit=CFG['assignmentCommit'],instances=versions['production']['instances'],sourceGridCells=[list(v) for v in sorted(cells())],perimeter=versions['production']['perimeter'],finiteNominalDryAreaM2=37.44,constructionState=CFG['constructionState'],canonicalTravelPorts=0,sourcePortBindings=[],componentReuseOnly=True,secondNativeSourceBuilt=False))
 dump(OUT/'extraction-provenance.json',dict(policy='Exact fixed plain paving streams, new container/new stone skins. No industrial material/rest/source identity transferred. New tomb slab/edge module repetition is within ONE source, not independent-room reuse.',newBuffer=ref(OUT/'reused-paving.bin'),modules=[ex[4]],wholeShellReuse=False))
 counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};flat={q:sum(len(m['triangles']) for m in g['meshes'] if m['role']!='edge') for q,g in versions.items()}
 dump(OUT/'complexity.json',dict(**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],unchangedFlatTriangles=flat,method='Real semicircular worn-edge sectors96->32. Paving and laid tomb covers remain flat, unpadded. Module repetition within this one prototype does not prove a second source.',dimensionsAreNewAuthoredInterpretation=True))
 print(json.dumps(dict(result='built',counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],extractedPavingBytes=len(ex[0]),newUniqueGeometryBytes=len(pack[0]),nominalDryAreaM2=37.44)))
if __name__=='__main__':build()
