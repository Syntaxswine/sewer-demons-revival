"""Additive complete native kit. The first four definitions/resources stay fixed."""
import copy,hashlib,json,math,subprocess
import numpy as np
from common import *
from geom import box,chipped_stone,transform,mound,arch_stone,face_mesh,bounds,mesh
from visual import component,scene,decoded,quarter
from build_bay import obj,solid,part_bounds

EARLY='d0dbd25393e2971ecbfefc704171dac271a678a3'
SOURCE=dict(project='Sewer Demons Revival original Artist kit',commit=None,path='art-source/room-archetypes/lime-vault-native-kit-v1',notice='docs/art/room-archetypes/lime-vault-native-kit-v1/NOTICE.md',guide='docs/art/room-archetypes/lime-vault-native-kit-v1/COMPLETE-USAGE.md')
MOUNT_KEYS={'weighted-burst','weighted-closed','hardened-bag','empty-cloth','connected-deposit'}

def instance(id,key,x,y,mount=0,q=0):
 return dict(id=id,definition=dict(id='lime-kit:'+key,version='1.0.0'),transform=dict(x=float(x),y=float(y),h=0,quarterTurns=q),parameters=dict(mountH=mount) if key in MOUNT_KEYS else {},initial=[],mode='functional',children=[])

def define(key,label,meshes,mount=False):
 return dict(kind='nautilus-part-definition',version=1,id='lime-kit:'+key,contentVersion='1.0.0',label=label,profileId='native-aabb-parts-v1',parameters=[dict(id='mountH',type='number',default=0,min=0,max=3,unit='metres')] if mount else [],floors=[dict(id='local',elevationM=0)],parts=[solid(m['queryPartId'],m,mount) for m in meshes],source=SOURCE)

def models(dense):
 result={}
 upper=[box('wall-upper.backing',[0,-.054,2],[1,.054,3],'wall-stone')]
 for j in range(2):
  for i in range(2):upper.append(transform(chipped_stone(f'wall-upper.stone.{i}.{j}',[.484,.16,.484],.018,'wall-stone',dense,14+i+j*3),[.25+i*.5,0,2.008+j*.5]))
 result['wall-upper']=upper
 vault=[]
 for i in range(11):
  # Fixed one-metre length / four-metre inner spring span. Genuine curved detail.
  a=i*math.pi/11;b=(i+1)*math.pi/11
  vault.append(transform(arch_stone('vault.block.'+str(i),0,1,a,b,2,3,1.4,.18,'arch-stone',9 if dense else 3),[2,0,0]))
 result['vault-span4']=vault
 tall=[]
 for i,x in enumerate([0,1.91]):
  for j,y in enumerate([0,.76]):tall.append(box(f'shelf-tall.post.{i}.{j}',[x,y,0],[x+.09,y+.09,3.6],'shelf-wood'))
 for j,h in enumerate([.20,1.20,2.20,3.0]):tall.append(box(f'shelf-tall.board.{j}',[.09,0,h-.09],[1.91,.85,h],'shelf-wood'))
 for j,h in enumerate([.62,1.68,2.65]):tall.append(box(f'shelf-tall.rail.{j}',[.09,0,h],[1.91,.075,h+.10],'shelf-wood'))
 result['shelf-tall']=tall
 # Custom static closure. The clear rectangular opening is 1.5 x 2.6 nominal;
 # a curved haunch above it is visual, with conservative native solids separate.
 cap=[box('closure.left',[0,-.08,0],[1.25,.08,3],'wall-stone'),box('closure.right',[2.75,-.08,0],[4,.08,3],'wall-stone')]
 # One solid arched header avoids coplanar overlapping haunch/infill faces.
 n=33 if dense else 17;k=30 if dense else 16
 roofp=sorted((2+2*math.cos(i*math.pi/n),3+1.4*math.sin(i*math.pi/n)) for i in range(n+1))
 doorp=sorted((2+.75*math.cos(i*math.pi/k),2.6+.55*math.sin(i*math.pi/k)) for i in range(k+1))
 def interp(x,points):return float(np.interp(x,[p[0] for p in points],[p[1] for p in points]))
 faces=[]
 for left,right,arched in [(0,1.25,False),(1.25,2.75,True),(2.75,4,False)]:
  xs=sorted({left,right,*[p[0] for p in roofp+doorp if left<p[0]<right]})
  for xa,xb in zip(xs,xs[1:]):
   ba=interp(xa,doorp) if arched else 3;bb=interp(xb,doorp) if arched else 3
   ha,hb=interp(xa,roofp),interp(xb,roofp)
   for yy,reverse in [(-.08,True),(.08,False)]:
    p=[[xa,yy,ba],[xb,yy,bb],[xb,yy,hb],[xa,yy,ha]]
    if ha==ba:p=p[1:]
    if hb==bb:p=p[:2]+p[3:]
    if len(p)>=3:faces.append(p[::-1] if reverse else p)
   if ha>ba or hb>bb:
    faces.append([[xa,-.08,ha],[xb,-.08,hb],[xb,.08,hb],[xa,.08,ha]])
    faces.append([[xa,.08,ba],[xb,.08,bb],[xb,-.08,bb],[xa,-.08,ba]])
 cap.append(face_mesh('closure.arched-header',faces,'arch-stone',.4));result['closure-span4']=cap
 old=read(SRC/'selected-full-mesh-inputs.json')['dense' if dense else 'production']
 for key,origin in [('hardened-bag','bag.hardened.1'),('weighted-closed','bag.weighted.1')]:
  m=copy.deepcopy(old[origin]);m['id']=key+'.body';result[key]=[m]
 m=copy.deepcopy(old['bag.empty.0']);m['id']='empty-cloth.folded'
 # An explicit new bottom pivot: translation only, no stretch of the old cloth.
 minimum=float(np.asarray(m['vertices'])[:,2].min());m=transform(m,[0,0,-minimum]);result['empty-cloth']=[m]
 bank=[mound('connected-deposit.bank',.68,1.60,.32,4,dense)]
 bank.append(transform(mound('connected-deposit.toe',.48,.84,.16,9,dense),[.20,.35,0]))
 bank.append(transform(mound('connected-deposit.root',.32,.44,.48,2,dense),[-.20,-.18,0]))
 # Seat the native perimeter/base 2mm into the real slab; no coplanar floor faces.
 # The upper mass and all horizontal dimensions stay unchanged. This is authored
 # geometry, never a render-only offset, support tolerance or extra walking floor.
 for i,m in enumerate(bank):
  vv=np.asarray(m['vertices']);vv[vv[:,2]==0,2]=-.002
  bank[i]=mesh(m['id'],vv,m['triangles'],m['material'],m['uv'])
 result['connected-deposit']=bank
 return result

def record_component(key,meshes,dense):
 for i,m in enumerate(meshes):m['queryPartId']='p'+str(i)
 label={'wall-upper':'Custom 1m upper masonry course / h2..3', 'vault-span4':'Custom 1m vault bay / clear spring span4 / crown4.4', 'shelf-tall':'Custom 2m storage bay / 3.6m posts', 'closure-span4':'Custom 4m static end cap / 1.5m rectangular opening / arch crown3.15', 'hardened-bag':'Native full-size set-in-its-load bag', 'weighted-closed':'Native full-size weighted folded sack', 'empty-cloth':'Collapsed torn cloth / explicit bottom pivot', 'connected-deposit':'Connected native dry lime banks and rooted crust'}[key]
 d=define(key,label,meshes,key in MOUNT_KEYS)
 dump(OUT/'definitions'/(key+'.json'),d);dump(SRC/'components'/(key+'.source.json'),dict(componentId=key,meshes=dense));dump(OUT/'components'/(key+'.production.json'),dict(componentId=key,meshes=meshes))
 obj(SRC/'components'/(key+'.source.obj'),dense);obj(OUT/'components'/(key+'.obj'),meshes)
 visual=component(key,meshes);actual=decoded(OUT/'components'/(key+'.gltf'))
 return dict(id=d['id'],contentVersion=d['contentVersion'],family={'wall-upper':'wall','vault-span4':'vault','shelf-tall':'shelf','closure-span4':'wall','hardened-bag':'hardened-bag','weighted-closed':'weighted-sack','empty-cloth':'empty-cloth','connected-deposit':'connected-deposit'}[key],definition=ref(OUT/'definitions'/(key+'.json')),visual=visual,nativePivot=dict(x=0,y=0,h=0),decodedVisualBounds=bounds(np.concatenate([m['vertices'] for m in actual])),visualQueryMap=[dict(node=m['id'],partId=m['queryPartId']) for m in meshes],mountParameter='mountH' if key in MOUNT_KEYS else None,denseTriangles=sum(len(m['triangles']) for m in dense),productionTriangles=sum(len(m['triangles']) for m in meshes),fullNativeSize=True,standingSupport=False)

def fixture(name,length):
 origin=np.array([4.,4.,0]);items=[];contacts=[];measurements=[]
 def put(id,key,x,y,mount=0,q=0):
  inst=instance(id,key,x+4,y+4,mount,q);items.append(inst);return inst
 for x in range(4):
  for y in range(length):put('f'+str(x)+'-'+str(y),'floor',x,y)
 for y in range(length):
  for side,x in [('l',0),('r',4)]:
   put('w'+side+str(y),'wall',x,y,q=1);put('u'+side+str(y),'wall-upper',x,y,q=1)
  put('roof'+str(y),'vault-span4',0,y)
 put('cap-near','closure-span4',0,0);put('cap-far','closure-span4',4,length,q=2)
 shelves=[]
 if length==12:
  for i,y in enumerate([1,3,5,7,9]):shelves.append((f'left{i}','shelf-tall',.30,y+2,3))
  for i,y in enumerate([1,3,6,9]):shelves.append((f'right{i}','shelf',3.90,y,1))
 else:
  shelves=[('neutral-left','shelf',.22,3.0,3),('neutral-right','shelf-tall',3.70,1,1)]
 serial=0
 for si,(id,key,x,y,q) in enumerate(shelves):
  shelf=put(id,key,x,y,q=q);r=quarter(q)
  heights=[.20,1.20,2.20,3.0] if key=='shelf-tall' else [.20,1.20,2.20]
  for bi,h in enumerate(heights):
   # Asymmetric occupancy, actual-size parts, and a quieter right rest pocket.
   for col,along in enumerate([.60,1.39]):
    along += [-.015,.025,.005][(si+bi+col)%3]
    if length==12 and ((si+bi+col)%7==3 or (si==6 and bi==1)):continue
    k=['hardened-bag','weighted-closed','weighted-burst'][(si*3+bi+col)%3]
    if length==4 and bi==3:k='hardened-bag'
    depth=.39+[0,.005,.010][(si+2*bi+col)%3] if k=='weighted-burst' else .42+[-.012,.014,0][(si+2*bi+col)%3]
    p=np.array([along,depth,0])@r.T+np.array([x,y,0])
    board=float(np.float32(h));item=put('load'+str(serial),k,p[0],p[1],board,(q+2)%4 if k!='weighted-burst' and (si+bi+col)%4==1 else q);serial+=1
    contacts.append(dict(instanceId=item['id'],supportInstanceId=id,boardNode=('shelf-tall' if key=='shelf-tall' else 'shelf')+'.board.'+str(bi),planeNominalM=h,planeDecodedM=board))
  # Folded empty cloth always lies on an existing board, never in a fake top floor.
  bi=0 if si%2==0 else 1;h=heights[bi];p=np.array([1.0,.41,0])@r.T+np.array([x,y,0]);item=put('cloth'+str(si),'empty-cloth',p[0],p[1],float(np.float32(h)),q)
  contacts.append(dict(instanceId=item['id'],supportInstanceId=id,boardNode=('shelf-tall' if key=='shelf-tall' else 'shelf')+'.board.'+str(bi),planeNominalM=h,planeDecodedM=float(np.float32(h))))
 # The dry banks connect to feet while interrupting the boards' exposed rhythm.
 ys=[1.4,2.6,4.0,5.8,7.2,8.5,10.5] if length==12 else [1.5,2.6]
 for i,y in enumerate(ys):
  put('bankL'+str(i),'connected-deposit',.93,y)
  if not(length==12 and 3.1<y<5.1):put('bankR'+str(i),'connected-deposit',3.42,y,q=2)
 route=[[6,4.65,0],[6,4+length-.65,0]]
 recipe=dict(phase='complete-kit-independent-fixture',id=name,world=dict(id='lime-kit-'+name,name='LimeVault native grid study' if length==12 else 'Independent neutral storage reuse fixture',widthM=16,depthM=24,floorCount=1,storyHeightM=2.12,groundHeightM=0,heightM=7,minHeightM=-.12),instances=items,connections=[],bodyProfile=dict(radiusM=.25,heightM=1.75),laneProfile=dict(widthM=1,heightM=2.4),ordinaryAndLaneRoute=route,pads=[dict(id='near-inward',point=route[0]),dict(id='far-inward',point=route[-1])],contacts=contacts,localFootprint=dict(origin=[4,4,0],widthM=4,lengthM=length),standingFloorId='floor-0',globalFloorMapping=None,nativeGameplayMapping=None,sourceContentId='TheLimeVault' if length==12 else None,sourceEffectsImplemented=False,exteriorSupport=None)
 if length==12:
  # Deliberately ordinary-body only, clear of actual decoded right-hand posts.
  front=min(m['vertices'][:,0].min() for m in decoded(OUT/'components/shelf.gltf'))
  restx=4+3.90-float(np.float32(.85))-.25-.015
  recipe['ordinaryRestRoute']=[[6,8.5,0],[restx,8.5,0]]
  recipe['restStandingAnchor']=[restx,8.5,0]
  recipe['sourceAssociations']=[dict(sourceExitId='TheLimeVault:exit:1',targetContentId='TheChokedArch',view='near-return',plane=dict(y=4),inwardPad='near-inward',exteriorSupport=None,sourceEntryExecuted=False),dict(sourceExitId='TheLimeVault:exit:0',targetContentId='TheDeadLetterDrain',view='far-exit',plane=dict(y=16),inwardPad='far-inward',exteriorSupport=None,sourceEntryExecuted=False)]
 else:recipe['sourceAssociations']=[];recipe['ordinaryRestRoute']=None
 need(len(items)<=256,'Public instance budget')
 dump(SRC/(name+'.recipe.json'),recipe);scene(name,items)
 return dict(id=name,recipe=ref(SRC/(name+'.recipe.json')),scene=ref(OUT/(name+'.gltf')),sourceContentId=recipe['sourceContentId'],instances=len(items),physicalFloorContext=name+':floor-0',assemblyFloorMapping=None,nativeGameplayMapping=None)

def closure(manifest,scenes):
 paths=set()
 for root in [c['visual']['path'] for c in manifest['components']]+[s['scene']['path'] for s in scenes]:
  p=ROOT/root;paths.add(p);doc=read(p)
  for row in doc['buffers']+doc['images']:
   q=(p.parent/row['uri']).resolve();need(q.is_relative_to(ROOT),'Package-relative visual closure');paths.add(q)
 return dict(schemaVersion=1,scope='Complete two-arrangement and twelve-component reachable glTF/buffer/image closure',resources=[ref(p) for p in sorted(paths)])

def main():
 dense=models(True);production=models(False);records=copy.deepcopy(read(OUT/'bay-v1.manifest.json')['components'])
 for key,meshes in production.items():records.append(record_component(key,meshes,dense[key]))
 need(len(records)==12 and len({x['id'] for x in records})==12,'Twelve stable definitions')
 scenes=[fixture('lime-vault-v1',12),fixture('neutral-storage-v1',4)]
 manifest=dict(schemaVersion=1,phase='complete-eight-family-kit',assignmentCommit=BASE,firstBayCommit=EARLY,firstBayClosureCorrectionCommit='7ebc0582017a9e9696838c320e1449aa61d765bb',coreCommit=CORE_COMMIT,coreArchiveSha256=CORE_SHA,gridProfile='revival-one-metre-native-v1',metresPerUnit=1,bodyProfile=dict(radiusM=.25,heightM=1.75),laneProfile=dict(widthM=1,heightM=2.4),coordinateConversion=read(OUT/'bay-v1.manifest.json')['coordinateConversion'],components=records,arrangements=scenes,sourceData=ref(SRC/'lime-source.json'),materialOrigins=read(SRC/'material-origins.json'),standardFloorSpacingM=2.12,explicitFloorsPerContext=1,workshopRegistered=False,livePresenterProved=False,sourceEffectsImplemented=False,gameplayAdopted=False)
 manifest['requiredFamilyCoverage']=[dict(family=k,definitions=['lime-kit:'+x for x in v]) for k,v in [('floor',['floor']),('wall',['wall','wall-upper','closure-span4']),('vault',['vault-span4']),('shelf',['shelf','shelf-tall']),('weighted-burst-sack',['weighted-burst','weighted-closed']),('hardened-bag',['hardened-bag']),('empty-cloth',['empty-cloth']),('connected-deposit',['connected-deposit'])]]
 dump(OUT/'kit-v1.manifest.json',manifest);dump(OUT/'kit-v1.visual-closure.json',closure(manifest,scenes))
 print(json.dumps(dict(result='built-complete-kit',definitions=len(records),arrangements=[dict(id=s['id'],instances=s['instances']) for s in scenes])))
if __name__=='__main__':main()
