"""Finite hidden Blender foreground worker with exact tool/process/restart records."""
from pathlib import Path
import subprocess,sys,json,hashlib,datetime,ctypes,os,time
from ctypes import wintypes
from common import ROOT,SRC,OUT,DOC,sha,dump
def creation(pid):
 api=ctypes.WinDLL('kernel32',use_last_error=True);api.OpenProcess.argtypes=[wintypes.DWORD,wintypes.BOOL,wintypes.DWORD];api.OpenProcess.restype=wintypes.HANDLE;api.GetProcessTimes.argtypes=[wintypes.HANDLE]+[ctypes.POINTER(wintypes.FILETIME)]*4;api.CloseHandle.argtypes=[wintypes.HANDLE]
 h=api.OpenProcess(0x1000,False,pid)
 if not h:return None
 try:
  t=[wintypes.FILETIME() for _ in range(4)]
  if not api.GetProcessTimes(h,*[ctypes.byref(x) for x in t]):return None
  return (t[0].dwHighDateTime<<32)+t[0].dwLowDateTime
 finally:api.CloseHandle(h)
def main():
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--blender');ap.add_argument('--early',action='store_true');ap.add_argument('--only');ap.add_argument('--comparisons',action='store_true');a=ap.parse_args()
 exe=Path(a.blender or os.environ.get('SEWER_ART_BLENDER',''))
 if not exe.is_file():
  local=ROOT/'tmp/blender-tool.json'
  if local.is_file():exe=Path(json.loads(local.read_text())['executable'])
 if not exe.is_file():raise ValueError('Supply exact pinned Blender with --blender or SEWER_ART_BLENDER')
 expected='069aa91b6ecd38a3ff3c817ffb342f75dace53c757634c659e05b0349469c2d1'
 if sha(exe)!=expected:raise ValueError('Pinned Blender executable identity differs')
 args=[str(exe),'--background','--factory-startup','--threads','4','--python-exit-code','1','--python',str(Path(__file__).with_name('render_scene.py')),'--']
 if a.early:args.append('--early')
 if a.only:args+=['--only',a.only]
 if a.comparisons:args.append('--comparisons')
 r=ROOT/'tmp/render-lifetimes';r.mkdir(parents=True,exist_ok=True);token=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%f');log=r/(token+'.log');record=r/(token+'.json')
 start=datetime.datetime.now(datetime.timezone.utc);expiry=start+datetime.timedelta(minutes=45)
 data=dict(owner='Artist LimeVault v2',purpose='Finite offline actual-export render',executable=str(exe),executableSha256=expected,taskProject='Sewer Demons Revival / LimeVault visual v2',cwd=str(ROOT),args=args,ports=[],startUtc=start.isoformat(),intendedExpiryUtc=expiry.isoformat(),endCondition='Render batch returns; actual2700s timeout',stopMethod='Owning exact process handle; checkpoint/source/PNG outputs preserved',retained=False,restartInputs=['assets/room-archetypes/lime-vault-visual-v2/room.gltf','tools/art/room-archetypes/lime_visual_v2/render_scene.py'])
 with log.open('wb') as f:
  p=subprocess.Popen(args,cwd=ROOT,env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1'),stdout=f,stderr=subprocess.STDOUT,creationflags=0x08000000);data.update(pid=p.pid,creationTimeFiletime=creation(p.pid),status='running');dump(record,data)
  try:code=p.wait(timeout=2700)
  except subprocess.TimeoutExpired:
   if p.poll() is None and creation(p.pid)==data['creationTimeFiletime']:p.terminate();p.wait(timeout=20)
   data.update(status='stopped-at-timeout',exitCode=p.returncode);dump(record,data);raise
 data.update(status='exited',exitCode=code,endUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),logSha256=sha(log));dump(record,data)
 if code:print(log.read_text(encoding='utf-8',errors='replace')[-7000:]);raise SystemExit(code)
 print(json.dumps(dict(result='pass',pid=p.pid,exitCode=code,record=str(record.relative_to(ROOT)),log=str(log.relative_to(ROOT)),retainedHelpers=[])),flush=True)
if __name__=='__main__':main()
