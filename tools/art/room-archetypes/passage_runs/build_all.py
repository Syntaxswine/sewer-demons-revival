from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def main():
    for name in ['build.py','pipeline.py','schema.mjs','plan.py','review.py']:
        path='tools/art/room-archetypes/passage_runs/'+name
        subprocess.run(['node',path] if name.endswith('.mjs') else [sys.executable,'-B',path],cwd=ROOT,check=True)
if __name__=='__main__':main()
