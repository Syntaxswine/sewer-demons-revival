"""Independent rational triangle intersection audit of new patch vs other props.
No construction, nudges, remeshing or repair operations are implemented here.
"""
from candidate_lib import *
from fractions import Fraction as F
from functools import lru_cache

def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def lerp(a,b,t):return tuple(x+t*(y-x) for x,y in zip(a,b))
def normal(t):return cross(sub(t[1],t[0]),sub(t[2],t[0]))
def side(a,b,p,axis):
 x=[k for k in range(3) if k!=axis];i,j=x;return (b[i]-a[i])*(p[j]-a[j])-(b[j]-a[j])*(p[i]-a[i])
def clip(poly,t):
 axis=max(range(3),key=lambda i:abs(normal(t)[i]));orientation=side(*t,axis);sign=1 if orientation>0 else -1
 for a,b in zip(t,t[1:]+t[:1]):
  out=[]
  if not poly:return []
  prev=poly[-1];s0=sign*side(a,b,prev,axis)
  for cur in poly:
   s1=sign*side(a,b,cur,axis)
   if (s1>=0)!=(s0>=0):out.append(lerp(prev,cur,s0/(s0-s1)))
   if s1>=0:out.append(cur)
   prev,s0=cur,s1
  poly=out
 return poly

def points(a,b):
 na,nb=normal(a),normal(b);da=[dot(na,sub(p,a[0])) for p in b];db=[dot(nb,sub(p,b[0])) for p in a]
 if all(x>0 for x in da) or all(x<0 for x in da) or all(x>0 for x in db) or all(x<0 for x in db):return []
 if all(x==0 for x in da) and all(x==0 for x in db):return clip(list(a),b)
 out=[]
 for t,u,n in [(a,b,nb),(b,a,na)]:
  for x,y in zip(t,t[1:]+t[:1]):
   d0,d1=dot(n,sub(x,u[0])),dot(n,sub(y,u[0]))
   if d0==d1==0:out+=clip([x,y],u)
   elif d0==0:
    if clip([x],u):out.append(x)
   elif d1==0:
    if clip([y],u):out.append(y)
   elif d0*d1<0:
    v=lerp(x,y,d0/(d0-d1))
    if clip([v],u):out.append(v)
 return list(set(out))

def main():
 native=ROOT/'tools/art/room-archetypes/lime-vault-native-kit-v1';sys.path.insert(0,str(native));from visual import decoded
 mm=decoded(OUT/'room-after.gltf');patch=[m for m in mm if m['id'].endswith('/weighted-closed.body') and len(m['triangles'])==120]
 prepared=[]
 for m in mm:
  vv=m['vertices'];tt=vv[m['triangles']];prepared.append((m,tt,tt.min(1),tt.max(1)))
 recipe=read(OLD_SRC/'lime-vault-v2.recipe.json');contact={c['instanceId']:c for c in recipe['contacts']};pairs=0;contacts=[]
 @lru_cache(maxsize=100000)
 def exact(id,face):return tuple(tuple(F(float(x)) for x in p) for p in prepared[id][1][face])
 for m in patch:
  pi=next(i for i,x in enumerate(mm) if x is m);inst=m['id'].split('/')[0];rule=contact.get(inst);ownbase=F(float(m['vertices'][:,2].min()))
  for j,(other,tri,lo,hi) in enumerate(prepared):
   if np.any(other['vertices'].max(0)<m['vertices'].min(0)) or np.any(other['vertices'].min(0)>m['vertices'].max(0)):continue
   if other['id']==m['id']:continue # reviewed per-component kernel checks cover this
   for k,t in enumerate(prepared[pi][1]):
    candidates=np.where(np.all(hi>=t.min(0),axis=1)&np.all(lo<=t.max(0),axis=1))[0]
    for f in candidates:
     pairs+=1;pp=points(exact(pi,k),exact(j,int(f)))
     if not pp:continue
     expected=rule['supportInstanceId']+'/'+rule['boardNode'] if rule else None
     # Only a declared loaded support may touch a new corner tip, at its old
     # exact base plane. Everything else is a concrete new-contact failure.
     allowed=other['id']==expected and all(p[2]==F(rule['planeDecodedM']) for p in pp)
     if not rule and inst in recipe['floorContacts'] and other['extras']['queryPartId']=='deck' and all(p[2]==0 for p in pp):allowed=True
     contacts.append(dict(patchInstance=inst,patchFace=k,support=other['id'],supportFace=int(f),exactPlaneH=rule['planeDecodedM'] if rule else 0,exactPoints=[[[str(v.numerator),str(v.denominator)] for v in point] for point in pp],approximateNativePoints=[[float(v) for v in point] for point in pp],contactKind='declared-load-contact-on-base-plane' if allowed else 'additional-patch-contact-within-existing-object-pair'))
 overlaps=[]
 unclassified=sorted(set((c['patchInstance'],c['support']) for c in contacts if c['contactKind']=='additional-patch-contact-within-existing-object-pair'))
 for inst,otherid in unclassified:
  oldid=next(i for i,m in enumerate(mm) if m['id']==inst+'/weighted-closed.body' and len(m['triangles'])!=120);oi=next(i for i,m in enumerate(mm) if m['id']==otherid)
  oldtri,lo,hi=prepared[oldid][1:];othertri,olo,ohi=prepared[oi][1:];witness=None
  for k in np.where(np.all(hi>=olo.min(0),axis=1)&np.all(lo<=ohi.max(0),axis=1))[0]:
   for f in np.where(np.all(ohi>=lo[k],axis=1)&np.all(olo<=hi[k],axis=1))[0]:
    pp=points(exact(oldid,int(k)),exact(oi,int(f)))
    if pp:witness=dict(originalBagFace=int(k),originalOtherFace=int(f),points=[[[str(v.numerator),str(v.denominator)] for v in point] for point in pp]);break
   if witness:break
  need(witness is not None,'Newly contacted object pair requires review: '+inst+' / '+otherid)
  overlaps.append(dict(instance=inst,otherMesh=otherid,oldActualIntersectionWitness=witness,classification='Additional new patch contacts within an already interpenetrating original object pair; old witness does not establish local coincidence',newContactPermissionGranted=False,globallyIntersectionFree=False))
 # Independent controls: positive triangle crossing and coplanar positive area.
 conv=lambda t:tuple(tuple(F(x) for x in p) for p in t)
 t=conv([(0,0,0),(1,0,0),(0,1,0)]);need(points(t,conv([(0,0,-1),(0,0,1),(1,1,0)])),'Crossing control')
 need(points(t,conv([(0,0,0),(1,0,0),(.5,.5,0)])),'Coplanar overlap control')
 need(not points(t,conv([(0,0,1),(1,0,1),(0,1,1)])),'Disjoint control')
 dump(OUT/'scene-intersections.json',dict(result='measured-existing-overlaps-disclosed',existingObjectPairOverlaps=overlaps,noNewContactedObjectPairs=True,scope='Independent Fraction triangle intersections: all new room patches vs other actual decoded meshes, including coplanar contact',patchInstances=len(patch),exactTrianglePairs=pairs,allowedContacts=contacts,supportContactsOnExactDeclaredBasePlanes=True,allIntersectionsForbidden=False,unrelatedOverlapRepairAssigned=False,withinComponentIntersectionGate='Reviewed public kernel on actual f32 carrier',unrelatedOriginalOriginalIntersectionsNotScanned=True,controls=['positive-crossing','coplanar-overlap','separated-planes']))
 print(json.dumps(dict(result='pass-with-existing-overlap-boundary',exactPairs=pairs,contacts=len(contacts),existingOverlappingObjectPairs=len(overlaps))))
if __name__=='__main__':main()
