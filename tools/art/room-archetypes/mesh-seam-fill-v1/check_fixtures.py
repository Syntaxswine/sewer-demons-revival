"""Independent fixture/selection inspection. No patch construction or repair."""
import copy,struct
from fractions import Fraction as F
from collections import defaultdict
import numpy as np
from common import *
def edge_map(m):
 e=defaultdict(list)
 for face,t in enumerate(m['triangles']):
  ids=[m['corners'][i]['position'] for i in t['corners']]
  for a,b in zip(ids,ids[1:]+ids[:1]):e[tuple(sorted((a,b)))].append((a,b,face))
 return e
def mesh_check(m):
 need(set(m)=={'schemaVersion','id','units','positions','normals','uvs','corners','triangles'},'Provisional relayed carrier fields')
 need(m['schemaVersion']==1 and m['units']=='m','Units/version')
 for channel,width in [('positions',3),('normals',3),('uvs',2)]:
  a=np.asarray(m[channel]);need(a.ndim==2 and a.shape[1]==width and np.isfinite(a).all(),'Finite full attributes')
 n=len(m['positions']);need(len(m['corners'])==n==len(m['normals'])==len(m['uvs']),'Original one-to-one pools')
 need(m['corners']==[dict(position=i,normal=i,uv=i) for i in range(n)],'Original render-corner identities')
 need(len(m['triangles'])<=100000 and all(len(t['corners'])==3 and all(type(i)==int and 0<=i<n for i in t['corners']) for t in m['triangles']),'Bounded valid triangles')
def squared(a,b):return sum((F(x)-F(y))**2 for x,y in zip(a,b))
def seam_check(m,s):
 e=edge_map(m);p=m['positions'];A=s['selected']['A'];B=s['selected']['B'];need(len(A)==len(B)>=3,'Equal explicit sampling')
 need(s['maxNudgeM']==0 and s['allOriginalPositionsLocked'] is True,'Zero-move fixture')
 dirs={}
 for tag,c in [('A',A),('B',B)]:
  ds=[]
  for a,b in zip(c,c[1:]):
   rows=e[tuple(sorted((a,b)))];need(len(rows)==1,'Selected edge has exactly one original incident face');ds.append(1 if rows[0][:2]==(a,b) else -1)
  need(len(set(ds))==1,'Consistent chain winding');dirs[tag]=ds[0]
 need(dirs['A']==-dirs['B'],'Opposite rim orientation')
 need(s['originalBoundaryDirections']==dirs and s['winding']==('a-forward' if dirs['A']==-1 else 'b-forward'),'Patch winding opposes source')
 for alias,j in zip(s['endpointAliases'],[0,len(A)-1]):
  need(p[A[j]]==p[B[j]],'Exact endpoint, no proximity test')
  group=[i for i,x in enumerate(p) if x==p[A[j]]]
  need(alias['positions']==group,'Complete exact incidence aliases including top/base copies')
 need(all(squared(p[a],p[b])<=F(s['maxBridgeSpanM'])**2 for a,b in zip(A,B)),'Actual span is within declared limit')
 need(len(s['newCornerAttributeScaffold'])==len(A),'Explicit new corner attributes')
 for row,a,b in zip(s['newCornerAttributeScaffold'],A,B):
  need(row['positionA']==a and row['positionB']==b and row['normalA']==m['normals'][a] and row['normalB']==m['normals'][b],'Exact original lip normals')
  need(np.isfinite(row['uvA']+row['uvB']).all(),'Finite proposed chart')
 return len(A)*2
def bag_check(m,s):
 mesh_check(m);need(s['lockedPositions']==list(range(len(m['positions']))),'Every original position locked')
 need(s['contactPositionIds']==[i for i,p in enumerate(m['positions']) if p[1]==0],'Exact local contact locks')
 need(s['first']==['C30'] and s['completeExplicitOrder']==['C30','C01','C12','C23'],'Explicit staged seam order')
 need({r['id'] for r in s['seams']}=={'C01','C12','C23','C30'},'Four selected accidental seams')
 for row in s['seams']:seam_check(m,row)
 need(not s['repairApplied'] and s['allOtherBoundariesProtected'],'No applied repair/unselected boundary fill')
 return True
def nudge_check(m,r):
 need(r['applied'] is False and r['actualToolResult'] is None,'Request only, no success claimed')
 need(squared(m['positions'][r['selectedPosition']],r['target'])<=F(r['maxNudgeM'])**2,'Requested point meets5mm bound')
 need(r['allOtherOriginalPositionsLocked'],'Other positions locked')
def main():
 manifest=read(OUT/'fixtures.manifest.json');need(manifest['reviewedToolCommit'] is None and manifest['candidateAsset'] is None,'Tool/candidate stage not adopted')
 rows=[];tests=0;inputs=[]
 for entry in manifest['bagVariants']:
  m=read(ROOT/entry['mesh']['path']);s=read(ROOT/entry['selection']['path']);bag_check(m,s);tests+=1
  need(sha(ROOT/entry['mesh']['path'])==entry['mesh']['sha256'] and sha(ROOT/entry['selection']['path'])==entry['selection']['sha256'],'Exact fixture refs')
  need(entry['mesh']['bytes']<8000000 and entry['selectedIncludingEndpointAliases']<=256,'Initial data/selection limits')
  rows.append(dict(id=entry['id'],inputBytes=entry['mesh']['bytes'],vertices=len(m['positions']),originalFaces=len(m['triangles']),selectedIncludingAliases=entry['selectedIncludingEndpointAliases'],winding=[x['winding'] for x in s['seams']],maximumGaps=[x['measuredMaximumGapM'] for x in s['seams']],naiveNewOriginalTestEstimate=sum(x['estimatedBaseAddedFaces'] for x in s['seams'])*len(m['triangles']),seamAabbFilteredNewOriginalUpperEstimate=sum(x['estimatedBaseAddedFaces']*x['originalTrianglesIntersectingSeamAabb'] for x in s['seams']),estimateNotRepairResult=True))
  inputs.append((m,s))
 # Decode accessors independently of the producer's accepted helper.
 raw=read(SRC/'originals/weighted-closed-finish-0.gltf.input.json');binary=(SRC/'originals/weighted-closed-finish-0.bin').read_bytes();primitive=raw['meshes'][0]['primitives'][0]
 def accessor(index):
  a=raw['accessors'][index];v=raw['bufferViews'][a['bufferView']];width={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];fmt='f' if a['componentType']==5126 else 'I';offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',4*width)
  values=[list(struct.unpack_from('<'+fmt*width,binary,offset+i*stride)) for i in range(a['count'])];return values if width>1 else [v[0] for v in values]
 actual=inputs[0][0]
 for field,attr in [('positions','POSITION'),('normals','NORMAL'),('uvs','TEXCOORD_0')]:need(actual[field]==accessor(primitive['attributes'][attr]),'Actual raw accessor identity '+field);tests+=1
 indices=accessor(primitive['indices']);need([t['corners'] for t in actual['triangles']]==[indices[i:i+3] for i in range(0,len(indices),3)],'Actual raw index order');tests+=1
 c30=next(x for x in inputs[0][1]['seams'] if x['id']=='C30')
 need(c30['endpointAliases'][0]['positions']==[425,1724,2125] and c30['endpointAliases'][1]['positions']==[0,825,2124],'Exact marked C30 aliases')
 negative=[]
 def refuse(name,fn):
  try:fn()
  except (ValueError,KeyError,IndexError):negative.append(dict(case=name,result='refused'))
  else:raise ValueError('Control admitted '+name)
 m,s=inputs[0]
 q=copy.deepcopy(s);q['seams'][0]['selected']['B'].reverse();refuse('reversed-correspondence',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['seams'][0]['selected']['A'][4]+=1;refuse('non-boundary-selection',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['seams'][0]['endpointAliases'][0]['positions'].pop();refuse('missing-existing-cap-alias',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['seams'][0]['winding']='b-forward';refuse('wrong-winding',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['seams'][0]['maxNudgeM']=.005;refuse('real-bag-nudge-not-authorized',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['lockedPositions'].pop();refuse('unlocked-original-position',lambda:bag_check(m,q))
 q=copy.deepcopy(s);q['seams'][0]['maxBridgeSpanM']=.04;refuse('span-below-measured-gap',lambda:bag_check(m,q))
 q=copy.deepcopy(m);q['normals'][449][0]+=.01;refuse('stale-lip-attribute-scaffold',lambda:bag_check(q,s))
 d=read(ROOT/manifest['nonBag']['mesh']['path']);ds=read(ROOT/manifest['nonBag']['selection']['path']);n=read(ROOT/manifest['nonBag']['nudgeRequest']['path']);mesh_check(d);seam_check(d,ds);nudge_check(d,n);tests+=3
 need(len(ds['selected']['A'])==11 and np.ptp(np.diff(ds['nonuniformLongitudinalSamples']))>0,'Independent nonuniform11-sample fixture')
 need(all(x['capRequested'] is False for x in ds['protectedOpenEnds']),'Duct ends protected')
 q=copy.deepcopy(ds);q['selected']['B'].pop();refuse('unequal-duct-count',lambda:seam_check(d,q))
 q=copy.deepcopy(n);q['maxNudgeM']=0;refuse('nudge-zero-budget',lambda:nudge_check(d,q))
 q=copy.deepcopy(n);q['target'][0]+=.006;refuse('nudge-over-budget',lambda:nudge_check(d,q))
 source=read(SRC/'sources.json')
 for r in source['originals']:
  need(sha(ROOT/r['copy']['path'])==r['sha256'],'Exact raw-source snapshot');tests+=1
 report=dict(result='fixture-checks-pass',scope='Selection/attribute/provenance/limit checks only; no repair kernel, intersection acceptance or applied nudge proved',checks=tests,negativeCases=negative,variants=rows,nonBag=dict(vertices=len(d['positions']),faces=len(d['triangles']),chainSamples=11,maximumGapM=ds['measuredMaximumGapM'],winding=ds['winding'],nudgeRequestedSquaredDistanceM2=n['requestedSquaredDistanceM2'],nudgeApplied=False),inputPreserved=True,repairApplied=False)
 dump(OUT/'fixture-checks.json',report);print(json.dumps(dict(result='fixture-checks-pass',checks=tests,refusals=len(negative),variants=rows,repairApplied=False)))
if __name__=='__main__':main()
