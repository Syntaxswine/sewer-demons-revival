"""Actual decoded finite support + strict public AABB correspondence, no epsilon."""
import copy,json
from fractions import Fraction
import numpy as np
from common import *
from geom import bounds
from visual import decoded,quarter
from support_exact import full_support,uncovered_area,area_record,rational
def hit(a,b,lo,hi):
 low,high=Fraction(0),Fraction(1)
 for k in range(3):
  aa,bb,l,h=map(rational,[a[k],b[k],lo[k],hi[k]])
  delta=bb-aa
  if delta==0:
   if not l<aa<h:return False
  else:
   t0,t1=(l-aa)/delta,(h-aa)/delta
   if t0>t1:t0,t1=t1,t0
   low=max(low,t0);high=min(high,t1)
   if low>=high:return False
 return low<high
def clear(points,blockers,floors,radius,height):
 for a,b in zip(points,points[1:]):
  need(a[0]==b[0] or a[1]==b[1],'Axis-aligned measured path')
  rect=[min(a[0],b[0])-radius,min(a[1],b[1])-radius,max(a[0],b[0])+radius,max(a[1],b[1])+radius]
  if not full_support(rect,floors):return False
  for bb in blockers:
   lo=list(bb['min'].values());hi=list(bb['max'].values())
   if hit(a,b,[lo[0]-radius,lo[1]-radius,lo[2]-height],[hi[0]+radius,hi[1]+radius,hi[2]]):return False
 return True
def top_triangles(mesh,height):
 return [mesh['vertices'][f][:,:2] for f in mesh['triangles'] if np.all(mesh['vertices'][f][:,2]==height) and np.cross(mesh['vertices'][f][1]-mesh['vertices'][f][0],mesh['vertices'][f][2]-mesh['vertices'][f][0])[2]>0]
def main():
 manifest=read(OUT/'bay-v1.manifest.json');recipe=read(SRC/'bay-v1.recipe.json');compiled=read(OUT/'bay-v1.compiled.json');meshes=decoded(OUT/'bay-v1.gltf');by={m['id']:m for m in meshes}
 need(compiled['world']['floors']==[dict(elevationM=0,id='floor-0',index=0,label='1')],'One ground floor, no shelf/roof walking floor')
 bindings={(b['instanceId'],b['partId']):b for b in compiled['renderBindings']}
 floors=[];blocks=[];checks=0
 for m in meshes:
  instance_id=m['id'].split('/',1)[0];part=m['extras']['queryPartId'];binding=bindings[(instance_id,part)]
  bb=bounds(m['vertices']);query=binding['bounds']
  for axis in ['x','y','h']:
   need(query['min'][axis]<=bb['min'][axis] and query['max'][axis]>=bb['max'][axis],'Actual curved mesh escaped conservative native solid '+m['id']);checks+=2
  need(binding['material'].startswith('lime-kit:'),'Explicit material identity')
  if part=='deck':floors+=top_triangles(m,0)
  else:blocks.append(bb)
 need(len(floors)==8,'Four real finite tile tops, no support from boards or cloth')
 paths=[]
 for label,r,h in [('ordinary-body',.25,1.75),('full-lane',.5,2.4)]:
  route=recipe['ordinaryAndLaneRoute']
  for direction,points in [('forward',route),('reverse',route[::-1])]:
   need(clear(points,blocks,floors,r,h),'Actual populated bay route '+label)
   paths.append(dict(envelope=label,radiusM=r,heightM=h,direction=direction,points=points,result='clear'))
 contacts=[]
 board=by['shelf/shelf.board.1'];plane=float(board['vertices'][:,2].max());support=top_triangles(board,plane)
 for m in meshes:
  if not m['id'].startswith('sack/'):continue
  minh=float(m['vertices'][:,2].min());base=m['vertices'][m['vertices'][:,2]==minh]
  rect=[*base[:,:2].min(0).tolist(),*base[:,:2].max(0).tolist()]
  need(minh==plane,'No positive bag/board gap or unexplained penetration')
  need(full_support(rect,support),'Actual loaded base footprint backed by the board')
  contacts.append(dict(mesh=m['id'],decodedBaseH=minh,decodedBoardH=plane,baseRectangle=rect,fullBaseSupported=True))
 transforms=[]
 for q in range(4):
  r=quarter(q);t=np.array([11,-7,3.]);tf=[(np.column_stack([f,np.zeros(3)])@r.T+t)[:,:2] for f in floors];tb=[]
  for bb in blocks:
   lo=list(bb['min'].values());hi=list(bb['max'].values());corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]]);tb.append(bounds(corners@r.T+t))
  points=(np.asarray(recipe['ordinaryAndLaneRoute'])@r.T+t).tolist()
  for radius,height in [(.25,1.75),(.5,2.4)]:
   need(clear(points,tb,tf,radius,height) and clear(points[::-1],tb,tf,radius,height),'Proper turn and positive-height fixture')
   transforms.append(dict(quarterTurns=q,translation=t.tolist(),radiusM=radius,heightM=height,directions=2))
 negatives=[]
 def refuse(name,condition):need(not condition,'Negative accepted '+name);negatives.append(dict(case=name,result='refused'))
 refuse('finite-floor-outside',clear([[1.8,3.5,0],[2.3,3.5,0]],blocks,floors,.5,2.4))
 refuse('shelf-in-lane',clear([[2.5,2.5,0],[3.5,2.5,0]],blocks,floors,.5,2.4))
 thin=dict(min=dict(x=2,y=3.49999,h=0),max=dict(x=4,y=3.50001,h=2.5))
 refuse('thin-blocker-between-poses',clear(recipe['ordinaryAndLaneRoute'],blocks+[thin],floors,.25,1.75))
 roof=dict(min=dict(x=2,y=3,h=2),max=dict(x=4,y=4,h=2.1))
 need(clear(recipe['ordinaryAndLaneRoute'],blocks+[roof],floors,.25,1.75),'Ordinary body under 2 m control')
 refuse('body-clear-full-lane-too-low',clear(recipe['ordinaryAndLaneRoute'],blocks+[roof],floors,.5,2.4))
 shifted=[]
 for f in floors:shifted.append(f+np.array([2**-40,0]) if f[:,0].min()>=3 else f)
 missing=uncovered_area([2,3,4,4],shifted)
 need(missing>0,'Actual binary positive shifted-tile stripe')
 refuse('positive-tile-seam-gap',full_support([2,3,4,4],shifted))
 refuse('board-is-not-an-extra-standing-floor',any(s['supports'] and s['bounds']['max']['h']>0 for s in compiled['world']['surfaces']))
 report=dict(result='pass',scope='Actual exported bay and separate conservative public parts solids; headless only',meshCount=len(meshes),nativeAabbContainmentComparisons=checks,floorTopTriangles=len(floors),paths=paths,loadContacts=contacts,properTransformChecks=transforms,negativeCases=negatives,positiveGapArea=area_record(missing),ordinaryBody=dict(radiusM=.25,heightM=1.75),fullLane=dict(widthM=1,heightM=2.4),standingFloors=['floor-0'],shelfFloorsInvented=False,externalSupport=None,sourceEffectsExecuted=False,nativeGameplayProved=False)
 dump(OUT/'bay-v1.clearance.json',report);print(json.dumps(dict(result='pass',meshes=len(meshes),paths=len(paths),loadContacts=len(contacts),transformedDirectedSweeps=len(transforms)*2,refusals=len(negatives))))
if __name__=='__main__':main()
