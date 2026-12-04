from pathlib import Path
import json,hashlib,subprocess,os,sys,struct,copy
import numpy as np
ROOT=Path(__file__).resolve().parents[5]
NAME='mesh-seam-fill-v1'
JOINT='711a36a9c79fa6dd88e330c718fc8c488c6ec13c'
TOOL='31bdb9b2423d5118c8b02ca3c28e5babb2e8e98b'
S=ROOT/'art-source/room-archetypes'/NAME
A=ROOT/'assets/room-archetypes'/NAME
D=ROOT/'docs/art/room-archetypes'/NAME
SRC=S/'application-v1';OUT=A/'candidate-v1';DOC=D/'candidate-v1'
OLD=ROOT/'assets/room-archetypes/lime-vault-native-kit-v1/visual-v2'
OLD_SRC=ROOT/'art-source/room-archetypes/lime-vault-native-kit-v1/visual-v2'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def dump(p,v):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,allow_nan=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def ref(p):
 p=Path(p);return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p),bytes=p.stat().st_size)
def need(ok,message):
 if not ok:raise ValueError(message)
def rel(p,base):return os.path.relpath(p,base).replace('\\','/')
def raw_git(commit,path):return subprocess.check_output(['git','cat-file','blob',commit+':'+path],cwd=ROOT)
def source_snapshot():
 saved=read(SRC/'tool-selection.json') if (SRC/'tool-selection.json').exists() else None
 paths=[] if saved else subprocess.check_output(['git','ls-tree','-r','--name-only',TOOL,'packages/mesh-repair'],cwd=ROOT).decode().splitlines()
 if not saved:paths+=['tools/mesh-repair/cli.mjs','tools/mesh-repair/fixture-request.mjs','package.json']
 rows=[];target=ROOT/'tmp/mesh-seam-reviewed-tool'
 for path in paths if not saved else [x['path'] for x in saved['files']]:
  if (ROOT/'.git').exists():b=raw_git(TOOL,path)
  else:
   need(saved is not None,'Git-free reproduction requires fixed tool ledger');b=(ROOT/path).read_bytes()
  h=hashlib.sha256(b).hexdigest()
  if saved:need(next(x['sha256'] for x in saved['files'] if x['path']==path)==h,'Raw reviewed tool bytes '+path)
  p=target/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  rows.append(dict(path=path,sha256=h,bytes=len(b),gitBlobId=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()))
 ledger=dict(toolCommit=TOOL,jointCommit=JOINT,policy='Raw Git blob bytes; never re-sealed from checkout EOL',publicEntry='packages/mesh-repair/index.mjs',intentAdapter='tools/mesh-repair/fixture-request.mjs',files=rows)
 if saved:need(saved==ledger,'Fixed reviewed tool selection')
 else:dump(SRC/'tool-selection.json',ledger)
 return target

def gltf(path):
 path=Path(path);doc=read(path);buffers=[(path.parent/b['uri']).read_bytes() for b in doc['buffers']]
 def acc(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  need(not a.get('sparse') and not v.get('byteStride'),'Bounded contiguous accessor')
  return np.frombuffer(buffers[v['buffer']],dtype='<f4' if a['componentType']==5126 else '<u4',count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 return doc,acc

def closure(path):
 path=Path(path).resolve();doc=read(path);paths={path}
 for k in ['buffers','images']:
  for x in doc.get(k,[]):
   p=(path.parent/x['uri']).resolve();need(p.is_relative_to(ROOT) and p.is_file(),'Reachable visual resource '+x['uri']);paths.add(p)
 return sorted(paths)

def rebase(doc,origin,target):
 doc=copy.deepcopy(doc)
 for k in ['buffers','images']:
  for x in doc.get(k,[]):x['uri']=rel((origin.parent/x['uri']).resolve(),target.parent)
 return doc


def creation(pid):
 import ctypes
 from ctypes import wintypes as w
 api=ctypes.WinDLL('kernel32',use_last_error=True);api.OpenProcess.argtypes=[w.DWORD,w.BOOL,w.DWORD];api.OpenProcess.restype=w.HANDLE;api.GetProcessTimes.argtypes=[w.HANDLE]+[ctypes.POINTER(w.FILETIME)]*4;api.CloseHandle.argtypes=[w.HANDLE]
 h=api.OpenProcess(0x1000,False,pid)
 if not h:return None
 try:
  tt=[w.FILETIME() for _ in range(4)]
  if not api.GetProcessTimes(h,*[ctypes.byref(x) for x in tt]):return None
  return (tt[0].dwHighDateTime<<32)+tt[0].dwLowDateTime
 finally:api.CloseHandle(h)
def run(args,label,seconds=300,stdin=None):
 from datetime import datetime,timedelta,timezone
 import time
 now=datetime.now(timezone.utc);folder=ROOT/'tmp/candidate-lifetimes';folder.mkdir(parents=True,exist_ok=True);token=now.strftime('%Y%m%dT%H%M%S%f')+'-'+label;record=folder/(token+'.json');log=folder/(token+'.log')
 d=dict(owner='Artist mesh seam candidate',purpose=label,startUtc=now.isoformat(),intendedExpiryUtc=(now+timedelta(seconds=seconds)).isoformat(),executable=str(args[0]),cwd=str(ROOT),args=list(map(str,args)),ports=[],endCondition='Finite command exits; automatic timeout',stopMethod='Owned process handle after exact lifetime check',retained=False,restartSource=ref(Path(__file__)))
 with log.open('wb') as out:
  proc=subprocess.Popen(list(map(str,args)),cwd=ROOT,env=dict(os.environ,PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1'),stdin=subprocess.PIPE if stdin else subprocess.DEVNULL,stdout=out,stderr=subprocess.STDOUT,creationflags=0x08000000)
  d.update(pid=proc.pid,creationTimeFiletime=creation(proc.pid),status='running');dump(record,d)
  try:proc.communicate(input=stdin,timeout=seconds)
  except subprocess.TimeoutExpired:
   if proc.poll() is None and creation(proc.pid)==d['creationTimeFiletime']:proc.terminate()
   proc.wait(timeout=20);d.update(status='stopped-at-timeout',exitCode=proc.returncode);dump(record,d);raise
 d.update(status='exited',exitCode=proc.returncode,endUtc=datetime.now(timezone.utc).isoformat());dump(record,d)
 need(proc.returncode==0,label+' failed: '+log.read_text(encoding='utf-8',errors='replace')[-3000:]);print(label+': exit '+str(proc.returncode),flush=True)
 return log
