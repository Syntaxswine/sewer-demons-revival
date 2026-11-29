from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[4];HERE=Path(__file__).resolve().parent

def main():
    for name in ['build.py','pipeline.py']:
        subprocess.run([sys.executable,'-B',str(HERE/name)],cwd=ROOT,check=True)
    subprocess.run(['node',str(HERE/'schema.mjs')],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-B',str(HERE/'review.py')],cwd=ROOT,check=True)
if __name__=='__main__':main()
