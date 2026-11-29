"""Static one-shell art review, with no app/build/server dependency to view."""
from pathlib import Path
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json
from build_shell import ROOT,OUT,dump,sha

DOC=ROOT/'docs/art/room-archetypes'


class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.ids=set()
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:self.ids.add(attrs['id'])
        for name in ['href','src']:
            if name in attrs:self.links.append(attrs[name])


def check_html(path,root):
    p=Links();p.feed(path.read_text(encoding='utf-8'));count=0
    for value in p.links:
        u=urlsplit(value)
        if u.scheme or u.netloc:continue
        if not u.path:
            if u.fragment and unquote(u.fragment) not in p.ids:raise ValueError('Broken local fragment '+value)
            continue
        target=(path.parent/unquote(u.path)).resolve()
        if not target.is_relative_to(root.resolve()) or not target.is_file():raise ValueError('Broken/outside local review link '+value)
        count+=1
    return count


def build():
    ledger=json.loads((ROOT/'art-source/room-archetypes/source-art-catalogue.json').read_text(encoding='utf-8'))
    form=json.loads((ROOT/'assets/room-archetypes/catalogue-v1.json').read_text(encoding='utf-8'))['archetypes'][0]
    selected=next(x for x in ledger['entries'] if x['contentId']=='TheLimeVault')
    ref=selected['sourceConstraint']['source'];art=selected['acceptedArtInterpretation']
    passage=(ROOT/ref['snapshotPath']).read_text(encoding='utf-8')
    desc=passage.split('\n',1)[1].split('<<if',1)[0].strip()
    paragraphs=''.join('<p>'+escape(p.replace('\n',' '))+'</p>' for p in desc.split('\n\n'))
    levels=''.join('<tr><td>'+p['levelId']+'</td><td>'+escape(p['label'])+'</td><td>'+str(sum(e['levelId']==p['levelId'] for e in ledger['entries']))+'</td></tr>' for p in ledger['realmProfiles'])
    h='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A5 / Empty LimeVault and source-to-form catalogue</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#eae4d4;color:#283631;font:17px/1.6 Georgia,serif}main{max-width:1120px;margin:auto;padding:34px 24px}header{border-bottom:2px solid #7b8b77;padding-bottom:22px}h1{font-size:clamp(28px,5vw,43px);line-height:1.15}h2{font-size:28px;margin:38px 0 12px}a{color:#355d62;text-underline-offset:3px}nav{display:flex;gap:22px;flex-wrap:wrap}.status{display:inline-block;padding:5px 12px;border:1px solid #a28b61;background:#f2e5c9;font:15px/1.5 system-ui,sans-serif}figure{margin:24px 0;padding:14px;background:#f5f0e3;border:1px solid #c8bfa8}img{width:100%;height:auto;display:block}figcaption{font:15px/1.5 system-ui,sans-serif;margin-top:12px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair figure{margin-top:0}table{border-collapse:collapse;width:100%;font:16px/1.45 system-ui,sans-serif}td,th{border-bottom:1px solid #c1bcaa;text-align:left;vertical-align:top;padding:10px 8px}code{font-size:.88em;overflow-wrap:anywhere}details{border-top:1px solid #c7beaa;margin-top:20px;padding-top:16px}summary{cursor:pointer;font-weight:bold}.quiet{font:15px/1.5 system-ui,sans-serif;color:#55665b}.source{max-width:80ch}pre{padding:15px;background:#f4efdf;overflow:auto}@media(max-width:720px){.pair{display:block}}@media print{body{background:white}main{max-width:none;padding:0}figure{break-inside:avoid}nav{display:none}details{display:block}a{color:inherit}}
</style><main><header><span class="status">A5 EARLY CANDIDATE / ARCHITECT REVIEW PENDING</span>
<h1>An empty dry vault, with the story connections kept separate</h1>
<p>One measured LimeVault shell accompanies the source-linked classification of all 187 selected entries across nine realms. These are not 187 independent rooms or completed physical maps.</p>
<nav><a href="#prototype">Shell views</a><a href="#source">Original room</a><a href="#measurements">Measurements</a><a href="#coverage">Nine-level catalogue</a></nav></header>
<section id="prototype"><h2>TheLimeVault / proposed form v1</h2><p>Landscape and contents in the accepted picture guide the dry masonry, repeated vault bays and near-return/far-door distinction. Dimensions are newly authored. Shelf areas are empty reservations; no unique items, cast or source effects are created.</p>
<figure><a href="views/01-interior.png"><img src="views/01-interior.png" alt="Actual exported empty vault, eye at 1.6m, showing the distinct far door"></a><figcaption>Actual exported production geometry, neutral offline CPU review light. Eye 1.60m / vertical FOV70°. This is not a runtime frame.</figcaption></figure>
<div class="pair"><figure><a href="views/02-cutaway.png"><img src="views/02-cutaway.png" alt="Named-part cutaway of the complete exported vaulted shell"></a><figcaption>Review-only cutaway. The complete export retains all parts; <a href="view-provenance.json">exact hidden IDs and cameras</a> are recorded.</figcaption></figure>
<figure><a href="views/03-plan-clearance.png"><img src="views/03-plan-clearance.png" alt="Finite floor panels, full-width inward approaches, outer collar seams and empty shelf zones"></a><figcaption>Finite supports, geometric seams, separate supported approaches and empty reservations.</figcaption></figure></div></section>
<section id="source"><h2>Original room and selected picture</h2><p class="quiet">L3 / TheLimeVault / illustration v1 / A3 reviewed selection; final human approval remains open. Shell acceptance and native binding are separate.</p>
<figure><a href="../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png"><img loading="lazy" src="../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png" alt="Accepted A3 LimeVault illustration with dry lime shelves, powder and far door"></a><figcaption>Unchanged A3 reference, not the new measured shell. The shell supplies no sacks, bones or shelves. <a href="../../../art-source/room-illustrations/L3/TheLimeVault/v1.record.json">Original request and QA</a>.</figcaption></figure>
<div class="source">'''+paragraphs+'''</div>
<p><a href="../../../art-source/room-illustrations/source-passages/L3-TheLimeVault.twee">Exact full passage snapshot, including original automatic rest code and both exits</a>. Near RETURN goes to ChokedArch; FAR door goes to DeadLetterDrain. The prototype does not implement the source effects.</p></section>
<section id="measurements"><h2>Measured proposal, not image-derived scale</h2><table><tr><th>Feature</th><th>Value</th></tr>
<tr><td>Interior / roof</td><td>4×6m clear floor; 2m bays; 2.20m spring, 3.40m crown; ribs project inward 0.06m</td></tr>
<tr><td>Opening / guaranteed lane</td><td>1.60×2.40m real aperture; 1.00m lane; standard body 1.75m high, radius0.25m</td></tr>
<tr><td>Seams / approaches</td><td>Outer collar seams y=±4.00m; inward standing anchors y=±3.45m; full1×1m squares supported</td></tr>
<tr><td>Simplification</td><td>6,228→2,196 triangles (35.26% retained); dense editable source kept; constant flat solids not padded</td></tr>
<tr><td>Frame / transforms</td><td>Native x,y,h metres; origin floor centre; +y far door. Quarter turns/translation only. glTF (x,h,-y), determinant+1 once.</td></tr></table>
<p>An unmated outer seam cannot be crossed. Compatible collars must butt without positive-volume overlap; later assembly must prove full support over the combined panels and map them to one physical floor. Source trigger planes and source-route eligibility remain separate.</p>
<details><summary>Editable data, checks and limits</summary><p>
<a href="../../../art-source/room-archetypes/lime-vault.json">Construction parameters</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/production.gltf">Complete production glTF</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/production.obj">Native OBJ</a> · <a href="../../../art-source/room-archetypes/source.obj">Dense source OBJ</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/geometry.json">C6-shaped geometry</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/authoring.json">Mesh/proxy/port/source handoff</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/authoring-check.json">Authoring checks/refusals</a> · <a href="../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/c6-schema-check.json">Public C6 schema check</a></p>
<p>Actual exported triangles back the five finite support panels. Continuous expanded-body/lane sweeps and proper transforms are authoring evidence. They are not installed Nautilus movement, provider conformance, campaign geometry or playability proof. Mortar and lime scumble are original editable painterly skins, with no photograph or A3 pixel input.</p></details></section>
<section id="coverage"><h2>Nine realms, seven form families</h2><p>Passage run; cell/service bay; hall/junction; basin/edge; vertical link; frontage/niche/canopy; open field/shelf/cliff. Realm profiles retain different silhouettes, enclosure, support and materials.</p><table><tr><th>Level</th><th>Realm profile</th><th>Entries</th></tr>'''+levels+'''</table>
<p>All 245 original passage dispositions and 15 direct aliases are retained. There are __RELATION_COUNT__ protected relation records and explicit unresolved native/dynamic-route cases. Only this one new shell is measured; broader compatible reuse remains to be proved.</p>
<p><a href="catalogue.md">Full human-readable classification</a> · <a href="../../../art-source/room-archetypes/source-art-catalogue.json">Complete source/art/evidence ledger</a> · <a href="../../../assets/room-archetypes/catalogue-v1.json">Bounded C6-shaped design index</a> · <a href="README.md">Detailed handoff and rebuild commands</a></p>
<p class="quiet">This small prototype review includes one unchanged reference picture. The previously delivered complete A3 gallery holds all187 pictures. No new ImageGen batch, unique items, runtime, phone or publication changes belong to this checkpoint.</p></section></main></html>'''
    h=h.replace('__RELATION_COUNT__',str(len(ledger['relations'])))
    (DOC/'index.html').write_text(h,encoding='utf-8',newline='\n')
    count=check_html(DOC/'index.html',ROOT)
    dump(DOC/'review-links.json',dict(profile='artist-static-review-links-v1',relativeHtmlLinks=count,
         localHtmlResourcesExist=True,visualGeometryImagesReviewed=True,browserLayoutReviewed=False,
         noServerRequired=True,limits=['Static link/art inspection only; browser layout is unclaimed.']))
    print(json.dumps({'relativeHtmlLinks':count,'serverNeeded':False,'browserLayoutClaim':False}))


if __name__=='__main__':build()
