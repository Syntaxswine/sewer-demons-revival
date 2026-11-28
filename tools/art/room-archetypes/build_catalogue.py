"""Derive A5 source/art design ledger without changing canonical inputs."""
from pathlib import Path
from collections import Counter
import copy
import hashlib
import json
from catalogue_source import FAMILIES, MEMBERS, PROFILES, RELATIONS, SPECIAL, INITIAL_FORMS

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT/'art-source/room-archetypes'
DOC = ROOT/'docs/art/room-archetypes'
ART_COMMIT = '99a453321b27103f3a2c590e74ccb62502a57869'
CONTENT_DIGEST = 'b34435d16eba2b86e72f1a1f1254374429d81f23c6a6ef4d9e94222b03cecf42'


def read(path): return json.loads((ROOT/path).read_text(encoding='utf-8'))
def sha(path): return hashlib.sha256((ROOT/path).read_bytes()).hexdigest()
def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')


def resolve_aliases(ids,aliases):
    """Retain direct declarations elsewhere; resolve the whole directed graph."""
    result = {}
    for start in sorted(ids):
        chain = [start]
        current = start
        while current in aliases:
            target = aliases[current]
            if target not in ids: raise ValueError('Alias target missing: '+target)
            if target in chain: raise ValueError('Alias cycle: '+' -> '.join(chain+[target]))
            chain.append(target)
            current = target
        result[start] = dict(physicalLocationId=current,aliasChain=chain)
    return result


def build():
    sel=read('source/room-art-selection.json')
    coverage=read('art-source/room-illustrations/coverage.json')
    cat=read('source/catalogue.json')
    assert sel['artistCommit']==ART_COMMIT
    assert sel['catalogue']['contentDigest']==CONTENT_DIGEST
    assert hashlib.sha256((ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n')).hexdigest()==sel['catalogue']['sha256']
    assert sha(sel['coverage']['path'])==sel['coverage']['sha256']
    selected={e['contentId']:e for e in sel['selected']}
    places={e['contentId']:e for e in cat['places']}
    assert set(selected)==set(places) and len(selected)==187
    family={}
    for level,groups in MEMBERS.items():
        for form,ids in groups.items():
            assert form in FAMILIES
            for content in ids.split():
                if content in family: raise ValueError('Duplicate family assignment: '+content)
                assert selected[content]['levelId']==level
                family[content]=form
    assert set(family)==set(selected), (set(selected)-set(family),set(family)-set(selected))
    aliases={e['contentId']:e['physicalLocationId'] for e in sel['selected']
             if e['physicalLocationId']!=e['contentId']}
    roots=resolve_aliases(set(selected),aliases)
    entries=[]
    for content in sorted(selected,key=lambda x:(selected[x]['levelId'],x)):
        e=selected[content]; p=places[content]
        assert sha(e['image']['path'])==e['image']['sha256']
        assert sha(e['record']['path'])==e['record']['sha256']
        assert sha(e['source']['snapshotPath'])==e['source']['passageSha256']
        record=read(e['record']['path'])
        status = ('co-located' if content in aliases else 'protected-native' if e['levelId']=='L5'
                  else 'archetype' if content=='TheLimeVault' else 'requires-special')
        reason = SPECIAL.get(content, 'Measured form/profile/support is not supplied in this early one-shell checkpoint. Family is a design classification, not a native capability.')
        if content in aliases: reason=e['disposition']['reason']+' Exact native shared volume/approach remains unbound unless already protected by A2.'
        if status=='protected-native': reason='Accepted A1/A2 Hellmouth assembly remains immutable; this catalogue supplies no replacement or generalized native saves.'
        entries.append(dict(contentId=content,levelId=e['levelId'],passageIds=p['passageIds'],
            formFamilyId=family[content],materialProfileId=PROFILES[e['levelId']][0],
            sourceConstraint={'authority':'original-text-and-source-catalogue','source':e['source'],
                              'requiredSemanticExitIds':p['requiredPorts'],
                              'note':'Keep full passage identity, conditions, automatic/entry effects and original route ledger. These exit IDs are not measured ports.'},
            acceptedArtInterpretation={'authority':'accepted-A3-review-selection-human-final-approval-open',
                'artSelectionCommit':ART_COMMIT,'version':e['version'],'image':e['image'],'record':e['record'],
                'disposition':e['disposition'],'qa':record['qa']},
            alias={'directTargetContentId':aliases.get(content),**roots[content]},
            proposedMeasurement={'authority':'A5-new-authored-proposal','status':status,
                'archetypeId':'dry-masonry-vaulted-bay' if content=='TheLimeVault' else None,
                'reason':reason,'dimensionsRecoveredFromImage':False}))
    relations=[]
    for rid,kind,ids,authority,note in RELATIONS:
        ids=ids.split()
        evidence=[]
        for content in ids:
            e=selected[content]
            evidence.append(dict(contentId=content,source=e['source'],selectedImage=e['image'],
                                 selectedRecord=e['record']))
        relations.append(dict(relationId=rid,kind=kind,contentIds=ids,authority=authority,
                              constraint=note,evidence=evidence,nativeBinding='protected-native-only' if rid=='l5.native' else 'unbound'))
    # Copy every source disposition, retaining actions/variants/endings verbatim.
    dispositions=copy.deepcopy(coverage['passageDispositions'])
    for d in dispositions:
        content=d['canonicalPlaceId']
        assessment=d.get('artAssessment',{})
        host=assessment.get('physicalLocationId') if isinstance(assessment,dict) else None
        d['a5PhysicalDisposition']={
            'sourceIdentityRetained':True,
            'additionalPhysicalRoomInvented':False,
            'resolvedPhysicalLocationId':roots[content]['physicalLocationId'] if content in roots else roots[host]['physicalLocationId'] if host in roots else None,
            'reason':'Canonical source-place identity is retained; root is a design alias, not proof of separate native volume.' if content in roots else
                     'Source action/state/ending/widget retained; no independent physical room is invented. Any host/effect binding remains explicit.'}
    profiles=[]
    for level,(pid,label,form,roles) in PROFILES.items():
        profiles.append(dict(levelId=level,profileId=pid,label=label,formAndEnclosure=form,
                             roles=[dict(role=r,label=label,colour=colour) for r,label,colour in roles],
                             authority='A1/A3 art direction; A5 role assignment is a design proposal, not recovered material measurement'))
    out=dict(schemaVersion=1,profile='artist-source-art-form-catalogue-v1',
        assignmentCommit='6c90c34231118021d0c411e1bac9e2a34e33011f',artSelectionCommit=ART_COMMIT,
        catalogueDigest=CONTENT_DIGEST,
        catalogueByteIdentity=sel['catalogue'],
        sourceDispositionIdentity={'path':sel['coverage']['path'],'sha256':sel['coverage']['sha256']},
        inputLedger={'path':'source/room-art-selection.json','policy':'semantic JSON identity; individual immutable media/source byte hashes remain exact'},
        formFamilies=[dict(familyId=k,label=v[0],scope=v[1]) for k,v in FAMILIES.items()],
        realmProfiles=profiles,entries=entries,passageDispositions=dispositions,
        directAliasDeclarations=[dict(contentId=k,targetContentId=v,
            authority='accepted A3 physicalLocationId; see entry disposition/source/record') for k,v in sorted(aliases.items())],
        relations=relations,initialMeasuredFormPlan=INITIAL_FORMS,
        unresolvedDynamicExits=cat['unresolved'],
        unresolved=[{'code':'FORM_NOT_MEASURED','contentId':e['contentId'],'reason':e['proposedMeasurement']['reason']}
                    for e in entries if e['proposedMeasurement']['status']=='requires-special']+
                   [dict(code='PROTECTED_NATIVE_ALIAS' if selected[k]['levelId']=='L5' else 'PHYSICAL_ALIAS_UNBOUND',contentId=k,
                         reason='Accepted A2 counter co-location remains native-provider specific; no generalized A5 instance is supplied.' if selected[k]['levelId']=='L5' else
                         'Retain direct alias and transitive root; no flattening of passage/action/trigger identities.') for k in sorted(aliases)],
        counts={'canonicalEntries':len(entries),'passageDispositions':len(dispositions),'formFamilies':7,
                'realmProfiles':9,'directAliases':len(aliases),'proposedMeasuredForms':1,
                'sourceClasses':dict(Counter(d['sourceClassification'] for d in dispositions)),
                'bindingStatuses':dict(Counter(e['proposedMeasurement']['status'] for e in entries))},
        limits=['Classification of 187 illustrated entries is not 187 physical rooms or complete native maps.',
                'Only the empty LimeVault shell is newly measured; all other forms/variants are proposals or the unchanged protected A2.',
                'Seven form families and nine realm profiles are different axes; not a box reskinned nine times.',
                'No items, actors, machinery, gates/effects, image reinterpretation, runtime or renderer changes.',
                'Authoring support/clearance checks are separate from Coder installed public SDK validation.'])
    dump(SRC/'source-art-catalogue.json',out)
    DOC.mkdir(parents=True,exist_ok=True)
    lines=['# A5 source/art-to-form catalogue','',
           'Early A5.1 / one-shell A5.2 prototype. All 187 selected canonical entries and 245 original passage dispositions are accounted for. These are not independent-room counts. Human final image approval and native geometry acceptance remain separate.','',
           '[Machine-readable design/evidence ledger](../../../art-source/room-archetypes/source-art-catalogue.json) · [measured shell](README.md) · [shared boundary](https://github.com/Syntaxswine/sewer-demons-revival/blob/57e0ca3faefab20391e535eb66985694f9bfe768/docs/contracts/room-archetypes-v1.md)','',
           'Source constraint, accepted illustration interpretation and new authored measurement are separate fields in every entry. The seven classification families describe forms; nine realm profiles retain material, silhouette and enclosure differences. Only one new shell is measured in this checkpoint.','',
           '## Form families','']
    for key,(label,scope) in FAMILIES.items(): lines += [f'- **{label}** (`{key}`): {scope}']
    lines += ['', '## Realm profiles and coverage','', '| Level | Profile / form | Selected entries |', '| --- | --- | --- |']
    for p in profiles:
        n=sum(e['levelId']==p['levelId'] for e in entries)
        lines += [f"| {p['levelId']} | **{p['label']}** — {p['formAndEnclosure']} | {n} |"]
    lines += ['', '## Protected local relations','', 'These are source/art constraints with exact per-entry original and selected-image references in the ledger. They do not certify a native connection.','']
    for r in relations: lines += [f"- **{r['relationId']}** ({r['authority']}): {r['constraint']}"]
    lines += ['', '## Alias chains','', 'Direct declarations are retained. The full graph is checked for missing targets and cycles; a resolved root is not a merged source passage.','', '| Entry | Declared target | Resolved root |', '| --- | --- | --- |']
    for k,v in sorted(aliases.items()): lines += [f"| {k} | {v} | {roots[k]['physicalLocationId']} |"]
    for level in PROFILES:
        lines += ['',f'## {level} entries','', '| Entry / original source | Form | Proposed native binding | Selected art |', '| --- | --- | --- | --- |']
        for e in entries:
            if e['levelId']!=level: continue
            s=e['sourceConstraint']['source'];a=e['acceptedArtInterpretation'];m=e['proposedMeasurement']
            source='https://github.com/Syntaxswine/sewer-demons/blob/'+s['commit']+'/'+s['path']+'#L'+str(s['span']['startLine'])
            alias=' → '+e['alias']['physicalLocationId'] if e['alias']['directTargetContentId'] else ''
            art_url='https://github.com/Syntaxswine/sewer-demons-revival/blob/'+ART_COMMIT+'/'+a['image']['path']
            lines += [f"| [{e['contentId']}]({source}){alias} | {e['formFamilyId']} | {m['status']} | [v{a['version']}]({art_url}) |"]
    lines += ['', '## Complete passage disposition accounting','',
              'The ledger preserves every coverage disposition and original source location/digest, including 187 places, 18 state variants, 18 endings, 21 system/actions and one widget. Outcomes and UI/action passages do not create new room shells. Co-location does not collapse entry/exit effects or regional triggers. Existing dynamic exits are copied separately and remain unresolved.','',
              '## Initial measured-form plan','']
    for p in INITIAL_FORMS: lines += [f"- **{p['proposalId']}** — {p['stage']}; references {', '.join(p['references'])}. {p['decision']}"]
    lines += ['', 'GaugeHouse uses a flat roof/high slot/utility hatch; SumpVault is single-ended and above waterline. Neither is assigned the two-door LimeVault geometry unchanged. PumpRoom needs its own industrial scale and far-door Backflow relation. Reuse remains a measured compatibility question.','']
    (DOC/'catalogue.md').write_text('\n'.join(lines),encoding='utf-8',newline='\n')
    print(json.dumps(out['counts']))


if __name__=='__main__': build()
