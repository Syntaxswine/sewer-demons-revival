"""Finite per-view actual-export workers; each owns a five-minute deadline."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import argparse,json,os,subprocess,sys
from common import *
from visual_v2 import VOUT,VSRC,VDOC
from prove_parts import creation

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--blender',required=True);ap.add_argument('--view');ap.add_argument('--preview',action='store_true');a=ap.parse_args()
 exe=Path(a.blender).resolve();need(sha(exe)=='069aa91b6ecd38a3ff3c817ffb342f75dace53c757634c659e05b0349469c2d1','Exact pinned Blender executable')
 plan=read(VSRC/'render-plan.json');views=[v for v in plan['views'] if not a.view or v['id']==a.view];need(views,'Declared view')
 parent=ROOT/'tmp/render-v2-lifetimes';parent.mkdir(parents=True,exist_ok=True)
 for v in views:
  start=datetime.now(timezone.utc);token=start.strftime('%Y%m%dT%H%M%S%f')+'-'+v['id'];target=parent/(token+'.json');log=parent/(token+'.log')
  args=[str(exe),'--background','--factory-startup','--threads','4','--python-exit-code','1','--python',str(Path(__file__).with_name('render_v2_scene.py')),'--','--view',v['id']]
  if a.preview:args.append('--preview')
  d=dict(owner='Artist complete native kit',purpose='One actual-export '+v['id'],executable=str(exe),executableSha256=sha(exe),cwd=str(ROOT),args=args,ports=[],startUtc=start.isoformat(),intendedExpiryUtc=(start+timedelta(minutes=5)).isoformat(),endCondition='One frame returns; actual300s timeout',stopMethod='Revalidated owned process handle after preserving source/outputs',retained=False,restartInputs=[ref(VSRC/'render-plan.json'),ref(VOUT/(v['scene']+'.gltf')),ref(Path(__file__).with_name('render_v2_scene.py'))])
  with log.open('wb') as f:
   p=subprocess.Popen(args,cwd=ROOT,env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1'),stdout=f,stderr=subprocess.STDOUT,creationflags=0x08000000);d.update(pid=p.pid,creationTimeFiletime=creation(p.pid),status='running');dump(target,d)
   try:code=p.wait(timeout=300)
   except subprocess.TimeoutExpired:
    if p.poll() is None and creation(p.pid)==d['creationTimeFiletime']:p.terminate();p.wait(timeout=20)
    d.update(status='stopped-at-timeout',exitCode=p.returncode);dump(target,d);raise
  d.update(status='exited',exitCode=code,endUtc=datetime.now(timezone.utc).isoformat(),logSha256=sha(log));dump(target,d)
  if code:print(log.read_text(encoding='utf-8',errors='replace')[-5000:]);raise SystemExit(code)
  print(json.dumps(dict(view=v['id'],result='pass',retainedHelpers=[])),flush=True)
 if a.preview:return
 rows=[]
 for v in plan['views']:
  path=VDOC/'view-records'/(v['id']+'.json')
  if not path.exists():
   if a.view:return
   raise ValueError('Missing view '+v['id'])
  row=read(path)
  if row['sourceScene']['sha256']!=sha(VOUT/(v['scene']+'.gltf')):
   if a.view:return
   raise ValueError('Stale actual view '+v['id'])
  need(sha(ROOT/row['path'])==row['sha256'],'Actual PNG identity');rows.append(row)
 dump(VDOC/'view-provenance.json',dict(renderer='Pinned Blender4.5.17 LTS / Cycles CPU',views=rows,lights=plan['lights'],neutralLights=plan['neutralLights'],seed=871009,samples=32,threads=4,geometryModifiers=False,groundReceiverAdded=False,bodyClearanceIsSeparate=True,environment=plan['environment'],originalEnvironment=plan['originalEnvironment'],originalLights=plan['originalLights'],renderPlan=ref(VSRC/'render-plan.json'),rendererSource=ref(Path(__file__).with_name('render_v2_scene.py')),coordinateConversion='native(x,y,h) -> glTF(x,h,y) -> Blender(x,-y,h)',limits=['Offline actual export views; not an engine presenter/workshop/native-play proof.','Only neutral-storage-cutaway hides its explicitly listed imported mesh objects.','Review lighting is not a source lamp or effect; no exterior support is built.']))
 print(json.dumps(dict(result='pass',actualViews=len(rows),retainedHelpers=[])),flush=True)
if __name__=='__main__':main()
