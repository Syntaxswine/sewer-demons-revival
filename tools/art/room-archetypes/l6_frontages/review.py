"""Actual glTF views and a measured/proposal comparison, without a game renderer."""
from html import escape
import json,textwrap
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,LIB,CFG,active,dump,sha,read
from pipeline import DOC,check_html
from raster import render

def font(n):return ImageFont.load_default(size=n)
def caption(im,title,note,path):
    out=Image.new('RGB',(im.width,im.height+130),(29,28,27));out.paste(im,(0,130));d=ImageDraw.Draw(out);d.text((24,17),title,font=font(29),fill=(235,220,189))
    for i,line in enumerate(textwrap.wrap(note,110)):d.text((25,62+25*i),line,font=font(18),fill=(190,183,167))
    out.save(path)

def plan():
    im=Image.new('RGB',(1800,1080),(237,230,209));d=ImageDraw.Draw(im);ink=(50,59,52);muted=(89,98,85);green=(99,136,104);blue=(90,108,133);purple=(128,91,133);red=(161,77,49)
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1080" viewBox="0 0 1800 1080"><rect width="1800" height="1080" fill="#ede6d1"/>']
    def text(x,y,s,size=22,colour=ink):
        d.text((x,y),s,font=font(size),fill=colour);svg.append(f'<text x="{x}" y="{y+size}" font-family="sans-serif" font-size="{size}" fill="rgb{colour}">{escape(s)}</text>')
    def rect(x0,y0,x1,y1,fill=None,outline=ink,width=2,dashed=False):
        d.rectangle((x0,y0,x1,y1),fill=fill,outline=outline,width=width);svg.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{("none" if fill is None else "rgb"+str(fill))}" stroke="rgb{outline}" stroke-width="{width}"'+(' stroke-dasharray="10 8"' if dashed else '')+'/>')
    def line(points,colour=ink,width=2):
        d.line(points,fill=colour,width=width);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+'" fill="none" stroke="rgb'+str(colour)+'" stroke-width="'+str(width)+'"/>')
    text(26,18,'L6 FRONTAGE / ONE MEASURED EXAMPLE, ONE PROPOSAL',32)
    text(28,72,'Shared component intention is separate from demonstrated two-location reuse.',24)
    text(70,151,'TheQuietBooth / MEASURED LOCAL STEP',25)
    text(70,194,'3.6 x 1.4m / LOCAL h0 / body1.75m + lane1 x 2.4m')
    x0,y0,scale=410,460,150
    def xy(x,y):return x0+x*scale,y0-y*scale
    g=read(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/geometry.json')
    for s in g['supports']:
        a,b=s['bounds']['min'],s['bounds']['max'];u,v=xy(a['x'],b['y']);w,z=xy(b['x'],a['y']);rect(u,v,w,z,(204,213,173),green)
    for b in g['blockers']:
        a,c=b['bounds']['min'],b['bounds']['max']
        if a['h']<1.75 and c['h']>0:
            u,v=xy(a['x'],c['y']);w,z=xy(c['x'],a['y']);rect(u,v,w,z,(111,102,82),(111,102,82),1)
    u,v=xy(-.5,-.35);w,z=xy(.5,-1.35);rect(u,v,w,z,None,green,4)
    u,v=xy(-.5,-1.4);w,z=xy(.5,-1.4);line([(u,v),(w,z)],red,5);u,v=xy(0,-1.4);line([(u,v),(u,v+40)],red,3)
    u,v=xy(0,-.65);d.ellipse((u-6,v-6,u+6,v+6),fill=purple);svg.append(f'<circle cx="{u}" cy="{v}" r="6" fill="rgb{purple}"/>')
    text(70,290,'Closed board/shutter face; no interior/back port',22);line([(320,331),(410,445)],muted)
    text(70,719,'Front plane y=-1.40; inward anchor y=-.85 (.55m)',21,red)
    text(70,757,'TheQuietBooth:exit:0 -> TheMidway / UNMATCHED',21,red)
    text(70,797,'Front and sides open; outside floor/height unbuilt',21)
    text(70,835,'Step thickness .18m does not set an exterior ground',21)
    text(966,151,'TheLostAndFound / PROPOSAL ONLY',25,blue)
    text(966,194,'Possible 2.7m frontage / canopy, frame and step bays',21,blue)
    rect(1050,430,1455,640,None,blue,3,True);rect(1050,405,1455,435,None,blue,3,True);line([(1048,430),(1457,430)],blue,3)
    text(1000,281,'Open counter/roof, not a closed Quiet cell',22,blue)
    text(1000,319,'No measured support, ports or second native export',21,blue)
    text(1064,466,'COUNTER / DEFERRED',21,blue)
    text(1064,508,'Unmeasured customer approach',21,blue)
    text(1000,686,'Original routes -> Till and -> Wheel remain distinct',21,blue)
    text(1000,728,'No direct Quiet <-> LostAndFound shortcut',21,blue)
    text(1000,770,'Stock / keeper / rope / clue / loot all deferred',21,blue)
    text(28,920,'Green = actual finite support; outline square = full1m inward pad; red = outer plane/normal.',21)
    text(28,958,'This body-height plan does not certify roof clearance. Actual canopy/hem/post/beam envelopes are checked separately.',21)
    text(28,996,'No source triggers, automatic rest, campaign floor, outside standing support or installed SDK movement is implemented.',21)
    target=DOC/'views';target.mkdir(parents=True,exist_ok=True);im.save(target/'measured-and-proposed-plan.png');(target/'measured-and-proposed-plan.svg').write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')

def main():
    V=DOC/'views';V.mkdir(parents=True,exist_ok=True);plan();p=active()[0];records=[]
    poses=[('quiet-front',[4.5,-5.,3.7],[0,-.4,1.4],6.,False,'Free review camera; only the actual finite shaded step is built. Outside remains unbuilt.'),
        ('quiet-supported',[0,-.65,1.6],[1.5,-.1,.35],None,True,'Sidelong/down from the supported LOCAL step, eye1.60m / FOV70. Outside unbuilt; no rest/action execution.'),
        ('quiet-roof',[3,-3,5],[0,-.55,1.5],5.5,False,'Actual curved canopy/hem and fixed frame; free inspection camera, not a standing path.')]
    for name,eye,target,ortho,supported,note in poses:
        im,_=render(p,eye,target,ortho=ortho);path=V/(name+'.png');caption(im,'THE QUIET BOOTH / EMPTY MEASURED FRONTAGE',note,path)
        records.append(dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path),camera=dict(eyeNative=eye,targetNative=target,orthographicHeightM=ortho,verticalFovDegrees=None if ortho else 70,bodyCentreSupported=supported)))
    choice=read(LIB/'source-choice.json');counts=read(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/complexity.json');UP='../../../../';cards=[]
    for source in choice['sourceRecords']:
        r=source['selectedArt'];text=(ROOT/r['source']['snapshotPath']).read_text(encoding='utf-8');measured=source['contentId']=='TheQuietBooth'
        cards.append('<article><h2>'+source['contentId']+'</h2><p>L6 · original selected illustrationv1 · '+('ONE measured profile / Artist candidate, independent review pending' if measured else 'SOURCE/ART PROPOSAL ONLY / no measured native profile')+'</p><a href="'+UP+r['image']['path']+'"><img src="'+UP+r['image']['path']+'" alt="Unchanged original selected illustration"></a><details open><summary>Full original source, including exact mechanics</summary><pre>'+escape(text)+'</pre></details><p><a href="'+UP+r['record']['path']+'">Exact original prompt/QA</a> · <a href="'+UP+r['source']['snapshotPath']+'">Exact source snapshot</a></p></article>')
    views=''.join('<a href="views/'+n+'.png"><img src="views/'+n+'.png" alt="Actual glTF '+n+'"></a>' for n,_,_,_,_,_ in poses)
    html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L6 frontage first example</title><style>body{max-width:1450px;margin:auto;padding:28px;background:#ede6d1;color:#323b34;font:18px/1.6 Georgia}img{width:100%;height:auto;display:block;margin:20px 0}article{padding:22px;background:#f5eddd;margin:26px 0;border:1px solid #cbbda2}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.6 Georgia}.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}a{color:#655043}@media(max-width:800px){.pair{display:block}}@media print{body{background:white}}</style><h1>L6 frontage / first measured example</h1><p>QuietBooth and LostAndFound are independent source locations. Only the Quiet frontage is measured here; two-location/whole-form reuse is not yet proved. All298 earlier Artist paths remain fixed.</p><p>New authored dimensions:3.6m wide x1.4m deep finite step, LOCAL top h0. Fixed1.75m/.25m body and full1x2.4m lane are measured separately. Closed boards/shutters stand behind an open awning-shadow; there is no modeled interior, back route, outside ground or step-down.</p><p>Dense '+str(counts['source']['triangles'])+' -> production '+str(counts['production']['triangles'])+' triangles ('+f"{100*counts['productionFraction']:.2f}"+'%). Actual curved cloth source retained; flat frame/step are not quota-subdivided. Original broad painterly vector skins; human material/tiling approval remains open.</p><p><a href="'+UP+'assets/room-archetypes/frontage-canopy-kit-v1/source-choice.json">Source choices/proposal</a> · <a href="'+UP+'assets/room-archetypes/quiet-booth-frontage-v1/authoring.json">Measured handoff</a> · <a href="'+UP+'assets/room-archetypes/quiet-booth-frontage-v1/visual-manifest.json">Separate complete visual identity</a> · <a href="headless-evidence.json">Mesh/support/body/lane checks</a> · <a href="'+UP+'assets/room-archetypes/frontage-canopy-kit-v1/public-query-check.json">Public individual query checks</a></p><a href="views/measured-and-proposed-plan.png"><img src="views/measured-and-proposed-plan.png" alt="Measured Quiet step and explicitly unmeasured LostAndFound proposal"></a><p><a href="views/measured-and-proposed-plan.svg">Editable plan SVG</a></p>'+views+'<div class="pair">'+''.join(cards)+'</div><p>Quiet original automatic conditional REST_TIME followed by hp=maxhp stays exact source data; it is neither implemented nor recast as optional. LostAndFound conditional keeper/loot text and fire-tree story remain source data without stock, NPC, rope, clue or action adoption. Source Midway/Till/Wheel counterparts stay unbuilt.</p><p>Actual exported glTF offline views, not ImageGen or a game renderer. No source entry, native SDK/campaign connection, runtime lighting or playable claim. Static offline review, no server/account/build/CDN; browser layout unclaimed. Full repository is needed to reproduce native outputs.</p></html>\n'
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
    dump(DOC/'view-provenance.json',dict(profile='artist-l6-first-actual-export-views-v1',geometryEntry='assets/room-archetypes/quiet-booth-frontage-v1/production.gltf',gltfSha256=sha(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/production.gltf'),views=records,renderer=dict(path='tools/art/room-archetypes/l6_frontages/raster.py',sha256=sha(ROOT/'tools/art/room-archetypes/l6_frontages/raster.py'),derivedFrom=dict(path='tools/art/room-archetypes/passage_runs/raster.py',sha256=sha(ROOT/'tools/art/room-archetypes/passage_runs/raster.py'))),runtimeClaim=False))
    links=check_html(DOC/'index.html',ROOT);dump(DOC/'checks.json',dict(result='pass',relativeLinks=links,actualExportViews=3,measuredProfiles=1,proposalOnlyProfiles=1,browserLayoutReviewed=False,retainedHelpers=[]));print(json.dumps(dict(actualExportViews=3,relativeLinks=links)))
if __name__=='__main__':main()
