"""Measured independent local query plans, no assembly or floor outside the runs."""
from pathlib import Path
from html import escape
import json
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,active,read
DOC=ROOT/'docs/art/room-archetypes/passage-runs-v1';V=DOC/'views'
def main():
    V.mkdir(parents=True,exist_ok=True);im=Image.new('RGB',(1600,1150),(238,231,210));d=ImageDraw.Draw(im);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1150"><rect width="1600" height="1150" fill="#eee7d2"/>'];s=48
    def text(x,y,t,n=19,col='#283330'):
        d.text((x,y),t,font=ImageFont.load_default(size=n),fill=col);svg.append(f'<text x="{x}" y="{y+n}" font-family="sans-serif" font-size="{n}" fill="{col}">{escape(t)}</text>')
    def box(coords,fill=None,outline=None,width=1):
        d.rectangle(coords,fill=fill,outline=outline,width=width);x0,y0,x1,y1=coords;svg.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{fill or "none"}" stroke="{outline or "none"}" stroke-width="{width}"/>')
    def line(a,b,col,width=1):d.line([a,b],fill=col,width=width);svg.append(f'<path d="M{a[0]} {a[1]} L{b[0]} {b[1]}" fill="none" stroke="{col}" stroke-width="{width}"/>')
    text(28,24,'PASSAGE / SERVICE-RUN: TWO INDEPENDENT LOCAL PLANS',32)
    text(28,80,'Shared fixed components; distinct roofs, source identities and INCOMPATIBLE 1.90 / 2.40m lane heights.',22)
    for i,p in enumerate(active()):
        cx,cy=410+780*i,540;xy=lambda x,y:(cx+x*s,cy-y*s)
        out=ROOT/'assets/room-archetypes'/p['profileId'];g=read(out/'geometry.json');a=read(out/'archetype.json')
        def rect(b):return [*xy(b['min']['x'],b['max']['y']),*xy(b['max']['x'],b['min']['y'])]
        text(cx-290,145,p['contentId']+' / '+p['levelId'],25)
        text(cx-290,185,'Lane1m x'+str(p['laneHeightM'])+'m; body1.75m / radius.25m',19)
        for support in g['supports']:box(rect(support['bounds']),fill='#cfd6b3',outline='#82916e')
        for block in g['blockers']:
            if block['bounds']['min']['h']<1.75:box(rect(block['bounds']),fill='#656353')
        for z in a['reservedZones']:box(rect(z['bounds']),outline='#ac8048',width=3)
        for port in a['ports']:
            x,y,h=(port['position'][k] for k in ['x','y','h']);n=port['normal'];tx,ty=-n['y']*.65,n['x']*.65
            line(xy(x-tx,y-ty),xy(x+tx,y+ty),'#b34f36',4);line(xy(x,y),xy(x+.35*n['x'],y+.35*n['y']),'#b34f36',3)
            anchor=next(k for k in a['anchors'] if k['anchorId']==port['approachAnchorId']);xx,yy=anchor['position']['x'],anchor['position']['y'];box([*xy(xx-.5,yy+.5),*xy(xx+.5,yy-.5)],outline='#266c51',width=3)
            text(cx+95,xy(x,y)[1]-12,port['portId'],15,'#8d422e')
        if 'coLocatedEndpoint' in p:
            q=p['coLocatedEndpoint']['storyAnchor'];x,y=xy(q['x'],q['y']);d.ellipse([x-5,y-5,x+5,y+5],fill='#795d86');svg.append(f'<circle cx="{x}" cy="{y}" r="5" fill="#795d86"/>')
            text(cx-310,235,'AreaGrate / SAME gallery',17,'#795d86');text(cx-310,265,'supported story approach',17,'#795d86')
            text(cx-310,295,'overhead: nonroute',17,'#795d86');text(cx-310,325,'helper effects unexecuted',17,'#795d86');line((cx-90,y),(x-8,y),'#795d86',2)
            text(cx+100,xy(0,6)[1]-20,'UNBUILT continuation',16);text(cx+100,xy(0,6)[1]+8,'no gate / floor / port',16)
        else:text(cx-290,265,'RatRun / GritChamber neighbors unbuilt; no shortcut.',17)
        text(cx-290,865,p['localFloorId']+' = LOCAL h0',18)
        text(cx-290,900,'Assembly/native mapping: null. No exterior/water floor.',17)
    text(28,975,'Green = exact finite flat supports. Dark = body-height mesh-backed blocker slice, NOT a headroom proof.',21)
    text(28,1015,'Red = outer mating plane and outward normal. Green square = full-width inward pad (.55m setback).',21)
    text(28,1055,'Both full lane heights are checked against ALL roof/beam/grate/jamb solids separately from this plan.',21)
    text(28,1095,'Two plans are not a joined map. No source trigger, cast/item/action, native provider or campaign route is adopted.',20)
    im.save(V/'local-plans.png');(V/'local-plans.svg').write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':main()
