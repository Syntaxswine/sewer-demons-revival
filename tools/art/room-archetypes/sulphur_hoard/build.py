"""Empty grown hoard substrate/enclosure; unchanged extracted mineral floor streams."""
from pathlib import Path
import copy,hashlib,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/sulphur-hoard-v1';OUT=ROOT/'assets/room-archetypes/sulphur-hoard-v1';DOC=ROOT/'docs/art/room-archetypes/sulphur-hoard-v1';HERE=Path(__file__).parent
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
def load_tool(name,path):
 s=importlib.util.spec_from_file_location(name,ROOT/path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
old=load_tool('hoard_fixed_solids','tools/art/room-archetypes/service_cells/build.py')
convex=load_tool('hoard_fixed_convex','tools/art/room-archetypes/l6_frontages/build.py')
first=load_tool('hoard_fixed_mineral','tools/art/room-archetypes/l9_mineral_first/build.py')
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','growth'];MATERIALS=['l9-hoard-bare-substrate','l9-hoard-grown-enclosure']
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def ref(p):
 q=p.resolve()
 if not q.is_relative_to(ROOT.resolve()):raise ValueError('Reference outside repository')
 return dict(path=q.relative_to(ROOT.resolve()).as_posix(),sha256=sha(q))
def extracted():
 path='assets/room-archetypes/crust-cold-shelf-v1/production.gltf';g=read(ROOT/path)
 origins=[('mineral.basal-slab-4800','basal-slab-4800'),('mineral.threshold-strip-2400','threshold-strip-2400')]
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
def grown(quality):
 C=CFG['curves'];n=C['sourceArchSegments' if quality=='source' else 'productionArchSegments'];cn=C['sourceCapPerSpan' if quality=='source' else 'productionCapPerSpan'];bands=C['longitudinalBands'];D=CFG['authoredDimensionsM'];parts=[]
 spring=lambda y:D['wallSpring']-D['longitudinalCrownSag']*math.sin(math.pi*y/9.6)**2
 for side,sign in [('right',1),('left',-1)]:
  for i in range(n):
   a,b=math.pi*i/(2*n),math.pi*(i+1)/(2*n)
   def v(t,y,out):
    r=.78 if out else .48
    return [sign*(4.32+r*math.sin(t)),y,.48-r*math.cos(t)]
   parts.append(convex.hexahedron('cove.'+side+'.%03d'%i,[v(t,y,out) for out in [False,True] for t,y in [(a,0),(b,0),(b,9.6),(a,9.6)]],'growth'))
  for j in range(bands):
   y0,y1=9.6*j/bands,9.6*(j+1)/bands
   parts.append(convex.hexahedron('wall.'+side+'.%02d'%j,[[sign*x,y,h] for x in [4.8,5.1] for y,h in [(y0,.48),(y1,.48),(y1,spring(y1)),(y0,spring(y0))]],'growth'))
 for j in range(bands):
  y0,y1=9.6*j/bands,9.6*(j+1)/bands
  for i in range(n):
   a,b=math.pi*i/n,math.pi*(i+1)/n
   def v(t,y,out):return [(5.1 if out else 4.8)*math.cos(t),y,spring(y)+(3.45 if out else 3.1)*math.sin(t)]
   parts.append(convex.hexahedron('vault.%02d-%03d'%(j,i),[v(t,y,out) for out in [False,True] for t,y in [(a,y0),(b,y0),(b,y1),(a,y1)]],'growth'))
 for end,y,sign in [('yellowhall',0,1),('court',9.6,-1)]:
  for span,(lo,hi) in enumerate([(-5.1,-1.),(-1.,1.),(1.,5.1)]):
   xs=np.linspace(lo,hi,cn+1)
   def upper(x):return 3.35+3.45*math.sqrt(max(0,1-(x/5.1)**2))
   def lower(x):return 2.55+.7*math.sqrt(max(0,1-x*x)) if span==1 else 0.
   for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
    raw=[[x0,y-sign*.3,lower(x0)],[x1,y-sign*.3,lower(x1)],[x1,y+sign*.04,lower(x1)],[x0,y+sign*.04,lower(x0)],[x0,y-sign*.3,upper(x0)],[x1,y-sign*.3,upper(x1)],[x1,y+sign*.04,upper(x1)],[x0,y+sign*.04,upper(x0)]]
    parts.append(convex.hexahedron('end.'+end+'.%d-%03d'%(span,i),raw,'growth'))
 for m in parts:
  # New continuous original paint coordinates, not a stock crystal or borrowed art.
  m['uv']=[[(v[0]+4.8)/4.8+.35*v[2]/6.8,v[1]/4.8+.7*v[2]/6.8] for v in m['vertices']]
 return parts
def assembled(quality):
 fixed=first.modules('production');groups={k:fixed[k] for k in ['mineral.basal-slab-4800','mineral.threshold-strip-2400']};groups['grown.enclosure']=grown(quality);inst=[]
 def put(mid,name,p,q=0):inst.append(dict(moduleId=mid,instanceId=name,position=pt(*p),quarterTurn=q))
 for side,x in [('left',-2.4),('right',2.4)]:
  for row,y in enumerate([2.4,7.2]):put('mineral.basal-slab-4800','substrate.'+side+'-'+str(row),[x,y,0])
 put('mineral.threshold-strip-2400','threshold.yellowhall',[0,0,0]);put('mineral.threshold-strip-2400','threshold.court',[0,9.6,0],2);put('grown.enclosure','enclosure',[0,0,0])
 return groups,inst,[old.transformed(m,t) for t in inst for m in groups[t['moduleId']]]
def paint():
 from PIL import Image,ImageDraw,ImageFilter
 import random
 (SRC/'materials').mkdir(exist_ok=True);(OUT/'materials').mkdir(exist_ok=True)
 palettes=[[(160,140,79),(210,174,83),(143,130,151),(122,143,135)],[(201,164,65),(237,198,90),(160,144,167),(149,166,143)]]
 records=[]
 for index,name in enumerate(MATERIALS):
  rng=random.Random(2247+index);im=Image.new('RGB',(512,512),palettes[index][0]);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb%s"/>'%str(palettes[index][0])];marks=[]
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
 dump(SRC/'materials/paint-source.json',dict(originalProceduralSkins=True,privateInputsUsed=False,sourcePixelsSampled=False,broadAsymmetricalNeutralPatches=True,palettes=palettes,seedPolicy='2247+index;11 long unequal wavy brush polygons;occasional broad longitudinal notch;periodic copies;no pixel noise',materials=records,stockCrystalsCoinsShardsDrawn=False,componentReuseIsGeometryOnly=True,humanTilingApproval='open'))

def build():
 OUT.mkdir(exist_ok=True);paint();versions={};parts={}
 for q in ['source','production']:
  groups,inst,meshes=assembled(q);parts[q]=groups;versions[q]=dict(instances=inst,meshes=meshes);target=SRC if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='x-y-horizontal-h-up;metres',meshes=meshes));old.export_obj(target/(q+'.obj'),meshes)
  (target/'materials.mtl').write_text('\n'.join('newmtl '+role+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(OUT/'materials'/(name+'.png'),target).replace('\\','/')+'\n' for role,name in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
 ex=extracted();(OUT/'reused-mineral.bin').write_bytes(ex[0]);unique=parts['production']['grown.enclosure'];pack=old.packed(unique);(OUT/'unique-enclosure.bin').write_bytes(pack[0]);views=copy.deepcopy(ex[1]);acc=copy.deepcopy(ex[2]);vi,ai=len(views),len(acc)
 views.extend({**v,'buffer':1} for v in pack[1]);acc.extend({**a,'bufferView':a['bufferView']+vi} for a in pack[2]);records=copy.deepcopy(ex[3])
 for m in unique:
  rec=copy.deepcopy(pack[3][m['id']]);p=rec['primitive'];p['attributes']={k:v+ai for k,v in p['attributes'].items()};p['indices']+=ai;records[m['id']]=rec
 doc=dict(asset={'version':'2.0','generator':'SDR A5 empty SulphurHoard grown configuration'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'TheSulphurHoard.empty-before-growth','children':[]}],meshes=[],buffers=[dict(uri='reused-mineral.bin',byteLength=len(ex[0])),dict(uri='unique-enclosure.bin',byteLength=len(pack[0]))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(len(MATERIALS))],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.94)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheSulphurHoard',constructionState=CFG['constructionState'],scope='Bare substrate/grown enclosure before growth contents, not a looted or complete hoard. Crystal stock/shards/coin/glow/effects/exteriors unbuilt.'))
 cache={}
 quats=[[0,0,0,1],[0,math.sqrt(.5),0,math.sqrt(.5)],[0,1,0,0],[0,-math.sqrt(.5),0,math.sqrt(.5)]]
 for t in versions['production']['instances']:
  for m in parts['production'][t['moduleId']]:
   key=t['moduleId'] if t['moduleId'] in ex[3] else m['id'];rec=records[key]
   if key not in cache:cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[{**rec['primitive'],'material':ROLES.index(m['role'])}]))
   x,y,h=vec(t['position']);q=t['quarterTurn'];node=dict(name=t['instanceId']+'.'+m['id'],mesh=cache[key],translation=[x,h,-y],rotation=quats[q],extras=dict(sourceElementId=t['instanceId']+'.'+m['id'],moduleId=t['moduleId'],geometrySha256=rec['geometrySha256']));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
 dump(OUT/'production.gltf',doc);dump(OUT/'construction.json',dict(assignmentCommit=CFG['assignmentCommit'],instances=versions['production']['instances'],newMeasuredConfiguration=True,componentOnlyReuse=True,constructionState=CFG['constructionState'],allFutureGrowthAndShardStockUnbuilt=True))
 dump(OUT/'extraction-provenance.json',dict(policy='Exact basal/threshold accessor bytes from immutable donor, new compact container and grown enclosure/skins charged separately. No Crust rest/support/source semantics copied.',newBuffer=ref(OUT/'reused-mineral.bin'),modules=ex[4],wholeShellReuse=False))
 counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([p for m in g['meshes'] for p in m['vertices']])) for q,g in versions.items()};flat={q:sum(len(m['triangles']) for m in g['meshes'] if m['role']=='floor' or '.wall.' in m['id']) for q,g in versions.items()}
 dump(OUT/'complexity.json',dict(**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],unchangedFlatTriangles=flat,method='Actual cove/vault curves96->32 and curved cap spans36->12. Eight real longitudinal sag bands retained. Four basal slabs/two collars and straight wall cells stay flat and unpadded.',dimensionsAreNewAuthoredInterpretation=True))
 print(json.dumps(dict(result='built',counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],extractedMineralBytes=len(ex[0]),uniqueGeometryBytes=len(pack[0]))))
if __name__=='__main__':build()
