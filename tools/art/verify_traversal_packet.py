"""Rebuild A2 in a disposable, Git-free source copy and compare artifact bytes."""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[2]
OUTPUTS=[
    "art-source/hellmouth/a2/corrections.json",
    "art-source/hellmouth/a2/hellmouth-a2-correction-source.gltf",
    "art-source/hellmouth/a2/hellmouth-a2-correction-source.bin",
    "assets/rooms/hellmouth/hellmouth-a2-correction.gltf",
    "assets/rooms/hellmouth/hellmouth-a2-correction.bin",
    "assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf",
    "assets/rooms/hellmouth/traversal-v1.json",
    "docs/art/a2-feasibility.json",
    "docs/art/a2-negative-cases.json",
    "docs/art/a2-check-results.json",
    "docs/art/review/a2-corrections.png",
    "docs/art/review/a2-clearance-plan.png",
]


def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()


def dump(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,indent=2)+"\n",encoding="utf-8",newline="\n")


def main():
    target=(ROOT/"tmp/art-a2-repro").resolve()
    if target.parent!=(ROOT/"tmp").resolve() or target.name!="art-a2-repro":raise ValueError("Invalid disposable copy path")
    if target.exists():raise FileExistsError("Inspect the existing reproduction copy before reusing its path")
    folders=["tools/art","art-source/hellmouth","assets/rooms/hellmouth"]
    for folder in folders:shutil.copytree(ROOT/folder,target/folder,ignore=shutil.ignore_patterns("__pycache__"))
    for name in OUTPUTS:
        path=target/name
        if path.exists():path.unlink()
    inputs=[{"path":p.relative_to(target).as_posix(),"sha256":digest(p)} for folder in folders for p in sorted((target/folder).rglob("*")) if p.is_file()]
    steps=["author_traversal.py","check_traversal.py","draw_traversal.py"]
    logs=[]
    for step in steps:
        result=subprocess.run([sys.executable,"-X","utf8","tools/art/run.py","tools/art/"+step],cwd=target,capture_output=True,text=True,encoding="utf-8")
        logs.append({"script":step,"exitCode":result.returncode,"stdout":result.stdout,"stderr":result.stderr})
        if result.returncode:
            dump(ROOT/"tmp/art-a2-review-restart/failed-reproduction.json",{"copy":str(target),"steps":logs})
            raise RuntimeError("Isolated rebuild failed; copy and logs retained: "+step)
    artifacts=[]
    for name in OUTPUTS:
        original=digest(ROOT/name);rebuilt=digest(target/name)
        if original!=rebuilt:raise AssertionError("Isolated output changed: "+name)
        artifacts.append({"path":name,"sha256":rebuilt})
    for rec in inputs:
        if rec["path"] not in OUTPUTS and digest(target/rec["path"])!=rec["sha256"]:raise AssertionError("Rebuild changed an input: "+rec["path"])
    restart=ROOT/"tmp/art-a2-review-restart"
    restart.mkdir(parents=True,exist_ok=True)
    shutil.copytree(target/"tmp/art-helper-records",restart/"reproduction-helpers",dirs_exist_ok=True)
    dump(restart/"reproduction-restart.json",{"cwd":str(ROOT),"executable":sys.executable,"args":["-X","utf8","tools/art/run.py","tools/art/verify_traversal_packet.py"],"dependencies":"tools/art/requirements.txt","inputs":inputs,"outputs":artifacts,"steps":logs,"pendingWork":[],"temporaryCopy":str(target),"lifecycle":"All child commands returned and exited naturally; no ports or retained helper"})
    # Only the verified task-owned copy is removed, after its restart/evidence
    # record and child process receipts have been preserved.
    if target.parent!=(ROOT/"tmp").resolve() or target.name!="art-a2-repro":raise ValueError("Disposable path changed")
    shutil.rmtree(target)
    receipt={"status":"passed","method":"Rebuilt source copy without .git metadata, donor checkouts, network or game runtime","scope":"Same-host Python/numpy/Pillow source/proxy/PNG reproducibility; not an SDK proof","byteIdenticalArtifacts":len(artifacts),"artifacts":artifacts,"inputsUnchanged":True,"disposableCopyRemoved":not target.exists(),"restartRecord":"Ignored tmp/art-a2-review-restart/reproduction-restart.json and reproduction-helpers","retainedHelpers":[],"ports":[]}
    dump(ROOT/"docs/art/a2-reproduction-check.json",receipt)
    print(json.dumps({"status":"passed","byteIdenticalArtifacts":len(artifacts),"disposableCopyRemoved":not target.exists()}))


if __name__=="__main__":main()
