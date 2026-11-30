from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[4]
NAME='lime-vault-visual-v2'
SRC=ROOT/'art-source/room-archetypes'/NAME
OUT=ROOT/'assets/room-archetypes'/NAME
DOC=ROOT/'docs/art/room-archetypes'/NAME
BASE='e6711497d4a77b89b952dc1f302089c3a123d74e'
OLD='c1d2deae422889ae3329a34541e30e752d967da4'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,v):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def read(p):return json.loads(p.read_text(encoding='utf-8'))
