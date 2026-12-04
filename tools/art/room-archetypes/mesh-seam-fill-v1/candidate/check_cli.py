"""Actual reviewed stdin/stdout CLI replay and refusal, with immutable inputs."""
from candidate_lib import *
def main():
 tool=source_snapshot();entry=tool/'tools/mesh-repair/cli.mjs';result=read(OUT/'results/bag-decoded-C30.json');mesh=read(A/'fixtures/bag-production-decoded.preview-mesh.json');reports=[]
 for operation,message,want in [('plan',dict(mesh=mesh,request=result['plan']['request']),result['plan']),('apply',dict(mesh=mesh,plan=result['plan']),result),('restore',dict(result=result,expectedInputId=result['inputId']),mesh)]:
  log=run(['node',entry],'cli-'+operation,120,json.dumps(dict(operation=operation,**message)).encode());actual=read(log);need(actual==dict(ok=True,value=want),'CLI/public API exact equality '+operation);reports.append(dict(operation=operation,exactApiEquality=True))
 bad=copy.deepcopy(mesh);bad['positions'][0][0]+=.001
 args=['node',str(entry)];req=dict(operation='apply',mesh=bad,plan=result['plan'])
 # A refusal is success of this control, not a success response from the CLI.
 proc=subprocess.run(args,cwd=ROOT,input=json.dumps(req).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120,creationflags=0x08000000)
 actual=json.loads(proc.stdout);need(proc.returncode==1 and actual.get('ok') is False and actual['error']['code']=='STALE_INPUT' and set(actual)=={'ok','error'},'Changed-input CLI refusal has no candidate or success')
 dump(OUT/'cli-checks.json',dict(result='pass',toolCommit=TOOL,commands=reports,negative=dict(case='altered-mesh-stale-plan',code='STALE_INPUT',exitCode=1,partialCandidate=False),inputFilesChanged=False))
 print('Actual CLI plan/apply/restore exact and stale-input refusal pass')
if __name__=='__main__':main()
