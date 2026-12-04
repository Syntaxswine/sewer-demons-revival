"""Independent exact checks, not a repair or triangulation implementation."""
from fractions import Fraction as F
from collections import defaultdict
import json,sys
v=json.load(sys.stdin);mesh=v['mesh'];result=v['result'];candidate=result['candidate'];plan=result['plan'];request=plan['request']
for name in ['normals','uvs','corners','triangles']:
 assert candidate[name][:len(mesh[name])]==mesh[name],name
assert len(candidate['positions'])==len(mesh['positions'])
changes={c['position']:c for c in plan['patch']['positionChanges']}
for i,(before,after) in enumerate(zip(mesh['positions'],candidate['positions'])):
 if i not in changes: assert before==after
 else:
  c=changes[i];assert c['before']==before and c['after']==after
  distance=sum((F(a)-F(b))**2 for a,b in zip(before,after))
  assert distance<=F(request['nudges']['maxDistanceM'])**2
  assert distance==F(int(c['squaredDistance']['numerator']),int(c['squaredDistance']['denominator']))
selection=request['selection'];selected=set(selection.get('a',[])+selection.get('b',[])+selection.get('loop',[]));aliases=list(range(len(mesh['positions'])))
for group in request['aliases']:
 rep=min(i for i in group if i in selected)
 for i in group: assert mesh['positions'][i]==mesh['positions'][rep];aliases[i]=rep
points=[[F(x) for x in p] for p in candidate['positions']]
def face(t):return [aliases[candidate['corners'][i]['position']] for i in t['corners']]
faces=[face(t) for t in candidate['triangles'][len(mesh['triangles']):]]
def edge_map(faces):
 edges=defaultdict(list)
 for t in faces:
  for a,b in zip(t,t[1:]+t[:1]):edges[tuple(sorted((a,b)))].append((a,b))
 return edges
edges=edge_map(faces)
for t in faces:
 a,b,c=(points[i] for i in t);u=[x-y for x,y in zip(b,a)];w=[x-y for x,y in zip(c,a)]
 assert any(x!=0 for x in [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]])
old=edge_map([[aliases[mesh['corners'][i]['position']] for i in t['corners']] for t in mesh['triangles']]);chosen=set()
chains=[selection['a'],selection['b']] if request['mode']=='stitch' else [selection['loop']+[selection['loop'][0]]]
for chain in chains:
 for a,b in zip(chain,chain[1:]):
  key=tuple(sorted((aliases[a],aliases[b])));assert len(old[key])==1 and len(edges[key])==1;assert old[key][0]==tuple(reversed(edges[key][0]));chosen.add(key)
for key,items in edges.items():
 if len(items)==2:assert items[0]==tuple(reversed(items[1]))
 else:assert len(items)==1
assert len(set(sum(faces,[])))-len(edges)+len(faces)==1
area=None
if request['mode']=='cap':
 plane=selection['plane']['points'];a,b,c=(points[i] for i in plane);u=[x-y for x,y in zip(b,a)];w=[x-y for x,y in zip(c,a)];n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];axis=max(range(3),key=lambda i:abs(n[i]));p=lambda i:[x for k,x in enumerate(points[i]) if k!=axis]
 def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 loop=[p(aliases[i]) for i in selection['loop']];area=sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(loop,loop[1:]+loop[:1]));triangle_area=sum(orient(*(p(i) for i in t)) for t in faces)
 if selection['winding']=='loop-reverse':area=-area
 assert triangle_area==area
 recorded=plan['validation']['coverage']['triangleDoubleArea'];assert area==F(int(recorded['numerator']),int(recorded['denominator']))
 area={'numerator':str(area.numerator),'denominator':str(area.denominator)}
print(json.dumps({'ok':True,'faces':len(faces),'selectedEdges':len(chosen),'euler':1,'exactProjectedDoubleArea':area}))
