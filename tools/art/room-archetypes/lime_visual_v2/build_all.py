"""Deterministic finite one-room pipeline; exact external renderer pin, no server."""
from pathlib import Path
import sys,subprocess,argparse
ROOT=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import build
from check import main as check
from report import main as report
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--blender');ap.add_argument('--skip-render',action='store_true');a=ap.parse_args()
 build();check()
 subprocess.run(['node','tools/art/room-archetypes/lime_visual_v2/public_geometry.mjs'],cwd=ROOT,check=True)
 if not a.skip_render:
  args=[sys.executable,'-B','tools/art/room-archetypes/lime_visual_v2/render.py']
  if a.blender:args+=['--blender',a.blender]
  subprocess.run(args,cwd=ROOT,check=True)
 report()
if __name__=='__main__':main()
