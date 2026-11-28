"""Export a small fixed-Git one-shell review pack; no service or image copy in Git."""
from pathlib import Path
from html import escape
import argparse,hashlib,io,json,subprocess,zipfile
from build_shell import ROOT
from review_page import check_html

PREFIXES=['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']
EXTRA=['assets/illustrations/rooms/L3/TheLimeVault-v1.png',
       'art-source/room-illustrations/L3/TheLimeVault/v1.record.json',
       'art-source/room-illustrations/source-passages/L3-TheLimeVault.twee',
       'source/room-art-selection.json','source/catalogue.json',
       'art-source/room-illustrations/coverage.json','tools/art/requirements.txt','tools/art/run.py']


def sha_bytes(data):return hashlib.sha256(data).hexdigest()


def main():
    p=argparse.ArgumentParser();p.add_argument('--commit',required=True);p.add_argument('--out',required=True);args=p.parse_args()
    commit=subprocess.run(['git','rev-parse','--verify',args.commit+'^{commit}'],cwd=ROOT,capture_output=True,check=True,text=True).stdout.strip()
    output=(ROOT/args.out).resolve();zip_path=output.with_suffix('.zip')
    allowed=(ROOT/'output/art-review').resolve()
    if not output.is_relative_to(allowed) or output==allowed:raise ValueError('Review output must be a named directory inside output/art-review')
    if output.exists() or zip_path.exists():raise ValueError('Preserve existing fixed review outputs; choose a new directory')
    packet=subprocess.run(['git','archive','--format=zip',commit,*PREFIXES,*EXTRA],cwd=ROOT,capture_output=True,check=True).stdout
    resource_hashes={}
    with zipfile.ZipFile(io.BytesIO(packet)) as archive:
        for entry in archive.infolist():
            if entry.is_dir():continue
            target=(output/entry.filename).resolve()
            if not target.is_relative_to(output):raise ValueError('Archive path outside review output')
            data=archive.read(entry.filename);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
            resource_hashes[entry.filename]=sha_bytes(data)
    root_html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=docs/art/room-archetypes/index.html"><title>A5 fixed early art review</title><h1>A5 early shell review</h1><p>Fixed source '+escape(commit)+'</p><p><a href="docs/art/room-archetypes/index.html">Open the one-shell art review</a></p>'
    (output/'index.html').write_text(root_html+'\n',encoding='utf-8',newline='\n')
    manifest={'schemaVersion':1,'kind':'fixed-Git one-shell art review','sourceCommit':commit,
              'gitResources':[dict(path=k,sha256=v) for k,v in sorted(resource_hashes.items())],
              'scope':'All187/245 classifications and one measured prototype. Only LimeVault reference picture is embedded; prior complete A3 gallery holds all187 pictures. No server/build/account needed to view.',
              'limits':['This small review bundle is not a complete rebuild checkout or game package.',
                        'No runtime, browser-layout, installed SDK movement or complete campaign claim.']}
    (output/'fixed-source.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8',newline='\n')
    links=sum(check_html(h,output) for h in output.rglob('*.html'))
    for gltf in output.rglob('*.gltf'):
        d=json.loads(gltf.read_text(encoding='utf-8'))
        for ref in d.get('buffers',[])+d.get('images',[]):
            if not (gltf.parent/ref['uri']).is_file():raise ValueError('Missing glTF resource '+ref['uri'])
    resources=sorted(p for p in output.rglob('*') if p.is_file())
    with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for file in resources:
            name=file.relative_to(output).as_posix();info=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
            archive.writestr(info,file.read_bytes())
    with zipfile.ZipFile(zip_path) as archive:
        if archive.testzip() is not None:raise ValueError('ZIP CRC failed')
        for file in resources:
            if archive.read(file.relative_to(output).as_posix())!=file.read_bytes():raise ValueError('ZIP resource byte mismatch')
    for name,digest in resource_hashes.items():
        if sha_bytes((output/name).read_bytes())!=digest:raise ValueError('Fixed Git byte changed after export')
    receipt={'schemaVersion':1,'sourceCommit':commit,'galleryIndex':str(output/'index.html'),
             'galleryPage':str(output/'docs/art/room-archetypes/index.html'),'zipPath':str(zip_path),
             'zipSha256':sha_bytes(zip_path.read_bytes()),'fixedGitResources':len(resource_hashes),
             'relativeHtmlLinksChecked':links,'zipCrcAndAllResourceBytesVerified':True,
             'allFixedGitResourcesUnchanged':True,'browserLayoutReviewed':False,'retainedHelpers':[]}
    output.with_suffix('.receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8',newline='\n')
    print(json.dumps(receipt))


if __name__=='__main__':main()
