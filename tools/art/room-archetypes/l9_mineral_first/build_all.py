from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[4];HERE=Path(__file__).resolve().parent
def main():
    for name,args in [('build.py',[]),('pipeline.py',['--records-only'])]:subprocess.run([sys.executable,'-B',str(HERE/name),*args],cwd=ROOT,check=True)
    subprocess.run(['node',str(HERE/'schema.mjs')],cwd=ROOT,check=True)
    # Checks require the saved, manually inspected image identities. Generation
    # produces views before the final gate, never a fabricated visual approval.
    subprocess.run([sys.executable,'-B',str(HERE/'review.py')],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-B',str(HERE/'pipeline.py'),'--check-only'],cwd=ROOT,check=True)
if __name__=='__main__':main()
