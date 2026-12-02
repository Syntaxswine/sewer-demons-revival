"""Reproduce the additive full-kit visual child. Each actual render is finite."""
import argparse,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from common import ROOT
from finish_materials_v2 import main as materials
from build_visual_v2 import main as build
from plan_visual_v2 import main as plan
from check_v2 import main as check
from audit_visual_v2 import main as audit
from report_v2 import main as report

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--core-archive',required=True);ap.add_argument('--blender');ap.add_argument('--skip-render',action='store_true');a=ap.parse_args()
 materials();build();plan()
 subprocess.run([sys.executable,'-B','tools/art/run.py','tools/art/room-archetypes/lime-vault-native-kit-v1/prove_v2.py','--core-archive',a.core_archive],cwd=ROOT,check=True,timeout=240)
 check();audit()
 if not a.skip_render:
  args=[sys.executable,'-B','tools/art/run.py','tools/art/room-archetypes/lime-vault-native-kit-v1/render_v2.py']
  if a.blender:args+=['--blender',a.blender]
  subprocess.run(args,cwd=ROOT,check=True,timeout=2820)
 report()
if __name__=='__main__':main()
