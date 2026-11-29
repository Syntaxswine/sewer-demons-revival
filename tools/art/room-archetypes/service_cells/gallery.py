"""Offline review for the two actual-export service-cell candidates."""
from pathlib import Path
from html import escape
import json,re,sys
from build import ROOT,CFG,dump
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html

DOC=ROOT/'docs/art/room-archetypes/service-cells-v1'
UP='../../../../'


def link(path,label):return '<a href="'+UP+escape(str(path),quote=True)+'">'+escape(label)+'</a>'


def description(path):
    raw=(ROOT/path).read_text(encoding='utf-8')
    body=raw.split('\n',1)[1].split('<<if',1)[0]
    # Only these layout wrappers are removed; original snapshots stay exact.
    body=re.sub(r'<<\/?nobr>>','',body)
    if '<<' in body or '>>' in body:raise ValueError('Unrecognized macro in readable source excerpt')
    return ''.join('<p>'+escape(' '.join(p.split()))+'</p>' for p in body.strip().split('\n\n') if p.strip())


def build():
    selection=json.loads((ROOT/'source/room-art-selection.json').read_text(encoding='utf-8'))
    references={r['contentId']:r for r in selection['selected']}
    blocks=[]
    for p in CFG['profiles']:
        short='gauge' if p['levelId']=='L1' else 'sump';ref=references[p['contentId']]
        asset='assets/room-archetypes/'+p['profileId']+'/'
        lod=json.loads((ROOT/asset/'complexity.json').read_text(encoding='utf-8'))
        notes=('A dry brick cell with a flat 2.60m ceiling. The high window is a light opening, not a route. The back hatch retains its unconditional JunctionVault source exit, but the provisional recess supplies no standing port or neighbor support.' if short=='gauge' else
               'A dry stone cell with a 2.20m spring / 3.00m crown barrel vault and a blind back. Its sole return is DeepHub. Floor h=+0.60 and unbuilt flood datum0 are local proposed measurements, not a realm elevation or supplied wet approach.')
        captions=[('01-interior','Actual exported interior, eye1.60m above the floor / vertical FOV70°. Neutral CPU review light; no runtime frame.'),
                  ('02-cutaway','Named-part review cutaway. Hides affect this picture only; the complete glTF retains every component.'),
                  ('03-plan','Finite supports and separate outer mating seam / supported inward pad. Ochre reservation remains empty.'),
                  ('04-entry','Actual exterior entry view from a free review camera. Visible slab end is vertical thickness at the wall face; no outside apron or supported exterior pose.')]
        views=''.join('<figure><a href="views/'+short+'-'+key+'.png"><img loading="lazy" src="views/'+short+'-'+key+'.png" alt="'+escape(p['contentId']+' '+key)+'"></a><figcaption>'+escape(cap)+'</figcaption></figure>' for key,cap in captions)
        blocks.append('<section id="'+p['contentId']+'"><h2>'+escape(p['contentId'])+' <small>'+p['levelId']+'</small></h2>'+
          '<p class="status">Native profile v1 · proposed measurements · Architect review pending</p><p>'+escape(notes)+'</p>'+
          '<p>Clear floor '+str(p['clearWidthM'])+' × '+str(p['clearLengthM'])+'m. Guaranteed rectangular lane <strong>1.00 × 2.00m</strong>; physical arch crown2.20m. Dense '+format(lod['source']['triangles'],',')+' → production '+format(lod['production']['triangles'],',')+' triangles ('+format(lod['productionFraction']*100,'.2f')+'% retained).</p>'+
          '<div class="grid">'+views+'</div><h3>Original description and selected picture</h3>'+
          '<p class="quiet">Illustration '+escape(Path(ref['image']['path']).stem.split('-')[-1])+' · A3 ready for user feedback; final human approval remains separate. This picture guides material/enclosure, not metre scale.</p>'+
          '<div class="reference"><figure><a href="'+UP+ref['image']['path']+'"><img loading="lazy" src="'+UP+ref['image']['path']+'" alt="Unchanged selected '+p['contentId']+' illustration"></a><figcaption>Unchanged A3 selection. Its contents are deferred; this checkpoint supplies empty architecture.</figcaption></figure><div class="source">'+description(ref['source']['snapshotPath'])+'</div></div>'+
          '<p>'+link(ref['source']['snapshotPath'],'Exact full original snapshot')+' · '+link(ref['record']['path'],'Unchanged A3 request / source / QA record')+'. Original automatic rest/loot and later actions remain in the source and are not implemented or optionalized by these shells.</p>'+
          '<details><summary>Editable source, query and visual evidence</summary><p>'+' · '.join([
            link(asset+'production.gltf','Complete production glTF'),link(asset+'production.obj','Native production OBJ'),
            link('art-source/room-archetypes/service-cells-v1/'+p['profileId']+'/source.obj','Dense native source OBJ'),
            link(asset+'geometry.json','Strict query sidecar'),link(asset+'authoring.json','Source / aperture / anchors handoff'),
            link(asset+'visual-manifest.json','Separate visual closure hashes'),link(asset+'authoring-check.json','Geometry and refusal checks'),
            link(asset+'complexity.json','Measured simplification'),link(asset+'construction.json','Editable construction instances')])+'</p></details></section>')
    html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A5 / GaugeHouse and SumpVault service cells</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#eae5d7;color:#293632;font:17px/1.6 Georgia,serif}main{max-width:1280px;margin:auto;padding:34px 24px}header{border-bottom:2px solid #7a8a7a;padding-bottom:24px}h1{font-size:clamp(29px,5vw,45px);line-height:1.15}h2{font-size:30px;margin:46px 0 12px}h3{font-size:23px}small{color:#637465;font:16px system-ui,sans-serif}nav{display:flex;flex-wrap:wrap;gap:20px}a{color:#355f66;text-underline-offset:3px}code{font-size:.85em;overflow-wrap:anywhere}.status{display:inline-block;background:#f1e4c6;border:1px solid #a38b5b;padding:5px 12px;font:15px/1.5 system-ui,sans-serif}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}figure{margin:0 0 20px;padding:12px;background:#f7f1e5;border:1px solid #c9bfa8}img{display:block;width:100%;height:auto}figcaption,.quiet{font:15px/1.5 system-ui,sans-serif;color:#536156}figcaption{margin-top:10px}.reference{display:grid;grid-template-columns:1fr 1fr;gap:26px;align-items:start}.source p:first-child{margin-top:0}details{border-top:1px solid #c9bfa8;padding-top:14px;margin-top:20px}summary{cursor:pointer;font-weight:bold}table{width:100%;border-collapse:collapse;font:16px/1.5 system-ui,sans-serif}td,th{text-align:left;padding:10px;border-bottom:1px solid #c7bfac;vertical-align:top}@media(max-width:760px){.grid,.reference{display:block}}@media print{body{background:white}main{padding:0;max-width:none}nav{display:none}figure{break-inside:avoid}a{color:inherit}details{display:block}section{break-before:page}}
</style><main><header><p class="status">A5 TWO-PROFILE CHECKPOINT / AUTHORING CANDIDATES</p><h1>Two dry cells, shared construction, distinct rooms</h1>
<p>Seven fixed-size module types are genuinely reused in GaugeHouse and SumpVault. Different roofs, openings, materials and local floor datums preserve their source identities. Empty reservations await later item work.</p>
<nav><a href="#TheGaugeHouse">GaugeHouse</a><a href="#TheSumpVault">SumpVault</a><a href="#evidence">Evidence and limits</a><a href="README.md">Detailed handoff</a></nav></header>'''+''.join(blocks)+'''
<section id="evidence"><h2>What this checkpoint proves</h2><p>Both exports bind the same 32 primitive buffer ranges for seven common construction types. Curved source stays editable; production complexity approaches one third. No mirror or scale is used. Native x,y,h metres map once to glTF (x,h,-y).</p>
<p>Query JSON and the complete visual closure have separate exact hashes. Triangle-backed finite supports, conservative construction blockers, full declared-width/headroom checks, four proper quarter turns and a mixed-profile seam fixture are headless authoring evidence. The mixed fixture is not a source connection between L1 and L4.</p>
<p>An unmated outer seam authorizes no crossing. Full supported inward pads remain inside each dry cell; neighbor approaches, the standing Gauge hatch and Sump wet-side support are unbuilt. No installed SDK, native movement, source effects, completed map, runtime lighting or phone-performance claim follows.</p>
<p>'''+ ' · '.join([link('assets/room-archetypes/service-cell-modules-v1/reuse.json','Exact module reuse / buffer storage'),link('assets/room-archetypes/service-cell-modules-v1/authoring-check.json','Headless authoring proof'),link('assets/room-archetypes/service-cell-modules-v1/c6-schema-check.json','Pinned public C6 schema proof'),link('assets/room-archetypes/catalogue-v2.json','Combined three-form index'),link('art-source/room-archetypes/service-cells-v1/source-art-catalogue.json','187-entry / 245-disposition ledger')])+'''</p>
<p>The accepted LimeVault and all48 earlier task files remain unchanged. The combined index retains nine realm profiles,15 direct aliases and42 protected relations. This is not a claim of187 independent rooms or nine physical maps.</p>
<p><a href="view-provenance.json">Eight actual-export views and exact cameras/hides</a> · <a href="../index.html">Previous one-shell review, preserved at its original status</a></p>
<p class="quiet">Double-click index.html to review offline. All image links are relative; no account, build, CDN or server is needed. Images were visually inspected; browser layout remains unclaimed. Final source/ZIP identity is supplied by fixed-source.json in the portable bundle.</p></section></main></html>
'''
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
    count=check_html(DOC/'index.html',ROOT)
    dump(DOC/'review-links.json',dict(profile='artist-static-service-review-links-v1',relativeHtmlLinks=count,
        localHtmlResourcesExist=True,actualExportImagesReviewed=8,sourceReferenceImagesReviewed=2,
        browserLayoutReviewed=False,noServerRequired=True))
    print(json.dumps({'serviceGalleryRelativeLinks':count,'actualExportViews':8,'browserLayoutClaim':False}))


if __name__=='__main__':build()
