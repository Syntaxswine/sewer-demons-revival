"""Portable empty SulphurHoard: exact raw blobs and914 frozen earlier Artist paths."""
from pathlib import Path
from html import escape
import argparse,hashlib,io,json,subprocess,sys,zipfile
from build import ROOT
ORIGINAL='0f3451fc69956d68219d75f6c40928527c88e0ae'
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html

PREFIXES=['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']
EXTRA=['source/room-art-selection.json','source/catalogue.json','source/room-archetype-selection-v2.json','source/l3-bundle-proposal-selection.json','source/room-archetype-selection-v3.json',
       'art-source/room-illustrations/coverage.json',f'source/original/twine/{ORIGINAL}','tools/art/run.py','tools/art/requirements.txt']
for level,room,version in [('L1','TheGaugeHouse',1),('L4','TheSumpVault',2),('L3','TheLimeVault',1),('L3','TheChokedArch',1),('L3','TheCounterweight',1),('L3','TheDeadLetterDrain',1),('L1','TheGalleryOfGrates',2),('L1','TheAreaGrate',1),('L2','TheLostConduit',1)]:
    EXTRA += [f'assets/illustrations/rooms/{level}/{room}-v{version}.png',f'art-source/room-illustrations/{level}/{room}/v{version}.record.json',f'art-source/room-illustrations/source-passages/{level}-{room}.twee']

for room in ['TheQuietBooth','TheLostAndFound']:
    EXTRA += [f'assets/illustrations/rooms/L6/{room}-v1.png',f'art-source/room-illustrations/L6/{room}/v1.record.json',f'art-source/room-illustrations/source-passages/L6-{room}.twee']

EXTRA += ['source/room-archetype-selection-v9.json','source/room-archetype-selection-v4.json','source/room-archetype-selection-v5.json','source/room-archetype-selection-v6.json','source/room-archetype-selection-v7.json','source/room-archetype-selection-v8.json']
for room in ['TheSurgery','TheStillborn','TheCloaca','TheBoneLoom']:
    EXTRA += [f'assets/illustrations/rooms/L7/{room}-v1.png',f'art-source/room-illustrations/L7/{room}/v1.record.json',f'art-source/room-illustrations/source-passages/L7-{room}.twee']

for room,version in [('TheCooling',2),('TheColdStore',1)]:
    EXTRA += [f'assets/illustrations/rooms/L8/{room}-v{version}.png',f'art-source/room-illustrations/L8/{room}/v{version}.record.json',f'art-source/room-illustrations/source-passages/L8-{room}.twee']
EXTRA += ['assets/illustrations/rooms/L8/TheCooling-v1.png','art-source/room-illustrations/L8/TheCooling/v1.record.json']
EXTRA += [f'art-source/room-illustrations/source-passages/L8-{room}.twee' for room in ['TheTallowStore','TheKillingFloor','TheConveyorFork','TheForemansWalk']]

EXTRA += ['source/room-archetype-selection-v10.json']
for room,version in [('TheCrust',1),('TheYellowHall',2)]:
    EXTRA += [f'assets/illustrations/rooms/L9/{room}-v{version}.png',f'art-source/room-illustrations/L9/{room}/v{version}.record.json',f'art-source/room-illustrations/source-passages/L9-{room}.twee']
EXTRA += [f'art-source/room-illustrations/source-passages/L9-{room}.twee' for room in ['TheBrimstoneShore','TheBurningTree','TheCanaryCrust','TheCastleGate','TheCinderfall','TheCourt','TheFumarole','TheFumeCut','TheGypsumWalk','TheNineVents','TheRunback','TheSolfatara','TheSulphurHoard','TheThinCrust','TheThroneWard','TheTribute','TheVentCache','TheVentField','TheVentMouth','TheVitriol']]

EXTRA += ['source/room-archetype-selection-v11.json']

EXTRA += ['source/room-archetype-selection-v12.json']
for level,room in [('L8','TheTallowStore'),('L2','ThePumpRoom'),('L6','TheFortuneTeller'),('L9','TheSulphurHoard'),('L1','TheCulvertRun'),('L3','TheWarmSilt')]:
    EXTRA += [f'assets/illustrations/rooms/{level}/{room}-v1.png',f'art-source/room-illustrations/{level}/{room}/v1.record.json',f'art-source/room-illustrations/source-passages/{level}-{room}.twee']

EXTRA += ['source/room-reuse-proposal-selection-v1.json','docs/contracts/tallow-template-reuse-v1.md']

EXTRA += ['source/room-archetype-selection-v13.json','source/room-reuse-proposal-selection-v2.json','docs/contracts/reuse-comparisons-complete-v1.md','docs/contracts/pump-room-configuration-v1.md']
EXTRA += ['art-source/room-illustrations/source-passages/L2-Confluence.twee','art-source/room-illustrations/source-passages/L2-TheBackflow.twee']

EXTRA += ['source/room-archetype-selection-v14.json','docs/contracts/fortune-teller-configuration-v1.md']
EXTRA += ['art-source/room-illustrations/source-passages/L6-ThePuppetShow.twee','art-source/room-illustrations/source-passages/L6-TheCarousel.twee']

EXTRA += ['source/room-archetype-selection-v15.json','docs/contracts/sulphur-hoard-configuration-v1.md']
EXTRA += ['assets/illustrations/rooms/L9/TheCourt-v1.png','art-source/room-illustrations/L9/TheCourt/v1.record.json']

def sha(data):return hashlib.sha256(data).hexdigest()

def raw_git_resources(commit):
    """Read selected tree IDs and raw blobs without any worktree conversion."""
    tree=subprocess.run(['git','ls-tree','-r','-z','--full-tree',commit,'--',*PREFIXES,*EXTRA],cwd=ROOT,capture_output=True,check=True).stdout
    entries={}
    for row in tree.split(b'\0'):
        if not row:continue
        meta,path=row.split(b'\t',1);mode,kind,oid=meta.decode('ascii').split();path=path.decode('utf-8')
        if kind!='blob' or mode not in ['100644','100755'] or path in entries:raise ValueError('Unsupported/duplicate fixed tree entry')
        entries[path]=oid
    ids=sorted(set(entries.values()))
    if not ids:raise ValueError('No fixed Git resources')
    batch=subprocess.run(['git','cat-file','--batch'],input=('\n'.join(ids)+'\n').encode('ascii'),cwd=ROOT,capture_output=True,check=True).stdout
    blobs={};offset=0
    for oid in ids:
        end=batch.index(b'\n',offset);actual,kind,size=batch[offset:end].decode('ascii').split();size=int(size);offset=end+1
        if actual!=oid or kind!='blob' or offset+size>=len(batch) or batch[offset+size:offset+size+1]!=b'\n':raise ValueError('Invalid raw Git blob response')
        blobs[oid]=batch[offset:offset+size];offset+=size+1
    if offset!=len(batch):raise ValueError('Trailing raw Git blob response')
    return {path:dict(gitBlobId=oid,data=blobs[oid]) for path,oid in entries.items()}

def archive_resources(packet,expected):
    """Validate the entire archive against raw blobs before writing any files."""
    resources={}
    with zipfile.ZipFile(io.BytesIO(packet)) as archive:
        for entry in archive.infolist():
            if entry.is_dir():continue
            name=entry.filename
            if name not in expected or name in resources or (entry.external_attr>>16)&0o170000==0o120000:raise ValueError('Unexpected/duplicate archive resource')
            data=archive.read(entry)
            if data!=expected[name]['data']:raise ValueError('Archive differs from raw Git blob: '+name)
            resources[name]=data
    if set(resources)!=set(expected):raise ValueError('Archive missing fixed Git resources')
    return resources
def visual_ref(owner,ref,root):
    p=(owner.parent/ref).resolve()
    if not p.is_relative_to(root) or not p.is_file():raise ValueError('Missing/outside visual resource '+ref)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--commit',required=True);parser.add_argument('--out',required=True);args=parser.parse_args()
    commit=subprocess.run(['git','rev-parse','--verify',args.commit+'^{commit}'],cwd=ROOT,capture_output=True,text=True,check=True).stdout.strip()
    output=(ROOT/args.out).resolve();allowed=(ROOT/'output/art-review').resolve();zp=output.with_suffix('.zip')
    if not output.is_relative_to(allowed) or output==allowed or output.exists() or zp.exists():raise ValueError('Choose a new named output/art-review pack; preserve fixed outputs')
    expected=raw_git_resources(commit)
    packet=subprocess.run(['git','-c','core.autocrlf=false','archive','--format=zip',commit,*PREFIXES,*EXTRA],cwd=ROOT,capture_output=True,check=True).stdout
    resources=archive_resources(packet,expected);hashes={path:sha(ref['data']) for path,ref in expected.items()}
    for name,data in resources.items():
        target=(output/name).resolve()
        if not target.is_relative_to(output):raise ValueError('Unsafe archive entry')
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    entry='docs/art/room-archetypes/sulphur-hoard-v1/index.html'
    html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Measured empty SulphurHoard</title><h1>One Empty Grown SulphurHoard Configuration</h1><p>Fixed source {commit}</p><p><a href="{entry}">Open offline gallery</a> Â· <a href="fixed-public-proof.json">Actual fixed-producer public proof</a></p>\n'.format(commit=escape(commit),entry=entry)
    (output/'index.html').write_text(html,encoding='utf-8',newline='\n')
    proof=json.loads(subprocess.run(['node',str(Path(__file__).with_name('public_query.mjs')),'--commit',commit],cwd=ROOT,capture_output=True,text=True,check=True).stdout)
    if proof['producerCommit']!=commit or proof['normalization']['path']!='/evidence/authoringCommit' or proof['normalization']['to']!=commit or proof['rawDesign']['sha256']!=hashes['assets/room-archetypes/catalogue-v16.json'] or not proof['completeLibraryJsonRestore']:raise ValueError('Actual fixed-producer proof differs')
    (output/'fixed-public-proof.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf-8',newline='\n')
    fixed=dict(schemaVersion=1,kind='fixed-Git measured empty SulphurHoard authoring review',sourceCommit=commit,
        archivePolicy=dict(coreAutocrlf=False,resourceIdentity='fixed-tree raw blob bytes; no EOL normalization'),
        gitResources=[dict(path=k,gitBlobId=expected[k]['gitBlobId'],sha256=v) for k,v in sorted(hashes.items())],
        publicProducerProof=dict(path='fixed-public-proof.json',sha256=sha((output/'fixed-public-proof.json').read_bytes()),libraryId=proof['libraryId']),
        scope='18 unchanged templates plus one new empty before-growth mineral enclosure;20 source-root bindings. All914 prior Artist paths and exact source/art references included. Review subset; full repository required for reproduction.',
        limits=['Measured empty authoring only; no C6 runtime/native/provider/source-action/campaign/renderer/publication adoption.','Two opposite apertures/metres are new interpretation;source door count and exteriors remain unbound. Empty-before-growth is not looted or complete hoard;crystals/shards/coin/glow are unbuilt,after-stock footing unproved. CORE8..13/ABSENTfresh/goodfind/reset/eligibility and source branches stay unexecuted. Local floor is not world/native authority. Browser layout unclaimed.'])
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
        if (output/path).read_bytes()!=expected[path]['data'] or sha((output/path).read_bytes())!=digest:raise ValueError('Fixed Git byte drift')
    receipt=dict(sourceCommit=commit,galleryIndex=str(output/'index.html'),zipPath=str(zp),zipSha256=sha(zp.read_bytes()),
        fixedGitResources=len(hashes),actualProducerPublicProof=True,publicLibraryId=proof['libraryId'],relativeHtmlLinksChecked=links,visualResourceLinksChecked=visual,
        allFixedGitBytesVerified=True,rawGitBlobBytesAndIdsVerified=True,archiveCoreAutocrlf=False,
        zipCrcAndResourceBytesVerified=True,browserLayoutReviewed=False,retainedHelpers=[])
    output.with_suffix('.receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(receipt))
if __name__=='__main__':main()
