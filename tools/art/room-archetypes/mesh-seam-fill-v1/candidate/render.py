"""Finite exact-render workers; five minute enforced deadline for every frame."""
from candidate_lib import *
import argparse

def make_plan():
 source=read(S/'review-plan.json');original=read(OLD_SRC/'render-plan.json');views=[]
 before=(OLD/'lime-vault-v2.gltf').relative_to(ROOT).as_posix();after=(OUT/'room-after.gltf').relative_to(ROOT).as_posix()
 def pair(id,cam,modes,lights=None,env=None,scenes=None):
  for mode in modes:
   for state,scene in scenes or [('before',before),('after',after)]:
    views.append(dict(id=id+'-'+mode+'-'+state,pair=id+'-'+mode,state=state,scene=scene,mode=mode,position=cam['position'],target=cam['target'],fovDeg=cam['fovDeg'],resolution=[1200,900],lights=lights or source['entryLights'],environment=env or source['entryEnvironment']))
 pair('entry',source['entryCamera'],['textured'])
 for cam in source['proposedCloseups']:pair(cam['id'],cam,['textured','clay','wire'])
 ductcam=dict(position=[.73,-1.15,.88],target=[.01,.55,.35],fovDeg=48)
 dl=[dict(id='nonbag-key',position=[1,-1,1.8],target=[0,-.55,.35],energy=150,color=[1,.83,.65],size=1),dict(id='nonbag-fill',position=[-1,-.5,1],target=[0,-.55,.35],energy=60,color=[.65,.76,1],size=1)]
 pair('duct',ductcam,['textured','wire'],dl,dict(color=[.24,.27,.34],strength=.15),[('before',(OUT/'duct-before.gltf').relative_to(ROOT).as_posix()),('after',(OUT/'duct.gltf').relative_to(ROOT).as_posix())])
 pair('duct-nudge',ductcam,['wire'],dl,dict(color=[.24,.27,.34],strength=.15),[('before',(OUT/'duct.gltf').relative_to(ROOT).as_posix()),('after',(OUT/'duct-nudged.gltf').relative_to(ROOT).as_posix())])
 burst=next(v for v in original['views'] if v['id']=='kit-weighted-cloth');pair('intentional-mouth',burst,['textured'],original['lights'],original['environment'])
 dump(SRC/'render-plan.json',dict(renderer='Blender4.5.17LTS2f5ec98689b8/CyclesCPU',seed=871009,samples=32,threads=4,comparison='Same exact camera/light/material policy per pair. Only candidate patch geometry differs.',sourceReviewPlan=ref(S/'review-plan.json'),sourceOriginalPlan=ref(OLD_SRC/'render-plan.json'),views=views))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--blender',required=True);ap.add_argument('--view');ap.add_argument('--group');a=ap.parse_args();exe=Path(a.blender).resolve();need(sha(exe)=='069aa91b6ecd38a3ff3c817ffb342f75dace53c757634c659e05b0349469c2d1','Exact renderer executable');make_plan()
 for v in read(SRC/'render-plan.json')['views']:
  if a.view and v['id']!=a.view:continue
  if a.group and not v['id'].startswith(a.group):continue
  out=DOC/'view-records'/(v['id']+'.json')
  if out.exists():
   old=read(out)
   if all(old.get(k)==value for k,value in v.items()) and old['sceneIdentity']['sha256']==sha(ROOT/v['scene']) and old['rendererSource']['sha256']==sha(Path(__file__).with_name('render_scene.py')) and old['image']['sha256']==sha(ROOT/old['image']['path']):continue
  run([exe,'--background','--factory-startup','--threads','4','--python-exit-code','1','--python',Path(__file__).with_name('render_scene.py'),'--','--view',v['id']],'render-'+v['id'],300)
 print('Actual matched view workers completed')
if __name__=='__main__':main()
