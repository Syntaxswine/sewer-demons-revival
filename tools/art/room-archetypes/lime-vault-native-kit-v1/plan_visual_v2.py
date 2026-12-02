"""Declared comparison rig; no hidden exposure or geometry changes per shot."""
import copy
from common import *
from visual_v2 import VSRC

def main():
 old=read(SRC/'kit-v1.render-plan.json');views=copy.deepcopy(old['views'])
 for v in views:
  v['scene']=v['scene'].replace('-v1','-v2');v['rig']='preferred-v2'
  v['label']=v['label'].replace('New 4 x 12','Visual child / unchanged 4 x 12')
 control=copy.deepcopy(views[0]);control.update(id='kit-entry-old-rig',rig='original-v1',label='New geometry/finish/packing, exact original544 entry camera and lighting / controlled comparison');views.append(control)
 lights=[dict(id='warm-near-side',position=[5.35,4.9,2.9],target=[5.25,6.8,1.4],energy=310,color=[1,.80,.61],size=1.05),dict(id='near-bounce',position=[6.2,6.4,2.6],target=[4.7,7.5,1.3],energy=9,color=[1,.85,.69],size=1.8),dict(id='middle-legibility',position=[6,10.3,3.8],target=[6,10.4,.3],energy=18,color=[.60,.70,1],size=2),dict(id='far-legibility',position=[6,14.9,3.6],target=[6,14.6,1.2],energy=5,color=[.65,.72,.92],size=1.2)]
 neutral=[dict(id='neutral-warm-side',position=[5.35,4.9,2.9],target=[5.2,6,1.3],energy=210,color=[1,.8,.61],size=1.2),dict(id='neutral-fill',position=[6.6,6.5,3.6],target=[5.5,6,.5],energy=24,color=[.6,.7,1],size=1.8)]
 dump(VSRC/'render-plan.json',dict(views=views,lights=lights,neutralLights=neutral,originalLights=old['lights'],originalNeutralLights=old['neutralLights'],originalPlan=ref(SRC/'kit-v1.render-plan.json'),samples=32,resolution=[1536,1024],previewSamples=12,previewResolution=[960,640],seed=871009,threads=4,environment=dict(color=[.24,.27,.34],strength=.028),originalEnvironment=dict(color=[.24,.27,.34],strength=.07),scope='Offline actual exports. Same camera/pose/FOV for old and new entries; explicit geometry/finish/packing plus separate lighting control. No source lamp/effect or native presentation adoption.'))
if __name__=='__main__':main()
