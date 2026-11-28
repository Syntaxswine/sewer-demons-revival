"""Measured construction handoff, separate from the C6 normalized index schema."""
from pathlib import Path
import json
from build_shell import ROOT, SRC, OUT, CFG, bounds, dump, sha, pt


def build():
    data=json.loads((OUT/'production-mesh.json').read_text(encoding='utf-8'))
    meshes=data['meshes']
    supports=[]
    blockers=[]
    for m in meshes:
        if m['id'].startswith('floor.'):
            b=m['bounds']
            supports.append(dict(id='support.'+m['id'][6:],floorId='floor.dry-bay',surfaceH=0,
                bounds={'min':pt(b['min']['x'],b['min']['y'],0),'max':pt(b['max']['x'],b['max']['y'],0)},
                sourceMeshIds=[m['id']],authoredConstructionIds=[m['constructionId']]))
        else:
            blockers.append(dict(id='blocker.'+m['id'],bounds=m['bounds'],
                sourceMeshIds=[m['id']],authoredConstructionIds=[m['constructionId']]))
    ports=[]
    anchors=[dict(anchorId='standing.centre',role='standing',position=pt(0,0,0),supportId='support.central'),
             dict(anchorId='story.inside-return',role='story',position=pt(0,-2,0),supportId='support.central'),
             dict(anchorId='item-reserved.left-shelf',role='item-reserved',position=pt(-1.5,0,0),supportId='support.left'),
             dict(anchorId='item-reserved.right-shelf',role='item-reserved',position=pt(1.5,0,0),supportId='support.right')]
    for name,sign in [('return',-1),('far',1)]:
        anchors.append(dict(anchorId=f'approach.{name}',role='standing',position=pt(0,sign*3.45,0),
                            supportId=f'support.{name}-collar'))
        ports.append(dict(portId=f'port.{name}',kind='walk',position=pt(0,sign*4,0),
             outwardNormal=pt(0,sign,0),clearWidthM=1,clearHeightM=2.4,
             supportId=f'support.{name}-collar',approachAnchorId=f'approach.{name}',
             collarExtent={'min':pt(-.8,min(sign*2.8,sign*4),-.15),'max':pt(.8,max(sign*2.8,sign*4),0)},
             allowedMateProfile='flat-dry-standing-collar-v1',
             matingStatus='unbound until matched; outer edge is not an isolated landing centre'))
    geometry=dict(schemaVersion=1,profile='artist-measured-construction-v1',geometryId='dry-masonry-vaulted-bay-v1',
        units='metres',coordinateFrame='right-handed native x,y,h; +y far door; floor centre origin',
        bounds=bounds([v for m in meshes for v in m['vertices']]),
        bodyProfile={'id':'human-standing-175-v1','heightM':1.75,'radiusM':.25,'supportFootprint':'square'},
        floors=[{'id':'floor.dry-bay','surfaceH':0,'narrativeLevelIsNotPhysicalFloor':True}],
        constructions=[dict(id=m['constructionId'],meshId=m['id'],bounds=m['bounds'],
                            triangleCount=len(m['triangles'])) for m in meshes],
        supports=supports,blockers=blockers,ports=ports,anchors=anchors,
        reservedZones=[dict(zoneId=f'empty-shelf.{side}',role='item-reserved',
            bounds={'min':pt(x0,-2.3,0),'max':pt(x1,2.3,1.6)},supportId='support.'+side,
            contents='none; reserve only, no item or source effect implemented')
            for side,x0,x1 in [('left',-1.9,-1.1),('right',1.1,1.9)]],
        sourceRouteEligibility=[
            dict(contentId='TheLimeVault',sourceExitId='TheLimeVault:exit:1',portId='port.return',
                 targetContentId='TheChokedArch',status='authoring-proposal; no native route binding',
                 sourceConstraint='Near RETURN; separate from far door'),
            dict(contentId='TheLimeVault',sourceExitId='TheLimeVault:exit:0',portId='port.far',
                 targetContentId='TheDeadLetterDrain',status='authoring-proposal; no native route binding',
                 sourceConstraint='FAR door beyond shelves; not a second near return')],
        matingRule={'plane':'outer collar edge y=-4 or +4','ownedCollar':'complete finite floor up to seam',
                    'sharedPhysicalFloorRequired':True,'automaticTrimOrWallCut':False,
                    'sourceStoryTriggerIsSeparate':True,'unmatchedCrossing':'refuse',
                    'approachSetbackM':.55,'fullDeclaredLaneSquareM':1},
        visualGeometry={'meshJson':{'path':str((OUT/'production-mesh.json').relative_to(ROOT)).replace('\\','/'),'sha256':sha(OUT/'production-mesh.json')},
                        'gltf':{'path':str((OUT/'production.gltf').relative_to(ROOT)).replace('\\','/'),'sha256':sha(OUT/'production.gltf')},
                        'binary':{'path':str((OUT/'production.bin').relative_to(ROOT)).replace('\\','/'),'sha256':sha(OUT/'production.bin')}},
        limits=['This construction record precedes C6 normalization; it is not an installed provider.',
                'Conservative per-construction blocker boxes enclose actual mesh; no whole-vault filled box.',
                'Only finite floor panel triangles supply support. Outside collars, water, void and picture pixels do not.',
                'The shell is EMPTY. Reserved anchors/zones grant no items, stock, actors, actions, machinery or source effects.',
                'Self-mate is a geometry fixture, not two LimeVaults, source rewiring or a campaign adoption.'])
    dump(OUT/'authoring.json',geometry)
    print(json.dumps({'supports':len(supports),'blockers':len(blockers),'ports':len(ports),
                      'anchors':len(anchors),'emptyReservedZones':2}))


if __name__=='__main__': build()
