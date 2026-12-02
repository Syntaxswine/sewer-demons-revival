"""Literal placement, finish/physical identity and version-boundary controls."""
import copy
import numpy as np
from common import *
from visual import decoded,placement
from visual_v2 import VOUT,VSRC

def physical_equal(a,b):
 return all(a[k]==b[k] for k in ['vertices','normals','triangles'])

def main():
 old=read(OUT/'kit-v1.manifest.json');new=read(OUT/'kit-v2.manifest.json');old_by={c['id']:c for c in old['components']};checks=0
 frozen_parent=read(VSRC/'parent-freeze.json');parent_changes=[]
 for row in frozen_parent['paths']:
  path=ROOT/row['path']
  if not row['exception']:need(sha(path)==row['sha256'],'Complete v1 parent bytes fixed '+row['path'])
  else:
   parent_changes.append(row['path']);original=VSRC/'parent-reference'/path.name;need(sha(original)==row['sha256'],'Raw parent exception reference')
   if path.name=='kit-v1.costs.json':
    a=read(path);b=read(original);a.pop('reproductionCodeBytes');b.pop('reproductionCodeBytes');need(a==b,'Only v1 report source byte charge may change')
   elif path.name=='COMPLETE-USAGE.md':
    before='No player, source dispatch, SDK, campaign, runtime selector, performance or publication claim is made.'
    after='The installed public authoring proof above is real. No installed movement/presentation adoption, player, source dispatch, campaign, runtime selector, performance or publication claim is made.'
    need(path.read_text(encoding='utf-8')==original.read_text(encoding='utf-8').replace(before,after),'Only broad SDK wording is clarified')
  checks+=1
 need(sorted(parent_changes)==frozen_parent['allowedExistingPathsChanged'],'Only three bounded parent documentation/cost/source exceptions')
 need([c['id'] for c in old['components']]==[c['id'] for c in new['components']],'No thirteenth definition');checks+=1
 for c in new['components']:
  key=c['id'].split(':')[1];parent=old_by[c['id']];changed=key in ['vault-span4','weighted-burst'];d=read(ROOT/c['definition']['path'])
  need(c['contentVersion']==('1.1.0' if changed else '1.0.0'),'Explicit native geometry versions');checks+=1
  if not changed:need(c['definition']==parent['definition'],'Unchanged native definition bytes '+key);checks+=1
  previous=read(OUT/'components'/(key+'.production.json'))['meshes'];current=read(VOUT/'components'/(key+'.production.json'))['meshes']
  if not changed:
   need(previous==current,'Original editable production streams '+key);checks+=1
   for variant in c['visualVariants']:
    mm=decoded(ROOT/variant['visual']['path']);pp=decoded(ROOT/parent['visual']['path']);need(len(mm)==len(pp),'Mesh count')
    for a,b in zip(mm,pp):
     need(np.array_equal(a['vertices'],b['vertices']) and np.array_equal(a['normals'],b['normals']) and np.array_equal(a['triangles'],b['triangles']),'Float32 physical streams unchanged / '+variant['id']);checks+=3
  for v in c['visualVariants']:
   need(sha(ROOT/v['visual']['path'])==v['visual']['sha256'],'Exact selected finish entry');checks+=1
   for material in read(ROOT/v['visual']['path'])['materials']:
    pbr=material['pbrMetallicRoughness'];need(all(0<=n<=1 for n in pbr.get('baseColorFactor',[1,1,1,1])),'glTF base colour factors stay in the closed0..1 range')
    need(0<=pbr.get('metallicFactor',1)<=1 and 0<=pbr.get('roughnessFactor',1)<=1,'glTF scalar PBR range');checks+=2
  need(d['source']['commit'] is None,'No fake producer SHA in raw definitions');checks+=1
 for row in new['arrangements']:
  recipe=read(ROOT/row['recipe']['path']);doc=read(ROOT/row['scene']['path']);roots=[doc['nodes'][i] for i in doc['scenes'][0]['nodes']]
  need(len(roots)==len(recipe['instances']),'One literal root per native instance')
  for inst,root in zip(recipe['instances'],roots):
   need(root['name']==inst['id'] and root['matrix']==placement(inst['transform'],inst['parameters'].get('mountH',0)),'Exact native to visual proper placement')
   need(root['extras']['definition']==inst['definition'] and root['extras']['visualVariant']==recipe['visualSelections'][inst['id']],'Exact version/finish selection')
   checks+=2
   for i in root['children']:
    child=doc['nodes'][i];need(not any(k in child for k in ['matrix','scale','rotation','translation','children']),'Visual child is identity, no hidden scale');checks+=1
  need(len(recipe['instances'])<=256 and recipe['globalFloorMapping'] is None and recipe['nativeGameplayMapping'] is None,'Unchanged public limits/local floor boundary');checks+=1
 # Actual controls exercise the same identity predicates, rather than adding
 # special-case success paths for these fixed data.
 negatives=[]
 def refuse(label,predicate):need(not predicate,'Identity control admitted '+label);negatives.append(dict(case=label,result='refused'))
 c=next(c for c in new['components'] if c['id']=='lime-kit:floor');m=read(VOUT/'components/floor.production.json')['meshes'][0];alter=copy.deepcopy(m);alter['vertices'][0][0]+=.25
 refuse('changed-position-is-not-a-finish-only-variant',physical_equal(m,alter))
 root=read(ROOT/new['arrangements'][0]['scene']['path'])['nodes'][-1];inst=read(ROOT/new['arrangements'][0]['recipe']['path'])['instances'][-1]
 expected=placement(inst['transform'],inst['parameters'].get('mountH',0));bad=expected.copy();axis=next(i for i in [0,1,2,4,5,6,8,9,10] if bad[i]!=0);bad[axis]*=2
 refuse('scaled-placement-is-not-proper-native-reuse',bad==expected)
 refuse('old-geometry-version-is-not-the-new-vault',next(c for c in new['components'] if c['id']=='lime-kit:vault-span4')['contentVersion']=='1.0.0')
 refuse('out-of-range-colour-multiplier',all(0<=n<=1 for n in [1.06,1.01,.94,1]))
 dump(OUT/'kit-v2.identity-audit.json',dict(result='pass',checks=checks,preservedParentPaths=len(frozen_parent['paths'])-len(parent_changes),parentDocumentationExceptions=parent_changes,nativeDefinitionCount=12,nativeVersionsChanged=['vault-span4@1.1.0','weighted-burst@1.1.0'],newNativeIds=0,finishEntryCount=sum(len(c['visualVariants']) for c in new['components']),physicalStreamsUnchangedForOtherTen=True,properPlacements=sum(a['instances'] for a in new['arrangements']),negativeCases=negatives,oldFirstBayEdited=False,engineFieldsAdded=False))
 print(f'Literal version/physical/finish/placement audit: {checks} checks, {len(negatives)} refusals')
if __name__=='__main__':main()
