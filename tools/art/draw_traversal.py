"""Native-metre support/proxy/clearance drawing from the saved A2 authoring artifact."""
from pathlib import Path
import json
import numpy as np
from PIL import Image,ImageDraw
from render_kit import font,INK,PAPER,ACCENT
from author_traversal import vec

ROOT=Path(__file__).resolve().parents[2]
ASSET=ROOT/"assets/rooms/hellmouth"
DOC=ROOT/"docs/art"


def main():
    data=json.loads((ASSET/"traversal-v1.json").read_text())
    proof=json.loads((DOC/"a2-feasibility.json").read_text())
    im=Image.new("RGB",(2700,1900),INK);d=ImageDraw.Draw(im)
    d.text((50,30),"A2 / NATIVE SUPPORT, PROXIES AND CLEARANCE",font=font(49,True),fill=PAPER)
    d.text((54,103),"Source geometry and continuous AABB authoring checks / standard body 1.75 m high, .50 m square / SDK proof belongs to C4",font=font(23),fill=ACCENT)
    scale=76
    def xy(x,y):return (70+(x+4.5)*scale,1390-(y-.5)*scale)
    for x in range(-4,11):d.line([xy(x,.5),xy(x,14.8)],fill=(44,56,60),width=1)
    for y in range(1,15):d.line([xy(-4.5,y),xy(10.5,y)],fill=(44,56,60),width=1)
    for x in range(-4,11):d.text((xy(x,.5)[0]-8,1425),str(x),font=font(18),fill=(163,180,175))
    for y in range(1,15):d.text((32,xy(-4.5,y)[1]-10),str(y),font=font(18),fill=(163,180,175))
    d.text((55,181),"PLAN / x,y metres; overlapping elevations labelled",font=font(29,True),fill=PAPER)
    colors={"floor.hellmouth.flat":(102,157,159),"floor.hellmouth.stair-turn":(180,157,107),"floor.hellmouth.stair-bottom":(184,113,101)}
    for s in data["supports"]:
        lo,hi=vec(s["bounds"]["min"]),vec(s["bounds"]["max"])
        d.rectangle([xy(lo[0],hi[1]),xy(hi[0],lo[1])],outline=colors[s["floorId"]],width=4)
    # Only obstacles intersecting the upper walking body's vertical band enter
    # this footprint layer. Stairs are separately checked in 3D below.
    for b in data["blockers"]:
        lo,hi=vec(b["bounds"]["min"]),vec(b["bounds"]["max"])
        if hi[2]>-.1+1e-5 and lo[2]<1.65:
            d.rectangle([xy(lo[0],hi[1]),xy(hi[0],lo[1])],outline=(82,84,75),width=1)
    path_colors=[(125,208,207),(237,184,137),(196,175,216)]
    for p,color in zip(proof["paths"],path_colors):
        pts=[xy(q[0],q[1]) for q in p["points"]];d.line(pts,fill=color,width=6,joint="curve")
        for x,y in [pts[0],pts[-1]]:d.ellipse((x-7,y-7,x+7,y+7),fill=color)
    for r in data["stairRoutes"]:d.line([xy(p["x"],p["y"]) for p in r["points"]],fill=(211,183,121),width=5)
    d.line([xy(p["x"],p["y"]) for p in proof["rearToStairApproach"]["points"]],fill=(211,183,121),width=5)
    turn=[vec(a["position"]) for a in data["anchors"] if a["id"] in ["standing.stairs.turn-left","standing.stairs.turn-right"]]
    d.line([xy(p[0],p[1]) for p in turn],fill=(211,183,121),width=5)
    for p in data["passages"]:
        lo,hi=vec(p["bounds"]["min"]),vec(p["bounds"]["max"])
        d.line([xy(lo[0],lo[1]),xy(hi[0],hi[1])],fill=(232,130,107),width=7)
    for a in data["anchors"]:
        if not a["id"].startswith("standing.stairs."):continue
        p=vec(a["position"]);x,y=xy(p[0],p[1]);r=.5*scale
        d.rectangle((x-r,y-r,x+r,y+r),outline=(239,204,130),width=3)
        d.text((x+8,y+8),f'h={p[2]:.2f}',font=font(19),fill=PAPER,stroke_width=2,stroke_fill=INK)
    for p,label in [([-3.15,1.15],"primer standing"),([5.1,4.8],"Arrivals"),([0,9.1],"rear approach")]:
        x,y=xy(*p);d.text((x+12,y-26),label,font=font(20),fill=PAPER,stroke_width=2,stroke_fill=INK)
    stop=next(b for b in data["boundaries"] if b["id"]=="boundary.unbuilt-shambles")["safeCenterStop"]
    d.line([xy(.825,stop["coordinate"]),xy(1.825,stop["coordinate"])],fill=(232,130,107),width=6)
    x,y=xy(2.15,stop["coordinate"]);d.text((x+8,y),"stop y=8.80 / h=-2.70",font=font(18),fill=PAPER,stroke_width=2,stroke_fill=INK)
    d.text((70,1510),"Red: story planes x=3.75 and y=6.65. The y=2.1 art seam grants no story transition.",font=font(24),fill=PAPER)
    d.text((70,1550),"Gold squares: full 1.0 x 1.0 m endpoint support queries, not reduced actor-size tests.",font=font(24),fill=(239,204,130))
    d.text((70,1590),"Upper obstacle footprints are a projection; physical stair movement is checked in 3D.",font=font(23),fill=(163,180,175))
    d.text((70,1630),"Only outlined measured supports grant walking; stairwell, water and exterior remain closed-world.",font=font(22),fill=(163,180,175))
    d.text((70,1670),"Lower safe stop is a capability refusal; physical/source edge stays y=8.50. No wall or L6 room.",font=font(22),fill=(163,180,175))
    for idx,route in enumerate(data["stairRoutes"]):
        ox,oy=1400,245+idx*640;w,h=1200,460
        def elev(y,z):return (ox+(y-8.3)/6.2*w,oy+(2.1-z)/5.1*h)
        d.text((ox,oy-52),route["id"]+" / y,h elevation",font=font(30,True),fill=PAPER)
        for yy in range(9,15):
            d.line([elev(yy,-3),elev(yy,2.1)],fill=(44,56,60),width=1)
            d.text((elev(yy,-3)[0]-12,oy+h+7),str(yy),font=font(18),fill=(163,180,175))
        for z in [-2.7,-1.35,-.1,1.65]:
            d.line([elev(8.3,z),elev(14.5,z)],fill=(68,77,77),width=1)
            d.text((ox-56,elev(8.3,z)[1]-10),f"{z:g}",font=font(17),fill=(163,180,175))
        for tread in route["treads"]:
            lo,hi=vec(tread["bounds"]["min"]),vec(tread["bounds"]["max"])
            d.line([elev(lo[1],hi[2]),elev(hi[1],hi[2])],fill=(190,139,116),width=5)
        pts=[vec(p) for p in route["points"]]
        d.line([elev(p[1],p[2]) for p in pts],fill=(125,208,207),width=4)
        d.line([elev(p[1],p[2]+1.75) for p in pts],fill=(239,204,130),width=4)
        for p in [pts[0],pts[-1]]:
            x,y=elev(p[1],p[2]);d.ellipse((x-6,y-6,x+6,y+6),fill=PAPER)
        d.text((ox,oy+h+43),f'Length {route["lengthM"]:.3f} m / {len(pts)-1} segments / min conservative headroom {route["headroomM"]:.3f} m',font=font(21),fill=PAPER)
        d.text((ox,oy+h+80),"Cyan feet; gold head. Flat departure precedes each measured riser.",font=font(21),fill=(163,180,175))
    d.text((1400,1530),"A1 input bytes preserved. Active A2 scene explicitly replaces only",font=font(23),fill=PAPER)
    d.text((1400,1568),"gullet-shadow-shell with a2-gullet-clearance-shell.",font=font(23),fill=PAPER)
    d.text((1400,1620),"Floor/stair heights stay -.10, -1.35 and -2.70 m.",font=font(24),fill=ACCENT)
    d.text((1400,1660),"Body remains 1.75 m; flight 1.55 m; query lane 1.0 m.",font=font(24),fill=ACCENT)
    d.text((60,1790),"NATIVE AUTHORING EVIDENCE / SOURCE-MESH-LINKED SUPPORTS AND CONSERVATIVE PROXIES / NO SDK OR PLAYABLE CLAIM",font=font(24),fill=(163,180,175))
    path=DOC/"review/a2-clearance-plan.png";path.parent.mkdir(parents=True,exist_ok=True);im.save(path)
    print(json.dumps({"drawing":path.relative_to(ROOT).as_posix(),"supports":len(data["supports"]),"blockers":len(data["blockers"])}))


if __name__=="__main__":main()
