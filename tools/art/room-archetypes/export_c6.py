"""Export only the fixed C6 public record shape; no dependency on its checkout."""
from pathlib import Path
import json
from build_shell import ROOT,SRC,OUT,dump,sha
from build_catalogue import CONTENT_DIGEST,ART_COMMIT

SCHEMA_COMMIT='64bf7b604477cab02cc2fc391df6005d0a1998e5'


def build():
    design=json.loads((SRC/'source-art-catalogue.json').read_text(encoding='utf-8'))
    authored=json.loads((OUT/'authoring.json').read_text(encoding='utf-8'))
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',
             bounds=authored['bounds'],floors=[dict(floorId=f['id'],surfaceH=f['surfaceH']) for f in authored['floors']],
             sourceElements=[dict(sourceId=c['meshId'],kind='mesh') for c in authored['constructions']],
             supports=[dict(id=s['id'],floorId=s['floorId'],surfaceH=s['surfaceH'],bounds=s['bounds'],sourceIds=s['sourceMeshIds']) for s in authored['supports']],
             blockers=[dict(id=b['id'],bounds=b['bounds'],sourceIds=b['sourceMeshIds']) for b in authored['blockers']])
    dump(OUT/'geometry.json',geo)
    ports=[]
    for p in authored['ports']:
        ports.append({**{k:p[k] for k in ['portId','kind','position','clearWidthM','clearHeightM','supportId','approachAnchorId']},
                      'normal':{k:p['outwardNormal'][k] for k in ['x','y']}})
    form=dict(archetypeId='dry-masonry-vaulted-bay',revision=1,levelIds=['L3'],referenceContentIds=['TheLimeVault'],
        geometryRef={'path':str((OUT/'geometry.json').relative_to(ROOT)).replace('\\','/'),'sha256':sha(OUT/'geometry.json')},
        allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=authored['anchors'],
        reservedZones=[dict(zoneId=z['zoneId'],role=z['role'],bounds=z['bounds'],contents=[]) for z in authored['reservedZones']],
        limits=['Artist-authored candidate; dimensions are new proposed metres, not recovered image scale.',
                'EMPTY shell. No unique shelves/stock/items, inhabitants, machinery, gates or source effects.',
                'Generic return/far collars are geometric seams; original story exits/triggers require separate source-specific binding.',
                'Unmatched ports are unbound. Supported inward anchors are not permission to cross an unsupported seam.',
                'Only L3 LimeVault is proposed here. No incompatible GaugeHouse/SumpVault/PumpRoom assignment.',
                'Authoring checks and a two-copy geometry fixture do not certify public SDK motion, actual source-location reuse or a whole map.'])
    bindings=[]
    for e in design['entries']:
        m=e['proposedMeasurement'];is_lime=e['contentId']=='TheLimeVault'
        bindings.append(dict(contentId=e['contentId'],passageIds=e['passageIds'],
             physicalLocationId=e['alias']['directTargetContentId'] or e['contentId'],
             archetypeId=m['archetypeId'],status=m['status'],reason=m['reason'],
             storyAnchorId='story.inside-return' if is_lime else None,
             portBindings=[{'sourceExitId':x['sourceExitId'],'portId':x['portId']} for x in authored['sourceRouteEligibility']] if is_lime else []))
    relations=[]
    for r in design['relations']:
        kind='return-side' if r['kind']=='return-side-approach' else r['kind']
        if r['relationId']=='l5.native':kind='protected-bundle'
        relations.append(dict(relationId=r['relationId'],kind=kind,contentIds=r['contentIds'],passageIds=r['contentIds'],
              evidence=r['authority']+': '+r['constraint']+' Exact source/image/record byte references: art-source/room-archetypes/source-art-catalogue.json#'+r['relationId']))
    unresolved=[]
    byid={e['contentId']:e for e in design['entries']}
    for i,e in enumerate(design['unresolved']):
        content=e['contentId'];src=byid[content]['sourceConstraint']
        unresolved.append(dict(unresolvedId=f'pending.{i:03d}.{content}',contentIds=[content],
            sourceExitIds=src['requiredSemanticExitIds'],code=e['code'],reason=e['reason']))
    for i,e in enumerate(design['unresolvedDynamicExits']):
        content=next((c['contentId'] for c in design['entries'] if e['passageId'] in c['passageIds']),None)
        unresolved.append(dict(unresolvedId=f'source.dynamic.{i:03d}',contentIds=[content] if content else [],
            sourceExitIds=[e['exitId']],code='SOURCE_DYNAMIC_EXIT_REQUIRES_HANDLER',
            reason='Original '+e['passageId']+' target expression '+e['expression']+' remains unresolved; no physical route invented.'))
    unresolved += [dict(unresolvedId='prototype.first-only',contentIds=['TheLimeVault'],sourceExitIds=[],
        code='A5_EARLY_ONE_SHELL',reason='One new measured candidate precedes the requested 3–6 initial forms. Genuine multi-location measured reuse remains unproved.'),
        dict(unresolvedId='native.floor-map',contentIds=['TheLimeVault'],sourceExitIds=[],
        code='INSTALLED_PROVIDER_UNPROVED',reason='Later assembled mates need explicit common physical-floor binding and independent public SDK motion proof; this record supplies neither.')]
    out=dict(schemaVersion=1,profile='room-archetypes-v1',libraryVersion='a5.1-early-2',
        catalogueDigest=CONTENT_DIGEST,artSelectionCommit=ART_COMMIT,
        evidence={'kind':'authored-candidate','label':'Artist A5.1 catalogue and A5.2 first empty LimeVault shell; not accepted native or installed provider','authoringCommit':None},
        materialProfiles=[dict(levelId=p['levelId'],profileId=p['profileId'],label=p['label'],roles=['structure','surface','accent','atmosphere']) for p in design['realmProfiles']],
        archetypes=[form],contentBindings=bindings,relations=relations,unresolved=unresolved)
    target=ROOT/'assets/room-archetypes/catalogue-v1.json'
    dump(target,out)
    dump(SRC/'schema-and-material-binding.json',dict(schemaVersion=1,
        publicSchemaCommit=SCHEMA_COMMIT,
        typesPath='packages/room-library/index.d.mts',
        schemaURL='https://github.com/Syntaxswine/sewer-demons-revival/blob/'+SCHEMA_COMMIT+'/packages/room-library/index.d.mts',
        artifact={'path':str(target.relative_to(ROOT)).replace('\\','/'),'sha256':sha(target)},
        geometry=form['geometryRef'],
        frameMapping={'authoring':'native x,y,h metres','gltf':'(x,h,-y), determinant+1 once','queryWorld':'owned by Coder; no A5 translation'},
        materialRoleBindings=[{'gltfMaterial':m,'roleId':r,'profileId':'old-masonry-lime'} for m,r in [('old-stone','structure'),('rib-stone','structure'),('dry-floor','surface')]],
        sourceArtReference='art-source/room-archetypes/source-art-catalogue.json',
        limits=['Only validateRoomGeometry and canonical helpers are public at this C6 checkpoint. Full library validation/assembly/installed SDK proof belongs to Coder.',
                'No self-referential current commit is invented. Fixed delivery SHA and geometry byte hashes establish the checkpoint.']))
    print(json.dumps({'schemaCommit':SCHEMA_COMMIT,'contentBindings':len(bindings),'forms':1,'relations':len(relations),'unresolved':len(unresolved),'geometrySha256':sha(OUT/'geometry.json')}))


if __name__=='__main__':build()
