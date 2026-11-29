"""Source/actual-export/module/support evidence, separate from SDK proof."""
from pathlib import Path
import copy,hashlib,json,math,sys
import numpy as np
from build import ROOT,SRC,LIB,CFG,dump,sha,vec,rotation
from scene_io import read_scene
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from check_authoring import flat_triangles,full_support,clear_segment,require,negative,protected_source_checks,validate_transform
from build_catalogue import resolve_aliases

EPS=1e-6
def read(path):return json.loads(path.read_text(encoding='utf-8'))


def same_lane(a,b):
    require(a['clearWidthM']==b['clearWidthM'] and a['clearHeightM']==b['clearHeightM'],'Incompatible guaranteed lane dimensions')


def front_normal(port):
    require(port['normal']=={'x':0,'y':-1},'Declared front port must have outward cardinal -y normal')


def semantic_guards(index,catalogue):
    forms={f['archetypeId']:f for f in index['archetypes']}
    bindings={b['contentId']:b for b in index['contentBindings']}
    expected={'TheGaugeHouse':('dry-service-cell.gauge-flat','TheCatchbasin'),
              'TheSumpVault':('dry-service-cell.sump-vaulted','DeepHub')}
    for content,(fid,target) in expected.items():
        form=forms[fid];b=bindings[content]
        require([p['portId'] for p in form['ports']]==['port.return'],'Only the demonstrated return may be a typed service-cell walk port')
        route=next(e for e in catalogue['exits'] if e['fromContentId']==content and e['toContentId']==target)
        require(b['portBindings']==[{'sourceExitId':route['exitId'],'portId':'port.return'}],'Original ordinary return association lost')
    gauge=(ROOT/'art-source/room-illustrations/source-passages/L1-TheGaugeHouse.twee').read_text(encoding='utf-8')
    sump=(ROOT/'art-source/room-illustrations/source-passages/L4-TheSumpVault.twee').read_text(encoding='utf-8')
    require('a high slot of a window' in gauge and 'through the back hatch' in gauge,'Original Gauge slot/hatch source evidence missing')
    require('dry stone cell above the waterline' in sump,'Original raised dry Sump source evidence missing')
    hatch=next(e for e in catalogue['exits'] if e['fromContentId']=='TheGaugeHouse' and e['toContentId']=='TheJunctionVault')
    require(hatch['conditions']==[],'Do not invent a locked source hatch')
    require(any(u['code']=='UNSUPPORTED_STANDING_HATCH' and u['sourceExitIds']==[hatch['exitId']] for u in index['unresolved']),'Hatch route must remain explicitly physically unbound')
    require(not any(v['sourceExitId']==hatch['exitId'] for v in bindings['TheGaugeHouse']['portBindings']),'Hatch cannot bind a nonexistent standing port')
    require(any(u['code']=='UNBUILT_RAISED_DRY_APPROACH' and u['contentIds']==['TheSumpVault'] for u in index['unresolved']),'Unbuilt dry-above-water approach must remain explicit')


def validate_profile(p,index):
    out=ROOT/'assets/room-archetypes'/p['profileId'];handoff=read(out/'authoring.json')
    geo=read(out/'geometry.json');form=read(out/'archetype.json');production=read(out/'production-mesh.json')['meshes']
    require(form==next(a for a in index['archetypes'] if a['archetypeId']==form['archetypeId']),'Combined index changed actual measured form/ports')
    doc,actual=read_scene(out/'production.gltf');native={m['id']:m for m in production}
    require(set(actual)==set(native)=={s['sourceId'] for s in geo['sourceElements']},'Query/glTF/native source IDs disagree')
    max_error=0
    for mid,m in native.items():
        g=actual[mid];points=np.asarray(m['vertices']);faces=np.asarray(m['triangles']);norm=np.asarray(m['normals'])
        error=float(np.max(np.abs(points-g['vertices'])));max_error=max(max_error,error)
        require(error<EPS and np.array_equal(faces,g['triangles']),'Actual glTF/native mesh disagreement')
        require(np.max(np.abs(norm-g['normals']))<EPS and np.max(np.abs(np.asarray(m['uv'])-g['uv']))<EPS,'Actual UV/normal disagreement')
        fn=np.cross(points[faces[:,1]]-points[faces[:,0]],points[faces[:,2]]-points[faces[:,0]])
        require(np.min(np.linalg.norm(fn,axis=1))>1e-10 and np.min(np.sum(fn*norm[faces[:,0]],axis=1))>0,'Degenerate/inward exported mesh')
        _,weld=np.unique(np.round(points,8),axis=0,return_inverse=True);f=weld[faces]
        edges=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1)
        _,counts=np.unique(edges,axis=0,return_counts=True);require(np.all(counts==2),'Open individual construction component')
    for blocker in handoff['blockers']:
        mid=blocker['sourceMeshIds'][0];require(blocker['bounds']==native[mid]['bounds'],'Blocker not construction-linked conservative native AABB')
    triangles=flat_triangles(handoff['supports'],actual)
    anchors={a['anchorId']:a for a in form['anchors']};port=form['ports'][0]
    front_normal(port)
    require(port['clearWidthM']==1 and port['clearHeightM']==2,'Guaranteed lane changed without new physical evidence')
    a=vec(anchors['approach.return']['position']);centre=vec(anchors['standing.centre']['position']);seam=vec(port['position'])
    r=port['clearWidthM']/2;h=port['clearHeightM'];f=p['floorH'];front=-p['clearLengthM']/2
    require(abs(f-geo['floors'][0]['surfaceH'])<EPS and len(geo['floors'])==1,'Physical floor/datum changed')
    require(abs(seam[1]-(front-.2))<EPS and abs(a[1]-seam[1]-.55)<EPS,'Outer wall seam/inward pad changed')
    require(full_support([a[0]-r,a[1]-r,a[0]+r,a[1]+r],triangles),'Full declared-lane approach square unsupported')
    named=next(s for s in handoff['supports'] if s['id']==port['supportId'])
    require(a[0]-r>=named['bounds']['min']['x']-EPS and a[0]+r<=named['bounds']['max']['x']+EPS and
            a[1]-r>=named['bounds']['min']['y']-EPS and a[1]+r<=named['bounds']['max']['y']+EPS,'Approach exceeds named finite collar')
    for anchor in form['anchors']:
        if anchor['supportId'] is None:continue
        q=vec(anchor['position'])
        require(full_support([q[0]-.25,q[1]-.25,q[0]+.25,q[1]+.25],triangles),'Supported anchor has no complete body footprint')
        require(clear_segment(q,q,handoff['blockers'],.25,1.75),'Anchor ordinary body is obstructed')
    require(full_support([-r,min(a[1],centre[1])-r,r,max(a[1],centre[1])+r],triangles),'Complete corridor not triangle-backed')
    for x,y in [(a,centre),(centre,a),(a,seam),(seam,a)]:
        require(clear_segment(x,y,handoff['blockers'],.25,1.75),'Ordinary body continuous sweep blocked')
        require(clear_segment(x,y,handoff['blockers'],r,h),'Full declared width/height continuous sweep blocked')
    # Only the shell-owned part of the seam envelope is supported here.
    require(full_support([-r,seam[1],r,a[1]+r],triangles),'Shell-owned approach/seam support gap')
    require(not full_support([-r,seam[1]-r,r,seam[1]+r],triangles),'Unmated port unexpectedly has exterior support')
    require(min(s['bounds']['min']['y'] for s in handoff['supports'])>=seam[1]-EPS,'Floor projects outside wall across unbuilt approach/water')
    for feature in handoff['sourceFeatures']:
        if feature['featureId'] in ['back-hatch','daylight-slot']:require(feature['travelPortId'] is None,'Visual feature invented a travel port')
    if p['levelId']=='L4':
        require(form['ports']==[port] and all(s['surfaceH']==.6 for s in handoff['supports']),'Sump must be single-entry/dry above comparison datum')
        require(not any(s['surfaceH']==0 for s in handoff['supports']),'Flood reference invented support')
    require(all(z['contents']==[] for z in form['reservedZones']),'Reserved zones cannot supply items/effects')
    # Minimum projected arch ceiling over the exact declared lane, on native cap
    # triangles. This is separate from the highest centre/crown measurement.
    portal=[m for m in production if m['id'].startswith('entry.portal.')]
    min_low=10.
    for m in portal:
        b=m['bounds']
        if b['min']['x']<r and b['max']['x']>-r:min_low=min(min_low,b['min']['h']-f)
    require(min_low>=h-EPS and h<2.2,'Lane headroom cannot use centre crown instead of full-width minimum')
    lod=read(out/'complexity.json')
    require(.28<=lod['productionFraction']<=.36,'Measured simplification no longer near one third')
    manifest=read(out/'visual-manifest.json');require(manifest['queryGeometry']['sha256']==sha(out/'geometry.json'),'Query/visual identity link drift')
    for ref in manifest['files']:require(sha(ROOT/ref['path'])==ref['sha256'],'Reachable visual/source bytes changed')
    gltf=read(out/'production.gltf')
    runtime=[out/'production.gltf']+[(out/e['uri']).resolve() for e in gltf['buffers']+gltf['images']]
    require(manifest['runtimeVisualFiles']==[dict(path=x.relative_to(ROOT).as_posix(),sha256=sha(x)) for x in runtime],
            'Exact runtime visual closure must include every glTF buffer/image independently of editable source')
    negative_cases=[]
    removed=[s for s in handoff['supports'] if s['id']!=port['supportId']]
    negative_cases.append(negative('missing-return-collar',lambda:require(full_support([-r,a[1]-r,r,a[1]+r],flat_triangles(removed,actual)),'Missing endpoint support')))
    negative_cases.append(negative('unmated-seam-as-standing-landing',lambda:require(full_support([-r,seam[1]-r,r,seam[1]+r],triangles),'No outboard support')))
    for name,lo,hi in [('thin-blocker',f,f+1.9),('above-body-below-declared-lane',f+1.85,f+1.95)]:
        y=(a[1]+centre[1])/2
        blocked=handoff['blockers']+[{'bounds':{'min':dict(x=-.6,y=y,h=lo),'max':dict(x=.6,y=y+.0001,h=hi)}}]
        if name.startswith('above-body'):require(clear_segment(a,centre,blocked,.25,1.75),'High fixture must still clear ordinary body')
        negative_cases.append(negative(name,lambda b=blocked:require(clear_segment(a,centre,b,r,h),'Full lane continuous sweep hit thin/low obstacle')))
    if p['levelId']=='L4':
        fake=copy.deepcopy(handoff['supports']);fake[0]['surfaceH']=0;fake[0]['bounds']['min']['h']=0;fake[0]['bounds']['max']['h']=0
        negative_cases.append(negative('flood-reference-as-floor',lambda:flat_triangles(fake,actual)))
    turns=[]
    for q in range(4):
        matrix=rotation(q);validate_transform(matrix)
        aa=matrix@a;tt=[(np.column_stack([t,np.zeros(3)])@matrix.T)[:,:2] for t in triangles]
        require(full_support([aa[0]-r,aa[1]-r,aa[0]+r,aa[1]+r],tt),'Proper rotated full pad unsupported')
        turns.append(q)
    report=dict(profileId=p['profileId'],contentId=p['contentId'],result='pass',
          sourceTriangles=lod['source']['triangles'],productionTriangles=lod['production']['triangles'],productionFraction=lod['productionFraction'],
          productionMeshes=len(production),supports=len(handoff['supports']),blockers=len(handoff['blockers']),
          ordinaryBody={'radiusM':.25,'heightM':1.75},declaredLane={'widthM':2*r,'heightM':h},
          physicalAperture={'widthM':1.4,'crownAboveFloorM':2.2,'conservativeHeadroomAcrossFullLaneM':min_low},
          actualExportMaximumPositionErrorM=max_error,exportToleranceM=EPS,areaToleranceM2=1e-5,
          properQuarterTurns=turns,negativeCases=negative_cases,
          limits=['Artist actual-export support/clearance evidence, not installed SDK motion or a certified provider.',
                  'Seam is not an isolated landing; no supported exterior/neighbor or water floor supplied.',
                  'Shared modules are genuinely reused; the complete room profiles remain different geometries.'])
    dump(out/'authoring-check.json',report)
    return report,handoff,triangles,actual,doc


def build():
    index=read(ROOT/'assets/room-archetypes/catalogue-v2.json');catalogue=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json')
    require(hashlib.sha256((ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n')).hexdigest()==selection['catalogue']['sha256'],'Generated source catalogue identity changed')
    source=read(SRC/'source-art-catalogue.json');base_source=read(ROOT/'art-source/room-archetypes/source-art-catalogue.json')
    require(len(index['contentBindings'])==187 and len(index['archetypes'])==3 and len(index['materialProfiles'])==9,'Combined coverage/form/profile mismatch')
    require(source['passageDispositions']==base_source['passageDispositions'] and len(source['passageDispositions'])==245,'Original source dispositions changed')
    selected={s['contentId']:s for s in selection['selected']}
    for e in source['entries']:
        before=next(x for x in base_source['entries'] if x['contentId']==e['contentId'])
        require(e['sourceConstraint']==before['sourceConstraint'] and e['acceptedArtInterpretation']==before['acceptedArtInterpretation'],'Original source/art/QA changed')
        for ref in [selected[e['contentId']]['image'],selected[e['contentId']]['record']]:require(sha(ROOT/ref['path'])==ref['sha256'],'Original selected media/record bytes changed')
        require(sha(ROOT/selected[e['contentId']]['source']['snapshotPath'])==selected[e['contentId']]['source']['passageSha256'],'Original source snapshot bytes changed')
    aliases={a['contentId']:a['targetContentId'] for a in source['directAliasDeclarations']}
    roots=resolve_aliases(set(selected),aliases);require(roots['TheVentMouth']['aliasChain']==['TheVentMouth','TheNineVents','TheVentField'],'Transitive alias lost')
    protected_source_checks(source,catalogue,selected);semantic_guards(index,catalogue)
    results=[validate_profile(p,index) for p in CFG['profiles']]
    reuse=read(LIB/'reuse.json');require(len(reuse['commonModuleIds'])==7,'Expected seven genuinely shared module types')
    blob=(LIB/'production.bin').read_bytes();common=[]
    for module in reuse['commonGeometry']:
        for part in module['parts']:
            lo,hi=part['byteRange'];expected=hashlib.sha256(blob[lo:hi]).hexdigest()
            require(expected==part['geometrySha256'],'Shared primitive byte hash changed')
            observed=[]
            for report,h,tri,actual,doc in results:
                ids=[k for k,m in actual.items() if m['moduleId']==module['moduleId'] and k.endswith('.'+part['meshId'])]
                require(bool(ids),'A claimed common module is absent from a profile')
                for k in ids:
                    m=actual[k];require(m['geometrySha256']==expected,'Profile references a different shared geometry')
                    prim=doc['meshes'][m['node']['mesh']]['primitives'][0]
                    for ai in list(prim['attributes'].values())+[prim['indices']]:
                        accessor=doc['accessors'][ai];view=doc['bufferViews'][accessor['bufferView']]
                        require(view['buffer']==0 and lo<=view['byteOffset'] and view['byteOffset']+view['byteLength']<=hi,'Not the claimed exact shared buffer range')
                observed.append(len(ids))
            common.append(dict(moduleId=module['moduleId'],meshId=part['meshId'],geometrySha256=expected,profileInstanceCounts=observed))
    negatives=[]
    for name,mutate in [('invented-slot-port',lambda i:next(f for f in i['archetypes'] if f['archetypeId']=='dry-service-cell.gauge-flat')['ports'].append({'portId':'port.daylight'})),
                        ('invented-standing-hatch-binding',lambda i:next(b for b in i['contentBindings'] if b['contentId']=='TheGaugeHouse')['portBindings'].append({'sourceExitId':'TheGaugeHouse:exit:0','portId':'port.hatch'})),
                        ('sump-second-exit',lambda i:next(f for f in i['archetypes'] if f['archetypeId']=='dry-service-cell.sump-vaulted')['ports'].append({'portId':'port.back'}))]:
        bad=copy.deepcopy(index);mutate(bad);negatives.append(negative(name,lambda b=bad:semantic_guards(b,catalogue)))
    negatives.append(negative('mirror',lambda:validate_transform(np.diag([-1.,1.,1.]))))
    negatives.append(negative('scale',lambda:validate_transform(np.diag([2.,2.,2.]))))
    # Geometry compatibility fixture, not a source route between levels. Align
    # floors explicitly; Sump's comparison datum transforms with its whole form.
    r0,h0,t0,a0,d0=results[0];r1,h1,t1,a1,d1=results[1]
    first_port=h0['archetype']['ports'][0];second_port=h1['archetype']['ports'][0];same_lane(first_port,second_port)
    for name,key,value in [('incompatible-port-width','clearWidthM',.75),('incompatible-port-height','clearHeightM',2.4)]:
        bad=copy.deepcopy(second_port);bad[key]=value
        negatives.append(negative(name,lambda p=bad:same_lane(first_port,p)))
    bad_normal=copy.deepcopy(first_port);bad_normal['normal']={'x':0,'y':1}
    negatives.append(negative('inward-normal-on-front-boundary',lambda:front_normal(bad_normal)))
    p0=vec(h0['archetype']['ports'][0]['position']);p1=vec(h1['archetype']['ports'][0]['position']);rot=rotation(2);translation=p0-rot@p1
    support_union=t0+[(np.column_stack([t,np.full(3,CFG['profiles'][1]['floorH'])])@rot.T+translation)[:,:2] for t in t1]
    require(full_support([p0[0]-.5,p0[1]-.5,p0[0]+.5,p0[1]+.5],support_union),'Two-profile assembled seam union unsupported')
    n0=np.array([0,-1,0]);n1=rot@np.array([0,-1,0]);require(np.max(np.abs(n0+n1))<EPS,'Mate normals do not oppose')
    other_blockers=[]
    for blocker in h1['blockers']:
        lo=vec(blocker['bounds']['min']);hi=vec(blocker['bounds']['max'])
        corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@rot.T+translation
        other_blockers.append({'bounds':{'min':dict(zip(['x','y','h'],corners.min(0).tolist())),'max':dict(zip(['x','y','h'],corners.max(0).tolist()))}})
    combined_blockers=h0['blockers']+other_blockers
    start=vec(next(a for a in h0['archetype']['anchors'] if a['anchorId']=='approach.return')['position'])
    end=rot@vec(next(a for a in h1['archetype']['anchors'] if a['anchorId']=='approach.return')['position'])+translation
    require(clear_segment(start,end,combined_blockers,.5,2.0) and clear_segment(end,start,combined_blockers,.5,2.0),'Mixed-profile full-height seam sweep blocked')
    # No positive-volume blocker overlap: touching faces at the seam are allowed.
    for first in h0['blockers']:
        lo0=vec(first['bounds']['min']);hi0=vec(first['bounds']['max'])
        for second in other_blockers:
            lo1=vec(second['bounds']['min']);hi1=vec(second['bounds']['max'])
            require(not np.all(np.minimum(hi0,hi1)-np.maximum(lo0,lo1)>EPS),'Mated blockers positively overlap')
    wrong_translation=translation.copy();wrong_translation[2]=0
    negatives.append(negative('mate-without-explicit-floor-alignment',lambda:require(np.max(np.abs(p0-(rot@p1+wrong_translation)))<EPS,'Mated floor/port heights differ')))
    source_floors=read(SRC/'accepted-first-shell-files.json')
    for ref in source_floors['files']:require(sha(ROOT/ref['path'])==ref['sha256'],'Frozen accepted first-shell file changed')
    report=dict(schemaVersion=1,result='pass',profiles=[r[0] for r in results],
          sourceCoverage={'canonicalEntries':187,'originalDispositions':245,'directAliases':len(aliases),'protectedRelations':len(index['relations'])},
          sharedConstruction={'moduleTypes':7,'primitiveRangesProved':len(common),'proof':common,'scaleOrMirrorUsed':False},
          geometryMateFixture={'kind':'test-only mixed-profile compatibility, not campaign/source connection',
              'quarterTurnOfSecond':2,'secondTranslation':dict(zip(['x','y','h'],translation.tolist())),
              'commonPhysicalFloor':'floor.service-fixture','seamFullSquareSupported':True,'full1x2mLaneSweepBothDirections':True,
              'localFloorMappings':[{'profileId':p['profileId'],'localFloorId':'floor.'+p['profileId'],'assemblyFloorId':'floor.service-fixture','physicalSurfaceH':0} for p in CFG['profiles']],
              'warning':'No logical GaugeHouse/SumpVault route is created; original return targets remain different and outside approaches unbound.'},
          frozenAcceptedFirstShellFilesUnchanged=len(source_floors['files']),negativeCases=negatives,
          limits=['This is measured authoring evidence. Public C6 schema validation is separate; installed SDK/body motion and campaign assembly are not proved.',
                  'Original rest/automatic loot/source conditions/actions are retained unchanged and not executed by these shells.'])
    dump(LIB/'authoring-check.json',report)
    print(json.dumps({'result':'pass','profiles':2,'sharedModuleTypes':7,'sharedPrimitiveRanges':len(common),
         'profileNegativeCases':sum(len(r[0]['negativeCases']) for r in results),'sourceTransformNegativeCases':len(negatives),
         'frozenFirstShellFiles':len(source_floors['files'])}))


if __name__=='__main__':build()
