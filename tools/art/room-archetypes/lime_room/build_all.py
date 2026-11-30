"""Deterministic foreground one-room pipeline; no server."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import build
from check import main as check
from raster import main as render
from report import main as report
def main():
 build();check()
 subprocess.run(['node','tools/art/room-archetypes/lime_room/public_geometry.mjs'],cwd=ROOT,check=True)
 render();report()
if __name__=='__main__':main()
