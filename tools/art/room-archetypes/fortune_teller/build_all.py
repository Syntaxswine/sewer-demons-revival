from pathlib import Path
import hashlib,json,subprocess,sys
from build import ROOT,OUT,SRC
HERE=Path(__file__).parent
def fixed():
 rows=json.loads((SRC/'frozen-inputs.json').read_text())['files']
 if len(rows)!=858 or any(hashlib.sha256((ROOT/r['path']).read_bytes()).hexdigest()!=r['sha256'] for r in rows):raise ValueError('Inherited Artist bytes changed')
def main():
 fixed()
 for name,args in [('build.py',[]),('pipeline.py',['--write'])]:subprocess.run([sys.executable,'-B',str(HERE/name),*args],cwd=ROOT,check=True)
 proof=json.loads(subprocess.run(['node',str(HERE/'public_query.mjs')],cwd=ROOT,capture_output=True,text=True,check=True).stdout)
 fixed()
 if proof['rawDesign']['path']!='assets/room-archetypes/catalogue-v15.json' or proof['producerCommit'] is not None:raise ValueError('Wrong provisional proof identity')
 (OUT/'public-query-check.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf-8',newline='\n')
 print(json.dumps(dict(result='public-pass',paths=len(proof['local']['paths']),transforms=len(proof['placements']),refusals=len(proof['negativeCases']),all858EarlierPathsExactAfterPublicProof=True)))
 subprocess.run([sys.executable,'-B',str(HERE/'review.py'),'--write'],cwd=ROOT,check=True)
 subprocess.run([sys.executable,'-B',str(HERE/'pipeline.py'),'--check-only'],cwd=ROOT,check=True)
 fixed()
if __name__=='__main__':main()
