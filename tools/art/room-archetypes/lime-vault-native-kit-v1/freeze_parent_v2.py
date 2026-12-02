"""Authoring-only parent receipt from raw Git. Not needed by Git-free replay."""
import subprocess,hashlib
from common import *
from visual_v2 import VSRC

def main():
 parent='5440842ce8861acab618be8e8c291cec45a34b35'
 exceptions={f'tools/art/room-archetypes/{NAME}/report_full.py':'Freeze the v1 inventory and clarify real installed authoring versus no installed movement/presentation.',f'docs/art/room-archetypes/{NAME}/COMPLETE-USAGE.md':'Only the SDK sentence is clarified.',f'assets/room-archetypes/{NAME}/kit-v1.costs.json':'Only reproductionCodeBytes follows the v1 report source correction.'}
 prefixes=[f'{x}/room-archetypes/{NAME}/' for x in ['art-source','assets','docs/art','tools/art']];rows=[]
 for row in subprocess.check_output(['git','ls-tree','-r','-z',parent,'--',*prefixes],cwd=ROOT).split(b'\0'):
  if not row:continue
  meta,path=row.split(b'\t');path=path.decode();oid=meta.decode().split()[2];data=subprocess.check_output(['git','cat-file','blob',oid],cwd=ROOT)
  rows.append(dict(path=path,gitBlobId=oid,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),exception=exceptions.get(path)))
  if path in exceptions:
   target=VSRC/'parent-reference'/Path(path).name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
 dump(VSRC/'parent-freeze.json',dict(parentSource=parent,paths=rows,allowedExistingPathsChanged=sorted(exceptions),allOtherParentBytesMustBeExact=True,firstPhaseFileCount=128))
 print('Parent paths fixed:',len(rows))
if __name__=='__main__':main()
