"""One actual L7 native example and a clearly unmeasured second source proposal."""
from html import escape
import textwrap
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,LIB,CFG,P,dump,sha,read
from pipeline import DOC,OUT,check_html
from raster import render
def font(n):return ImageFont.load_default(size=n)
def caption(im,title,note,path):
    out=Image.new('RGB',(im.width,im.height+150),(29,28,27));out.paste(im,(0,150));d=ImageDraw.Draw(out);d.text((24,17),title,font=font(29),fill=(235,220,189))
    for i,line in enumerate(textwrap.wrap(note,110)):d.text((25,62+25*i),line,font=font(18),fill=(190,183,167))
    out.save(path)

def plan():
    im=Image.new('RGB',(1800,1220),(237,230,209));d=ImageDraw.Draw(im);ink=(50,59,52);muted=(89,98,85);green=(99,136,104);blue=(90,108,133);purple=(128,91,133);red=(161,77,49);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1220"><rect width="1800" height="1220" fill="#ede6d1"/>']
    def text(x,y,s,size=22,c=ink):d.text((x,y),s,font=font(size),fill=c);svg.append(f'<text x="{x}" y="{y+size}" font-family="sans-serif" font-size="{size}" fill="rgb{c}">{escape(s)}</text>')
    def rect(x0,y0,x1,y1,fill=None,c=ink,width=2,dash=False):
        if not dash:d.rectangle((x0,y0,x1,y1),fill=fill,outline=c,width=width)
        else:
            if fill is not None:d.rectangle((x0,y0,x1,y1),fill=fill)
            for a,b in [((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))]:
                length=((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
                for start in range(0,int(length),16):
                    stop=min(start+9,length);d.line([(a[0]+(b[0]-a[0])*v/length,a[1]+(b[1]-a[1])*v/length) for v in [start,stop]],fill=c,width=width)
        svg.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{("none" if fill is None else "rgb"+str(fill))}" stroke="rgb{c}" stroke-width="{width}"'+(' stroke-dasharray="9 7"' if dash else '')+'/>')
    def line(points,c=ink,width=2):d.line(points,fill=c,width=width);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+'" fill="none" stroke="rgb'+str(c)+'" stroke-width="'+str(width)+'"/>')
    text(26,20,'L7 ORGANIC STANDING / ONE MEASURED EXAMPLE',32);text(28,74,'Independent source locations; no physical adjacency, shared floor or second native profile is implied.',23)
    text(50,150,'TheSurgery / MEASURED EMPTY CELL',25);text(50,194,'3.6 x 4.8m inside / LOCAL h0 / full lane1 x 2.4m',21);text(50,232,'Firm grown-bone tiles; living ribs/lining shown statically',21)
    x0,y0,scale=450,808,100
    def xy(x,y):return x0+x*scale,y0-y*scale
    g=read(OUT/'geometry.json');a=read(OUT/'archetype.json')
    for s in g['supports']:
        lo,hi=s['bounds']['min'],s['bounds']['max'];u,v=xy(lo['x'],hi['y']);w,z=xy(hi['x'],lo['y']);rect(u,v,w,z,(204,213,173),green)
    for b in g['blockers']:
        lo,hi=b['bounds']['min'],b['bounds']['max']
        if lo['h']<1.75 and hi['h']>0:
            u,v=xy(lo['x'],hi['y']);w,z=xy(hi['x'],lo['y']);rect(u,v,w,z,(111,102,82),(111,102,82),1)
    for z in a['reservedZones']:
        lo,hi=z['bounds']['min'],z['bounds']['max'];u,v=xy(lo['x'],hi['y']);w,zv=xy(hi['x'],lo['y']);rect(u,v,w,zv,None,blue,2,True)
    for n in a['anchors']:
        if n['role'] not in ['standing','story']:continue
        p=n['position'];u,v=xy(p['x']-.5,p['y']+.5);w,z=xy(p['x']+.5,p['y']-.5);rect(u,v,w,z,None,green,2);u,v=xy(p['x'],p['y']);d.ellipse((u-5,v-5,u+5,v+5),fill=purple);svg.append(f'<circle cx="{u}" cy="{v}" r="5" fill="rgb{purple}"/>')
    u,v=xy(-.5,-.24);w,z=xy(.5,-.24);line([(u,v),(w,z)],red,5);u,v=xy(0,-.24);line([(u,v),(u,v+36)],red,3)
    text(50,866,'Outer plane y=-.24 / supported inward anchor y=.31',20,red);text(50,907,'TheSurgery:exit:0 -> MeatRow / UNMATCHED',21,red);text(50,946,'Original decline action / preceding soothe8 retained',20);text(50,982,'Dashed zones: slab, tray, Cutter are empty reservations',20)
    text(970,150,'TheStillborn / SOURCE-ART PROPOSAL ONLY',25,blue);text(970,194,'Possible3.6 x 3.6m interior / dimensions newly proposed',21,blue);text(970,232,'No measured supports, ports, native export or reuse proof',21,blue)
    rect(1120,362,1480,722,None,blue,3,True);text(1162,450,'Cold / grey / inert',22,blue);text(1150,490,'Half-made anatomy',22,blue);text(1136,554,'Never-opened valve:',21,blue);text(1172,590,'landmark only',21,blue)
    text(970,794,'Exact source exits -> BoneLoom and -> Cloaca',21,blue);text(970,837,'Original automatic conditional rest retained as data',20,blue);text(970,882,'No new crouch, moving floor, water bridge or opening',20,blue);text(970,930,'Potential floor/rib/arch component reuse still unproved',20,blue)
    text(28,1060,'Green = actual finite flat support; square outlines = full1m standing envelopes; purple = named centres.',21);text(28,1100,'Brown = body-height blocker slice; red = unmatched outer seam. Full2.4m headroom is checked separately.',21);text(28,1140,'Empty reservations grant no cast, instruments, grafts, treatment, rest, source entry, campaign connection or SDK capability.',21)
    V=DOC/'views';V.mkdir(parents=True,exist_ok=True);im.save(V/'measured-and-proposed-plan.png');(V/'measured-and-proposed-plan.svg').write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')

def main():
    V=DOC/'views';V.mkdir(parents=True,exist_ok=True);plan();records=[]
    poses=[('surgery-front',[4.8,-6.8,4.1],[0,1.9,1.6],8.5,False,None,'Full actual export, free inspection camera. Only the front return arch is open; all outside support is unbuilt.'),
        ('surgery-supported',[0,.31,1.6],[0,3.2,1.3],None,True,None,'Supported inward anchor, eye1.60m / FOV70. Slab, tray, Cutter and grafts remain unbuilt; no treatment or biology runs.'),
        ('surgery-cutaway',[5.5,-4.,6.0],[0,2.1,1.4],8.0,False,lambda mid:mid.startswith(('entry.','vault.','wall.right')),'Actual export inspection cutaway: front cap, outer vault skin and right wall panels hidden. Ribs/floor/back stay intact.')]
    for name,eye,target,ortho,supported,hidden,note in poses:
        im,removed=render(P,eye,target,hidden=hidden,ortho=ortho);path=V/(name+'.png');caption(im,'THE SURGERY / EMPTY GROWN-BONE ARCHITECTURE',note,path);records.append(dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path),camera=dict(eyeNative=eye,targetNative=target,orthographicHeightM=ortho,verticalFovDegrees=None if ortho else 70,bodyCentreSupported=supported),hiddenMeshIds=removed,cutaway=hidden is not None))
    source=read(LIB/'source-choice.json');counts=read(OUT/'complexity.json');UP='../../../../';cards=[]
    for choice in source['sourceRecords']:
        r=choice['selectedArt'];t=(ROOT/r['source']['snapshotPath']).read_text(encoding='utf-8');measured=choice['contentId']=='TheSurgery';cards.append('<article><h2>'+choice['contentId']+'</h2><p>L7 · selected illustrationv1 · '+('One measured native profile / independent review pending' if measured else 'Source/art proposal only / no second native geometry')+'</p><a href="'+UP+r['image']['path']+'"><img src="'+UP+r['image']['path']+'" alt="Exact selected source illustration"></a><details open><summary>Full original passage, including exact mechanics</summary><pre>'+escape(t)+'</pre></details><p><a href="'+UP+r['record']['path']+'">Original prompt/QA</a> · <a href="'+UP+r['source']['snapshotPath']+'">Exact original snapshot</a></p></article>')
    views=''.join('<a href="views/'+n+'.png"><img src="views/'+n+'.png" alt="Actual exported glTF '+n+'"></a>' for n,_,_,_,_,_,_ in poses)
    html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L7 first organic standing example</title><style>body{max-width:1450px;margin:auto;padding:28px;background:#ede6d1;color:#323b34;font:18px/1.6 Georgia}img{width:100%;height:auto;display:block;margin:20px 0}article{padding:22px;background:#f5eddd;margin:26px 0;border:1px solid #cbbda2}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.6 Georgia}.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}a{color:#655043}@media(max-width:800px){.pair{display:block}}@media print{body{background:white}}</style><h1>L7 organic standing / first measured example</h1><p>TheSurgery and TheStillborn are independent source locations. Only Surgery is measured here; Stillborn remains a proposal for source-compatible component reuse after this checkpoint. All405 accepted Artist paths and ten previous form records remain fixed.</p><p>Surgery has a newly authored3.6x4.8m interior, LOCALh0, firm grown-bone tile floor, articulated bone ribs under a curved lining and one front return arch. Physical aperture1.6m wide /2.8m crown is separate from the guaranteed full1x2.4m lane. The ordinary1.75m/.25m body is checked separately. The inward point is .55m inside the outer mating plane; outside MeatRow support and the counterpart are unbuilt.</p><p>Dense '+str(counts['source']['triangles'])+' -> production '+str(counts['production']['triangles'])+' triangles ('+f"{100*counts['productionFraction']:.2f}"+'%), with unchanged outer bounds. Real rib/vault curves60->24, rib sections12->8 and curved cap spans20->8; flat solids are not quota-subdivided. Production is analytically resampled, not claimed to keep every third source vertex.</p><p><a href="'+UP+'assets/room-archetypes/organic-rib-kit-v1/source-choice.json">Two-source proposal and exact original rows/witnesses</a> · <a href="'+UP+'assets/room-archetypes/surgery-bone-cell-v1/authoring.json">Measured Surgery handoff</a> · <a href="'+UP+'assets/room-archetypes/surgery-bone-cell-v1/visual-manifest.json">Separate complete visual identity</a> · <a href="headless-evidence.json">Mesh/support/body/full-lane checks</a> · <a href="'+UP+'assets/room-archetypes/organic-rib-kit-v1/public-query-check.json">Public individual-query checks</a> · <a href="README.md">Reproduction and limits</a></p><a href="views/measured-and-proposed-plan.png"><img src="views/measured-and-proposed-plan.png" alt="Actual Surgery local supports and explicitly unmeasured Stillborn proposal"></a><p><a href="views/measured-and-proposed-plan.svg">Editable plan SVG</a></p>'+views+'<div class="pair">'+''.join(cards)+'</div><p>Surgery decline/soothe8 and conditional graft enumeration/install remain exact unexecuted source data. Cutter, slab, tray, stock, grafts and other landmarks are empty reservations only. Stillborn remains the dead/inert room: its never-opened valve is not a route, and its automatic conditional REST_TIME then hp=maxhp is neither executed nor optionalized.</p><p>Within-Surgery fixed component instancing is measured. Two-location/whole-form reuse, runtime performance, SDK/provider, source-entry/gameplay, connected campaign and final human material/tiling approval remain open. Actual offline glTF views are not new ImageGen scenes or a game renderer. No account/server/CDN is needed; browser layout is unclaimed. Full repository and recorded dependencies are required for reproduction.</p></html>\n'
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n');dump(DOC/'view-provenance.json',dict(profile='artist-l7-first-actual-export-views-v1',geometryEntry='assets/room-archetypes/surgery-bone-cell-v1/production.gltf',gltfSha256=sha(OUT/'production.gltf'),views=records,renderer=dict(path='tools/art/room-archetypes/l7_organic_first/raster.py',sha256=sha(ROOT/'tools/art/room-archetypes/l7_organic_first/raster.py')),runtimeClaim=False));links=check_html(DOC/'index.html',ROOT);dump(DOC/'checks.json',dict(result='pass',relativeLinks=links,actualExportViews=3,measuredProfiles=1,proposalOnlyProfiles=1,browserLayoutReviewed=False,retainedHelpers=[]));print(dict(actualExportViews=3,relativeLinks=links))
if __name__=='__main__':main()
