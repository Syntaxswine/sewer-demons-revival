"""Read-only selected-version/bounds/actual-vertex placement card controls."""
import copy
import numpy as np
from common import *
from visual import decoded
from visual_v2 import VDOC
from geom import bounds

def validate(card,manifest):
 need(len(card['components'])==12 and card['coreConsumesThisDocument'] is False,'External twelve-component card only');checks=0
 for row,c in zip(card['components'],manifest['components']):
  need(row['definitionId']==c['id'] and row['contentVersion']==c['contentVersion'] and row['visual']==c['visual'],'Selected version/entry reference on placement card')
  mm=decoded(ROOT/c['visual']['path']);by={m['id']:m for m in mm};actual=bounds(np.concatenate([m['vertices'] for m in mm]))
  need(row['actualBounds']==actual,'Placement card uses actual selected geometry bounds');checks+=2
  for guide in row['guides']:
   need(guide['standingPermission'] is False,'Guide never creates standing permission');checks+=1
   if 'lowestVertexCount' not in guide:continue
   m=by[guide['id'].removesuffix('-lowest')];low=m['vertices'][:,2].min();points=m['vertices'][m['vertices'][:,2]==low]
   need(any(np.array_equal(p,guide['nativePoint']) for p in points),'Recorded contact is an actual lowest vertex')
   need(guide['actualLowestH']==low and guide['lowestVertexCount']==len(points),'Actual lowest plane/count');checks+=2
 return checks

def main():
 manifest=read(OUT/'kit-v2.manifest.json');card=read(VDOC/'placement-card.json');checks=validate(card,manifest);negative=[]
 for label,value in [('stale-v1-card',read(DOC/'kit-v1.placement-guides.json')),('changed-bounds',copy.deepcopy(card))]:
  if label=='changed-bounds':value['components'][0]['actualBounds']['max']['x']+=.25
  try:validate(value,manifest)
  except ValueError:negative.append(dict(case=label,result='refused'))
  else:raise ValueError('Bad placement card admitted '+label)
 dump(OUT/'kit-v2.placement-audit.json',dict(result='pass',checks=checks,negativeCases=negative,coreSchemaExtended=False,standingOrTravelPermissionAdded=False))
 print(f'Selected placement card: {checks} checks and2 actual stale/bounds refusals')
if __name__=='__main__':main()
