"""A6-V1 full-kit visual child: fixed metre parts, explicit versioned finishes.

Only the vault and the full-kit burst sack get new native geometry versions.
The corrected first bay and the complete v1 scene remain independent inputs.
"""
import copy,math
import numpy as np
from common import *
from geom import arch_stone,transform,bounds
from visual import decoded,quarter
from visual_v2 import VOUT,VSRC,VDOC,component,scene
from build_bay import obj,solid
from build_full import instance,MOUNT_KEYS

PARENT='5440842ce8861acab618be8e8c291cec45a34b35'

def vault(dense):
 result=[];n=9 if dense else 3
 for i in range(11):
  a=i*math.pi/11;b=(i+1)*math.pi/11
  # The continuous backing is recessed 15 mm, with the original outer envelope.
  # The two half-metre stone courses expose real joints in clay, without scale.
  specs=[('mortar',0,1,a,b,2.015,1.415,.165,'mortar-v2'),
         ('near',.006,.494,a+.003,b-.003,2,1.4,.18,'stone-warm-v2'),
         ('far',.506,.994,a+.003,b-.003,2,1.4,.18,'stone-gray-v2')]
  for label,y0,y1,aa,bb,r,rise,thickness,role in specs:
   m=transform(arch_stone(f'vault-v2.{i}.{label}',y0,y1,aa,bb,r,3,rise,thickness,role,n),[2,0,0])
   m.update(queryPartId='p'+str(i),innerRowCount=n+1);result.append(m)
 return result

def sources():
 selected={}
 for phase,path in [('dense',OLD_SRC/'source-assets.json'),('production',OLD_OUT/'production-assets.json')]:
  original=read(path)['meshes'];selected[phase]={k:copy.deepcopy(original[k]) for k in ['bag.hero-open','bag.hero-fill']}
 dump(VSRC/'selected-cloth.json',dict(originals=[ref(OLD_SRC/'source-assets.json'),ref(OLD_OUT/'production-assets.json')],selection=selected,policy='Exact native-size approved LV2 streams, no scaling; new full-kit component version only.'))
 return selected

def base_models(key,dense,selected):
 if key=='vault-span4':return vault(dense)
 if key=='weighted-burst':
  result=[]
  for i,name in enumerate(['bag.hero-open','bag.hero-fill']):
   m=copy.deepcopy(selected['dense' if dense else 'production'][name]);m.update(id='burst-v2.'+name,queryPartId=['cloth','load'][i]);result.append(m)
  return result
 p=(SRC/'components'/(key+'.source.json')) if dense else (OUT/'components'/(key+'.production.json'))
 return copy.deepcopy(read(p)['meshes'])

def finish(key,meshes,variant):
 meshes=copy.deepcopy(meshes)
 for i,m in enumerate(meshes):
  v=np.asarray(m['vertices'])
  if key=='floor':
   tx,ty=map(int,variant.rsplit('-',2)[1:]);m['uv']=np.column_stack([(v[:,0]+tx)/4,(v[:,1]+ty)/4]).tolist();m['material']='floor-finish-v2'
  elif key in ['wall','wall-upper']:
   m['material']='mortar-v2' if 'backing' in m['id'] else ['stone-warm-v2','stone-gray-v2','stone-cool-v2'][(i+int(variant[-1]))%3]
   m['uv']=(np.asarray(m['uv'])+[.13*int(variant[-1]),.17*(i%3)]).tolist()
  elif key=='closure-span4':
   # glTF image v is top-down: map the painted voussoirs to the actual opening.
   m['material']='cap-finish-v2';m['uv']=np.column_stack([v[:,0]/4,1-v[:,2]/4.6]).tolist()
  elif key=='vault-span4' and 'mortar' not in m['id']:
   m['material']=['stone-warm-v2','stone-gray-v2','stone-cool-v2'][(i+int(variant[-1]))%3]
   m['uv']=(np.asarray(m['uv'])+[.13*int(variant[-1]),.11*(i%3)]).tolist()
 return meshes

def definition(key,old,production):
 if key not in ['vault-span4','weighted-burst']:return old['definition'],old['contentVersion']
 original=read(ROOT/old['definition']['path']);d=copy.deepcopy(original);d['contentVersion']='1.1.0'
 d['label'] += ' / full-kit visual v2 geometry'
 if key=='weighted-burst':d['parts']=[solid(m['queryPartId'],m,True) for m in production]
 else:
  parts=[]
  for part in original['parts']:
   # A single conservative solid per angular sector encloses all three real
   # meshes. Recompute from the actual float32 payloads; do not infer a floor.
   group=[m for m in production if m['queryPartId']==part['id']]
   joined=copy.deepcopy(group[0]);joined['vertices']=np.concatenate([np.asarray(m['vertices']) for m in group]).tolist()
   parts.append(solid(part['id'],joined,False))
  d['parts']=parts
 path=VOUT/'definitions'/(key+'.json');dump(path,d);return ref(path),d['contentVersion']

def make_component(old,materials,selected):
 key=old['id'].split(':')[1];dense=base_models(key,True,selected);production=base_models(key,False,selected)
 variants=[f'floor-{x}-{y}' for x in range(4) for y in range(4)] if key=='floor' else [key+'-finish-'+str(i) for i in range(2)] if key in ['wall','wall-upper','vault-span4'] else [key+'-finish-0']
 rows=[]
 for variant in variants:
  meshes=finish(key,production,variant);visual=component(key,variant,meshes,materials);rows.append(dict(id=variant,visual=visual))
 # Editable dense and reduced metre meshes describe the physical component;
 # extra UV buffers count as finish cost, not additional geometry reduction.
 dump(VSRC/'components'/(key+'.source.json'),dict(componentId=key,meshes=dense));obj(VSRC/'components'/(key+'.source.obj'),dense)
 dump(VOUT/'components'/(key+'.production.json'),dict(componentId=key,meshes=production));obj(VOUT/'components'/(key+'.obj'),production)
 native,version=definition(key,old,production);preferred=rows[0]['visual'];actual=decoded(ROOT/preferred['path'])
 return dict(id=old['id'],contentVersion=version,family=old['family'],definition=native,visual=preferred,visualVariants=rows,nativePivot=old['nativePivot'],decodedVisualBounds=bounds(np.concatenate([m['vertices'] for m in actual])),visualQueryMap=[dict(node=m['id'],partId=m['queryPartId']) for m in production],mountParameter=old['mountParameter'],denseTriangles=sum(len(m['triangles']) for m in dense),productionTriangles=sum(len(m['triangles']) for m in production),fullNativeSize=True,standingSupport=old.get('standingSupport',False),originalV1Component=old['visual'],physicalChange='Recessed mortar / two real stone courses' if key=='vault-span4' else 'Exact approved LV2 hero cloth + load at native size' if key=='weighted-burst' else 'No physical stream change; full-kit finish only')

def fixture(name,length,records):
 items=[];contacts=[];floor_contacts=[];choices={};by={c['id'].split(':')[1]:c for c in records}
 def put(id,key,x,y,mount=0,q=0):
  row=instance(id,key,x+4,y+4,mount,q);row['definition']['version']=by[key]['contentVersion'];items.append(row)
  variants=by[key]['visualVariants'];index=(int(x)%4)*4+int(y)%4 if key=='floor' else (int(y)+int(x))%len(variants)
  choices[id]=variants[index]['id'];return row
 for x in range(4):
  for y in range(length):put(f'f{x}-{y}','floor',x,y)
 for y in range(length):
  for side,x in [('l',0),('r',4)]:put('w'+side+str(y),'wall',x,y,q=1);put('u'+side+str(y),'wall-upper',x,y,q=1)
  put('roof'+str(y),'vault-span4',0,y)
 put('cap-near','closure-span4',0,0);put('cap-far','closure-span4',4,length,q=2)
 shelves=[]
 if length==12:
  for i,y in enumerate([.35,2.35,4.35,6.35,8.35]):shelves.append((f'left{i}','shelf-tall',.30,y+2,3))
  for i,y in enumerate([.8,3.0,6.4,8.65]):shelves.append((f'right{i}','shelf',3.90,y,1))
 else:shelves=[('neutral-left','shelf',.22,3,3),('neutral-right','shelf-tall',3.70,1,1)]
 serial=0
 for si,(id,key,x,y,q) in enumerate(shelves):
  put(id,key,x,y,q=q);r=quarter(q);heights=[.2,1.2,2.2,3.] if key=='shelf-tall' else [.2,1.2,2.2]
  for bi,h in enumerate(heights):
   for col,along in enumerate([.57,1.44]):
    # A single rest-side opening is deliberate; no regularly repeated holes.
    if length==12 and si==6 and bi==1 and col==0:continue
    k=['weighted-burst','hardened-bag','weighted-closed'][(si+2*bi+col)%3]
    depth=.40 if k=='weighted-burst' else .42+[-.012,.014,0][(si+2*bi+col)%3]
    p=np.array([along,depth,0])@r.T+[x,y,0];board=float(np.float32(h));turn=(q+2)%4 if k!='weighted-burst' and (si+bi+col)%4==1 else q
    item=put('load'+str(serial),k,p[0],p[1],board,turn);serial+=1
    contacts.append(dict(instanceId=item['id'],supportInstanceId=id,boardNode=key+'.board.'+str(bi),planeNominalM=h,planeDecodedM=board))
  bi=0 if si%2==0 else 1;h=heights[bi];p=np.array([1.,.41,0])@r.T+[x,y,0];item=put('cloth'+str(si),'empty-cloth',p[0],p[1],float(np.float32(h)),q)
  contacts.append(dict(instanceId=item['id'],supportInstanceId=id,boardNode=key+'.board.'+str(bi),planeNominalM=h,planeDecodedM=float(np.float32(h))))
 ys=[1.1,2.6,4,5.8,7.2,8.5,10.5] if length==12 else [1.5,2.6]
 for i,y in enumerate(ys):
  put('bankL'+str(i),'connected-deposit',.93,y)
  if not(length==12 and 3.1<y<5.1):put('bankR'+str(i),'connected-deposit',3.42,y,q=2)
 if length==12:
  for i,(key,x,y,q) in enumerate([('hardened-bag',3.42,5.4,0),('weighted-closed',3.40,5.95,2),('weighted-burst',.72,11.0,3)]):
   item=put('floor-load'+str(i),key,x,y,0,q);floor_contacts.append(item['id'])
 route=[[6,4.65,0],[6,4+length-.65,0]]
 old=read(SRC/('lime-vault-v1.recipe.json' if length==12 else 'neutral-storage-v1.recipe.json'))
 recipe=copy.deepcopy(old);recipe.update(phase='complete-kit-visual-v2',id=name,instances=items,contacts=contacts,floorContacts=floor_contacts,visualSelections=choices,ordinaryAndLaneRoute=route,pads=[dict(id='near-inward',point=route[0]),dict(id='far-inward',point=route[-1])])
 if length==12:recipe['ordinaryRestRoute']=[[6,8.5,0],[4+3.9-float(np.float32(.85))-.25-.015,8.5,0]];recipe['restStandingAnchor']=recipe['ordinaryRestRoute'][-1]
 need(len(items)<=256,'Unchanged public instance budget');dump(VSRC/(name+'.recipe.json'),recipe);entry=scene(name,recipe,records)
 return dict(id=name,recipe=ref(VSRC/(name+'.recipe.json')),scene=entry,sourceContentId=recipe['sourceContentId'],instances=len(items),physicalFloorContext=name+':floor-0',assemblyFloorMapping=None,nativeGameplayMapping=None)

def closure(records,arrangements):
 paths=set()
 roots=[r['visual']['path'] for c in records for r in c['visualVariants']]+[s['scene']['path'] for s in arrangements]
 for root in roots:
  p=ROOT/root;paths.add(p);d=read(p)
  for row in d.get('buffers',[])+d.get('images',[]):
   q=(p.parent/row['uri']).resolve();need(q.is_relative_to(ROOT),'Package-relative full visual closure');paths.add(q)
 return dict(schemaVersion=1,scope='All selected finish entries plus both full scenes; exact reachable external buffers and images',resources=[ref(p) for p in sorted(paths)])

def main():
 materials=read(VSRC/'materials.json');old=read(OUT/'kit-v1.manifest.json');selected=sources();records=[make_component(c,materials,selected) for c in old['components']]
 arrangements=[fixture('lime-vault-v2',12,records),fixture('neutral-storage-v2',4,records)]
 manifest=copy.deepcopy(old);manifest.update(phase='complete-eight-family-kit-visual-v2',visualRevisionParent=PARENT,components=records,arrangements=arrangements,materialOrigins=materials['materialOrigins'],visualMaterialSemantics='Explicit full-kit glTF finish map; unchanged native material IDs remain query provenance, not automatic presenter registration.')
 dump(OUT/'kit-v2.manifest.json',manifest);dump(OUT/'kit-v2.visual-closure.json',closure(records,arrangements))
 dump(VSRC/'changes.json',dict(parent=PARENT,firstBayEdited=False,nativeIdsAdded=[],nativeVersionsChanged=['lime-kit:vault-span4@1.1.0','lime-kit:weighted-burst@1.1.0'],footprintsUnchanged=[[4,12],[4,4]],floorUVVariants=16,newFloorPositions=False,newVaultGeometry=True,oldRoomPreserved=True,sourceBehaviorImplemented=False))
 print(json.dumps(dict(result='built-visual-v2',definitions=len(records),visualVariants=sum(len(c['visualVariants']) for c in records),arrangements=[dict(id=s['id'],instances=s['instances']) for s in arrangements])))
if __name__=='__main__':main()
