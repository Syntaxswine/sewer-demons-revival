"""Actual exported scenes, separate local plans, and full-source offline review."""
from html import escape
import json,textwrap
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,LIB,CFG,P,OUT,dump,sha,read
from pipeline import DOC,QUIET,check_html
from raster import render

def font(n):return ImageFont.load_default(size=n)

def caption(im,title,note,path):
    out=Image.new('RGB',(im.width,im.height+130),(29,28,27));out.paste(im,(0,130));d=ImageDraw.Draw(out);d.text((24,17),title,font=font(29),fill=(235,220,189))
    for i,line in enumerate(textwrap.wrap(note,110)):d.text((25,62+25*i),line,font=font(18),fill=(190,183,167))
    out.save(path)

def plan():
    im=Image.new('RGB',(1800,1190),(237,230,209));d=ImageDraw.Draw(im);ink=(50,59,52);muted=(89,98,85);green=(99,136,104);purple=(128,91,133);red=(161,77,49);wood=(111,102,82)
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1190" viewBox="0 0 1800 1190"><rect width="1800" height="1190" fill="#ede6d1"/>']
    def text(x,y,s,size=22,colour=ink):
        d.text((x,y),s,font=font(size),fill=colour);svg.append(f'<text x="{x}" y="{y+size}" font-family="sans-serif" font-size="{size}" fill="rgb{colour}">{escape(s)}</text>')
    def rect(x0,y0,x1,y1,fill=None,outline=ink,width=2,dashed=False):
        d.rectangle((x0,y0,x1,y1),fill=fill,outline=outline,width=width);svg.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{("none" if fill is None else "rgb"+str(fill))}" stroke="rgb{outline}" stroke-width="{width}"'+(' stroke-dasharray="10 8"' if dashed else '')+'/>')
    def line(points,colour=ink,width=2):
        d.line(points,fill=colour,width=width);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+'" fill="none" stroke="rgb'+str(colour)+'" stroke-width="'+str(width)+'"/>')
    text(26,18,'L6 FRONTAGES / TWO INDEPENDENT LOCAL FRAMES',32)
    text(28,72,'Same drawing scale; no world placement, common floor or direct connection is implied.',24)
    for x0,out,title,half,cid,source_label in [(450,QUIET,'QUIET BOOTH / FIXED FIRST PROFILE',1.8,'TheQuietBooth','Midway'),(1350,OUT,'LOST-AND-FOUND / NEW COUNTER PROFILE',1.35,'TheLostAndFound','Till + Wheel')]:
        text(x0-370,146,title,25);text(x0-370,191,('3.6 x 1.4m shaded step' if cid=='TheQuietBooth' else '2.7 x 1.4m customer pad / 2.9m covered depth'),21)
        text(x0-370,226,'LOCAL h0 only / body1.75m / full lane1 x 2.4m',21)
        def xy(x,y):return x0+x*150,650-y*150
        g=read(out/'geometry.json');a=read(out/'archetype.json')
        if cid=='TheLostAndFound':
            u,v=xy(-half,1.5);w,z=xy(half,0);rect(u,v,w,z,None,muted,2,True)
        for s in g['supports']:
            lo,hi=s['bounds']['min'],s['bounds']['max'];u,v=xy(lo['x'],hi['y']);w,z=xy(hi['x'],lo['y']);rect(u,v,w,z,(204,213,173),green)
        for b in g['blockers']:
            lo,hi=b['bounds']['min'],b['bounds']['max']
            if lo['h']<1.75 and hi['h']>0:
                u,v=xy(lo['x'],hi['y']);w,z=xy(hi['x'],lo['y']);rect(u,v,w,z,wood,wood,1)
        for n in a['anchors']:
            if n['role'] not in ['standing','story']:continue
            pos=n['position'];u,v=xy(pos['x']-.5,pos['y']+.5);w,z=xy(pos['x']+.5,pos['y']-.5);rect(u,v,w,z,None,green,2)
            u,v=xy(pos['x'],pos['y']);d.ellipse((u-5,v-5,u+5,v+5),fill=purple);svg.append(f'<circle cx="{u}" cy="{v}" r="5" fill="rgb{purple}"/>')
        u,v=xy(-.5,-1.4);w,z=xy(.5,-1.4);line([(u,v),(w,z)],red,5);u,v=xy(0,-1.4);line([(u,v),(u,v+36)],red,3)
        if cid=='TheQuietBooth':
            text(x0-330,407,'Closed boards/shutters',22);text(x0-330,444,'No interior/back travel',21);line([(x0-120,483),(x0,644)],muted)
            text(x0-365,925,'TheQuietBooth:exit:0 -> TheMidway / UNMATCHED',20,red)
            text(x0-365,966,'Automatic rest remains exact unexecuted source data',20)
        else:
            text(x0-195,485,'STAFF / CONTENT SPACE',20,muted);text(x0-181,518,'NO STANDING FLOOR',20,muted);text(x0-225,620,'solid .97m counter',21,(235,221,193))
            text(x0-365,925,'exit:0 -> Till / exit:1 -> Wheel / BOTH UNBOUND',20,red)
            text(x0-365,966,'One front seam; source destinations stay distinct',20)
        text(x0-345,302,'Inward approach y=-.85 / outer plane y=-1.40',20,red)
        text(x0-340,868,'No outside floor or exterior ground-height datum',20)
    text(28,1035,'Green = finite mesh-backed support; square outlines = full1m standing envelopes; purple = named centres.',21)
    text(28,1075,'Brown = actual low blockers; red = unmatched outer seam / outward normal. Roof envelopes are checked separately.',21)
    text(28,1115,'Shared fixed-size components do not prove a shared room, outside crossing, source trigger, native movement or performance.',21)
    target=DOC/'views';target.mkdir(parents=True,exist_ok=True);im.save(target/'two-local-profiles-plan.png');(target/'two-local-profiles-plan.svg').write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')

def main():
    V=DOC/'views';V.mkdir(parents=True,exist_ok=True);plan();records=[]
    poses=[('laf-front',[4.5,-5.,3.7],[0,-.4,1.4],6.,False,'Same6m orthographic height as the fixed Quiet front view. Finite customer pad only; empty content is deferred, not looted.'),
        ('laf-supported',[0,-.65,1.6],[.45,1.15,1.6],None,True,'Supported customer centre, eye1.60m / FOV70. Solid counter below; staff floor, stock and keeper remain unbuilt.'),
        ('laf-rear',[4.,4.,4.5],[0,.1,1.4],6.,False,'Free rear inspection of the new2.7m beam, hood, partial screens and back boundary. No staff standing support.')]
    for name,eye,target,ortho,supported,note in poses:
        im,_=render(P,eye,target,ortho=ortho);path=V/(name+'.png');caption(im,'LOST-AND-FOUND / EMPTY MEASURED SERVICE FRONTAGE',note,path)
        records.append(dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path),camera=dict(eyeNative=eye,targetNative=target,orthographicHeightM=ortho,verticalFovDegrees=None if ortho else 70,bodyCentreSupported=supported)))
    first=ROOT/'docs/art/room-archetypes/l6-frontages-v1/views';contact=Image.new('RGB',(1800,835),(237,230,209));d=ImageDraw.Draw(contact)
    d.text((24,18),'CLOSED QUIET / OPEN LOST-AND-FOUND',font=font(31),fill=(50,59,52));d.text((24,66),'Same free-camera /6m orthographic scale. No whole-form reuse or physical connection.',font=font(23),fill=(89,98,85))
    for x,path,label in [(0,first/'quiet-front.png','Fixed first81e69f3 / unchanged closed face'),(900,V/'laf-front.png','New counter/hood / same floor, post, awning data')]:
        image=Image.open(path);image=image.crop((0,130,image.width,image.height));image.thumbnail((900,650));contact.paste(image,(x+(900-image.width)//2,115));d.text((x+20,790),label,font=font(20),fill=(50,59,52))
    contact.save(V/'same-scale-comparison.png')
    choice=read(LIB/'source-choice.json');counts=read(OUT/'complexity.json');evidence=read(DOC/'headless-evidence.json');UP='../../../../';cards=[]
    for source in choice['sourceRecords']:
        r=source['selectedArt'];t=(ROOT/r['source']['snapshotPath']).read_text(encoding='utf-8');quiet=source['contentId']=='TheQuietBooth'
        cards.append('<article><h2>'+source['contentId']+'</h2><p>L6 · original selected illustrationv1 · '+('Fixed accepted first geometry81e69f3; this snapshot stays unchanged' if quiet else 'New measured profile / independent Architect review pending')+'</p><a href="'+UP+r['image']['path']+'"><img src="'+UP+r['image']['path']+'" alt="Unchanged selected source illustration"></a><details open><summary>Full original passage, including exact conditions and actions</summary><pre>'+escape(t)+'</pre></details><p><a href="'+UP+r['record']['path']+'">Original prompt/QA</a> · <a href="'+UP+r['source']['snapshotPath']+'">Exact source snapshot</a></p></article>')
    newviews=''.join('<a href="views/'+n+'.png"><img src="views/'+n+'.png" alt="Actual exported glTF '+n+'"></a>' for n,_,_,_,_,_ in poses)
    quietviews=''.join('<a href="../l6-frontages-v1/views/'+n+'.png"><img src="../l6-frontages-v1/views/'+n+'.png" alt="Unchanged fixed Quiet export '+n+'"></a>' for n in ['quiet-front','quiet-supported','quiet-roof'])
    core=(ROOT/CFG['coreLootEntry']['snapshotPath']).read_text(encoding='utf-8')
    html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L6 frontage two-profile review</title><style>body{max-width:1450px;margin:auto;padding:28px;background:#ede6d1;color:#323b34;font:18px/1.6 Georgia}img{width:100%;height:auto;display:block;margin:20px 0}article{padding:22px;background:#f5eddd;margin:26px 0;border:1px solid #cbbda2}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.6 Georgia}.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}a{color:#655043}@media(max-width:800px){.pair{display:block}}@media print{body{background:white}}</style><h1>L6 frontage / two independent measured profiles</h1><p>QuietBooth and LostAndFound share three fixed-size component types: floor tile, post and curved awning bay. All350 prior Artist paths stay byte-identical, including the first81408-byte buffer and its module records. The old first-example gallery remains a historical one-profile/proposal snapshot.</p><p>LostAndFound adds a separately authored2.7m beam, .97m solid counter, deeper rear hood and partial end screens. Its finite2.7x1.4m customer pad is LOCALh0; no staff floor, outside ground, step-down or connection to Quiet is supplied. Both locations use the ordinary1.75m/.25m body and a separately checked full1x2.4m lane.</p><p>Dense '+str(counts['source']['triangles'])+' -> production '+str(counts['production']['triangles'])+' triangles ('+f"{100*counts['productionFraction']:.2f}"+'%) for LostAndFound, with unchanged outer dimensions. Three shared module types use62 exact primitive /248 accessor signatures in BOTH exports; the complete old81408-byte buffer is retained, including its unused beam/board data. This proves component reuse, not whole-form reuse, runtime draw-call savings or phone performance.</p><p><a href="'+UP+'assets/room-archetypes/frontage-canopy-complete-v1/source-choice.json">Source choices and boundaries</a> · <a href="'+UP+'assets/room-archetypes/lost-found-frontage-v1/authoring.json">LostAndFound measured handoff</a> · <a href="'+UP+'assets/room-archetypes/lost-found-frontage-v1/visual-manifest.json">Complete visual identity</a> · <a href="'+UP+'assets/room-archetypes/quiet-booth-frontage-v1/visual-manifest.json">Fixed Quiet visual identity</a> · <a href="headless-evidence.json">Mesh/body/full-lane checks</a> · <a href="'+UP+'assets/room-archetypes/frontage-canopy-complete-v1/public-query-check.json">Public individual-query checks</a> · <a href="README.md">Reproduction and limits</a></p><a href="views/same-scale-comparison.png"><img src="views/same-scale-comparison.png" alt="Actual fixed Quiet and new LostAndFound exports at the same orthographic scale"></a><a href="views/two-local-profiles-plan.png"><img src="views/two-local-profiles-plan.png" alt="Separate local frames with finite support, counter and unmatched source boundaries"></a><p><a href="views/two-local-profiles-plan.svg">Editable plan SVG</a></p><h2>New LostAndFound / actual glTF</h2>'+newviews+'<details><summary>Unchanged Quiet / actual first glTF views</summary>'+quietviews+'</details><div class="pair">'+''.join(cards)+'</div><details><summary>Original core room-thought loot-table fragment (retained, unexecuted)</summary><pre>'+escape(core)+'</pre><p><a href="'+UP+CFG['coreLootEntry']['snapshotPath']+'">Exact fragment bytes</a>. Its full original file/span/hash are recorded in the handoff. No new optional pickup, reward, stock state or keeper action is implemented.</p></details><p>LostAndFound:exit:0→Till and exit:1→Wheel stay distinct IDs/directions/conditions through one unmatched public-front association. Counter is an actual blocker; stock/keeper/rope/fire-tree/clue/loot remain exact source data and empty reservations. An empty geometry kit does not assert a looted state. Quiet automatic rest remains unchanged and unexecuted.</p><p>Source/art fidelity and measured Artist authoring only. No common external floor, campaign route, source-entry permission, SDK movement, native renderer or final human material/tiling approval. Actual offline glTF inspection images are not ImageGen scenes. No account/server/CDN needed; browser layout remains unclaimed. Full repository and recorded dependencies are required to reproduce exports.</p></html>\n'
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
    dump(DOC/'view-provenance.json',dict(profile='artist-l6-complete-actual-export-views-v1',newGeometryEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),gltfSha256=sha(OUT/'production.gltf'),newViews=records,unchangedFirstViewProvenance=dict(path='docs/art/room-archetypes/l6-frontages-v1/view-provenance.json',sha256=sha(ROOT/'docs/art/room-archetypes/l6-frontages-v1/view-provenance.json')),comparison=dict(path=(V/'same-scale-comparison.png').relative_to(ROOT).as_posix(),sha256=sha(V/'same-scale-comparison.png'),sameOrthographicHeightM=6.,inputs=[dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p)) for p in [first/'quiet-front.png',V/'laf-front.png']]),renderer=dict(path='tools/art/room-archetypes/l6_frontages_complete/raster.py',sha256=sha(ROOT/'tools/art/room-archetypes/l6_frontages_complete/raster.py')),runtimeClaim=False))
    links=check_html(DOC/'index.html',ROOT);dump(DOC/'checks.json',dict(result='pass',relativeLinks=links,newActualExportViews=3,unchangedFirstActualExportViews=3,measuredProfiles=2,proposalOnlyProfiles=0,manualVisualReview='See final Artist handoff and README; generated status is not independent acceptance',browserLayoutReviewed=False,retainedHelpers=[]));print(json.dumps(dict(newActualExportViews=3,relativeLinks=links)))
if __name__=='__main__':main()
