"""A small offline source/measurement/actual-export review pack."""
from html import escape
from pathlib import Path
import json,sys,xml.etree.ElementTree as ET
from build import ROOT,SRC,LIB,CFG,dump,sha
from handoff import read
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html
DOC=ROOT/'docs/art/room-archetypes/l3-measured-v1';UP='../../../../'

def link(path,label):return '<a href="'+UP+path+'">'+escape(label)+'</a>'
def picture(path,label):return '<figure><a href="'+path+'"><img loading="lazy" src="'+path+'" alt="'+escape(label)+'"></a><figcaption>'+escape(label)+'</figcaption></figure>'

def build():
    report=read(DOC/'headless-evidence.json');public=read(LIB/'public-query-check.json');arr=read(LIB/'authoring-arrangement.json');views=read(DOC/'view-provenance.json')
    selected={s['selectedArt']['contentId']:s['selectedArt'] for s in arr['sourceReferences'] if 'selectedArt' in s};cards=[]
    titles={'TheChokedArch':'Choked Arch','TheCounterweight':'Counterweight','TheDeadLetterDrain':'Dead Letter Drain','TheLimeVault':'Lime Vault'}
    descriptions={
      'TheChokedArch':'5 x4.5m floor envelope. Inner roof spring2.8m / crown3.2m. Three standing collars; low fall crown1.2m in BOTH source states, without a tall port.',
      'TheCounterweight':'3.5 x2m floor envelope. Tall inner spring4.6m / crown5m. One return collar. Machine/state envelope reserved EMPTY; original entry gate and unconditional return retained.',
      'TheDeadLetterDrain':'6 x3m enclosure, but only a1.5 x2.5m firm return-side margin has floor. Two collars share that single tiled margin. Closed terminal wall; no water floor, unknown Crawl inlet or external Cistern support.',
      'TheLimeVault':'Accepted original geometry, skins, source, queries and ports remain byte-identical. Proper quarter-turn3 / translation(6.5,0,0) only. Near-return meets hub; FAR door meets drain.'}
    for cid in ['TheChokedArch','TheCounterweight','TheLimeVault','TheDeadLetterDrain']:
        ref=selected[cid];source=(ROOT/ref['source']['snapshotPath']).read_text(encoding='utf-8');initial=source.split('\n',1)[1].split('<<if',1)[0].strip()
        prose=''.join('<p>'+escape(' '.join(p.split()))+'</p>' for p in initial.split('\n\n'))
        art=picture(UP+ref['image']['path'],'Unchanged selected source illustration v1')
        if cid!='TheLimeVault':
            p=next(p for p in CFG['profiles'] if p['contentId']==cid);prefix={'TheChokedArch':'choke','TheCounterweight':'counter','TheDeadLetterDrain':'drain'}[cid]
            native=picture('views/'+prefix+'-interior.png','Actual-export perspective; eye1.60m / FOV70deg')+picture('views/'+prefix+'-cutaway.png','Actual-export cutaway; named hidden parts only')
            count=next(r for r in report['profiles'] if r['profileId']==p['profileId']);note=f"Source{count['sourceTriangles']:,} -> production{count['productionTriangles']:,} triangles ({count['productionFraction']*100:.2f}%). Physical bounds retained."
            links=' · '.join(link('assets/room-archetypes/'+p['profileId']+'/'+name,label) for name,label in [('authoring.json','Measured handoff'),('geometry.json','Exact query JSON'),('visual-manifest.json','Full visual identity'),('production.gltf','glTF'),('production.obj','Editable production OBJ')])
        else:
            native='<p>'+link('docs/art/room-archetypes/index.html','Original unchanged LimeVault review and actual views')+'</p>';note='The accepted6228 ->2196 triangle construction is preserved, including dry material identity.';links=link('assets/room-archetypes/dry-masonry-vaulted-bay-v1/visual-manifest.json','Original full visual manifest')
        cards.append('<article id="'+cid+'"><h2>'+titles[cid]+'</h2><p class="id">L3 · '+cid+' · native profile v1 · '+('accepted input, placement is new authoring evidence' if cid=='TheLimeVault' else 'measured candidate pending Architect / human review')+'</p><p>'+descriptions[cid]+'</p><p>'+note+'</p><div class="paired"><div>'+art+prose+'</div><div>'+native+'</div></div><p>'+links+'</p><p>'+link(ref['record']['path'],'Exact A3 prompt/request/QA record')+' · '+link(ref['source']['snapshotPath'],'Exact complete original passage')+'</p><details><summary>Full original source, including states and action code</summary><pre>'+escape(source)+'</pre></details></article>')
    routes=[]
    for association in arr['sourceAssociations']:
        e=association['sourceExit'];routes.append('<tr><td>'+escape(e['exitId'])+'</td><td>'+escape(e['passageId']+' → '+e['targetPassageId'])+'</td><td>'+escape(' ; '.join(e['conditions']) or 'unconditional')+'</td><td>'+escape(' ; '.join(e['precedingActionEffects']) or 'none on exit')+'</td></tr>')
    html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L3 / measured empty profiles</title><style>
*{box-sizing:border-box}body{margin:0;background:#eee9dc;color:#293a35;font:18px/1.6 Georgia,serif}main{max-width:1550px;margin:auto;padding:30px 24px}h1{font-size:39px;line-height:1.2}h2{font-size:29px}a{color:#355f66}img{display:block;width:100%;height:auto}.status,.id{font:15px/1.5 system-ui,sans-serif}.status{display:inline-block;padding:8px 12px;background:#f2e1bd;border:1px solid #a0804d}nav{display:flex;gap:22px;flex-wrap:wrap}figure{margin:24px 0;background:#fffaf0;padding:10px;border:1px solid #c6bca7}figcaption{font:15px/1.5 system-ui,sans-serif;margin-top:9px}.paired{display:grid;grid-template-columns:1fr 1fr;gap:26px}article{background:#f7f1e5;border:1px solid #c6bca7;padding:23px;margin:30px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 monospace}table{border-collapse:collapse;width:100%;font:14px/1.5 system-ui,sans-serif}th,td{vertical-align:top;text-align:left;padding:9px;border-bottom:1px solid #c6bca7;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:bold}.table{overflow:auto}details{margin-top:20px}@media(max-width:820px){.paired{display:block}}@media print{body{background:white}main{padding:0}nav{display:none}figure{break-inside:avoid}.paired{display:block}a{color:inherit}}
</style><main><span class="status">MEASURED AUTHORING CANDIDATE / SOURCE &amp; HUMAN REVIEW OPEN</span><h1>A low fall, a tall side room, and firm footing before the stagnant drain</h1><p>Three new empty measured profiles join the unchanged accepted LimeVault in a separate authoring fixture. This is an offline review of real exports and headless evidence. Source routes, outside endpoints, actions and campaign/native binding remain unbound.</p><nav><a href="#fixture">Arrangement and pads</a><a href="#TheChokedArch">Arch</a><a href="#TheCounterweight">Counterweight</a><a href="#TheLimeVault">Lime</a><a href="#TheDeadLetterDrain">Drain</a><a href="#source">All15 exits</a><a href="README.md">Handoff and commands</a></nav><section id="fixture">'''
    html+=picture('views/fixture-plan.png','Measured finite floors, full-lane inward pads and outer mating planes. L3 is a narrative level; common evidence floor is not a C6/native mapping.')
    html+=picture('views/fixture-cutaway.png','Four actual production exports in proper rigid poses, with recorded cutaway hides. This is not a supported campaign map.')
    html+='<p>'+link('assets/room-archetypes/l3-measured-v1/authoring-arrangement.json','Separate authoring arrangement / source ledger')+' · '+link('assets/room-archetypes/catalogue-v3.json','Six-profile combined C6-shaped catalogue')+' · '+link('art-source/room-archetypes/l3-measured-v1/source-art-catalogue.json','187-entry /245-disposition source-art ledger')+'</p><p>The outer edge of each complete collar is its mating plane. Every1m lane has a separate supported inward pad,0.55m inside the edge. Three internal mates pass actual-mesh support union and continuous ordinary-body/full1m by2.4m sweeps in both directions and all four turns. Unmated planes are not isolated landings.</p></section>'
    html+=''.join(cards)+picture('views/drain-corner.png','The measured return-side corner: ordinary source branch retained, actual jamb intact, external endpoint unbuilt.')
    html+='<section id="source"><h2>All original incident exits</h2><p>Ten outgoing / five incoming from nine passage contexts. Both ChokedArch alternatives preserve their conditions and the forced head/filth12 corruption. Counterweight states, Lime rest and Drain loot remain source data. Nothing executes them here.</p><div class="table"><table><tr><th>Exit ID</th><th>Source → destination</th><th>Original conditions</th><th>Original preceding action effects</th></tr>'+''.join(routes)+'</table></div></section>'
    html+=picture('views/paint-contact.png','Original procedural skins: common neutral ground, broad asymmetrical broken colour, shallow painted joints. No supplied photos/crops or A3 pixels are texture inputs.')
    html+='<p>Dry LimeVault materials remain unchanged. These new skins are prototype art interpretation; tiling and final human approval stay open.</p><p><a href="headless-evidence.json">Actual-mesh evidence and25 refusals</a> · '+link('assets/room-archetypes/l3-measured-v1/public-query-check.json','Public C6 test-only check and12 refusals')+' · <a href="view-provenance.json">Exact view cameras, hidden IDs and image hashes</a> · <a href="review-notes.json">Artist visual QA</a></p><p>No account/build/CDN/server is needed to review this gallery. Click a picture for full resolution. Browser layout remains unclaimed; links and files are checked. Fixed source commit, resource and ZIP receipt accompany each portable export.</p></main></html>\n'
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
    for p in (SRC/'materials').glob('*.svg'):ET.parse(p)
    notes=dict(schemaVersion=1,status='artist-inspected-candidate; Architect/human acceptance pending',
        visualInspection=dict(actualExportImages=8,measuredPlan=1,paintContact=1,sourcePictures=4,
           findings=['Choked low arch remains visibly below standing scale, with two side branches before it.',
             'Counterweight reads as an empty tall slot; no machine or state outcome is pictured.',
             'Drain cutaway exposes the finite floor stopping before unmeshed stagnant volume; terminal wall is intact.',
             'Return-side corner has a real jamb and separate opening; no external Cistern floor is suggested by the query.',
             'New skins use large uneven warm/cool neutral pulls with ground breaks and shallow masonry joints; prototype tiling remains visible.',
             'Unchanged dry LimeVault remains visibly distinct and byte-identical.'],
           images=[dict(path=x['path'],sha256=x['sha256']) for x in views['views']]),
        initialFindingAndCorrection='Initial draft drain story centre(.6,.5) overlapped the front jamb under the full1m lane envelope. Corrected to(.9,.5), within the originally proposed standing region. No support or geometry expansion.',
        limits=['Offline CPU review images are not game runtime frames. No desktop/browser/SDK/playability claim.',
                'No first-person game camera, unique source contents, water/air effects, cast or source action supplied.',
                'Artist judgement and exact headless measurements remain distinct from final human approval.'])
    dump(DOC/'review-notes.json',notes)
    table='\n'.join('| '+r['profileId']+' | '+str(r['sourceTriangles'])+' | '+str(r['productionTriangles'])+' | '+f"{r['productionFraction']*100:.2f}%"+' | '+f"{r['roofDenseSampleToProductionChordMaxM']:.6f}"+' |' for r in report['profiles'])
    text='''# L3 empty measured profiles

This checkpoint supplies three new empty measured profiles: ChokedArch ordinary hub plus low fall, Counterweight tall side-room, and DeadLetterDrain finite return-side margin plus terminal enclosure. The accepted LimeVault and all134 earlier art/proposal paths remain exact. The source/art catalogue still has187 canonical entries,245 passage dispositions,15 aliases,42 protected relations and nine realm profiles. There are six measured individual forms, not six interchangeable rooms or a completed procedural campaign.

Open [index.html](index.html) for original source pictures/prose, actual glTF views and a measured plan. This is a measured-authoring candidate pending Architect and human review, not native/provider acceptance. The new assembly file is deliberately an Artist authoring arrangement, not a C6 RoomAssembly or new shared bundle type.

| New profile | Dense source triangles | Production triangles | Production/source | Max dense roof sample to retained chord, m |
| --- | ---: | ---: | ---: | ---: |
'''+table+'''

Flat construction is kept unchanged. Curves retain24 of84 source intervals, alternating three/four original intervals plus exact openings/extrema. Bounds and dimensions agree between dense source, production and exact query; source/production OBJ, native vertex/normal/UV/index JSON, editable construction, original paint SVGs and glTF/buffers are retained.

The hub floor envelope is5x4.5m, minimum barrel spring2.8m and inner crown3.2m. Low fall spring.75m/crown1.2m stays below standing clearance in both source states; it has no standing typed port. The Counterweight floor is3.5x2m with inner crown5m; its machine/state volume is empty. Drain enclosure is6x3m but floor exists only on its1.5x2.5m return-side margin. Water region and outside destinations have no added floor. Terminal face stays closed. The Cistern local aperture centre is.85m, the approved+.10m refinement from the proposed.75m; the branch is still source TheDeadLetterDrain:exit:0, not an invented room. The unknown directed Crawl inlet is unplaced.

The old floor.tile(1x1x.15m) and wall.panel(1x.2x2.2m) primitives reuse exact POSITION/NORMAL/UV/index buffer ranges through proper rigid nodes. The unchanged29,184-byte cold packet also contains unused old module bytes. The lower2m service entry is never instantiated or stretched. Each new real aperture carries its own guaranteed1mx2.4m rectangular lane, separate from curved physical crown. Shallow joints and broad split-complementary neutral patches are original paint; no private photographs/crops, copied A3 pixels or new ImageGen scenes enter the game packet.

The outer edge of a complete collar is the mating plane; inward approach pads are.55m back. The three internal mates are Hub-Counterweight, Hub-Lime RETURN and Lime FAR-Drain. Finite source triangles support their assembled union, without positive-volume inter-instance floor/blocker overlap or runtime trimming. Ordinary .25m-radius/1.75m body and full .5m-halfwidth/2.4m lane continuous sweeps pass both ways, including four proper whole-fixture turns and positive height translations. No external endpoint is adopted. Local floor IDs stay local; one explicitly named authoring evidence floor is used only in this proof. C6 assembly/native floor mappings remain null.

Original source is Twine0f3451fc69956d68219d75f6c40928527c88e0ae, selected A3 images99a453321b27103f3a2c590e74ccb62502a57869, accepted proposal93a69528696466db0664abc8201ddafb02f2e057, starting commit51f50427a67c72a691b3b47a241883081147122e. Exact full-file/spans and all15 incident exits/conditions/action-effects are carried in the handoff. Clearing dead air and raising water is not a standing-clear choke; forced corruption remains12. No new lock, source action/rest/loot reward, cast, machine or rig is implemented.

Reproduce from the repository root with the recorded NumPy/Pillow requirements:

```text
python -B tools/art/run.py tools/art/room-archetypes/l3_measured/build_all.py
npm run check
npm test
```

For an exact Git archive with no.git, run `python -B tools/art/room-archetypes/l3_measured/verify_rebuild.py`. It rebuilds every new derived artifact and refuses any tracked-byte drift, preserving all earlier134 paths. For a new portable fixed-source directory/ZIP, run `python -B tools/art/run.py tools/art/room-archetypes/l3_measured/bundle.py --commit FIXED_SHA --out output/art-review/NEW_NAME`. This command preserves existing named packs.

The public C6 individual geometry/library/query boundary is read through its package entry only. Before a producer commit exists, the original authored-candidate/null bytes remain unchanged and a detached TEST-ONLY evidence copy is explicitly recorded. A later external proof may normalize only authoringCommit to the exact producer and record raw design hash/normalized identity separately. No guessed self-referential authoring SHA or private C6 import is used. GeometryRef binds only the exact query sidecar; full reachable visual manifests separately bind glTF, buffers, skins, source/UV and build inputs.

Actual-export images use the frozen Artist CPU review rasterizer, with explicit poses, FOV/cutaway IDs and exact output hashes. They are not game/runtime captures or installed SDK conformance. Browser layout and physical playability remain unclaimed. No server or retained helper is needed. Personal studies stay outside this packet.
'''
    (DOC/'README.md').write_text(text,encoding='utf-8',newline='\n')
    links=check_html(DOC/'index.html',ROOT)
    dump(DOC/'checks.json',dict(result='pass',relativeHtmlLinksChecked=links,sourceCounts=report['source'],artistNegativeCases=len(report['negativeCases']),
        publicNegativeCases=len(public['publicRefusals']),publicLocalPaths=sum(len(p['paths']) for p in public['localPathEvidence']),
        typedProfiles=6,newProfiles=3,actualExportViews=8,planViews=1,materialContactSheets=1,editablePaintSvgs=4,browserLayoutReviewed=False,retainedHelpers=[]))
    print(json.dumps(dict(result='pass',relativeLinks=links,actualExportImages=8,sourceDescriptions=4,browserLayoutClaim=False)))

if __name__=='__main__':build()
