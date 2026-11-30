"""Standing reuse portable-pack EOL regression: real fixed exports and independent Git IDs.

Uses process-local config overrides; never changes repository config or old packs.
"""
from pathlib import Path
import argparse,hashlib,io,json,os,subprocess,sys,zipfile
import bundle
from study import ROOT

def git(*args,env=None):return subprocess.run(['git',*args],cwd=ROOT,env=env,capture_output=True,check=True).stdout
def sha(data):return hashlib.sha256(data).hexdigest()
def blob_id(data,algorithm):return hashlib.new(algorithm,b'blob '+str(len(data)).encode('ascii')+b'\0'+data).hexdigest()

def config_snapshot():
    result=subprocess.run(['git','config','--show-origin','--get-all','core.autocrlf'],cwd=ROOT,capture_output=True)
    if result.returncode not in [0,1]:raise ValueError('Could not inspect repository config')
    return result.returncode,result.stdout

def tree_ids(commit):
    refs={}
    for row in git('ls-tree','-r','-z','--full-tree',commit,'--',*bundle.PREFIXES,*bundle.EXTRA).split(b'\0'):
        if row:
            metadata,path=row.split(b'\t',1);mode,kind,oid=metadata.decode('ascii').split()
            if kind!='blob' or mode not in ['100644','100755']:raise ValueError('Unexpected tree kind')
            refs[path.decode('utf-8')]=oid
    return refs

def verify_pack(root,commit,refs,algorithm):
    manifest=json.loads((root/'fixed-source.json').read_text(encoding='utf-8'))
    rows={r['path']:r for r in manifest['gitResources']}
    if manifest['sourceCommit']!=commit or set(rows)!=set(refs):raise ValueError('Fixed tree resource set drift')
    for path,oid in refs.items():
        data=(root/path).read_bytes()
        if blob_id(data,algorithm)!=oid or rows[path]['gitBlobId']!=oid or rows[path]['sha256']!=sha(data):raise ValueError('Raw Git blob identity drift '+path)
    # These packaged selectors led to the reported CRLF failure. Verify their
    # in-pack hash chain, without claiming the compact bundle is a full checkout.
    art=json.loads((root/'source/room-art-selection.json').read_text(encoding='utf-8'))
    v2=json.loads((root/'source/room-archetype-selection-v2.json').read_text(encoding='utf-8'))
    v3=json.loads((root/'source/room-archetype-selection-v3.json').read_text(encoding='utf-8'))
    proposal=json.loads((root/'source/l3-bundle-proposal-selection.json').read_text(encoding='utf-8'))
    chains=[art['coverage'],art['catalogue'],v3['previousSelection'],v2['design'],v2['sourceArtLedger'],v3['design'],v3['sourceArtLedger'],proposal['design'],proposal['handoff'],proposal['diagram']['png'],proposal['diagram']['svg'],proposal['checks'],proposal['frozenInputs']]
    for selected in [v2,v3]:
        for a in selected['archetypes']:
            chains.extend(ref for ref in a.values() if isinstance(ref,dict) and 'path' in ref and 'sha256' in ref)
    def refs_in(value):
        if isinstance(value,dict):
            if isinstance(value.get('path'),str) and isinstance(value.get('sha256'),str):yield value
            for child in value.values():yield from refs_in(child)
        elif isinstance(value,list):
            for child in value:yield from refs_in(child)
    for version in [4,5,6,7,8,9,10,11,12,13,14,15,16,17]:
        selected=json.loads((root/f'source/room-archetype-selection-v{version}.json').read_text(encoding='utf-8'))
        chains.extend(refs_in(selected))
    chains.extend(refs_in(json.loads((root/'source/room-reuse-proposal-selection-v1.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/tallow-template-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(refs_in(json.loads((root/'docs/art/room-archetypes/tallow-template-v1/diagram-provenance.json').read_text(encoding='utf-8'))))
    chains.extend(refs_in(json.loads((root/'source/room-reuse-proposal-selection-v2.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/reuse-complete-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(json.loads((root/'art-source/room-archetypes/pump-room-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/pump-room-v1/extraction-provenance.json').read_text(encoding='utf-8'))))
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/pump-room-v1/visual-manifest.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/fortune-teller-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/fortune-teller-v1/extraction-provenance.json').read_text(encoding='utf-8'))))
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/fortune-teller-v1/visual-manifest.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/sulphur-hoard-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/sulphur-hoard-v1/extraction-provenance.json').read_text(encoding='utf-8'))))
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/sulphur-hoard-v1/visual-manifest.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/tomb-islet-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/tomb-islet-v1/extraction-provenance.json').read_text(encoding='utf-8'))))
    chains.extend(refs_in(json.loads((root/'assets/room-archetypes/tomb-islet-v1/visual-manifest.json').read_text(encoding='utf-8'))))
    chains.extend(json.loads((root/'art-source/room-archetypes/standing-shortlist-v1/input-ledger.json').read_text(encoding='utf-8'))['refs'])
    for path in ['assets/room-archetypes/standing-shortlist-v1/reference-costs.json','assets/room-archetypes/standing-shortlist-v1/selected-module-costs.json','docs/art/room-archetypes/standing-shortlist-v1/diagram-provenance.json']:
        chains.extend(refs_in(json.loads((root/path).read_text(encoding='utf-8'))))
    proof=json.loads((root/'fixed-proposal-proof.json').read_text(encoding='utf-8'))
    need=proof['producerCommit']==commit and proof['sourceModel']['sha256']==rows['assets/room-archetypes/standing-shortlist-v1/source-model.json']['sha256'] and proof['currentL1BindingEligible'] is False and proof['queryWitnesses']==[] and proof['floorMappings'] is None and proof['oldArtistRawFilesVerified']==1023 and proof['libraryNormalizationOrRuntimeAdoption'] is False
    if not need:raise ValueError('Fixed proposal identity/scope differs')
    if manifest['fixedProposalProof']['sha256']!=sha((root/'fixed-proposal-proof.json').read_bytes()):raise ValueError('Proposal wrapper hash differs')
    frozen=json.loads((root/'art-source/room-archetypes/standing-shortlist-v1/frozen-inputs.json').read_text(encoding='utf-8'))
    for row in frozen['files']:
        if rows[row['path']]['gitBlobId']!=row['gitBlobId'] or sha((root/row['path']).read_bytes())!=row['sha256']:raise ValueError('Old raw Artist identity drift')
    for ref in chains:
        if ref['path'] not in rows or sha((root/ref['path']).read_bytes())!=ref['sha256']:raise ValueError('Selector reference hash drift '+ref['path'])
    with zipfile.ZipFile(root.with_suffix('.zip')) as archive:
        paths={p.relative_to(root).as_posix():p for p in root.rglob('*') if p.is_file()}
        if archive.testzip() is not None or set(archive.namelist())!=set(paths):raise ValueError('ZIP CRC/resource drift')
        for path,p in paths.items():
            if archive.read(path)!=p.read_bytes():raise ValueError('ZIP bytes drift '+path)
    return dict(rawGitResources=len(rows),selectorReferenceHashes=len(chains),resourceHashes={p:r['sha256'] for p,r in rows.items()},zipSha256=sha(root.with_suffix('.zip').read_bytes()))

def fixtures():
    values={'mixed.txt':b'original\r\nkept\nlast\r', 'binary.bin':b'\0\r\n\xff\0\n'}
    expected={k:dict(data=v) for k,v in values.items()}
    def packet(resources):
        buffer=io.BytesIO()
        with zipfile.ZipFile(buffer,'w') as archive:
            for k,v in resources.items():archive.writestr(k,v)
        return buffer.getvalue()
    if bundle.archive_resources(packet(values),expected)!=values:raise ValueError('Original mixed/binary bytes changed')
    altered=dict(values);altered['mixed.txt']=values['mixed.txt'].replace(b'\r\n',b'\n')
    try:bundle.archive_resources(packet(altered),expected)
    except ValueError as error:
        if 'differs from raw Git blob' not in str(error):raise
    else:raise ValueError('EOL mutation accepted')
    altered=dict(values);altered['binary.bin']+=b'\0'
    try:bundle.archive_resources(packet(altered),expected)
    except ValueError as error:
        if 'differs from raw Git blob' not in str(error):raise
    else:raise ValueError('Binary mutation accepted')
    return dict(originalMixedEolAndBinaryPreserved=True,eolMutationRefused=True,binaryMutationRefused=True)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--commit',required=True);parser.add_argument('--out',required=True);args=parser.parse_args()
    commit=git('rev-parse','--verify',args.commit+'^{commit}').decode().strip()
    prefix=(ROOT/args.out).resolve();allowed=(ROOT/'output/art-review').resolve()
    if not prefix.is_relative_to(allowed) or prefix==allowed:raise ValueError('Choose a new output/art-review prefix')
    report_path=Path(str(prefix)+'.autocrlf-check.json')
    targets=[Path(str(prefix)+'-autocrlf-'+v) for v in ['true','false']]
    if report_path.exists() or any(p.exists() or p.with_suffix('.zip').exists() for p in targets):raise ValueError('Preserve existing outputs; choose a new prefix')
    original_config=config_snapshot()
    algorithm=git('rev-parse','--show-object-format').decode().strip();refs=tree_ids(commit);checks=[]
    negative=fixtures()
    for value,target in zip(['true','false'],targets):
        env=dict(os.environ);count=int(env.get('GIT_CONFIG_COUNT','0'))
        env.update({'GIT_CONFIG_COUNT':str(count+1),'GIT_CONFIG_KEY_'+str(count):'core.autocrlf','GIT_CONFIG_VALUE_'+str(count):value})
        if git('config','--bool','--get','core.autocrlf',env=env).decode().strip()!=value:raise ValueError('Ambient config override not observed')
        run=subprocess.run([sys.executable,'-B',str(Path(bundle.__file__).resolve()),'--commit',commit,'--out',str(target.relative_to(ROOT))],cwd=ROOT,env=env,capture_output=True,text=True)
        Path(str(target)+'.log').write_text(run.stdout+run.stderr,encoding='utf-8',newline='\n')
        if run.returncode:raise ValueError('Export failed under autocrlf='+value)
        result=verify_pack(target,commit,refs,algorithm);result['ambientCoreAutocrlf']=value;checks.append(result)
        print(json.dumps(dict(ambientCoreAutocrlf=value,rawGitResources=result['rawGitResources'],selectorReferenceHashes=result['selectorReferenceHashes'],zipSha256=result['zipSha256'])),flush=True)
    if checks[0]['resourceHashes']!=checks[1]['resourceHashes'] or targets[0].with_suffix('.zip').read_bytes()!=targets[1].with_suffix('.zip').read_bytes():raise ValueError('Ambient config changes pack bytes')
    if original_config!=config_snapshot():raise ValueError('Repository config changed')
    report=dict(result='pass',sourceCommit=commit,exporterSha256=sha(Path(bundle.__file__).read_bytes()),independentObjectIdAlgorithm=algorithm,
        ambientTrueFalseResourcesAndZipByteIdentical=True,repositoryConfigUnchanged=True,negativeCases=negative,
        checks=[{k:v for k,v in r.items() if k!='resourceHashes'} for r in checks],retainedHelpers=[])
    report_path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(report))

if __name__=='__main__':main()
