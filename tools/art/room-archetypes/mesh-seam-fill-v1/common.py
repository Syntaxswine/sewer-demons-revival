from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[4]
NAME='mesh-seam-fill-v1'
BASE='fb1571a7bcfc21e5b131322f32f01f6d0720ac83'
ART='a2ead7cb6462c302731e15ca5e763fb390b16932'
SRC=ROOT/'art-source/room-archetypes'/NAME
OUT=ROOT/'assets/room-archetypes'/NAME
DOC=ROOT/'docs/art/room-archetypes'/NAME
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def dump(p,v,compact=False):
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(json.dumps(v,ensure_ascii=False,allow_nan=False,separators=(',',':') if compact else None,indent=None if compact else 2)+'\n',encoding='utf-8',newline='\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p),bytes=p.stat().st_size)
def need(ok,message):
 if not ok:raise ValueError(message)
