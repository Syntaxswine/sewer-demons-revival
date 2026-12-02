"""Finite complete representative-bay regeneration; engine pin remains unchanged."""
import argparse,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from common import ROOT
from build_bay import main as build
from check_bay import main as check
from report_bay import main as report

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--core-archive',required=True);ap.add_argument('--blender');ap.add_argument('--skip-render',action='store_true');a=ap.parse_args()
 build()
 subprocess.run([sys.executable,'-B','tools/art/run.py','tools/art/room-archetypes/lime-vault-native-kit-v1/prove_parts.py','--core-archive',a.core_archive],cwd=ROOT,check=True,timeout=240)
 check()
 if not a.skip_render:
  args=[sys.executable,'-B','tools/art/run.py','tools/art/room-archetypes/lime-vault-native-kit-v1/render.py']
  if a.blender:args+=['--blender',a.blender]
  subprocess.run(args,cwd=ROOT,check=True,timeout=960)
 report()
if __name__=='__main__':main()
