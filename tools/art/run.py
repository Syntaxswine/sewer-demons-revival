"""Run one short art operation with a local PID/restart record; never starts a service."""
from pathlib import Path
from datetime import datetime,timedelta,timezone
import ctypes
from ctypes import wintypes
import json
import os
import runpy
import sys

ROOT=Path(__file__).resolve().parents[2]
OWNER="01a21a75-6578-7633-a558-de6c045e2ded"


def main():
    script=(ROOT/sys.argv[1]).resolve()
    if not script.is_relative_to(ROOT):raise ValueError("Art operation must stay in this worktree")
    now=datetime.now(timezone.utc)
    identity={"pid":os.getpid(),"executable":sys.executable,"creationTimeFiletime":None}
    if os.name=="nt":
        create=wintypes.FILETIME();exit_time=wintypes.FILETIME();kernel=wintypes.FILETIME();user=wintypes.FILETIME()
        api=ctypes.WinDLL("kernel32",use_last_error=True)
        api.GetCurrentProcess.restype=wintypes.HANDLE
        api.GetProcessTimes.argtypes=[wintypes.HANDLE]+[ctypes.POINTER(wintypes.FILETIME)]*4
        if not api.GetProcessTimes(api.GetCurrentProcess(),ctypes.byref(create),ctypes.byref(exit_time),ctypes.byref(kernel),ctypes.byref(user)):raise ctypes.WinError(ctypes.get_last_error())
        identity["creationTimeFiletime"]=(create.dwHighDateTime<<32)+create.dwLowDateTime
    record={"owner":OWNER,"project":"Sewer Demons Revival / artist A1","purpose":script.name,"process":identity,
            "startTime":now.isoformat(),"intendedExpiry":(now+timedelta(minutes=20)).isoformat(),"ports":[],
            "endCondition":"One foreground script finishes; owning exec session returns exit code.",
            "stopMethod":"Owning exec session interruption if required; no force termination or process tree stop.",
            "restart":{"cwd":str(ROOT),"executable":sys.executable,"args":[str(Path(__file__).resolve()),str(script.relative_to(ROOT))],"dependencies":"tools/art/requirements.txt"},"status":"running"}
    folder=ROOT/"tmp/art-helper-records";folder.mkdir(parents=True,exist_ok=True)
    path=folder/f'{identity["pid"]}-{identity["creationTimeFiletime"]}.json'
    path.write_text(json.dumps(record,indent=2)+"\n",encoding="utf-8")
    try:
        sys.path.insert(0,str(script.parent))
        sys.argv=[str(script),*sys.argv[2:]]
        runpy.run_path(str(script),run_name="__main__")
        record["status"]="completed"
    except BaseException:
        record["status"]="failed"
        raise
    finally:
        record["finishedAt"]=datetime.now(timezone.utc).isoformat()
        path.write_text(json.dumps(record,indent=2)+"\n",encoding="utf-8")
        print(json.dumps({"helperPid":identity["pid"],"creationTimeFiletime":identity["creationTimeFiletime"],"status":record["status"],"ports":[]}),flush=True)


if __name__=="__main__":main()
