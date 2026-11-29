"""Regenerate only this additive measured packet; accepted sources stay frozen."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def main():
    for script in ['build.py','handoff.py','check.py','schema.mjs','review.py','page.py']:
        path='tools/art/room-archetypes/l3_measured/'+script
        subprocess.run(['node',path] if script.endswith('.mjs') else [sys.executable,'-B',path],cwd=ROOT,check=True)
if __name__=='__main__':main()
