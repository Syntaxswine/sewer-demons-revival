"""Two C6-shaped query profiles plus explicit source/visual authoring handoffs."""
import copy,json
from build import ROOT,SRC,LIB,CFG,dump,sha,pt,bounds


def source_data():
    selection=json.loads((ROOT/'source/room-art-selection.json').read_text(encoding='utf-8'))
    catalogue=json.loads((ROOT/'source/catalogue.json').read_text(encoding='utf-8'))
    return selection,catalogue


def source_exit(catalogue,content,target):
    candidates=[e for e in catalogue['exits'] if e['fromContentId']==content and e['toContentId']==target]
    if len(candidates)!=1:raise ValueError('Expected one exact original source exit: '+content+' -> '+target)
    return candidates[0]


def profile_handoff(p,selection,catalogue):
    out=ROOT/'assets/room-archetypes'/p['profileId']
    production=json.loads((out/'production-mesh.json').read_text(encoding='utf-8'))['meshes']
    ref=next(e for e in selection['selected'] if e['contentId']==p['contentId'])
    f=p['floorH'];front=-p['clearLengthM']/2;back=p['clearLengthM']/2
    floor_id='floor.'+p['profileId']
    supports=[];blockers=[]
    for m in production:
        if m['role']=='floor':
            b=m['bounds'];name='support.'+m['id']
            supports.append(dict(id=name,floorId=floor_id,surfaceH=f,
               bounds={'min':pt(b['min']['x'],b['min']['y'],f),'max':pt(b['max']['x'],b['max']['y'],f)},
               sourceMeshIds=[m['id']]))
        else:blockers.append(dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceMeshIds=[m['id']]))
    def support_at(x,y):
        return next(s['id'] for s in supports if s['bounds']['min']['x']-1e-8<=x<=s['bounds']['max']['x']+1e-8 and s['bounds']['min']['y']-1e-8<=y<=s['bounds']['max']['y']+1e-8)
    collar=next(s for s in supports if s['id'].startswith('support.floor.return-collar.'))
    anchors=[dict(anchorId='approach.return',role='standing',position=pt(0,front+.35,f),supportId=collar['id']),
             dict(anchorId='story.centre',role='story',position=pt(0,0,f),supportId=support_at(0,0)),
             dict(anchorId='standing.centre',role='standing',position=pt(0,0,f),supportId=support_at(0,0)),
             dict(anchorId='item-reserved.left',role='item-reserved',position=pt(-1.1,.35,f),supportId=support_at(-1.1,.35))]
    features=[]
    if p['levelId']=='L1':
        anchors += [dict(anchorId='landmark.daylight-slot',role='landmark',position=pt(-1.5,0,f+2.225),supportId=None),
                    dict(anchorId='landmark.back-hatch',role='landmark',position=pt(0,back-.35,f),supportId=support_at(0,back-.35))]
        hatch=source_exit(catalogue,p['contentId'],'TheJunctionVault')
        features=[dict(featureId='daylight-slot',kind='nonroute-visual-opening',bounds={'min':pt(-1.7,-.8,f+2.05),'max':pt(-1.5,.8,f+2.4)},
                       sourceExitId=None,travelPortId=None,reason='High slot provides light in original prose, not a source exit or body-support plane.'),
                  dict(featureId='back-hatch',kind='provisional-blind-recess',bounds={'min':pt(-.55,back,f+.2),'max':pt(.55,back+.2,f+2.3)},
                       recessDepthM=.12,sourceExitId=hatch['exitId'],sourceTarget='TheJunctionVault',travelPortId=None,
                       reason='Source unconditional route retained. Provisional recess/cap is not a source lock; standing traversal/neighbor support is unbuilt. No typed walk port or portBinding.')]
    else:
        features=[dict(featureId='unbuilt-flood-reference',kind='comparison-datum-only',h=0,
                       sourceExitId=None,travelPortId=None,reason='Floor is proposed h+.6 above local comparison datum; no water mesh/support, DeepHub floor, external apron or realm elevation inferred.')]
    port=dict(portId='port.return',kind='walk',position=pt(0,front-.2,f),normal={'x':0,'y':-1},
              clearWidthM=1.,clearHeightM=2.,supportId=collar['id'],approachAnchorId='approach.return')
    reserved=[dict(zoneId='empty-source-contents.left',role='item-reserved',
                   bounds={'min':pt(-1.4,-.3,f),'max':pt(-.9,min(back-.2,1.1),f+1.25)},contents=[])]
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',
        bounds=bounds([v for m in production for v in m['vertices']]),floors=[dict(floorId=floor_id,surfaceH=f)],
        sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in production],
        supports=[{**{k:s[k] for k in ['id','floorId','surfaceH','bounds']},'sourceIds':s['sourceMeshIds']} for s in supports],
        blockers=[{**{k:b[k] for k in ['id','bounds']},'sourceIds':b['sourceMeshIds']} for b in blockers])
    dump(out/'geometry.json',geo)
    archetype=dict(archetypeId='dry-service-cell.'+('gauge-flat' if p['levelId']=='L1' else 'sump-vaulted'),revision=1,
          levelIds=[p['levelId']],referenceContentIds=[p['contentId']],
          geometryRef={'path':(out/'geometry.json').relative_to(ROOT).as_posix(),'sha256':sha(out/'geometry.json')},
          allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface','accent'] if p['levelId']=='L1' else ['structure','surface'],
          ports=[port],anchors=anchors,reservedZones=reserved,
          limits=['New authored measurements, not image-derived scale or accepted native gameplay.',
                  'Single ordinary return seam at outer front wall; full1m by2m lane verified separately from arch crown2.2m.',
                  'Collar/inward pad stays in dry structure. No support beyond wall, across water or in unbuilt neighbor.',
                  'No item, instrument, bench, cot, stock, actor, source rest/loot/effect or special behavior is supplied.',
                  'Query geometry hash and actual shared-buffer visual manifest remain separate identities.',
                  'Whole-room profile differs; shared fixed-size construction does not authorize resizing or a universal reskin.']+
                 (['Back hatch is a provisional recess/landmark with original route physically unbound; no typed standing walk port and no source lock.','High daylight slot is nonroute.'] if p['levelId']=='L1' else
                  ['Dry floor+.6 and flood0 are proposed local datums, not a L4 floor index or DeepHub support.']))
    dump(out/'archetype.json',archetype)
    return_exit=source_exit(catalogue,p['contentId'],p['ordinaryReturnTarget'])
    handoff=dict(schemaVersion=1,profile='artist-service-cell-authoring-v1',contentId=p['contentId'],levelId=p['levelId'],
       proposedMeasurements=p,queryGeometry=archetype['geometryRef'],archetype=archetype,
       supports=supports,blockers=blockers,sourceFeatures=features,
       originalSelectedArt=ref,
       sourceExitAssociations=[dict(sourceExitId=return_exit['exitId'],targetContentId=p['ordinaryReturnTarget'],portId='port.return',
          status='authoring eligibility only; physical neighbor/route remains unbound')]+
          ([dict(sourceExitId=hatch['exitId'],targetContentId='TheJunctionVault',portId=None,status='UNSUPPORTED_STANDING_HATCH; unconditional source route retained')] if p['levelId']=='L1' else []),
       physicalAperture={'shape':'arch','widthM':1.4,'springAboveFloorM':1.9,'crownAboveFloorM':2.2,
                         'guaranteedRectangularLaneWidthM':1.,'guaranteedRectangularLaneHeightM':2.,
                         'planeY':front-.2,'approachY':front+.35,'setbackM':.55},
       constructionManifest={'path':(out/'construction.json').relative_to(ROOT).as_posix(),'sha256':sha(out/'construction.json')},
       limits=archetype['limits'])
    dump(out/'authoring.json',handoff)
    # Bind all visual bytes and editable source independently of the query JSON.
    gltf=json.loads((out/'production.gltf').read_text(encoding='utf-8'))
    paths=[out/'production.gltf',out/'production-mesh.json',out/'production.obj',out/'materials.mtl',out/'construction.json',
           out/'authoring.json',SRC/p['profileId']/'source-mesh.json',SRC/p['profileId']/'source.obj',SRC/p['profileId']/'materials.mtl',
           SRC/'construction.json',LIB/'modules.json',LIB/'reuse.json',SRC/'materials/paint-source.json',
           ROOT/'tools/art/room-archetypes/service_cells/build.py']
    paths += [(out/e['uri']).resolve() for e in gltf['buffers']+gltf['images']]
    prefix='gauge' if p['levelId']=='L1' else 'sump'
    paths += [SRC/'materials'/f'{prefix}-{r}.svg' for r in ['wall','floor']+(['hatch','ceiling'] if prefix=='gauge' else [])]
    paths=list(dict.fromkeys(paths))
    visual=dict(schemaVersion=1,profile='artist-query-visual-handoff-v1',archetypeId=archetype['archetypeId'],revision=1,
         queryGeometry=archetype['geometryRef'],selectedArt=ref,
         visualEntry=(out/'production.gltf').relative_to(ROOT).as_posix(),
         files=[dict(path=x.relative_to(ROOT).as_posix(),sha256=sha(x)) for x in paths],
         runtimeVisualFiles=[dict(path=x.relative_to(ROOT).as_posix(),sha256=sha(x)) for x in [out/'production.gltf']+[(out/e['uri']).resolve() for e in gltf['buffers']+gltf['images']]],
         instancePolicy='Exact shared buffer; proper rigid node transformations. No scale/mirror. Native-to-glTF (x,h,-y) once.',
         sourceIdsMeaning='Query sourceIds are actual glTF node names after declared transforms; each names a bound shared module or unique construction.',
         limits=['Query-only geometryRef is not a visual hash; exact visual reproduction must bind this entire graph and all reachable buffers/images.',
                 'No installed SDK proof, outside approach, item/cast/source-effect or runtime adoption.'])
    dump(out/'visual-manifest.json',visual)
    return archetype,handoff


def build():
    selection,catalogue=source_data();forms=[];handoffs=[]
    for p in CFG['profiles']:
        form,h=profile_handoff(p,selection,catalogue);forms.append(form);handoffs.append(h)
    base=json.loads((ROOT/'assets/room-archetypes/catalogue-v1.json').read_text(encoding='utf-8'))
    combined=copy.deepcopy(base);combined['libraryVersion']='a5.2-service-cells-1'
    combined['evidence']={'kind':'authored-candidate','label':'Accepted LimeVault plus two measured shared-construction service-cell candidates; native/provider adoption separate','authoringCommit':None}
    combined['archetypes']+=forms
    for p,form,h in zip(CFG['profiles'],forms,handoffs):
        binding=next(b for b in combined['contentBindings'] if b['contentId']==p['contentId'])
        binding.update(status='archetype',archetypeId=form['archetypeId'],storyAnchorId='story.centre',
            reason='Separately measured service-cell candidate using exact shared modules; enclosure/unsupported source approaches remain profile-specific.',
            portBindings=[dict(sourceExitId=h['sourceExitAssociations'][0]['sourceExitId'],portId='port.return')])
    combined['unresolved']=[u for u in combined['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and set(u['contentIds'])&{'TheGaugeHouse','TheSumpVault'})]
    early=next(u for u in combined['unresolved'] if u['code']=='A5_EARLY_ONE_SHELL')
    early.update(code='A5_THREE_FORM_CHECKPOINT',reason='Three measured profiles including two service cells share seven real fixed-size construction module types. Whole-profile compatibility, campaign placement and installed SDK remain separate.')
    for h in handoffs:
        for a in h['sourceExitAssociations']:
            hatch=a['portId'] is None
            combined['unresolved'].append(dict(unresolvedId='service.'+h['contentId']+'.'+a['sourceExitId'].split(':')[-1],
               contentIds=[h['contentId']],sourceExitIds=[a['sourceExitId']],
               code='UNSUPPORTED_STANDING_HATCH' if hatch else 'UNBUILT_RAISED_DRY_APPROACH' if h['levelId']=='L4' else 'UNBUILT_CATCHBASIN_APPROACH',
               reason='Original unconditional hatch route retained; provisional recess is not a source lock. No typed walk port/neighbor support.' if hatch else
                      'Return source identity retained; local collar ends at wall. Neighbor support/approach is unbuilt, with no external/water floor supplied.'))
    combined['relations'] += [dict(relationId='service.gauge-boundaries',kind='ordering',contentIds=['TheGaugeHouse','TheCatchbasin','TheJunctionVault'],
        passageIds=['TheGaugeHouse','TheCatchbasin','TheJunctionVault'],evidence='Original0f3451f layer1 GaugeHouse passage: ordinary return Catchbasin; distinct back hatch JunctionVault; high daylight slot is not a route. Exact refs in service-cell authoring manifest.'),
        dict(relationId='service.sump-dry-return',kind='ordering',contentIds=['TheSumpVault','DeepHub'],passageIds=['TheSumpVault','DeepHub'],
        evidence='Original0f3451f layer4 SumpVault: dry stone cell above waterline, sole return DeepHub. Proposed local floor+.6/flood0 is not source metre data, realm elevation or a supplied wet approach.')]
    dump(ROOT/'assets/room-archetypes/catalogue-v2.json',combined)
    source=copy.deepcopy(json.loads((ROOT/'art-source/room-archetypes/source-art-catalogue.json').read_text(encoding='utf-8')))
    source['assignmentCommit']=CFG['assignmentCommit']
    for p,form in zip(CFG['profiles'],forms):
        e=next(e for e in source['entries'] if e['contentId']==p['contentId'])
        e['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason='Measured service-cell candidate; exact common module geometry with distinct roof/openings and explicitly unbound approaches.',profileRef={'path':(ROOT/'assets/room-archetypes'/p['profileId']/'authoring.json').relative_to(ROOT).as_posix(),'sha256':sha(ROOT/'assets/room-archetypes'/p['profileId']/'authoring.json')})
    source['counts']['proposedMeasuredForms']=3;source['counts']['bindingStatuses'].update(archetype=3,**{'requires-special':166})
    source['unresolved']=[u for u in source['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and u['contentId'] in ['TheGaugeHouse','TheSumpVault'])]
    source['limits']=[('Accepted LimeVault plus two empty service-cell profiles are measured; other forms remain proposals, special or protected A2.' if v.startswith('Only the empty LimeVault shell') else v) for v in source['limits']]
    for proposal in source['initialMeasuredFormPlan']:
        if proposal['proposalId']=='small-dry-flat-service-cell':
            proposal.update(proposalId='dry-service-cell-modules',stage='measured-two-distinct-profiles',
                decision='Gauge flat enclosure/high slot/provisional hatch and Sump vaulted blind cell use exact shared fixed-size module geometry with different native profiles and unbuilt approaches.')
    selected={s['contentId']:s for s in selection['selected']}
    for rel in combined['relations'][-2:]:
        source['relations'].append(dict(relationId=rel['relationId'],kind=rel['kind'],contentIds=rel['contentIds'],
            authority='original source constraint; proposed service-cell measurements remain separate',constraint=rel['evidence'],nativeBinding='outside approaches unbound',
            evidence=[dict(contentId=c,source=selected[c]['source'],selectedImage=selected[c]['image'],selectedRecord=selected[c]['record']) for c in rel['contentIds']]))
    source['serviceCellScope']={'sharedModuleReuse':(LIB/'reuse.json').relative_to(ROOT).as_posix(),'newProfiles':[p['profileId'] for p in CFG['profiles']],
                              'boundaryDiagnostics':[u for u in combined['unresolved'] if u['unresolvedId'].startswith('service.')],
                              'note':'Frozen accepted first-shell ledger remains unchanged; this is a new combined source/art measurement view. Original source/QA/dispositions/aliases retained.'}
    dump(SRC/'source-art-catalogue.json',source)
    print(json.dumps({'combinedForms':3,'contentBindings':len(combined['contentBindings']),'protectedRelations':len(combined['relations']),
                      'unboundServiceSourceExits':[a['sourceExitId'] for h in handoffs for a in h['sourceExitAssociations']]}))


if __name__=='__main__':build()
