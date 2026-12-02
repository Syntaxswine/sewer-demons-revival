"""Four-component fixed native bay. Does not alter the approved LV2 study."""
import copy,hashlib,json,shutil,subprocess
import numpy as np
from common import *
from geom import box,chipped_stone,transform,mound,bounds
from visual import component,scene,decoded

SOURCE=dict(project='Sewer Demons Revival original Artist kit',commit=None,path='art-source/room-archetypes/lime-vault-native-kit-v1',notice='docs/art/room-archetypes/lime-vault-native-kit-v1/NOTICE.md',guide='docs/art/room-archetypes/lime-vault-native-kit-v1/USAGE.md')
ROLES=['floor-stone','wall-stone','arch-stone','shelf-wood','rag-cloth','lime-powder','hard-lime','sack-cloth']
def part_bounds(mesh):
 return bounds(np.asarray(mesh['vertices'],np.float32).astype(float))
def definition(key,label,parts,mount=False):
 return dict(kind='nautilus-part-definition',version=1,id='lime-kit:'+key,contentVersion='1.0.0',label=label,profileId='native-aabb-parts-v1',parameters=[dict(id='mountH',type='number',default=0,min=0,max=3,unit='metres')] if mount else [],floors=[dict(id='local',elevationM=0)],parts=parts,source=SOURCE)
def solid(part_id,mesh,mount=False):
 b=part_bounds(mesh)
 if mount:
  for end in ['min','max']:b[end]['h']=dict(parameter='mountH',scale=1,offset=b[end]['h'])
 return dict(id=part_id,type='solid',floorId='local',material='lime-kit:'+mesh['material'],bounds=b)
def instance(id,key,x,y,mount=0,q=0):
 return dict(id=id,definition=dict(id='lime-kit:'+key,version='1.0.0'),transform=dict(x=x,y=y,h=0,quarterTurns=q),parameters=dict(mountH=mount) if key=='weighted-burst' else {},initial=[],mode='functional',children=[])
def obj(path,meshes):
 lines=['# Native metres x/y/h. Original editable artist geometry.'];offset=1
 for m in meshes:
  lines.append('o '+m['id'])
  for p in m['vertices']:lines.append('v '+' '.join(format(x,'.17g') for x in p))
  for p in m['uv']:lines.append('vt '+' '.join(format(x,'.17g') for x in p))
  for p in m['normals']:lines.append('vn '+' '.join(format(x,'.17g') for x in p))
  for f in m['triangles']:lines.append('f '+' '.join(f'{i+offset}/{i+offset}/{i+offset}' for i in f))
  offset+=len(m['vertices'])
 path.parent.mkdir(parents=True,exist_ok=True);path.write_text('\n'.join(lines)+'\n',encoding='utf-8',newline='\n')
def models(dense):
 floor=[box('floor.deck',[0,0,-.12],[1,1,0],'floor-stone')]
 wall=[box('wall.backing',[0,-.054,0],[1,.054,2],'wall-stone')]
 for j in range(4):
  for i in range(2):wall.append(transform(chipped_stone(f'wall.stone.{i}.{j}',[.484,.16,.484],.018,'wall-stone',dense,i+7*j),[.25+i*.5,0,.008+j*.5]))
 shelf=[]
 for i,x in enumerate([0,1.91]):
  for j,y in enumerate([0,.76]):shelf.append(box(f'shelf.post.{i}.{j}',[x,y,0],[x+.09,y+.09,3],'shelf-wood'))
 for j,h in enumerate([.20,1.20,2.20]):shelf.append(box(f'shelf.board.{j}',[.09,0,h-.09],[1.91,.85,h],'shelf-wood'))
 for j,h in enumerate([.62,1.68]):shelf.append(box(f'shelf.backrail.{j}',[.09,0,h],[1.91,.075,h+.10],'shelf-wood'))
 old=read(SRC/'selected-mesh-inputs.json')['dense' if dense else 'production']
 cloth=copy.deepcopy(old['bag.torn.0']);cloth['id']='weighted-burst.cloth'
 load=mound('weighted-burst.load',.66,.76,.55,2,dense)
 return dict(floor=floor,wall=wall,shelf=shelf,**{'weighted-burst':[cloth,load]})
def main():
 for p in [SRC,OUT,DOC,SRC/'components',OUT/'components',OUT/'definitions',OUT/'materials',SRC/'materials']:p.mkdir(parents=True,exist_ok=True)
 origins=read(SRC/'material-origins.json')
 for source in sorted((SRC/'materials').glob('*.png')):shutil.copyfile(source,OUT/'materials'/source.name)
 dense=models(True);production=models(False);records=[]
 for key,meshes in production.items():
  for m in meshes:m['queryPartId']='panel' if key=='wall' else 'deck' if key=='floor' else m['id'].split('.',1)[1]
  if key=='floor':parts=[dict(id='deck',type='slab',floorId='local',material='lime-kit:floor-stone',bounds=dict(min=dict(x=0,y=0,h=-.12),max=dict(x=1,y=1,h=0)),holes=[])]
  elif key=='wall':parts=[dict(id='panel',type='wall',floorId='local',material='lime-kit:wall-stone',axis='x',origin=dict(x=0,y=0,h=0),lengthM=1,heightM=2,thicknessM=.16,openings=[])]
  else:parts=[solid(m['queryPartId'],m,key=='weighted-burst') for m in meshes]
  d=definition(key,{'floor':'Native 1 m floor / 0.12 m slab','wall':'Native 1 x 2 x 0.16 m masonry panel','shelf':'Native 2 m shelf bay / 3 m posts','weighted-burst':'Weighted burst cloth and native dry load'}[key],parts,key=='weighted-burst')
  dump(OUT/'definitions'/(key+'.json'),d);dump(SRC/'components'/(key+'.source.json'),dict(componentId=key,meshes=dense[key]));dump(OUT/'components'/(key+'.production.json'),dict(componentId=key,meshes=meshes))
  obj(SRC/'components'/(key+'.source.obj'),dense[key]);obj(OUT/'components'/(key+'.obj'),meshes)
  entry=component(key,meshes)
  actual=decoded(OUT/'components'/(key+'.gltf'));allv=np.concatenate([m['vertices'] for m in actual]);bounds_actual=bounds(allv)
  records.append(dict(id=d['id'],contentVersion=d['contentVersion'],family=key,definition=ref(OUT/'definitions'/(key+'.json')),visual=entry,nativePivot=dict(x=0,y=0,h=0),decodedVisualBounds=bounds_actual,visualQueryMap=[dict(node=m['id'],partId=m['queryPartId']) for m in meshes],mountParameter='mountH' if key=='weighted-burst' else None,denseTriangles=sum(len(m['triangles']) for m in dense[key]),productionTriangles=sum(len(m['triangles']) for m in meshes),fullNativeSize=True,standingSupport=key=='floor'))
 shelf_top=float(np.float32(1.20))
 instances=[instance('f'+str(x)+str(y),'floor',2+x,2+y) for x in range(2) for y in range(2)]
 instances += [instance('w'+str(x),'wall',2+x,2) for x in range(2)]
 instances += [instance('shelf','shelf',2,2.08),instance('sack','weighted-burst',3,2.47,shelf_top)]
 recipe=dict(phase='representative-bay-only',world=dict(id='lime-native-bay',name='Native masonry and weighted storage bay',widthM=8,depthM=8,floorCount=1,storyHeightM=2.12,groundHeightM=0,heightM=6,minHeightM=-.12),instances=instances,connections=[],bodyProfile=dict(radiusM=.25,heightM=1.75),laneProfile=dict(widthM=1,heightM=2.4),ordinaryAndLaneRoute=[[2.5,3.5,0],[3.5,3.5,0]],sourceContentId=None,sourceEffectsImplemented=False,exteriorSupport=None,standingFloorId='floor-0')
 dump(SRC/'bay-v1.recipe.json',recipe);scene('bay-v1',instances)
 manifest=dict(schemaVersion=1,phase='first-fixed-bay',assignmentCommit=BASE,coreCommit=CORE_COMMIT,coreArchiveSha256=CORE_SHA,gridProfile='revival-one-metre-native-v1',metresPerUnit=1,bodyProfile=recipe['bodyProfile'],laneProfile=recipe['laneProfile'],coordinateConversion='native(x,y,h) -> glTF(x,h,y), reflected basis with reversed index winding; exact proper quarter-turn instance matrices',components=records,materialOrigins=origins,recipe=ref(SRC/'bay-v1.recipe.json'),scene=ref(OUT/'bay-v1.gltf'),remainingFamilies=['vault','hardened-bag','empty-cloth','connected-deposit'],completeKitProved=False,workshopRegistered=False,livePresenterProved=False,sourceEffectsImplemented=False)
 dump(OUT/'bay-v1.manifest.json',manifest)
 print(json.dumps(dict(result='built-first-bay',definitions=len(records),instances=len(instances),shelfMeasuredMountH=shelf_top,scene=manifest['scene'])))
if __name__=='__main__':main()
