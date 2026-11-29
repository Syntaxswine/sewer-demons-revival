"""A5 source/mesh/finite-support evidence. Not a public SDK motion substitute."""
from pathlib import Path
import copy
import hashlib
import json
import math
import numpy as np
from build_shell import ROOT, SRC, OUT, CFG, dump, sha
from build_catalogue import resolve_aliases, CONTENT_DIGEST, ART_COMMIT

EPS=1e-6


def read(path):return json.loads(path.read_text(encoding='utf-8'))
def vector(p):return np.array([p[k] for k in ['x','y','h']],dtype=float)
def native_bounds(rec):return vector(rec['min']),vector(rec['max'])
def require(ok,message):
    if not ok:raise ValueError(message)


def source_catalogue_identity(raw,expected):
    require(hashlib.sha256(raw.replace(b'\r\n',b'\n')).hexdigest()==expected,'Source catalogue changed')


def protected_source_checks(design,cat,selected):
    """Valid identifiers alone cannot certify a protected local relationship."""
    relations={r['relationId']:r for r in design['relations']}
    entries={e['contentId']:e for e in design['entries']}
    expected={'l4.choir-stair':{'TheDrownedChoir','TheSunkenStair'},
              'l4.chapel-well':{'TheSunkenChapel','TheDeepWell'}}
    for rid,ids in expected.items():
        require(rid in relations and set(relations[rid]['contentIds'])==ids and len(relations[rid]['contentIds'])==2,
                'Source relationship conflates Choir/Stair with separate Chapel/Well: '+rid)
    def source_text(content):return (ROOT/selected[content]['source']['snapshotPath']).read_text(encoding='utf-8')
    require("Behind the drowned choir's altar" in source_text('TheSunkenStair'),'Original behind-Choir-altar evidence missing')
    require('A well, sunk in the chapel floor' in source_text('TheDeepWell'),'Original chapel-floor well evidence missing')
    require('<<goto "TheDeepWell">>' in source_text('TheSunkenChapel') and '<<goto "TheSunkenStair">>' not in source_text('TheSunkenChapel'),
            'Original Chapel destination evidence changed')
    pairs=[('TheDrownedChoir','TheSunkenStair'),('TheSunkenStair','TheDrownedChoir'),
           ('TheSunkenChapel','TheDeepWell'),('TheDeepWell','TheSunkenChapel'),
           ('TheWheel','TheGames'),('TheWheel','TheLostAndFound')]
    evidence=[]
    for a,b in pairs:
        exits=[e for e in cat['exits'] if e['fromContentId']==a and e['toContentId']==b]
        require(bool(exits),'Source directed exit relationship missing: '+a+' -> '+b)
        evidence.append({'fromContentId':a,'toContentId':b,'sourceExitIds':[e['exitId'] for e in exits]})
    wheel=source_text('TheWheel')
    require('wheel of fortune' in wheel and "row's end" in wheel,'Original gambling-station evidence missing')
    require(entries['TheWheel']['formFamilyId']=='frontage-niche-canopy','Wheel gambling station is not a vertical navigation link')
    return dict(originalSourceCommit=design['entries'][0]['sourceConstraint']['source']['commit'],
                exactSelectedSourceRefs={k:selected[k]['source'] for k in ['TheDrownedChoir','TheSunkenStair','TheSunkenChapel','TheDeepWell','TheWheel']},
                directedSourceEdges=evidence,
                distinctions=['Choir altar -> SunkenStair; return Choir',
                              'Separate Chapel floor -> DeepWell; return Chapel; no new alias',
                              'Wheel-of-fortune frontage at Games row end; no vertical navigation capability'])


def read_gltf(path):
    doc=read(path)
    blob=(path.parent/doc['buffers'][0]['uri']).read_bytes()
    def acc(i):
        a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
        d={5126:'<f4',5125:'<u4'}[a['componentType']]
        n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
        data=np.frombuffer(blob,dtype=d,count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0))
        return data.reshape(a['count'],n)
    result={}
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        require(not any(k in node for k in ['scale','rotation','translation','matrix']),'Unexpected export transform')
        p=doc['meshes'][node['mesh']]['primitives'][0]
        pos=acc(p['attributes']['POSITION'])[:,[0,2,1]]*np.array([1,-1,1])
        normal=acc(p['attributes']['NORMAL'])[:,[0,2,1]]*np.array([1,-1,1])
        result[node['name']]={'vertices':pos,'triangles':acc(p['indices']).reshape(-1,3),
                              'normals':normal,'uv':acc(p['attributes']['TEXCOORD_0'])}
    return result


def clip_polygon(poly,axis,value,keep_greater):
    if not poly:return []
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        aa=a[axis]-value;bb=b[axis]-value
        inside_a=aa>=-1e-12 if keep_greater else aa<=1e-12
        inside_b=bb>=-1e-12 if keep_greater else bb<=1e-12
        if inside_a:out.append(a)
        if inside_a!=inside_b:
            t=aa/(aa-bb);out.append(a+(b-a)*t)
    return out


def clipped_area(tri,rect):
    poly=[np.array(p,dtype=float) for p in tri]
    for axis,limit,greater in [(0,rect[0],True),(0,rect[2],False),(1,rect[1],True),(1,rect[3],False)]:
        poly=clip_polygon(poly,axis,limit,greater)
    if len(poly)<3:return 0.
    p=np.array(poly);return abs(float(np.dot(p[:,0],np.roll(p[:,1],-1))-np.dot(p[:,1],np.roll(p[:,0],-1))))/2


def flat_triangles(supports,meshes):
    triangles=[]
    for support in supports:
        lo,hi=native_bounds(support['bounds'])
        h=support['surfaceH']
        require(abs(lo[2]-h)<EPS and abs(hi[2]-h)<EPS,'Support bounds not at surface height')
        local=[]
        for mid in support['sourceMeshIds']:
            require(mid in meshes,'Missing source mesh '+mid)
            m=meshes[mid]
            for f in m['triangles']:
                t=np.asarray(m['vertices'])[f]
                if np.max(np.abs(t[:,2]-h))<EPS and np.cross(t[1]-t[0],t[2]-t[0])[2]>EPS:
                    local.append(t[:,:2])
        # Exact clipped planar area, not a handful of samples or a large AABB.
        rect=[lo[0],lo[1],hi[0],hi[1]]
        area=sum(clipped_area(t,rect) for t in local)
        require(abs(area-(hi[0]-lo[0])*(hi[1]-lo[1]))<1e-5,'Support rectangle not fully backed by flat source triangles')
        triangles.extend(local)
    return triangles


def full_support(rect,triangles):
    area=(rect[2]-rect[0])*(rect[3]-rect[1])
    return abs(sum(clipped_area(t,rect) for t in triangles)-area)<1e-5


def segment_hit(a,b,lo,hi):
    """Continuous slab interval; very thin blockers cannot fall between samples."""
    first,last=0.,1.
    for k in range(3):
        d=b[k]-a[k]
        if abs(d)<1e-12:
            if not lo[k]+1e-9<a[k]<hi[k]-1e-9:return False
        else:
            t0,t1=(lo[k]-a[k])/d,(hi[k]-a[k])/d
            if t0>t1:t0,t1=t1,t0
            first=max(first,t0);last=min(last,t1)
            if first>=last-1e-10:return False
    return first<last


def clear_segment(a,b,blockers,radius=.25,height=1.75):
    for blocker in blockers:
        lo,hi=native_bounds(blocker['bounds'])
        lo=lo-np.array([radius,radius,height]);hi=hi+np.array([radius,radius,0])
        if segment_hit(np.asarray(a),np.asarray(b),lo,hi):return False
    return True


def matrix(turn):
    c,s=[(1,0),(0,1),(-1,0),(0,-1)][turn]
    return np.array([[c,-s,0],[s,c,0],[0,0,1]],dtype=float)


def validate_transform(m):
    require(m.shape==(3,3) and any(np.array_equal(m,matrix(i)) for i in range(4)) and abs(np.linalg.det(m)-1)<EPS,
            'Only proper declared quarter turns; no mirror/scale')


def transformed_triangles(triangles,m,t):
    return [(np.column_stack([p,np.zeros(3)])@m.T+t)[:,:2] for p in triangles]


def validate_mate(p,q,anchor_a,anchor_b,transform,t,triangles):
    validate_transform(transform)
    require(p['clearWidthM']==q['clearWidthM'] and p['clearHeightM']==q['clearHeightM'],'Incompatible port clearances')
    require(np.max(np.abs(vector(p['position'])-(transform@vector(q['position'])+t)))<EPS,'Port planes do not meet')
    require(np.max(np.abs(vector(p['outwardNormal'])+transform@vector(q['outwardNormal'])))<EPS,'Port normals not opposing')
    require(p['allowedMateProfile']==q['allowedMateProfile'],'Incompatible mate profiles')
    all_tri=triangles+transformed_triangles(triangles,transform,t)
    pos=vector(p['position']);r=p['clearWidthM']/2
    require(full_support([pos[0]-r,pos[1]-r,pos[0]+r,pos[1]+r],all_tri),'Assembled seam missing full lane support')


def negative(name,fn):
    try:fn()
    except (ValueError,AssertionError):return dict(case=name,result='refused')
    raise ValueError('Negative did not refuse: '+name)


def check():
    design=read(SRC/'source-art-catalogue.json');sel=read(ROOT/'source/room-art-selection.json')
    cat=read(ROOT/'source/catalogue.json');cov=read(ROOT/sel['coverage']['path'])
    require(design['catalogueDigest']==CONTENT_DIGEST and design['artSelectionCommit']==ART_COMMIT,'Catalogue/selection identity drift')
    raw_catalogue=(ROOT/'source/catalogue.json').read_bytes()
    source_catalogue_identity(raw_catalogue,sel['catalogue']['sha256'])
    lf=raw_catalogue.replace(b'\r\n',b'\n')
    source_catalogue_identity(lf,sel['catalogue']['sha256'])
    source_catalogue_identity(lf.replace(b'\n',b'\r\n'),sel['catalogue']['sha256'])
    require(len(design['entries'])==187 and {e['contentId'] for e in design['entries']}=={p['contentId'] for p in cat['places']},'187 coverage mismatch')
    require(len(design['realmProfiles'])==9 and len(design['formFamilies'])==7,'Realm/form family count drift')
    old_dispositions={x['passageId']:x for x in cov['passageDispositions']}
    require(len(design['passageDispositions'])==245,'245 disposition mismatch')
    passages={p['passageId']:p for p in cat['passages']}
    require(set(old_dispositions)==set(passages),'Source passage inventory mismatch')
    for d in design['passageDispositions']:
        original={k:v for k,v in d.items() if k!='a5PhysicalDisposition'}
        require(original==old_dispositions[d['passageId']],'Original disposition changed')
        require(d['sourceClassification']==passages[d['passageId']]['classification'] and d['source']==passages[d['passageId']]['source'],'Source passage classification/span/digest changed')
    require(design['unresolvedDynamicExits']==cat['unresolved'],'Dynamic exit ledger changed')
    aliases={e['contentId']:e['targetContentId'] for e in design['directAliasDeclarations']}
    roots=resolve_aliases({e['contentId'] for e in design['entries']},aliases)
    require(roots['TheVentMouth']['aliasChain']==['TheVentMouth','TheNineVents','TheVentField'],'Transitive vent identity lost')
    selected={x['contentId']:x for x in sel['selected']}
    source_guards=protected_source_checks(design,cat,selected)
    for e in design['entries']:
        old=selected[e['contentId']]
        require(e['sourceConstraint']['source']==old['source'],'Source reference changed')
        for field in ['image','record']:
            ref=e['acceptedArtInterpretation'][field]
            require(ref==old[field] and sha(ROOT/ref['path'])==ref['sha256'],'Original image/record byte identity changed')
        require(sha(ROOT/old['source']['snapshotPath'])==old['source']['passageSha256'],'Original source snapshot changed')
        require(e['alias']=={'directTargetContentId':aliases.get(e['contentId']),**roots[e['contentId']]},'Alias chain drift')
    a=read(OUT/'authoring.json');prod=read(OUT/'production-mesh.json');source=read(SRC/'source-mesh.json')
    visual=read(OUT/'visual-manifest.json')
    require(visual['queryGeometry']['sha256']==sha(OUT/'geometry.json'),'Visual/query identity link changed')
    for ref in visual['files']:
        require(sha(ROOT/ref['path'])==ref['sha256'],'Actual visual/source artifact hash changed')
    norm=read(ROOT/'assets/room-archetypes/catalogue-v1.json')
    require(norm['catalogueDigest']==CONTENT_DIGEST and len(norm['contentBindings'])==187,'C6-shaped index identity/coverage changed')
    require(norm['archetypes'][0]['geometryRef']['sha256']==sha(OUT/'geometry.json'),'C6-shaped index geometry hash changed')
    require(norm['archetypes'][0]['reservedZones'] and all(z['contents']==[] for z in norm['archetypes'][0]['reservedZones']),'Reserved zones must remain empty')
    require(norm['archetypes'][0]['ports']==[{**{k:p[k] for k in ['portId','kind','position','clearWidthM','clearHeightM','supportId','approachAnchorId']},'normal':{k:p['outwardNormal'][k] for k in ['x','y']}} for p in a['ports']],'Port shape conversion changed measurements')
    json_meshes={m['id']:m for m in prod['meshes']};gltf=read_gltf(OUT/'production.gltf')
    require(set(gltf)==set(json_meshes),'glTF/native mesh IDs differ')
    for mid,m in json_meshes.items():
        g=gltf[mid];p=np.asarray(m['vertices']);f=np.asarray(m['triangles']);n=np.asarray(m['normals'])
        require(np.max(np.abs(p-g['vertices']))<EPS and np.array_equal(f,g['triangles']),'glTF/native triangle disagreement')
        require(np.max(np.abs(n-g['normals']))<EPS and np.max(np.abs(np.asarray(m['uv'])-g['uv']))<EPS,'UV/normal export disagreement')
        fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
        require(np.min(np.linalg.norm(fn,axis=1))>1e-9,'Degenerate production triangle')
        require(np.min(np.sum(fn*n[f[:,0]],axis=1))>0,'Inward export triangle')
        _,weld=np.unique(np.round(p,8),axis=0,return_inverse=True)
        wf=weld[f]
        edges=np.sort(np.concatenate([wf[:,[0,1]],wf[:,[1,2]],wf[:,[2,0]]]),axis=1)
        _,counts=np.unique(edges,axis=0,return_counts=True)
        require(np.all(counts==2),'Open/nonmanifold individual production component')
        b0,b1=native_bounds(m['bounds'])
        require(np.max(np.abs(p.min(axis=0)-b0))<EPS and np.max(np.abs(p.max(axis=0)-b1))<EPS,'Construction bound differs from mesh')
    require(len(a['supports'])==5 and len(a['blockers'])==178,'Unexpected proxy partition')
    for b in a['blockers']:
        mids=b['sourceMeshIds'];require(len(mids)==1,'Ambiguous blocker source')
        require(b['bounds']==json_meshes[mids[0]]['bounds'],'Blocker is not conservative exact construction AABB')
    tri=flat_triangles(a['supports'],gltf)
    require(full_support([-.5,-3.95,.5,3.95],tri),'Continuous full-lane support is incomplete')
    anchors={x['anchorId']:x for x in a['anchors']}
    supports={x['id']:x for x in a['supports']}
    for anchor in a['anchors']:
        p=vector(anchor['position']);r=.25
        require(anchor['supportId'] in supports and full_support([p[0]-r,p[1]-r,p[0]+r,p[1]+r],tri),'Anchor missing body support')
        require(clear_segment(p,p,a['blockers']),'Anchor body blocked')
    for p in a['ports']:
        n=vector(p['outwardNormal']);require(abs(np.linalg.norm(n)-1)<EPS and n[2]==0,'Port normal must be horizontal unit')
        an=anchors[p['approachAnchorId']];v=vector(an['position']);r=p['clearWidthM']/2
        require(full_support([v[0]-r,v[1]-r,v[0]+r,v[1]+r],tri),'Approach missing declared full-lane square')
        b0,b1=native_bounds(supports[an['supportId']]['bounds'])
        require(np.all(v[:2]-r>=b0[:2]-EPS) and np.all(v[:2]+r<=b1[:2]+EPS),'Approach square exceeds named support')
        require(abs(np.dot(vector(p['position'])-v,n)-.55)<EPS,'Incorrect seam/approach setback')
        require(clear_segment(v,vector(p['position']),a['blockers'],r,p['clearHeightM']),'Declared-width/height lane blocked before geometric seam')
    start=vector(anchors['approach.return']['position']);end=vector(anchors['approach.far']['position'])
    require(clear_segment(start,end,a['blockers']) and clear_segment(end,start,a['blockers']),'Actual-body continuous sweep blocked')
    lane_radius=min(p['clearWidthM'] for p in a['ports'])/2
    lane_height=min(p['clearHeightM'] for p in a['ports'])
    require(clear_segment(start,end,a['blockers'],lane_radius,lane_height) and clear_segment(end,start,a['blockers'],lane_radius,lane_height),
            'Declared width/height lane continuous sweep blocked')
    # Fixture only: two same forms meet with no positive-volume floor overlap.
    ports={p['portId']:p for p in a['ports']}
    validate_mate(ports['port.far'],ports['port.return'],anchors['approach.far'],anchors['approach.return'],matrix(0),np.array([0,8,0]),tri)
    for aa in json_meshes.values():
        lo0,hi0=native_bounds(aa['bounds'])
        for bb in json_meshes.values():
            lo1,hi1=native_bounds(bb['bounds']);lo1=lo1+[0,8,0];hi1=hi1+[0,8,0]
            require(not np.all(np.minimum(hi0,hi1)-np.maximum(lo0,lo1)>EPS),'Self-mate positive-volume overlap')
    turns=[]
    for k in range(4):
        m=matrix(k);validate_transform(m)
        rt=transformed_triangles(tri,m,np.zeros(3))
        p=m@np.array([0,4,0]);both=rt+transformed_triangles(tri,m,m@np.array([0,8,0]))
        require(full_support([p[0]-.5,p[1]-.5,p[0]+.5,p[1]+.5],both),'Rotated assembled seam support failed')
        turns.append({'quarterTurn':k,'determinant':1,'seamFullSquareSupported':True})
    total_source=sum(len(m['triangles']) for m in source['meshes']);total_prod=sum(len(m['triangles']) for m in prod['meshes'])
    require(.30<=total_prod/total_source<=.36,'Simplification no longer near one third')
    require(read(OUT/'complexity.json')['source']['triangles']==total_source,'Complexity report mismatch')
    negatives=[]
    conflated=copy.deepcopy(design)
    next(r for r in conflated['relations'] if r['relationId']=='l4.choir-stair')['contentIds'].append('TheSunkenChapel')
    negatives.append(negative('valid-ID-choir-chapel-conflation',lambda:protected_source_checks(conflated,cat,selected)))
    wrong_well=copy.deepcopy(design)
    next(r for r in wrong_well['relations'] if r['relationId']=='l4.chapel-well')['contentIds']=['TheSunkenChapel','TheSunkenStair']
    negatives.append(negative('valid-ID-chapel-well-misdirection',lambda:protected_source_checks(wrong_well,cat,selected)))
    vertical_wheel=copy.deepcopy(design)
    next(e for e in vertical_wheel['entries'] if e['contentId']=='TheWheel')['formFamilyId']='vertical-link'
    negatives.append(negative('gambling-wheel-as-vertical-navigation',lambda:protected_source_checks(vertical_wheel,cat,selected)))
    changed=lf.replace(b'TheLimeVault',b'TheLimeVaultChanged',1)
    require(changed!=lf,'Content mutation probe did not mutate')
    negatives.append(negative('actual-catalogue-content-drift',lambda:source_catalogue_identity(changed,sel['catalogue']['sha256'])))
    negatives.append(negative('alias-cycle',lambda:resolve_aliases(set(roots),{**aliases,'TheVentField':'TheVentMouth'})))
    negatives.append(negative('alias-missing-target',lambda:resolve_aliases(set(roots),{**aliases,'TheVentMouth':'NotASourcePlace'})))
    negatives.append(negative('mirror',lambda:validate_transform(np.diag([-1.,1.,1.]))))
    negatives.append(negative('scale',lambda:validate_transform(np.diag([2.,2.,2.]))))
    removed=[s for s in a['supports'] if s['id']!='support.far-collar']
    negatives.append(negative('missing-endpoint-support',lambda:require(full_support([-.5,2.95,.5,3.95],flat_triangles(removed,gltf)),'Missing full-width endpoint support')))
    false_height=copy.deepcopy(a['supports']);false_height[0]['surfaceH']=.05
    negatives.append(negative('support-height-not-mesh',lambda:flat_triangles(false_height,gltf)))
    bad=copy.deepcopy(ports['port.return']);bad['clearWidthM']=.75
    negatives.append(negative('incompatible-port-width',lambda:validate_mate(ports['port.far'],bad,anchors['approach.far'],anchors['approach.return'],matrix(0),np.array([0,8,0]),tri)))
    for name,h0,h1 in [('thin-blocker',0,1.9),('insufficient-headroom',1.7,1.71)]:
        bs=a['blockers']+[{'bounds':{'min':dict(x=-.8,y=.013,h=h0),'max':dict(x=.8,y=.0131,h=h1)}}]
        negatives.append(negative(name,lambda bs=bs:require(clear_segment(start,end,bs),'Continuous sweep hit thin/low blocker')))
    negatives.append(negative('unmated-seam-is-not-landing',lambda:require(full_support([-.5,3.5,.5,4.5],tri),'No support beyond unbound seam')))
    high_obstacle=a['blockers']+[{'bounds':{'min':dict(x=-.6,y=.013,h=2.0),'max':dict(x=.6,y=.0131,h=2.1)}}]
    require(clear_segment(start,end,high_obstacle,.25,1.75),'Above-body fixture unexpectedly obstructs ordinary body')
    negatives.append(negative('body-clear-but-declared-lane-height-blocked',
        lambda:require(clear_segment(start,end,high_obstacle,lane_radius,lane_height),'Blocker above body still violates declared 2.4m lane headroom')))
    result=dict(schemaVersion=1,profile='artist-authoring-check-v1',result='pass',
        sourceArt={'canonicalEntries':187,'passageDispositions':245,'realmProfiles':9,'formFamilies':7,'directAliases':15,'sourceImagesAndRecordsChecked':187},
        geometry={'sourceTriangles':total_source,'productionTriangles':total_prod,'productionFraction':total_prod/total_source,
                  'productionMeshes':len(prod['meshes']),'supports':5,'blockers':178,'ports':2,'anchors':6,'emptyReservedZones':2},
        evidence={'cataloguePortability':'Actual LF and CRLF forms pass the declared generated-catalogue-crlf-to-lf-v1 policy; a changed canonical ID refuses. Immutable original source/media/record bytes are not normalized.',
                  'flatSupport':'Exact clipped triangle area over finite non-overlapping panels',
                  'clearance':'Continuous slab sweep with expanded conservative construction blockers, both directions; standard actor and full1m lane',
                  'export':'All native positions/normals/UVs/triangles compared with decoded exported glTF; determinant+1 conversion once',
                  'mate':'Two-shell empty fixture, outer collars butt; full square on assembled support union at all four proper turns; no source route adoption'},
        sourceRelationshipGuards=source_guards,
        envelopes={'ordinaryBody':{'radiusM':.25,'heightM':1.75},'declaredLane':{'radiusM':lane_radius,'heightM':lane_height},
                   'approachToSeamUsesEachPortDeclaredHeight':True,'fullCorridorChecksBothDirections':True},
        transforms=turns,negativeCases=negatives,
        limits=['This authoring checker is not Nautilus, not actual SDK motion and not a replacement provider.',
                'A single measured prototype and self-mate fixture do not demonstrate reuse across source locations or a whole campaign.',
                'Unmatched seams and all source route bindings remain unavailable until independently adopted.',
                'No items, cast, source effects, special routes or renderer/playability claims.'])
    dump(OUT/'authoring-check.json',result)
    print(json.dumps({'result':'pass','entries':187,'dispositions':245,'productionTriangles':total_prod,'negativeCases':len(negatives),'transforms':4}))


if __name__=='__main__':check()
