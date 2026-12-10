"""Launch one finite, task-owned render for each named room view."""
import argparse
from datetime import datetime, timedelta, timezone
from hashlib import file_digest
from pathlib import Path
import os
import subprocess
from toolbox import ROOT, reference, write


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--blender', required=True, type=Path)
    parser.add_argument('views', nargs='+')
    args = parser.parse_args()
    executable = args.blender.resolve(strict=True)
    with executable.open('rb') as stream:
        digest = file_digest(stream, 'sha256').hexdigest()
    assert digest == '069aa91b6ecd38a3ff3c817ffb342f75dace53c757634c659e05b0349469c2d1'
    script = Path(__file__).with_name('render_scene.py')
    folder = ROOT / 'tmp/finished-room-renders'
    folder.mkdir(parents=True, exist_ok=True)
    for view in args.views:
        assert view in {'lime-vault', 'storage', 'storage-eye', 'curdworks', 'curdworks-cutaway', 'curdworks-detail'}
        now = datetime.now(timezone.utc)
        name = f"{view}-{now.strftime('%Y%m%dT%H%M%S%f')}"
        command = [str(executable), '--background', '--factory-startup', '--threads', '4',
                   '--python-exit-code', '1', '--python', str(script), '--', view]
        receipt = {
            'owner': 'Sewer Demons Revival / Architect', 'purpose': f'Actual room render {view}',
            'cwd': str(ROOT), 'executable': str(executable), 'executableSha256': digest,
            'arguments': command[1:], 'startedUtc': now.isoformat(), 'deadlineUtc': (now + timedelta(minutes=5)).isoformat(),
            'ports': [], 'restartSource': reference(script),
            'stopMethod': 'Wait for the finite Blender command and verify its specific handle on timeout',
        }
        with (folder / (name + '.log')).open('wb') as log:
            with subprocess.Popen(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT,
                                  stdin=subprocess.DEVNULL, creationflags=0x08000000 if os.name == 'nt' else 0,
                                  env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1')) as child:
                receipt['pid'] = child.pid
                if os.name == 'nt':
                    # The child handle is the unique lifetime to query even if the PID is later recycled.
                    import ctypes
                    from ctypes.wintypes import FILETIME, HANDLE
                    filetimes = [FILETIME() for _ in range(4)]
                    times = ctypes.windll.kernel32.GetProcessTimes
                    times.argtypes = [HANDLE] + [ctypes.POINTER(FILETIME)] * 4
                    if times(HANDLE(int(child._handle)), *(ctypes.byref(t) for t in filetimes)):
                        created = filetimes[0]
                        receipt['creationTimeFiletime'] = (created.dwHighDateTime << 32) + created.dwLowDateTime
                record = folder / (name + '.json')
                write(record, receipt)
                try:
                    child.wait(timeout=300)
                except subprocess.TimeoutExpired:
                    # Popen uses the retained Windows process handle. Preserve the inputs/log before stopping it.
                    if child.poll() is None:
                        child.terminate()
                    child.wait(timeout=15)
                    raise
                finally:
                    receipt.update(exitCode=child.returncode, endedUtc=datetime.now(timezone.utc).isoformat())
                    write(record, receipt)
                if child.returncode != 0:
                    raise RuntimeError(f'Render failed: {folder / (name + ".log")}')
        print(f'{view} rendered', flush=True)


if __name__ == '__main__':
    main()
