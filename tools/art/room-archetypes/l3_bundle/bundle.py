"""Portable exact-Git L3 proposal, original references and accepted input evidence."""
from pathlib import Path
from html import escape
import argparse,hashlib,io,json,subprocess,sys,zipfile
from proposal import ROOT,ORIGINAL
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html

PREFIXES=['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']
EXTRA=['source/room-art-selection.json','source/catalogue.json','source/room-archetype-selection-v2.json',
       'art-source/room-illustrations/coverage.json',f'source/original/twine/{ORIGINAL}','tools/art/run.py','tools/art/requirements.txt']
for level,room,version in [('L1','TheGaugeHouse',1),('L4','TheSumpVault',2),('L3','TheLimeVault',1),('L3','TheChokedArch',1),('L3','TheCounterweight',1),('L3','TheDeadLetterDrain',1)]:
    EXTRA += [f'assets/illustrations/rooms/{level}/{room}-v{version}.png',f'art-source/room-illustrations/{level}/{room}/v{version}.record.json',f'art-source/room-illustrations/source-passages/{level}-{room}.twee']

def sha(data):return hashlib.sha256(data).hexdigest()
def visual_ref(owner,ref,root):
    p=(owner.parent/ref).resolve()
    if not p.is_relative_to(root) or not p.is_file():raise ValueError('Missing/outside visual resource '+ref)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--commit',required=True);parser.add_argument('--out',required=True);args=parser.parse_args()
    commit=subprocess.run(['git','rev-parse','--verify',args.commit+'^{commit}'],cwd=ROOT,capture_output=True,text=True,check=True).stdout.strip()
    output=(ROOT/args.out).resolve();allowed=(ROOT/'output/art-review').resolve();zp=output.with_suffix('.zip')
    if not output.is_relative_to(allowed) or output==allowed or output.exists() or zp.exists():raise ValueError('Choose a new named output/art-review pack; preserve fixed outputs')
    packet=subprocess.run(['git','archive','--format=zip',commit,*PREFIXES,*EXTRA],cwd=ROOT,capture_output=True,check=True).stdout
    hashes={}
    with zipfile.ZipFile(io.BytesIO(packet)) as archive:
        for entry in archive.infolist():
            if entry.is_dir():continue
            target=(output/entry.filename).resolve()
            if not target.is_relative_to(output) or (entry.external_attr>>16)&0o170000==0o120000:raise ValueError('Unsafe archive entry')
            data=archive.read(entry.filename);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);hashes[entry.filename]=sha(data)
    entry='docs/art/room-archetypes/l3-choke-bundle-v1/index.html'
    html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url='+entry+'"><title>L3 fixed feasibility review</title><h1>L3 / Protected local bundle proposal</h1><p>Fixed source '+escape(commit)+'</p><p><a href="'+entry+'">Open offline review</a></p>\n'
    (output/'index.html').write_text(html,encoding='utf-8',newline='\n')
    fixed=dict(schemaVersion=1,kind='fixed-Git L3 feasibility review',sourceCommit=commit,
        gitResources=[dict(path=k,sha256=v) for k,v in sorted(hashes.items())],
        scope='Four primary source views,15 incident exits, new proposal and unchanged accepted A5 evidence. Six embedded source pictures also satisfy the preserved historical galleries.',
        limits=['No new production geometry, C6 schema extension, supported body route, source action or complete game/rebuild distribution.','Native outside approaches and new junction remain unbound. Browser layout unclaimed.'])
    (output/'fixed-source.json').write_text(json.dumps(fixed,indent=2)+'\n',encoding='utf-8',newline='\n')
    links=sum(check_html(p,output) for p in output.rglob('*.html'));visual=0
    for gltf in output.rglob('*.gltf'):
        data=json.loads(gltf.read_text(encoding='utf-8'))
        for ref in data.get('buffers',[])+data.get('images',[]):visual_ref(gltf,ref['uri'],output);visual+=1
    for obj in output.rglob('*.obj'):
        for line in obj.read_text(encoding='utf-8').splitlines():
            if line.startswith('mtllib '):visual_ref(obj,line.split(' ',1)[1],output);visual+=1
    for mtl in output.rglob('*.mtl'):
        for line in mtl.read_text(encoding='utf-8').splitlines():
            if line.startswith('map_Kd '):visual_ref(mtl,line.split(' ',1)[1],output);visual+=1
    files=sorted(p for p in output.rglob('*') if p.is_file())
    with zipfile.ZipFile(zp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for file in files:
            info=zipfile.ZipInfo(file.relative_to(output).as_posix(),date_time=(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;archive.writestr(info,file.read_bytes())
    with zipfile.ZipFile(zp) as archive:
        if archive.testzip() is not None:raise ValueError('ZIP CRC failed')
        for file in files:
            if archive.read(file.relative_to(output).as_posix())!=file.read_bytes():raise ValueError('ZIP byte mismatch')
    for path,digest in hashes.items():
        if sha((output/path).read_bytes())!=digest:raise ValueError('Fixed Git byte drift')
    receipt=dict(sourceCommit=commit,galleryIndex=str(output/'index.html'),zipPath=str(zp),zipSha256=sha(zp.read_bytes()),
        fixedGitResources=len(hashes),relativeHtmlLinksChecked=links,visualResourceLinksChecked=visual,
        allFixedGitBytesVerified=True,zipCrcAndResourceBytesVerified=True,browserLayoutReviewed=False,retainedHelpers=[])
    output.with_suffix('.receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(receipt))
if __name__=='__main__':main()
