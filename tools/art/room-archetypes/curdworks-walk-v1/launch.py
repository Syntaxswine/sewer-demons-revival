"""Launch one finite Blender operation with its process identity and restart inputs."""
import argparse
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parents[4]
BLENDER_SHA256 = '069aa91b6ecd38a3ff3c817ffb342f75dace53c757634c659e05b0349469c2d1'
DEADLINE = {'probe': 60, 'preview': 240, 'clip': 1500, 'verify': 180}


def creation_time(child):
    if os.name != 'nt':
        return None
    import ctypes
    from ctypes.wintypes import FILETIME, HANDLE

    get_times = ctypes.windll.kernel32.GetProcessTimes
    get_times.argtypes = [HANDLE] + [ctypes.POINTER(FILETIME)] * 4
    times = [FILETIME() for _ in range(4)]
    if not get_times(HANDLE(int(child._handle)), *(ctypes.byref(t) for t in times)):
        raise ctypes.WinError()
    return times[0].dwHighDateTime << 32 | times[0].dwLowDateTime


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', required=True, type=Path)
    parser.add_argument('--engine', choices=('EEVEE', 'CYCLES'), default='EEVEE')
    parser.add_argument('mode', choices=DEADLINE)
    args = parser.parse_args()
    blender = args.blender.resolve(strict=True)
    assert sha256(blender.read_bytes()).hexdigest() == BLENDER_SHA256
    start = datetime.now(timezone.utc)
    directory = ROOT / 'tmp/curdworks-walk-v1'
    directory.mkdir(parents=True, exist_ok=True)
    proof = directory / f"{args.mode}-{start.strftime('%Y%m%dT%H%M%S%f')}"
    scene = Path(__file__).with_name('render.py')
    command = [str(blender), '--background', '--factory-startup', '--threads', '8',
               '--python-exit-code', '1', '--python', str(scene), '--', args.mode, args.engine]
    timeout = DEADLINE[args.mode]
    logs, receipt = proof.with_suffix('.log'), proof.with_suffix('.json')
    record = {'owner': 'Sewer Demons Revival / Architect', 'purpose': args.mode, 'workingDirectory': str(ROOT),
              'executable': str(blender), 'executableSha256': BLENDER_SHA256, 'arguments': command[1:],
              'startedUtc': start.isoformat(), 'deadlineUtc': (start + timedelta(seconds=timeout)).isoformat(),
              'ports': [], 'log': str(logs), 'stopMethod': 'Wait for the owned handle with a finite timeout'}

    def save():
        receipt.write_text(json.dumps(record, indent=2) + '\n', encoding='utf-8')

    with logs.open('xb') as log, subprocess.Popen(
            command, cwd=ROOT, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
            creationflags=0x08000000 if os.name == 'nt' else 0,
            env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1')) as child:
        record['pid'] = child.pid
        try:
            record['creationTimeFiletime'] = creation_time(child)
            save()
            print(f'{args.mode} started. Log {logs}', flush=True)
            child.wait(timeout=timeout)
        finally:
            if child.poll() is None:
                # Use the preserved Popen handle for this single disposable child.
                child.terminate()
                child.wait(timeout=15)
            record.update(exitCode=child.returncode, endedUtc=datetime.now(timezone.utc).isoformat())
            save()
    if child.returncode:
        raise SystemExit(f'Blender returned {child.returncode}. See {logs}')
    print(f'{args.mode} complete. Log {logs}', flush=True)


if __name__ == '__main__':
    main()
