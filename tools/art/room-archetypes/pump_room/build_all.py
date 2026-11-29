from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4];HERE=Path(__file__).parent
def main():
 for name,args in [('build.py',[]),('pipeline.py',['--write'])]:
  subprocess.run([sys.executable,'-B',str(HERE/name),*args],cwd=ROOT,check=True)
 proof=json.loads(subprocess.run(['node',str(HERE/'public_query.mjs')],cwd=ROOT,capture_output=True,text=True,check=True).stdout)
 print(json.dumps(dict(result='public-pass',paths=len(proof['local']['paths']),transforms=len(proof['placements']),refusals=len(proof['negativeCases']))))
 subprocess.run([sys.executable,'-B',str(HERE/'review.py'),'--write'],cwd=ROOT,check=True)
 subprocess.run([sys.executable,'-B',str(HERE/'pipeline.py'),'--check-only'],cwd=ROOT,check=True)
if __name__=='__main__':main()
