"""Public individual C6 records and a separate, non-campaign authoring fixture."""
import copy,json
from build import ROOT,SRC,LIB,CFG,dump,sha,pt,bounds

PROPOSAL=ROOT/'assets/room-archetypes/proposals/l3-choke-bundle-v1.json'
PORT_EXITS={
 'TheChokedArch':{'TheChokedArch:exit:1':'counterweight','TheChokedArch:exit:3':'lime-return','TheChokedArch:exit:4':'great-sink'},
 'TheCounterweight':{'TheCounterweight:exit:0':'return'},
 'TheDeadLetterDrain':{'TheDeadLetterDrain:exit:0':'cistern','TheDeadLetterDrain:exit:1':'lime-far'}}

def read(p):return json.loads(p.read_text(encoding='utf-8'))
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))
def rotate(p,q,t=None):
    x,y,h=(p[k] for k in ['x','y','h']);a,b=[(x,y),(-y,x),(-x,-y),(y,-x)][q];t=t or pt(0,0,0)
    return pt(round(a+t['x'],9),round(b+t['y'],9),round(h+t['h'],9))

def one(p,selection,cat):
    out=ROOT/'assets/room-archetypes'/p['profileId'];construction=read(out/'construction.json')
    meshes=read(out/'production-mesh.json')['meshes'];selected=next(r for r in selection['selected'] if r['contentId']==p['contentId'])
    supports=[]
    for group in construction['floorGroups']:
        x0,y0,x1,y1=group['rect'];supports.append(dict(id=group['id'],floorId=p['localFloorId'],surfaceH=0.,
            bounds=dict(min=pt(x0,y0,0),max=pt(x1,y1,0)),sourceIds=group['sourceMeshIds']))
    blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in meshes if m['role']!='floor']
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',
        bounds=bounds([v for m in meshes for v in m['vertices']]),floors=[dict(floorId=p['localFloorId'],surfaceH=0.)],
        sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in meshes],supports=supports,blockers=blockers)
    dump(out/'geometry.json',geo)
    def support_at(a):
        return next(s['id'] for s in supports if all(s['bounds']['min'][k]-1e-8<=a[k]<=s['bounds']['max'][k]+1e-8 for k in ['x','y']))
    anchors=[dict(anchorId=name,role=role,position=p['standingCentre'],supportId=support_at(p['standingCentre'])) for name,role in [('story.centre','story'),('standing.centre','standing')]]
    ports=[];apertures=[]
    for d in p['doors']:
        pos=pt(d['coordinate'],d['centre'],0) if d['axis']=='x' else pt(d['centre'],d['coordinate'],0)
        n={'x':d['outwardSign'] if d['axis']=='x' else 0,'y':d['outwardSign'] if d['axis']=='y' else 0}
        inward=pt(round(pos['x']-.55*n['x'],9),round(pos['y']-.55*n['y'],9),0.)
        support='support.finite-margin' if p.get('sharedMarginSupport') else 'support.collar.'+d['id']
        anchors.append(dict(anchorId='approach.'+d['id'],role='standing',position=inward,supportId=support))
        ports.append(dict(portId='port.'+d['id'],kind='walk',position=pos,normal=n,clearWidthM=1.,clearHeightM=2.4,
            supportId=support,approachAnchorId='approach.'+d['id']))
        apertures.append(dict(portId='port.'+d['id'],axis=d['axis'],outerMatingPlane=pos,outward=n,
            physicalWidthM=d['physicalWidthM'],physicalSpringM=d['springM'],physicalCrownM=d['springM']+d['riseM'],
            guaranteedRectangularLane=dict(widthM=1.,heightM=2.4),collarRect=d['collar'],approachAnchorId='approach.'+d['id'],inwardSetbackM=.55,
            matePolicy='Outer complete collar edges butt without positive-volume floor/blocker overlap; full support uses assembled union and explicit evidence-floor mapping. Unmated seam is not a landing or source trigger.'))
    reserved=[];features=[]
    if p['contentId']=='TheChokedArch':
        low=p['lowBoundary'];a=low['standingApproach'];anchors.append(dict(anchorId='standing.low-approach',role='standing',position=a,supportId=support_at(a)))
        anchors.append(dict(anchorId='landmark.low-squeeze',role='landmark',position=pt(0,2.1,1.0),supportId=None))
        features.append(dict(featureId='low-squeeze',kind='below-standing-source-boundary',typedPortId=None,
            sourceExitIds=['TheChokedArch:exit:0','TheChokedArch:exit:2','TheCorkscrew:exit:1'],
            physicalOpening=low,states=[dict(sourceCondition=c,maxPhysicalCrownM=1.2,standingSupported=False,sourceEffectsImplemented=False) for c in ['$archCleared','not ($archCleared)']],
            reason='Cleared source state vents dead air and raises water; it does not make this authored choke standing-clear. Forced original route keeps its corruption effect. No Corkscrew support, water or body-mode provider.'))
        reserved.append(dict(zoneId='choke.state-clearance',role='clearance-reserved',bounds=dict(min=pt(-1.1,2.,0),max=pt(1.1,2.7,1.2)),contents=[]))
    elif p['contentId']=='TheCounterweight':
        reserved.append(dict(zoneId='counterweight.machine-state',role='clearance-reserved',bounds=p['machineReservation'],contents=[]))
        anchors.append(dict(anchorId='landmark.machine-reservation',role='landmark',position=pt(-.75,0,2.),supportId=None))
        features.append(dict(featureId='machine-state-reservation',kind='empty-unimplemented-source-mechanism',bounds=p['machineReservation'],
            sourceActionImplemented=False,sourceState='$archCleared',reason='Tall slot retained. Initial seized raised block/later lowered state, sluice, action and coins remain original source only; no rig, machinery or action supplied.'))
    else:
        reserved.append(dict(zoneId='drain.stagnant-volume',role='clearance-reserved',bounds=p['wetReservation'],contents=[]))
        anchors.append(dict(anchorId='landmark.water-margin',role='landmark',position=pt(1.5,0,0),supportId=None))
        features += [dict(featureId='terminal-face',kind='closed-terminal-wall',**p['terminalFace'],
             reason='Terminal stagnant drain has no onward opening through its far face.'),
          dict(featureId='return-side-overflow',kind='new-authored-return-side-hypothesis',portId='port.cistern',sourceExitId='TheDeadLetterDrain:exit:0',
             proposedCentreX=.75,measuredCentreX=.85,deltaM=.1,externalEndpointBound=False,
             reason='Approved+0.10m corner refinement. Finite dry footing and real jamb are measured locally; no new junction room or external Cistern support.'),
          dict(featureId='unknown-crawl-inlet',kind='unplaced-source-association',portId=None,
             sourceExitIds=['TheCrawl:exit:0','TheCrawlCleared:exit:0'],
             reason='Original directed inlet is retained without inventing its native location, support, standing clearance or a reverse Drain->Crawl route.')]
    limits=['New measured artist construction against accepted proposal, not image-recovered dimensions.',
      'Local floor IDs are local only. Assembly/native mappings remain null; the separate arrangement uses an explicitly named authoring evidence floor.',
      'Guaranteed lane1m x2.4m is separate from the real opening/crown, actor1.75m and isolated outer seam.',
      'Empty reservations only; no actor, unique item, machinery, source action, loot, rest, corruption or water/air effects execute.',
      'Actual query, mesh, UV and visual closure are separately checked. No installed SDK, campaign placement, story trigger or playability claim.']
    form=dict(archetypeId=p['archetypeId'],revision=1,levelIds=['L3'],referenceContentIds=[p['contentId']],
        geometryRef=ref(out/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],
        ports=ports,anchors=anchors,reservedZones=reserved,limits=limits)
    dump(out/'archetype.json',form)
    associations=[]
    for e in cat['exits']:
        if e['fromContentId']==p['contentId']:
            door=PORT_EXITS[p['contentId']].get(e['exitId']);associations.append(dict(sourceExit=e,portId='port.'+door if door else None,
                physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False,
                authoringAssociation='ordinary measured own-side collar' if door else 'below-standing low-boundary landmark; original route retained'))
    author=dict(schemaVersion=1,profile='artist-l3-measured-authoring-v1',contentId=p['contentId'],levelId='L3',
        measurements=p,measurementAuthority=CFG['measurementAuthority'],localFloorId=p['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,
        queryGeometry=form['geometryRef'],archetype=form,physicalApertures=apertures,sourceFeatures=features,
        originalSelectedArt=selected,sourceExitAssociations=associations,constructionManifest=ref(out/'construction.json'),limits=limits)
    dump(out/'authoring.json',author)
    doc=read(out/'production.gltf');runtime=[out/'production.gltf']+[(out/e['uri']).resolve() for e in doc['buffers']+doc['images']]
    files=runtime+[out/n for n in ['production-mesh.json','production.obj','materials.mtl','construction.json','authoring.json','complexity.json']]
    files += [SRC/p['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]
    files += [SRC/'construction.json',SRC/'materials/paint-source.json',LIB/'reuse.json',ROOT/CFG['sharedConstruction']['catalogue']]
    files += sorted((SRC/'materials').glob('*.svg'))
    files += [ROOT/'tools/art/room-archetypes/l3_measured'/n for n in ['build.py','handoff.py']]
    files += [ROOT/'tools/art/room-archetypes/service_cells'/n for n in ['build.py','scene_io.py']]
    visual=dict(schemaVersion=1,profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,
        queryGeometry=form['geometryRef'],selectedArt=selected,visualEntry=(out/'production.gltf').relative_to(ROOT).as_posix(),
        files=[ref(x) for x in dict.fromkeys(files)],runtimeVisualFiles=[ref(x) for x in runtime],
        frame='Native x,y,h metres -> glTF(x,h,-y), determinant+1 once; shared node transforms proper rigid only.',
        sourceIdsMeaning='Each query sourceId is an actual production glTF node name with measured triangle correspondence.',
        limits=['Query-only geometryRef is not mesh/visual identity. Exact reproduction binds this manifest and every reachable buffer/image.',
                'No private photos/crops or A3 pixels used in skins; original procedural paint, exact source/art references only.',
                'Not a C6 bundle, runtime, SDK proof or finished special-item kit.'])
    dump(out/'visual-manifest.json',visual)
    return form,author

def build():
    selection=read(ROOT/'source/room-art-selection.json');cat=read(ROOT/'source/catalogue.json');proposal=read(PROPOSAL)
    forms=[];authors=[]
    for p in CFG['profiles']:
        a,h=one(p,selection,cat);forms.append(a);authors.append(h)
    combined=copy.deepcopy(read(ROOT/'assets/room-archetypes/catalogue-v2.json'))
    combined.update(libraryVersion='a5.3-empty-l3-profiles-1',evidence=dict(kind='authored-candidate',label='Six individually measured profiles; L3 arrangement is separate authoring evidence, not a campaign bundle or native provider',authoringCommit=None))
    combined['archetypes']+=forms;ids={p['contentId'] for p in CFG['profiles']}
    for p,a in zip(CFG['profiles'],forms):
        b=next(b for b in combined['contentBindings'] if b['contentId']==p['contentId'])
        b.update(status='archetype',archetypeId=a['archetypeId'],storyAnchorId='story.centre',
          reason='Measured ordinary empty region with protected low/terminal/machine/source boundaries explicitly unbound; authoring arrangement separate.',
          portBindings=[dict(sourceExitId=k,portId='port.'+v) for k,v in PORT_EXITS[p['contentId']].items()])
    combined['unresolved']=[u for u in combined['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and set(u['contentIds'])&ids)]
    for u in combined['unresolved']:
        if u['code']=='A5_THREE_FORM_CHECKPOINT':u.update(code='A5_SIX_PROFILE_CHECKPOINT',reason='Six measured individual profiles. Protected L3 local arrangement is a separate headless authoring fixture; campaign/native binding remains unproved.')
    pending=[
      ('low-standing',['TheChokedArch','TheCorkscrew'],['TheChokedArch:exit:0','TheChokedArch:exit:2','TheCorkscrew:exit:1'],'UNSUPPORTED_LOW_SOURCE_BOUNDARY','Both source states stay below standing clearance. Preserve original directed conditions/corruption and unconditional reverse, with no source lock.'),
      ('external-sink',['TheChokedArch','TheGreatSink'],['TheChokedArch:exit:4','TheGreatSink:exit:0'],'UNBUILT_EXTERNAL_APPROACH','Own-side port only; GreatSink is unbuilt.'),
      ('external-cistern',['TheDeadLetterDrain','TheCisternOverflow'],['TheDeadLetterDrain:exit:0','TheCisternOverflow:exit:1'],'UNBUILT_CISTERN_ENDPOINT','Measured finite return-side margin is not the external rim, floor or crossing.'),
      ('crawl-inlet',['TheCrawl','TheDeadLetterDrain'],['TheCrawl:exit:0','TheCrawlCleared:exit:0'],'UNPLACED_CRAWL_INLET','Original directed inlet retained; no unknown native inlet position or reverse exit supplied.'),
      ('source-state',['TheCounterweight','TheChokedArch'],[],'SOURCE_STATE_NOT_IMPLEMENTED','Empty machine/state clearance does not execute archCleared, corruption, water/air, source gates, rest, loot or rewards.'),
      ('campaign',['TheChokedArch','TheCounterweight','TheLimeVault','TheDeadLetterDrain'],[],'AUTHORING_FIXTURE_ONLY','Separate arrangement has explicit evidence floor and three measured collar mates; no C6 bundle/campaign/native mapping or source-entry trigger.')]
    for name,contents,exits,code,reason in pending:
        combined['unresolved'].append(dict(unresolvedId='l3-measured.'+name,contentIds=contents,sourceExitIds=exits,code=code,reason=reason))
    dump(ROOT/'assets/room-archetypes/catalogue-v3.json',combined)
    ledger=copy.deepcopy(read(ROOT/'art-source/room-archetypes/service-cells-v1/source-art-catalogue.json'))
    ledger['assignmentCommit']=CFG['assignmentCommit']
    for p,a in zip(CFG['profiles'],forms):
        entry=next(e for e in ledger['entries'] if e['contentId']==p['contentId'])
        entry['proposedMeasurement'].update(status='archetype',archetypeId=a['archetypeId'],
          reason='New measured empty local profile; source/art authority stays distinct and unsupported state/external boundaries remain explicit.',
          profileRef=ref(ROOT/'assets/room-archetypes'/p['profileId']/'authoring.json'))
    ledger['counts']['proposedMeasuredForms']=6;ledger['counts']['bindingStatuses'].update(archetype=6,**{'requires-special':163})
    ledger['unresolved']=[u for u in ledger['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and u['contentId'] in ids)]
    ledger['limits'][1]='Six empty profiles are measured; L3 authoring arrangement is separate from C6 campaign/native adoption.'
    ledger['l3MeasuredScope']=dict(proposal=ref(PROPOSAL),newProfiles=[p['profileId'] for p in CFG['profiles']],
        unchangedAcceptedPaths=ref(SRC/'frozen-inputs.json'),boundaryDiagnostics=[u for u in combined['unresolved'] if u['unresolvedId'].startswith('l3-measured.')])
    dump(SRC/'source-art-catalogue.json',ledger)
    instances=[]
    for p in CFG['profiles']:
        instances.append(dict(instanceId=p['profileId'],contentId=p['contentId'],archetypeId=p['archetypeId'],
           queryGeometry=ref(ROOT/'assets/room-archetypes'/p['profileId']/'geometry.json'),
           visualManifest=ref(ROOT/'assets/room-archetypes'/p['profileId']/'visual-manifest.json'),
           localFloorId=p['localFloorId'],evidenceFloorId='evidence.l3-flat-h0',assemblyFloorId=None,nativeProviderFloorId=None,**p['worldPlacement']))
    lime=CFG['acceptedLimePlacement'];instances.append(dict(instanceId=lime['profileId'],contentId='TheLimeVault',archetypeId='dry-masonry-vaulted-bay',
        queryGeometry=ref(ROOT/'assets/room-archetypes'/lime['profileId']/'geometry.json'),visualManifest=ref(ROOT/'assets/room-archetypes'/lime['profileId']/'visual-manifest.json'),
        evidenceFloorId='evidence.l3-flat-h0',**lime))
    mates=[dict(mateId='hub-counterweight',a=dict(instanceId=CFG['profiles'][0]['profileId'],portId='port.counterweight'),b=dict(instanceId=CFG['profiles'][1]['profileId'],portId='port.return')),
        dict(mateId='hub-lime-return',a=dict(instanceId=CFG['profiles'][0]['profileId'],portId='port.lime-return'),b=dict(instanceId=lime['profileId'],portId='port.return')),
        dict(mateId='lime-far-drain',a=dict(instanceId=lime['profileId'],portId='port.far'),b=dict(instanceId=CFG['profiles'][2]['profileId'],portId='port.lime-far'))]
    arrangement=dict(schemaVersion=1,profile='artist-l3-authoring-arrangement-v1',status='measured-authoring-candidate-for-review',
        frame='proper rigid native x,y horizontal / h up metres',narrativeLevelId='L3',
        sourceProposal=ref(PROPOSAL),measurementAuthority=CFG['measurementAuthority'],
        evidenceFloors=[dict(evidenceFloorId='evidence.l3-flat-h0',surfaceH=0.,meaning='Common authoring comparison/support-test floor; not a C6 assembly/native floor')],
        instances=instances,mates=mates,sourceReferences=proposal['sourceReferences'],sourceAssociations=proposal['sourceAssociations'],sourceStateEvidence=proposal['sourceStateEvidence'],
        protectedRelations=proposal['design']['protectedRelations'],
        refinements=[dict(feature='hub roof',proposalMinimumM=2.8,newSpringM=2.8,newInnerCrownM=3.2,newOuterCrownM=3.4,authority='Routine approved new measurement; exact footprint retained'),
                    dict(feature='Cistern return-side aperture',proposalLocalCentreX=.75,measuredLocalCentreX=.85,deltaM=.1,authority='Routine approved refinement; real corner/jamb and finite support must pass')],
        unboundExternal=['TheGreatSink','TheCorkscrew','TheCisternOverflow','TheCrawl','TheCrawlCleared'],
        guarantees=dict(sourceEffectsImplemented=False,sourceTriggersBound=False,campaignPlacementProved=False,nativeProviderProved=False,authoredGameplayProved=False),
        limits=['Not a RoomAssembly or new C6 bundle type. Individual public records and this art-owned authoring fixture have separate identities.',
                'Three internal collar mates are evidence targets, not source permission or entry events. All original directed gates/conditions/effects remain unchanged.',
                'Dry LimeVault bytes stay exact; no floor across stagnant water, terminal cut, unknown Crawl inlet, fabricated exterior floor or unique prop/cast.'])
    dump(LIB/'authoring-arrangement.json',arrangement)
    print(json.dumps(dict(forms=len(combined['archetypes']),entries=len(ledger['entries']),dispositions=len(ledger['passageDispositions']),relations=len(combined['relations']),sourceExits=len(arrangement['sourceAssociations']),mates=len(mates))))

if __name__=='__main__':build()
