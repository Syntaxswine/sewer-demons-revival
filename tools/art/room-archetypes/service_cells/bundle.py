"""Portable service-cell gallery from one fixed Git object; no retained helper."""
from pathlib import Path
from html import escape
import argparse,hashlib,io,json,subprocess,sys,zipfile
from build import ROOT
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html

PREFIXES=['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']
EXTRA=['source/room-art-selection.json','source/catalogue.json','art-source/room-illustrations/coverage.json',
       'tools/art/requirements.txt','tools/art/run.py']
for level,room,version in [('L1','TheGaugeHouse',1),('L4','TheSumpVault',2),('L3','TheLimeVault',1)]:
    EXTRA += [f'assets/illustrations/rooms/{level}/{room}-v{version}.png',
              f'art-source/room-illustrations/{level}/{room}/v{version}.record.json',
              f'art-source/room-illustrations/source-passages/{level}-{room}.twee']


def sha(data):return hashlib.sha256(data).hexdigest()


def verify_relative(owner,ref,root):
    target=(owner.parent/ref).resolve()
    if not target.is_relative_to(root) or not target.is_file():raise ValueError('Missing/outside visual resource: '+ref)


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--commit',required=True);parser.add_argument('--out',required=True);args=parser.parse_args()
    commit=subprocess.run(['git','rev-parse','--verify',args.commit+'^{commit}'],cwd=ROOT,capture_output=True,check=True,text=True).stdout.strip()
    output=(ROOT/args.out).resolve();zip_path=output.with_suffix('.zip');allowed=(ROOT/'output/art-review').resolve()
    if not output.is_relative_to(allowed) or output==allowed:raise ValueError('Use a named output/art-review directory')
    if output.exists() or zip_path.exists():raise ValueError('Preserve fixed exports; choose a new output name')
    packet=subprocess.run(['git','archive','--format=zip',commit,*PREFIXES,*EXTRA],cwd=ROOT,capture_output=True,check=True).stdout
    hashes={}
    with zipfile.ZipFile(io.BytesIO(packet)) as archive:
        for entry in archive.infolist():
            if entry.is_dir():continue
            target=(output/entry.filename).resolve()
            if not target.is_relative_to(output) or (entry.external_attr>>16)&0o170000==0o120000:raise ValueError('Unsafe archive entry')
            data=archive.read(entry.filename);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);hashes[entry.filename]=sha(data)
    entry='docs/art/room-archetypes/service-cells-v1/index.html'
    root_html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url='+entry+'"><title>A5 fixed service-cell review</title><h1>A5 / Two service cells</h1><p>Fixed source '+escape(commit)+'</p><p><a href="'+entry+'">Open the offline review</a></p>\n'
    (output/'index.html').write_text(root_html,encoding='utf-8',newline='\n')
    manifest=dict(schemaVersion=1,kind='fixed-Git service-cell art review',sourceCommit=commit,
        gitResources=[dict(path=k,sha256=v) for k,v in sorted(hashes.items())],
        scope='Two measured service profiles, accepted LimeVault preserved, complete187/245 design ledger. Only three selected reference pictures embedded; the earlier full A3 gallery retains all187.',
        limits=['Portable review artifact, not a complete rebuild checkout or game package.','No browser-layout, installed SDK, runtime/playability or campaign geometry claim.'])
    (output/'fixed-source.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8',newline='\n')
    links=sum(check_html(page,output) for page in output.rglob('*.html'))
    visual_refs=0
    for gltf in output.rglob('*.gltf'):
        data=json.loads(gltf.read_text(encoding='utf-8'))
        for ref in data.get('buffers',[])+data.get('images',[]):verify_relative(gltf,ref['uri'],output);visual_refs+=1
    for obj in output.rglob('*.obj'):
        for line in obj.read_text(encoding='utf-8').splitlines():
            if line.startswith('mtllib '):verify_relative(obj,line.split(' ',1)[1],output);visual_refs+=1
    for mtl in output.rglob('*.mtl'):
        for line in mtl.read_text(encoding='utf-8').splitlines():
            if line.startswith('map_Kd '):verify_relative(mtl,line.split(' ',1)[1],output);visual_refs+=1
    files=sorted(p for p in output.rglob('*') if p.is_file())
    with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for file in files:
            info=zipfile.ZipInfo(file.relative_to(output).as_posix(),date_time=(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;archive.writestr(info,file.read_bytes())
    with zipfile.ZipFile(zip_path) as archive:
        if archive.testzip() is not None:raise ValueError('ZIP CRC failed')
        if set(archive.namelist())!={p.relative_to(output).as_posix() for p in files}:raise ValueError('ZIP inventory mismatch')
        for file in files:
            if archive.read(file.relative_to(output).as_posix())!=file.read_bytes():raise ValueError('ZIP resource bytes changed')
    for name,digest in hashes.items():
        if sha((output/name).read_bytes())!=digest:raise ValueError('Fixed Git byte drift')
    receipt=dict(schemaVersion=1,sourceCommit=commit,galleryIndex=str(output/'index.html'),galleryPage=str(output/entry),
        zipPath=str(zip_path),zipSha256=sha(zip_path.read_bytes()),fixedGitResources=len(hashes),
        relativeHtmlLinksChecked=links,visualResourceLinksChecked=visual_refs,
        zipCrcAndAllResourceBytesVerified=True,allFixedGitResourcesUnchanged=True,browserLayoutReviewed=False,retainedHelpers=[])
    output.with_suffix('.receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8',newline='\n')
    print(json.dumps(receipt))


if __name__=='__main__':main()
