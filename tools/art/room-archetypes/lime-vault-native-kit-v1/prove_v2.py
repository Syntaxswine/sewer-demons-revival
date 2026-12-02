"""One finite installed public-parts proof; isolated from every source ancestor."""
from pathlib import Path
from datetime import datetime,timezone
import argparse,ctypes,hashlib,json,os,shutil,subprocess,sys,tarfile,tempfile
from ctypes import wintypes
from common import *
def creation(pid):
 api=ctypes.WinDLL('kernel32',use_last_error=True);api.OpenProcess.argtypes=[wintypes.DWORD,wintypes.BOOL,wintypes.DWORD];api.OpenProcess.restype=wintypes.HANDLE;api.GetProcessTimes.argtypes=[wintypes.HANDLE]+[ctypes.POINTER(wintypes.FILETIME)]*4;api.CloseHandle.argtypes=[wintypes.HANDLE]
 handle=api.OpenProcess(0x1000,False,pid)
 if not handle:return None
 try:
  times=[wintypes.FILETIME() for _ in range(4)]
  if not api.GetProcessTimes(handle,*[ctypes.byref(t) for t in times]):return None
  return (times[0].dwHighDateTime<<32)+times[0].dwLowDateTime
 finally:api.CloseHandle(handle)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--core-archive',required=True);ap.add_argument('--phase',default='kit-v2');a=ap.parse_args()
 archive=Path(a.core_archive).resolve();need(sha(archive)==CORE_SHA,'Exact accepted core archive')
 phase=a.phase;need(phase in ['kit-v2'],'Declared bounded phase')
 consumer=Path(tempfile.mkdtemp(prefix='lnk-')).resolve()
 need(ROOT not in consumer.parents and consumer not in ROOT.parents,'Consumer outside source ancestry')
 local=ROOT/'tmp/native-kit-proofs'/consumer.name;local.mkdir(parents=True)
 record=dict(owner='Artist native kit',purpose='One offline public definition/document/reuse proof',phase=phase,consumer=str(consumer),startUtc=datetime.now(timezone.utc).isoformat(),processes=[],ports=[],restart=dict(source=ref(Path(__file__)),consumer=ref(Path(__file__).with_name('consume_v2.mjs')),coreArchive=str(archive),coreSha256=CORE_SHA),endCondition='All foreground commands finish; no service')
 def checkpoint():dump(local/'lifecycle.json',record)
 checkpoint()
 env=dict(os.environ);env.update(npm_config_offline='true',npm_config_cache=str(consumer/'npm-cache'),npm_config_audit='false',npm_config_fund='false')
 def run(args,name):
  with (local/(name+'.log')).open('wb') as log:
   p=subprocess.Popen(args,cwd=consumer,env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=0x08000000)
   row=dict(pid=p.pid,creationTimeFiletime=creation(p.pid),purpose=name,ports=[],startUtc=datetime.now(timezone.utc).isoformat());record['processes'].append(row);checkpoint()
   try:result=p.wait(timeout=180)
   except subprocess.TimeoutExpired:
    row['timeout']=True;checkpoint()
    if p.poll() is None and creation(p.pid)==row['creationTimeFiletime']:p.terminate()
    p.wait(timeout=20);row.update(status='exited',exitCode=p.returncode);checkpoint();raise
   row.update(status='exited',exitCode=result,endUtc=datetime.now(timezone.utc).isoformat());checkpoint()
  if result:print((local/(name+'.log')).read_text(encoding='utf-8',errors='replace').encode('ascii','backslashreplace').decode());raise SystemExit(result)
 kit=consumer/'kit';kit.mkdir()
 for prefix in ['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']:
  target=kit/prefix/NAME;target.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(ROOT/prefix/NAME,target)
 dump(consumer/'package.json',dict(name='lime-native-isolated-consumer',private=True,type='module'))
 for script in ['consume_v2.mjs','visual-closure.mjs','closure-controls-v2.mjs']:shutil.copyfile(Path(__file__).with_name(script),consumer/script)
 run([shutil.which('npm.cmd'),'install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund',str(archive)],'install')
 installed=consumer/'node_modules/@nautilus-engine/core';checked=[]
 with tarfile.open(archive) as tar:
  for item in tar.getmembers():
   if not item.isfile():continue
   need(item.name.startswith('package/') and '..' not in Path(item.name).parts,'Safe installed archive member')
   relative=Path(item.name).relative_to('package');expected=tar.extractfile(item).read();actual=(installed/relative).read_bytes()
   need(actual==expected,'Installed archive bytes differ '+str(relative));checked.append(dict(path=relative.as_posix(),bytes=len(actual),sha256=hashlib.sha256(actual).hexdigest()))
 provenance=read(installed/'package-provenance.json')
 need(provenance['source']['commit']==CORE_COMMIT and provenance['source']['dirty'] is False,'Exact public provenance')
 need(provenance['source']['payloadSHA256']=='16f0c5688a86ac6a84a65db192b0b2b14067df533c54863f18e2589785e77210','Accepted payload')
 run(['node','consume_v2.mjs','kit',f'assets/room-archetypes/{NAME}/{phase}.manifest.json','result'],'consumer-full')
 run(['node','consume_v2.mjs','kit',f'assets/room-archetypes/{NAME}/{phase}.manifest.json','neutral-result','neutral-storage-v2'],'independent-neutral-load')
 run(['node','closure-controls-v2.mjs','kit',f'assets/room-archetypes/{NAME}/{phase}.manifest.json','closure-results'],'closure-controls-full')
 # A second copy contains only declared data dependencies, with no editable
 # mesh model, original game/source image, generator or full repository.
 manifest_path=OUT/(phase+'.manifest.json');manifest=read(manifest_path)
 closure_path=OUT/(phase+'.visual-closure.json');declared=read(closure_path)['resources']
 required={ROOT/r['path'] for r in declared}|{manifest_path,closure_path,ROOT/manifest['sourceData']['path']}
 required|={ROOT/c['definition']['path'] for c in manifest['components']}|{ROOT/a['recipe']['path'] for a in manifest['arrangements']}|{ROOT/r['copy']['path'] for r in manifest['materialOrigins']}
 minimal=consumer/'minimal-kit'
 for path in sorted(required):
  target=minimal/path.relative_to(ROOT);target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(path,target)
 run(['node','consume_v2.mjs','minimal-kit',f'assets/room-archetypes/{NAME}/{phase}.manifest.json','minimal-result','neutral-storage-v2'],'minimal-neutral-data-only')
 minimal_report=read(consumer/'minimal-result/report.json');full_report=read(consumer/'neutral-result/report.json')
 need(minimal_report==full_report,'Data-only consumer reproduces the independent neutral proof exactly')
 dump(OUT/(phase+'.minimum-consumer.json'),dict(result='pass',files=[ref(p) for p in sorted(required)],bytes=sum(p.stat().st_size for p in required),editableMeshModelsIncluded=False,originalGameFilesIncluded=False,rendererOrGeneratorRequired=False,consumerCode=[ref(Path(__file__).with_name(n)) for n in ['consume_v2.mjs','visual-closure.mjs']],fullAndStrippedNeutralReportByteIdentical=True,installedCoreVerificationReused=True,installedCoreFiles=len(checked),externalCoreArchiveSha256=CORE_SHA,visualClosure=full_report['visualClosure'],installedMovementOrPresentationProved=False))
 shutil.copyfile(consumer/'closure-results/closure-controls.json',OUT/(phase+'.visual-closure-controls.json'))
 shutil.copyfile(consumer/'result/report.json',OUT/(phase+'.public-proof.json'))
 shutil.copyfile(consumer/'neutral-result/report.json',OUT/(phase+'.independent-neutral-proof.json'))
 for path in (consumer/'result').glob('*.json'):
  if path.name!='report.json':shutil.copyfile(path,OUT/path.name)
 dump(OUT/(phase+'.installed-core.json'),dict(result='pass',coreCommit=CORE_COMMIT,archiveSha256=CORE_SHA,installedFiles=checked,publicImports=['@nautilus-engine/core/parts','@nautilus-engine/core/world'],outsideSourceAncestry=True,offlineInstall=True,ignoreInstallScripts=True,workerRuntimeImported=False))
 record.update(status='completed',retainedHelpers=[],endUtc=datetime.now(timezone.utc).isoformat());checkpoint()
 print(json.dumps(dict(result='pass',phase=phase,installedFiles=len(checked),publicReport=ref(OUT/(phase+'.public-proof.json')),helpersRetained=[])))
if __name__=='__main__':main()
