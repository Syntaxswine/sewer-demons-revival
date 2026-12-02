"""Complete kit: actual finite meshes, exact support and separate body/lane proofs."""
import copy,hashlib,json
from fractions import Fraction
import numpy as np
from common import *
from geom import bounds
from visual import decoded,quarter
from visual_v2 import VOUT,VSRC
from check_bay import clear,top_triangles
from support_exact import full_support,uncovered_area,area_record,rational

def admitted(points,blocks,floors,radius,height,floor_h=0):
 return all(p[2]==floor_h for p in points) and clear(points,blocks,floors,radius,height)

def frozen():
 count=0
 for path in [SRC/'frozen-inputs.json',SRC/'first-bay-F1.freeze.json']:
  for row in read(path)['files']:
   need(sha(ROOT/row['path'])==row['sha256'],'Frozen earlier bytes '+row['path']);count+=1
 return count

def roof_min(x0,x1,segments):
 x0,x1=map(rational,[x0,x1]);values=[];coverage=[]
 for (x,z),(xx,zz) in segments:
  x,z,xx,zz=map(rational,[x,z,xx,zz])
  if x>xx:x,z,xx,zz=xx,zz,x,z
  if x==xx:continue
  lo,hi=max(x,x0),min(xx,x1)
  if lo<=hi:values += [z+(zz-z)*(u-x)/(xx-x) for u in [lo,hi]];coverage.append((lo,hi))
 end=x0
 for lo,hi in sorted(coverage):
  need(lo<=end,'No positive gap in actual roof chord coverage');end=max(end,hi)
 need(values and end>=x1,'Stock footprint lies within actual decoded roof chord coverage')
 return min(values)

def check_arrangement(row,roof_points):
 recipe=read(ROOT/row['recipe']['path']);compiled=read(OUT/(row['id']+'.compiled.json'));meshes=decoded(ROOT/row['scene']['path']);by={m['id']:m for m in meshes}
 need(compiled['world']['floors']==[dict(elevationM=0,id='floor-0',index=0,label='1')],'Only one explicit ground floor')
 bindings={(b['instanceId'],b['partId']):b for b in compiled['renderBindings']};blocks=[];floors=[];comparisons=0;instance_meshes={};mapped=set()
 for m in meshes:
  inst=m['id'].split('/',1)[0];mapped.add((inst,m['extras']['queryPartId']));instance_meshes.setdefault(inst,[]).append(m)
  bb=bounds(m['vertices']);query=bindings[(inst,m['extras']['queryPartId'])]['bounds']
  for axis in ['x','y','h']:
   need(query['min'][axis]<=bb['min'][axis] and query['max'][axis]>=bb['max'][axis],'Actual visual outside conservative native solid '+m['id']);comparisons+=2
  if m['extras']['queryPartId']=='deck':floors+=top_triangles(m,0)
  else:blocks.append(bb)
 length=recipe['localFootprint']['lengthM'];expected_tiles=length*4
 need(mapped==set(bindings),'No native part lacks its actual visual mapping')
 native_supports=[s for s in compiled['world']['surfaces'] if s['supports']]
 need(len(native_supports)==expected_tiles,'Only explicit tile slabs support in the compiled native world')
 for s in native_supports:
  b=s['bounds'];need(b['max']['h']==0 and b['min']['x']>=4 and b['max']['x']<=8 and b['min']['y']>=4 and b['max']['y']<=4+length,'Native support stays on the actual finite floor')
 need(len(floors)==2*expected_tiles,'Only real tile tops supply finite standing support')
 footprint=[4,4,8,4+length]
 need(full_support(footprint,floors),'Every bit of the declared tile footprint is backed')
 need(min(f[:,0].min() for f in floors)==4 and max(f[:,0].max() for f in floors)==8 and min(f[:,1].min() for f in floors)==4 and max(f[:,1].max() for f in floors)==4+length,'Grid edges equal actual decoded support boundaries exactly')
 paths=[]
 for label,r,h in [('ordinary-body',.25,1.75),('full-lane',.5,2.4)]:
  route=recipe['ordinaryAndLaneRoute']
  for direction,points in [('forward',route),('reverse',route[::-1])]:
   need(admitted(points,blocks,floors,r,h),'Actual populated route '+row['id']+'/'+label)
   paths.append(dict(envelope=label,radiusM=r,heightM=h,direction=direction,points=points))
  for pad in recipe['pads']:
   need(admitted([pad['point'],pad['point']],blocks,floors,r,h),'Supported own-side pad '+pad['id'])
   paths.append(dict(envelope=label,radiusM=r,heightM=h,standingPad=pad['id'],points=[pad['point']]))
 if recipe.get('ordinaryRestRoute'):
  need(admitted(recipe['ordinaryRestRoute'],blocks,floors,.25,1.75),'Separate ordinary-body rest pocket approach')
  need(not admitted(recipe['ordinaryRestRoute'],blocks,floors,.5,2.4),'Rest pocket is honestly ordinary-only, not a claimed full-width aisle')
  paths.append(dict(envelope='ordinary-body-only',radiusM=.25,heightM=1.75,points=recipe['ordinaryRestRoute'],sourceRestExecuted=False,fullLaneClaim=False))
 contacts=[]
 for c in recipe['contacts']:
  board=by[c['supportInstanceId']+'/'+c['boardNode']];plane=float(board['vertices'][:,2].max());tri=top_triangles(board,plane)
  need(plane==c['planeDecodedM'],'Actual decoded mounting plane')
  for m in instance_meshes[c['instanceId']]:
   minimum=float(m['vertices'][:,2].min());bb=bounds(m['vertices']);rect=[bb['min']['x'],bb['min']['y'],bb['max']['x'],bb['max']['y']]
   need(minimum==plane,'No positive loaded-cloth/board gap '+m['id'])
   need(full_support(rect,tri),'Complete projected item footprint lies over its board '+m['id'])
   contacts.append(dict(mesh=m['id'],supportMesh=board['id'],nominalBoardH=c['planeNominalM'],decodedContactH=plane,entireProjectedFootprintBacked=True,minimumTouchesPlane=True,structuralCapacityProved=False))
 for id in recipe.get('floorContacts',[]):
  for m in instance_meshes[id]:
   bb=bounds(m['vertices']);rect=[bb['min']['x'],bb['min']['y'],bb['max']['x'],bb['max']['y']]
   need(bb['min']['h']==0,'Ground load actually touches the real slab '+m['id'])
   need(full_support(rect,floors),'Whole ground-load footprint on real finite floor '+m['id'])
   contacts.append(dict(mesh=m['id'],supportMesh='finite-actual-slab-union',decodedContactH=0,entireProjectedFootprintBacked=True,minimumTouchesPlane=True,structuralCapacityProved=False))
 stock=[]
 for inst in recipe['instances']:
  key=inst['definition']['id'].split(':',1)[1]
  if key not in ['shelf','shelf-tall','hardened-bag','weighted-closed','weighted-burst','empty-cloth','connected-deposit']:continue
  bb=bounds(np.concatenate([m['vertices'] for m in instance_meshes[inst['id']]]));lo=bb['min'];hi=bb['max']
  need(lo['x']>.08+4 and hi['x']<7.92 and lo['y']>4.08 and hi['y']<4+length-.08,'Props stay inside actual dry enclosure horizontal bounds '+inst['id'])
  ceiling=roof_min(lo['x']-4,hi['x']-4,roof_points)
  need(rational(hi['h'])<ceiling,'Entire stock bounding box below actual decoded inner roof chords '+inst['id'])
  stock.append(dict(instanceId=inst['id'],actualBounds=bb,minimumRoofChordHeight=area_record(ceiling),roofClearanceLowerBound=area_record(ceiling-rational(hi['h'])),noStructuralCapacityClaim=True))
 transforms=[]
 for q in range(4):
  rot=quarter(q);t=np.array([11,-7,3.]);ff=[(np.column_stack([f,np.zeros(3)])@rot.T+t)[:,:2] for f in floors];bb=[]
  for b in blocks:
   lo=list(b['min'].values());hi=list(b['max'].values());corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]]);bb.append(bounds(corners@rot.T+t))
  points=(np.asarray(recipe['ordinaryAndLaneRoute'])@rot.T+t).tolist()
  for r,h in [(.25,1.75),(.5,2.4)]:
   need(admitted(points,bb,ff,r,h,3) and admitted(points[::-1],bb,ff,r,h,3),'Proper turn/positive-height evidence fixture')
   transforms.append(dict(quarterTurns=q,translation=t.tolist(),mappedEvidenceFloorH=3,radiusM=r,heightM=h,directions=2,nativeWorldFloorAdoption=False))
 negatives=[]
 def refuse(name,value):need(not value,'Negative admitted '+name);negatives.append(dict(case=name,result='refused'))
 route=recipe['ordinaryAndLaneRoute'];ymid=(route[0][1]+route[-1][1])/2
 refuse('outside-near-finite-support',admitted([[6,3.9,0],[6,4.3,0]],blocks,floors,.25,1.75))
 refuse('outside-far-finite-support',admitted([[6,4+length-.3,0],[6,4+length+.1,0]],blocks,floors,.25,1.75))
 refuse('shelf-post-and-stock-are-real-blockers',admitted([[4.55,5.25,0],[4.55,6.75,0]],blocks,floors,.25,1.75))
 thin=dict(min=dict(x=5,y=ymid,h=0),max=dict(x=7,y=ymid+2**-40,h=2.5))
 refuse('positive-thin-blocker-between-endpoints',admitted(route,blocks+[thin],floors,.25,1.75))
 overhead=dict(min=dict(x=5,y=ymid-.1,h=2),max=dict(x=7,y=ymid+.1,h=2.1))
 need(admitted(route,blocks+[overhead],floors,.25,1.75),'Ordinary body clears separate low-roof control')
 refuse('body-clear-but-full-2.4-lane-blocked',admitted(route,blocks+[overhead],floors,.5,2.4))
 ff=[f+np.array([2**-40,0]) if f[:,0].min()>=6 else f for f in floors];gap=uncovered_area([5.5,4.5,6.5,4+length-.5],ff)
 need(gap>0,'Positive exact binary support gap reproduced')
 refuse('positive-thin-floor-gap-not-epsilon-bridged',full_support([5.5,4.5,6.5,4+length-.5],ff))
 refuse('empty-air-or-shelf-not-standing-floor',admitted([[6,5,3],[6,6,3]],blocks,floors,.25,1.75))
 refuse('compiler-did-not-create-upper-walking-support',any(s['supports'] and s['bounds']['max']['h']>0 for s in compiled['world']['surfaces']))
 return dict(id=row['id'],result='pass',meshCount=len(meshes),nativeAabbContainmentComparisons=comparisons,actualFloorTopTriangles=len(floors),nativeSupportSlabs=len(native_supports),allNativePartsVisuallyMapped=True,floorFootprint=footprint,positiveUncoveredArea=area_record(Fraction(0)),paths=paths,loadedContacts=contacts,stockRoofBounds=stock,properTransforms=transforms,negativeCases=negatives,thinGapUncoveredArea=area_record(gap),canonicalStandingFloors=['floor-0'],localContext=row['id'],globalOrNativeMapping=None,externalSupport=None,sourceEffectsExecuted=False)

def main():
 preserved=frozen();manifest=read(OUT/'kit-v2.manifest.json');need(len(manifest['components'])==12 and len(manifest['requiredFamilyCoverage'])==8,'Bounded eight-family/twelve-definition kit')
 roof=decoded(VOUT/'components/vault-span4-finish-0.gltf');points=[]
 for m in roof:
  count=m['extras']['innerRowCount'];p=m['vertices'][:count]
  need(np.all(p[:,1]==p[0,1]),'Actual inner roof row provenance')
  points += [(a,b) for a,b in zip(p[:,[0,2]].tolist(),p[1:,[0,2]].tolist())]
 source=read(SRC/'lime-source.json');need(source['originalSourceCode']=='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>','Original automatic rest/HP remains inert data')
 need(sha(ROOT/source['originalFile']['path'])==source['originalFile']['sha256'],'Original source bytes')
 need(sha(ROOT/source['selectedImage']['path'])==source['selectedImage']['sha256'],'Exact selected art reference')
 results=[check_arrangement(a,points) for a in manifest['arrangements']]
 a,b=[read(ROOT/x['recipe']['path']) for x in manifest['arrangements']]
 need([(x['sourceExitId'],x['targetContentId']) for x in a['sourceAssociations']]==[('TheLimeVault:exit:1','TheChokedArch'),('TheLimeVault:exit:0','TheDeadLetterDrain')],'Near return versus far source exit distinct')
 need(b['sourceContentId'] is None and b['sourceAssociations']==[] and b['ordinaryRestRoute'] is None,'Independent neutral fixture has no story/rest identity')
 used=[{i['definition']['id'] for i in x['instances']} for x in [a,b]];expected={c['id'] for c in manifest['components']};need(used[0]==used[1]==expected,'All twelve exact definitions genuinely reused in both contexts')
 selected=read(SRC/'selected-full-mesh-inputs.json')
 for key,origin in [('hardened-bag','bag.hardened.1'),('weighted-closed','bag.weighted.1')]:
  for phase,path in [('dense',VSRC/'components'/(key+'.source.json')),('production',VOUT/'components'/(key+'.production.json'))]:
   current=read(path)['meshes'][0]
   for field in ['vertices','normals','uv','triangles']:need(current[field]==selected[phase][origin][field],'Exact original native-size cloth stream '+key+'/'+phase+'/'+field)
 for m in decoded(VOUT/'components/connected-deposit-finish-0.gltf'):
  need(float(m['vertices'][:,2].min())==float(np.float32(-.002)),'Measured bank base is seated2mm, not a fake floor')
  need(not any(np.all(m['vertices'][f][:,2]==0) for f in m['triangles']),'No positive-area coplanar bank/floor triangles')
 for c in manifest['components']:
  d=read(ROOT/c['definition']['path']);need(d['source']['commit'] is None and len(d['parts'])<=128,'Raw source/null and unchanged public parts limit')
  need(not any(k in d for k in ['gltf','sourceContentId','restHp','loot','targetContentId']),'No story/visual fields invented in strict parts schema')
  need(sha(ROOT/c['definition']['path'])==c['definition']['sha256'] and sha(ROOT/c['visual']['path'])==c['visual']['sha256'],'Complete component identities')
 report=dict(result='pass',scope='Actual exported meshes and conservative native solids, exact finite support; no installed movement/presentation or player/source-entry authority',priorArtistAndCorrectedBayPathsPreserved=preserved,definitionCount=12,requiredFamilies=8,ordinaryBody=dict(radiusM=.25,heightM=1.75),fullLane=dict(widthM=1,heightM=2.4),arrangements=results,properRigidDefinitionReuse=True,sourceEffectsExecuted=False,exteriorsBound=False,nativeGameplayProved=False,noPerformanceInference=True)
 dump(OUT/'kit-v2.clearance.json',report)
 print(json.dumps(dict(result='pass',preservedPaths=preserved,arrangements=[dict(id=x['id'],meshes=x['meshCount'],paths=len(x['paths']),contacts=len(x['loadedContacts']),refusals=len(x['negativeCases'])) for x in results],directedTransformSweeps=sum(len(x['properTransforms'])*2 for x in results))))
if __name__=='__main__':main()
