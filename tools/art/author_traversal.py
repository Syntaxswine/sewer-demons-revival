"""A2 native-metre traversal authoring from A1 buffers; no SDK/runtime claim.

The complete packet proves flat support, conservative continuous body clearance,
both authored stair routes and explicit capability limits against saved art.
"""
from pathlib import Path
import hashlib
import json
import math
import re
import shutil
import numpy as np
from render_kit import read_gltf
import build_hellmouth as sculpt

ROOT=Path(__file__).resolve().parents[2]
ASSET=ROOT/"assets/rooms/hellmouth"
ART=ROOT/"art-source/hellmouth/a2"
DOC=ROOT/"docs/art"
H=-.1
R=.25
HEIGHT=1.75
EPS=1e-7


def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+"\n",encoding="utf-8",newline="\n")


def point(values):return dict(zip(["x","y","h"],map(float,values)))


def vec(p):return np.array([p["x"],p["y"],p["h"]],dtype=float)


def box(lo,hi):return {"min":point(lo),"max":point(hi)}


def build_corrections():
    """New files only: leave all accepted A1 glTF/buffer/paint bytes untouched."""
    ART.mkdir(parents=True,exist_ok=True)
    sculpt.MESHES.clear();sculpt.ORIGINS.clear();sculpt.ORIGINS["a2-corrections"]=[0,0,0]
    sculpt.box("a2-primer-bone-cap","a2-corrections",[-3.55,.28,2.10],[-2.60,.60,2.34],"bone")
    sculpt.patch("a2-primer-name-band","a2-corrections",[-3.48,.604,2.12],[-2.67,.604,2.12],[-3.48,.604,2.31],[-2.67,.604,2.31],"glyph",1,1,uv=[0,0,1,.22])
    sculpt.box("a2-rear-endpoint-landing","a2-corrections",[.55,8.50,-2.88],[2.10,9.60,-2.70],"throat")
    def gullet(u,v):
        t=v*math.pi
        relief=float(np.interp(u,[0,.125,.25,.375,.5,.625,1],[0,.42,.34,.24,.16,.12,.12]))
        return [1.65*math.cos(t)*(1-.25*u),12.4+2*u,.35+3.25*math.sin(t)*(1-.10*u)+relief]
    sculpt.surface("a2-gullet-clearance-shell","a2-corrections",gullet,8,18,"shadow")
    # The common writer emits temporary names; rename its result and buffer URI.
    temp=ROOT/"tmp/a2-correction-export"
    for quality,out,stem in [("production",ASSET,"hellmouth-a2-correction"),("source",ART,"hellmouth-a2-correction-source")]:
        doc=sculpt.export_gltf(quality,temp)
        out.mkdir(parents=True,exist_ok=True)
        doc["buffers"][0]["uri"]=stem+".bin"
        doc["asset"]["generator"]="Sewer Demons Revival A2 minimal corrections"
        doc["nodes"][0]["name"]="a2-corrections"
        if quality=="source":
            for im in doc["images"]:im["uri"]="../"+im["uri"]
        shutil.copyfile(temp/f"hellmouth-{quality}.bin",out/(stem+".bin"))
        dump(out/(stem+".gltf"),doc)
    counts={q:sum(len(m["uv"][q][1]) for m in sculpt.MESHES) for q in ["source","production"]}
    recipe={"schemaVersion":1,"acceptedA1Commit":"5ca2cec37be46faf2aacde9bd4557094982454d4","corrections":[
      {"id":"a2-primer-bone-cap","reason":"A1's semantic primer point is 0.127278 m from the name-band mesh and lies behind the inside plaque face. Add a small raised register continuation on that plaque; leave the A1 mesh and reference anchor unchanged.","bounds":box([-3.55,.28,2.10],[-2.60,.60,2.34]),"contactPoint":point([-3.3,.604,2.16]),"a1ReferenceAnchor":point([-3.3,.49,2]),"contactDeltaM":point([0,.114,.16])},
      {"id":"a2-rear-endpoint-landing","reason":"A1 endpoint [1.325,9.6,-2.7] lacks full footprint support toward y<9.6; its final tread is about 0.3778 m deep. Architect's independent 5x5 audit also found 10/25 unsupported samples. Add one 1.55 x 1.10 m bone/throat-stone landing at the existing endpoint elevation; full 1.0 m query-lane endpoint support is required, not just actor-size support. No L6 destination is supplied.","bounds":box([.55,8.50,-2.88],[2.10,9.60,-2.70]),"standingPoint":point([1.325,9.05,-2.70])}],
      "sourceTriangles":counts["source"],"productionTriangles":counts["production"],"productionFraction":counts["production"]/counts["source"],"method":"Dense procedural source first, retain every third row. Existing A1 paint/UV atlas reused; no raster or model shrinking.","reviewStatus":"New A2 geometry for explicit review; does not alter accepted A1 files."}
    recipe["corrections"].append({"id":"a2-gullet-clearance-shell","replacesA1MeshId":"gullet-shadow-shell","nativeHReliefM":{"longitudinalU":[0,.125,.25,.375,.5,.625,1],"offsetH":[0,.42,.34,.24,.16,.12,.12]},"reason":"A1's gullet edge intersects the standing-body envelope beside the first flight and over the middle landing. Relieve this single shell locally: maximum .42 m beside the last descending treads, tapering to .12 m at the landing/back. Retain all stair/floor heights, body size and other A1 components. This is an explicit A2 replacement; the A1 file is unchanged."})
    recipe["renderAssembly"]={"entry":"assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf","unchangedA1Buffer":"assets/rooms/hellmouth/hellmouth-production.bin","correctionBuffer":"assets/rooms/hellmouth/hellmouth-a2-correction.bin","suppressMeshIds":["gullet-shadow-shell"],"replacementMeshIds":["a2-gullet-clearance-shell"],"addedMeshIds":[m["name"] for m in sculpt.MESHES if m["name"]!="a2-gullet-clearance-shell"],"rule":"Load the composed entry once. It suppresses the original node's mesh binding and includes the corrected shell and additions; do not also render the independent A1/correction scenes."}
    dump(ART/"corrections.json",recipe)
    return recipe


def compose_scene():
    """Portable active scene with borrowed A1 bytes and explicit A2 additions/replacement."""
    base=json.loads((ASSET/"hellmouth-production.gltf").read_text())
    addon=json.loads((ASSET/"hellmouth-a2-correction.gltf").read_text())
    counts={k:len(base[k]) for k in ["buffers","bufferViews","accessors","meshes","nodes"]}
    for node in base["nodes"]:
        if node.get("name")=="gullet-shadow-shell":
            node.pop("mesh");node["extras"]={"a2Replacement":"a2-gullet-clearance-shell"}
    base["buffers"].extend(addon["buffers"])
    for view in addon["bufferViews"]:
        view["buffer"]+=counts["buffers"];base["bufferViews"].append(view)
    for accessor in addon["accessors"]:
        accessor["bufferView"]+=counts["bufferViews"];base["accessors"].append(accessor)
    materials={m["name"]:i for i,m in enumerate(base["materials"])}
    for mesh in addon["meshes"]:
        for prim in mesh["primitives"]:
            prim["attributes"]={k:v+counts["accessors"] for k,v in prim["attributes"].items()}
            prim["indices"]+=counts["accessors"]
            prim["material"]=materials[addon["materials"][prim["material"]]["name"]]
        base["meshes"].append(mesh)
    for node in addon["nodes"]:
        if "mesh" in node:node["mesh"]+=counts["meshes"]
        if "children" in node:node["children"]=[i+counts["nodes"] for i in node["children"]]
        base["nodes"].append(node)
    base["nodes"][0]["children"].append(counts["nodes"])
    base["asset"]["generator"]="Sewer Demons Revival A2 explicit layout A composition"
    base["nodes"][0]["name"]="hellmouth-a2-layout-a"
    base["extras"]={"acceptedA1":"5ca2cec37be46faf2aacde9bd4557094982454d4","omitAcceptedMeshIds":["gullet-shadow-shell"],"replacementMeshIds":["a2-gullet-clearance-shell"],"nativeA1Coordinates":True}
    dump(ASSET/"hellmouth-a2-layout-a.gltf",base)


def sources():
    files=[ASSET/"hellmouth-production.gltf",ASSET/"hellmouth-production.bin",ASSET/"materials/painterly-atlas-v1.png",ASSET/"materials/detail-skins.png",ASSET/"hellmouth-a2-correction.gltf",ASSET/"hellmouth-a2-correction.bin",ASSET/"hellmouth-a2-layout-a.gltf"]
    return [{"path":p.relative_to(ROOT).as_posix(),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"role":"active-composition" if "a2-layout" in p.name else "a2-correction" if "a2-correction" in p.name else "accepted-a1"} for p in files]


def blockers(records):
    skip={"inward-name-register","inside-woodcut","ledger-same-register","painted-channel-ripples","sewer-channel","a2-primer-name-band"}
    grouped={};out=[]
    def append(name,lo,hi,ids,kind="solid",row=None):
        lo=np.array(lo,dtype=float);hi=np.array(hi,dtype=float)
        floor=kind=="support-volume"
        pad=np.array([.002,.002,0 if floor else .002])
        if hi[2]-lo[2]<1e-7:lo[2]-=.002
        rec={"id":"blocker."+name,"bounds":box(lo-pad,hi+pad),"sourceMeshIds":ids,"kind":kind,"proxyPaddingM":point(pad),"supportTopContactAllowed":floor}
        if row is not None:rec["sourceLongitudinalRows"]=row
        out.append(rec)
    tube_prefix=("fused-bone-brow","jaw-root-","lower-jaw-lip","dripstone-fang-","fused-lip-tooth-","throat-rib-","uvula-stem","switchback-rail-","holding-pen-bar-")
    for r in records:
        name=r["name"]
        if name in skip or r["module"]=="inlet":continue
        if re.search(r"\.\d$",name):
            grouped.setdefault(name.rsplit(".",1)[0],[]).append(r);continue
        if name.startswith(tube_prefix):
            cols=len(np.unique(r["uv"][:,1]));grid=r["pos"].reshape(-1,cols,3)
            for i in range(len(grid)-1):
                p=grid[i:i+2].reshape(-1,3);append(f"{name}.row-{i:03}",p.min(axis=0),p.max(axis=0),[name],row=[i,i+1])
        elif name=="a2-gullet-clearance-shell":
            cols=len(np.unique(r["uv"][:,1]));grid=r["pos"].reshape(-1,cols,3)
            def pieces(vertices,path=()):
                if len(path)==2:yield vertices,path;return
                a,b,c=vertices;ab=(a+b)/2;bc=(b+c)/2;ca=(c+a)/2
                for child,p in enumerate([[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]]):yield from pieces(np.array(p),path+(child,))
            for i in range(len(grid)-1):
                for j in range(cols-1):
                    if j in [0,cols-2]:
                        for f in [2*(i*(cols-1)+j),2*(i*(cols-1)+j)+1]:
                            for triangle,path in pieces(r["pos"][r["faces"][f]]):
                                append(f"{name}.tri-{f}.sub-{''.join(map(str,path))}",triangle.min(axis=0),triangle.max(axis=0),[name])
                                out[-1].update(sourceTriangleIndex=f,sourceSubtrianglePath=list(path))
                    else:
                        p=grid[i:i+2,j:j+2].reshape(-1,3);append(f"{name}.cell-{i:02}-{j:02}",p.min(axis=0),p.max(axis=0),[name],row=[i,i+1])
        elif name.startswith(("pink-throat-vault-","gullet-shadow-shell")):
            cols=len(np.unique(r["uv"][:,1]));grid=r["pos"].reshape(-1,cols,3)
            for i in range(len(grid)-1):
                for j in range(cols-1):
                    p=grid[i:i+2,j:j+2].reshape(-1,3);append(f"{name}.cell-{i:02}-{j:02}",p.min(axis=0),p.max(axis=0),[name],row=[i,i+1])
        elif name=="soft-throat-floor":
            # A thin source-face ceiling, with its supporting top contact allowed.
            p=r["pos"];append(name,p.min(axis=0),p.max(axis=0),[name],"support-volume")
        else:append(name,r["pos"].min(axis=0),r["pos"].max(axis=0),[name])
    for name,rs in grouped.items():
        p=np.concatenate([r["pos"] for r in rs]);kind="support-volume" if name in {"bone-threshold-floor","waiting-room-slab","arrival-collar-floor","central-swallow-approach","rear-switchback-landing","a2-rear-endpoint-landing"} or name.startswith("rear-stair-") else "solid"
        append(name,p.min(axis=0),p.max(axis=0),[r["name"] for r in rs],kind)
    return out


def support(id,xy,h,meshes,floor="floor.hellmouth.flat"):
    x0,y0,x1,y1=xy
    return {"id":id,"floorId":floor,"bounds":box([x0,y0,h],[x1,y1,h]),"surfaceH":h,"sourceMeshIds":meshes,"coverage":"Union of the named flat source triangles; exact projected-coverage check required."}


def author(records):
    supports=[
      support("support.jaw.dry-crossbar",[-3.55,1.52,2.3,2.4],H,["bone-threshold-floor.1"]),
      support("support.jaw.primer-wing",[-3.55,.85,-1.22,2.4],H,["bone-threshold-floor.1"]),
      support("support.front-throat",[-1.9,2.1,1.9,9.6],H,["soft-throat-floor"]),
      support("support.jaw-throat-seam",[-1.9,1.78,1.9,2.8],H,["bone-threshold-floor.1","soft-throat-floor"]),
      support("support.side-approach",[1.3,4.15,3.8,5.45],H,["soft-throat-floor","arrival-collar-floor.1"]),
      support("support.arrivals-seam",[3.3,4.15,4.3,5.45],H,["arrival-collar-floor.1","waiting-room-slab.1"]),
      support("support.arrivals",[3.51,3.51,9.80,9.50],H,["waiting-room-slab.1"]),
      support("support.rear.top-landing",[-2.08,8.50,-.57,9.60],H,["soft-throat-floor"]),
      support("support.rear.turn-landing",[-2.08,13.02,2.08,14.18],-1.35,["rear-switchback-landing.1"],"floor.hellmouth.stair-turn"),
      support("support.rear.lower-landing",[.57,8.52,2.08,9.58],-2.7,["a2-rear-endpoint-landing.1"],"floor.hellmouth.stair-bottom")]
    def plane(id,axis,coordinate,span,forward,reverse,meshIds):
        lo,hi=([coordinate,span[0],H],[coordinate,span[1],2.5]) if axis=="x" else ([span[0],coordinate,H],[span[1],coordinate,2.5])
        return {"id":id,"axis":axis,"coordinate":coordinate,"bounds":box(lo,hi),"positiveRegionId": "region.arrivals" if axis=="x" else "region.rear-throat","negativeRegionId":"region.hub","positiveSourceExitId":forward,"negativeSourceExitIds":reverse,"sourceMeshIds":meshIds,"crossingRule":"Centre crosses plane within body-clear aperture; host stages source gate/entry atomically. Regions use the same plane; no effects on inspection or lingering."}
    passages=[plane("passage.hub-arrivals","x",3.75,[4.15,5.45],"Hellmouth:exit:2",["TheArrivals:exit:0","TheArrivals:exit:2"],["arrival-collar-floor.1","waiting-room-slab.1"]),plane("passage.hub-rear-throat","y",6.65,[-1.9,1.9],"Hellmouth:exit:0",["TheThroat:exit:2"],["soft-throat-floor"])]
    def standing(id,p,supportId,passage,meshes):return {"id":id,"kind":"standing","position":point(p),"supportId":supportId,"passageId":passage,"sourceMeshIds":meshes}
    anchors=[standing("standing.hub",[0,2.08,H],"support.jaw-throat-seam","Hellmouth",["bone-threshold-floor.1"]),standing("standing.arrivals",[5.1,4.8,H],"support.arrivals","TheArrivals",["waiting-room-slab.1"]),standing("standing.rear-approach",[0,9.1,H],"support.front-throat","TheThroat",["soft-throat-floor"]),standing("standing.primer",[-3.15,1.15,H],"support.jaw.primer-wing","Hellmouth",["bone-threshold-floor.1"]),
      {"id":"interaction.primer","kind":"interaction-target","position":point([-3.3,.604,2.16]),"sourceMeshIds":["a2-primer-name-band"],"a1ReferenceAnchorId":"jaw.primer","a1ReferencePosition":point([-3.3,.49,2]),"explicitCorrection":"Raised register continuation/contact point; A1 reference is retained, not silently moved.","standingAnchorId":"standing.primer","passageId":"Hellmouth","interactionOriginOffsetH":1.45,"maxReachM":1.05,"inwardNormal":point([0,1,0]),"approachVolume":box([-3.22,1.10,H-.001],[-3.05,1.20,H+.001]),"requiresSourceEligibilityAtCommit":True},
      standing("standing.stairs.top",[-1.325,9.05,H],"support.rear.top-landing","TheThroat",["soft-throat-floor"]),standing("standing.stairs.turn-left",[-1.325,13.6,-1.35],"support.rear.turn-landing","TheThroat",["rear-switchback-landing.1"]),standing("standing.stairs.turn-right",[1.325,13.6,-1.35],"support.rear.turn-landing","TheThroat",["rear-switchback-landing.1"]),standing("standing.stairs.bottom",[1.325,9.05,-2.7],"support.rear.lower-landing","TheThroat",["a2-rear-endpoint-landing.1"])]
    stairs=[]
    for flight,x,fromId,toId,indices in [("first",-1.325,"support.rear.top-landing","support.rear.turn-landing",range(9)),("return",1.325,"support.rear.turn-landing","support.rear.lower-landing",range(8,-1,-1))]:
        treads=[]
        for i in indices:
            mesh=f"rear-stair-{'first' if flight=='first' else 'return'}-{i}.1";r=next(r for r in records if r["name"]==mesh)
            treads.append({"id":f"tread.{flight}.{i}","bounds":box(r["pos"].min(axis=0),r["pos"].max(axis=0)),"sourceMeshIds":[mesh]})
        stairs.append({"id":"stair."+flight,"status":"measured-authoring; SDK proof required","fromSupportId":fromId,"toSupportId":toId,"fromAnchorId":"standing.stairs.top" if flight=="first" else "standing.stairs.turn-right","toAnchorId":"standing.stairs.turn-left" if flight=="first" else "standing.stairs.bottom","sourceStairWidthM":1.55,"proposedClearWidthM":1.0,"endpointSupportQueryRadiusM":.5,"routeCentreX":x,"treads":treads,"points":[],"headroomM":None,"sourceMeshIds":[m for t in treads for m in t["sourceMeshIds"]],"requiresIndependentSDKMotionProof":True})
    regions=[{"id":"region.hub","kind":"story-region","passageId":"Hellmouth","floorIds":["floor.hellmouth.flat"],"bounds":[box([-3.6,.80,H-.01],[3.75,6.65,H+.01])],"sourceMeshIds":["bone-threshold-floor.1","soft-throat-floor","arrival-collar-floor.1"]},
      {"id":"region.arrivals","kind":"story-region","passageId":"TheArrivals","coLocatedPassageIds":["TheIndenture"],"floorIds":["floor.hellmouth.flat"],"bounds":[box([3.75,3.5,H-.01],[9.82,9.7,H+.01])],"sourceMeshIds":["waiting-room-slab.1"]},
      {"id":"region.rear-throat","kind":"story-region","passageId":"TheThroat","floorIds":["floor.hellmouth.flat","floor.hellmouth.stair-turn","floor.hellmouth.stair-bottom"],"bounds":[box([-2.4,6.65,-2.71],[2.4,14.2,H+.01])],"sourceMeshIds":["soft-throat-floor","rear-switchback-landing.1","a2-rear-endpoint-landing.1"]},
      {"id":"boundary.closed-world","kind":"closed-world-support","sourceMeshIds":["bone-threshold-floor.1","soft-throat-floor","waiting-room-slab.1"],"rule":"Refuse unsupported whole footprints. Region boxes classify story only and grant no support/collision capability."},
      {"id":"boundary.unbuilt-shambles","kind":"unsupported-destination","sourceExitId":"TheThroat:exit:0","position":point([1.325,8.50,-2.7]),"outwardNormal":point([0,-1,0]),"sourceMeshIds":["a2-rear-endpoint-landing.1"],"safeCenterStop":{"axis":"y","coordinate":8.80,"outwardDirection":-1,"bodyProfileId":"human-standing-175-v1","sourceSupportId":"support.rear.lower-landing","marginM":.03},"rule":"Preserve the physical/source point. Refuse body-centre travel beyond safeCenterStop toward the unbuilt L6 destination; this capability limit grants no wall or added support."}]
    return {"schemaVersion":1,"profileId":"hellmouth-authored-aabb-route-v1","mapId":"hellmouth-a2-layout-a-v1","layoutId":"artist-layout-a","authoringStatus":"early-feasibility-checkpoint; stairs not yet certified","assignmentCommit":"77d7f8f7e101c73ca95041955866d7e8aa4c03ea","acceptedA1Commit":"5ca2cec37be46faf2aacde9bd4557094982454d4","units":"metres","coordinateFrame":"A1 x,y,h; local-right only; no art-to-SDK translation applied","bodyProfile":{"id":"human-standing-175-v1","heightM":HEIGHT,"radiusM":R,"footprintSizeM":{"x":.5,"y":.5},"walkSpeedMps":2.4},"sourceFiles":sources(),"supports":supports,"blockers":blockers(records),"passages":passages,"anchors":anchors,"stairRoutes":stairs,"boundaries":regions,"coverageLimits":["Only declared dry support rectangles grant flat walking; water and outside kit are unbound.","Curved shell/tube obstacles use local cell/ring AABBs, not filled whole-vault bounds.","Floor-solid blockers permit supporting top contact. No renderer/SDK collision result is claimed.","Authored stair draft exposes real treads and endpoints; do not enable routes with empty points or missing headroom.","Counter/bench/loot proximity grants no effects. Indenture remains counter co-location."]}


def clip(poly,a,b,inside=True):
    if not len(poly):return []
    result=[]
    def side(p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
    for p,q in zip(poly,poly[1:]+poly[:1]):
        sp,sq=side(p),side(q);ip=sp>=-1e-10 if inside else sp<=1e-10;iq=sq>=-1e-10 if inside else sq<=1e-10
        if ip:result.append(p)
        if ip!=iq:
            t=sp/(sp-sq);result.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
    return result


def area(p):return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1])))/2 if len(p)>=3 else 0


def uncovered(poly,cover):
    rest=[poly]
    for c in cover:
        if not rest:break
        if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:]+c[:1]))<0:c=list(reversed(c))
        next_rest=[]
        for subject in rest:
            current=subject
            for a,b in zip(c,c[1:]+c[:1]):
                outside=clip(current,a,b,False)
                if area(outside)>1e-9:next_rest.append(outside)
                current=clip(current,a,b,True)
                if area(current)<1e-10:break
        rest=next_rest
    return sum(area(p) for p in rest)


def rect(lo,hi):return [(lo[0],lo[1]),(hi[0],lo[1]),(hi[0],hi[1]),(lo[0],hi[1])]


class ObstacleIndex:
    def __init__(self,obstacles):
        self.lo=np.array([vec(o["bounds"]["min"]) for o in obstacles])
        self.hi=np.array([vec(o["bounds"]["max"]) for o in obstacles])
        self.ids=np.array([o["id"] for o in obstacles],dtype=object)

    def hits(self,a,b,height=HEIGHT):
        a=np.asarray(a,dtype=float);b=np.asarray(b,dtype=float);delta=b-a
        lo=self.lo-np.array([R,R,height])+1e-6
        hi=self.hi+np.array([R,R,0])-1e-6
        start=np.zeros(len(lo));end=np.ones(len(lo));valid=np.ones(len(lo),dtype=bool)
        for axis in range(3):
            if abs(delta[axis])<1e-12:valid&=(a[axis]>=lo[:,axis])&(a[axis]<=hi[:,axis])
            else:
                t0=(lo[:,axis]-a[axis])/delta[axis];t1=(hi[:,axis]-a[axis])/delta[axis]
                start=np.maximum(start,np.minimum(t0,t1));end=np.minimum(end,np.maximum(t0,t1))
        return self.ids[valid&(start<=end)&(start<=1)&(end>=0)].tolist()


def collision_on_segment(a,b,obstacles,height=HEIGHT):
    index=obstacles if isinstance(obstacles,ObstacleIndex) else ObstacleIndex(obstacles)
    return index.hits(a,b,height)


def finish_stairs(data):
    anchors={a["id"]:a for a in data["anchors"]}
    for route in data["stairRoutes"]:
        points=[vec(anchors[route["fromAnchorId"]]["position"]).tolist()];phases=[]
        current=points[0][2]
        def append(p,phase):
            if np.linalg.norm(np.array(p)-points[-1])>1e-6:points.append(list(map(float,p)));phases.append(phase)
        for tread in route["treads"]:
            lo=vec(tread["bounds"]["min"]);hi=vec(tread["bounds"]["max"])
            # Leave the previous higher panel plus full body radius and 6 mm
            # before lowering. Reversing the same path raises before re-entry.
            y=lo[1]+R+.006 if route["id"]=="stair.first" else hi[1]-R-.006
            append([route["routeCentreX"],y,current],"flat-departure-or-tread")
            sign=1 if route["id"]=="stair.first" else -1
            append([route["routeCentreX"],y+sign*.02,hi[2]],"riser-after-full-footprint-clearance")
            current=float(hi[2])
        append(vec(anchors[route["toAnchorId"]]["position"]),"flat-landing-arrival")
        route.update(points=[point(p) for p in points],segmentPhases=phases,lengthM=float(sum(np.linalg.norm(np.array(q)-p) for p,q in zip(points,points[1:]))),riserHorizontalRunM=.02,departureBeyondBodyClearanceM=.006,headroomBasis="Minimum allowed body height over continuous upright-square-body sweeps against source-linked AABB proxies, rounded down to millimetres. SDK validation remains separate.")


def full_clearance(data,proof):
    index=ObstacleIndex(data["blockers"]);routes=[]
    for route in data["stairRoutes"]:
        points=[vec(p) for p in route["points"]]
        for direction,pts in [("forward",points),("reverse",list(reversed(points)))]:
            for i,(a,b) in enumerate(zip(pts,pts[1:])):
                hits=index.hits(a,b)
                if hits:raise AssertionError(f'{route["id"]} {direction} segment {i} obstructed: {hits[:5]}')
        low,high=HEIGHT,5.0
        for _ in range(20):
            h=(low+high)/2
            if any(index.hits(a,b,h) for a,b in zip(points,points[1:])):high=h
            else:low=h
        route["headroomM"]=math.floor(low*1000)/1000
        limiting=[]
        for i,(a,b) in enumerate(zip(points,points[1:])):
            hits=index.hits(a,b,high)
            if hits:limiting.append({"segmentIndex":i,"blockerIds":hits})
        routes.append({"routeId":route["id"],"forwardAndReverseContinuousSweepsClear":True,"segments":len(points)-1,"lengthM":route["lengthM"],"conservativeHeadroomM":route["headroomM"],"limitingClearanceAtHeightM":high,"limitingSegments":limiting,"physicalFlightWidthM":1.55,"queryLaneWidthM":1.0,"sdkMotionNotExecuted":True})
    a=next(a for a in data["anchors"] if a["id"]=="standing.stairs.turn-left")
    b=next(a for a in data["anchors"] if a["id"]=="standing.stairs.turn-right")
    if index.hits(vec(a["position"]),vec(b["position"])):raise AssertionError("Middle landing crossing obstructed")
    floor=next(s for s in data["supports"] if s["id"]=="support.rear.turn-landing")
    lo=np.minimum(vec(a["position"]),vec(b["position"]))-[R,R,0]
    hi=np.maximum(vec(a["position"]),vec(b["position"]))+[R,R,0]
    if uncovered(rect(lo,hi),[rect(vec(floor["bounds"]["min"]),vec(floor["bounds"]["max"]))])>1e-6:raise AssertionError("Turn crossing lacks whole-footprint support")
    rear=vec(next(a for a in data["anchors"] if a["id"]=="standing.rear-approach")["position"])
    top=vec(next(a for a in data["anchors"] if a["id"]=="standing.stairs.top")["position"])
    approach=[rear,np.array([rear[0],top[1],top[2]]),top]
    covers=[rect(vec(s["bounds"]["min"]),vec(s["bounds"]["max"])) for s in data["supports"] if abs(s["surfaceH"]-H)<1e-6]
    for p,q in zip(approach,approach[1:]):
        if index.hits(p,q):raise AssertionError("Rear approach to top stair obstructed")
        if uncovered(rect(np.minimum(p,q)-[R,R,0],np.maximum(p,q)+[R,R,0]),covers)>1e-6:raise AssertionError("Rear approach to top stair lacks whole-footprint support")
    boundary=next(b for b in data["boundaries"] if b["id"]=="boundary.unbuilt-shambles")
    stop=boundary["safeCenterStop"];landing=next(s for s in data["supports"] if s["id"]==stop["sourceSupportId"])
    expectedStop=landing["bounds"]["min"]["y"]+R+stop["marginM"]
    if stop["axis"]!="y" or stop["outwardDirection"]!=-1 or stop["bodyProfileId"]!=data["bodyProfile"]["id"] or stop["marginM"]!=.03 or abs(stop["coordinate"]-expectedStop)>1e-8:raise AssertionError("Unsafe unbuilt-Shambles body-centre stop")
    p=vec(boundary["position"]);p[1]=stop["coordinate"]
    if uncovered(rect(p-[R,R,0],p+[R,R,0]),[rect(vec(landing["bounds"]["min"]),vec(landing["bounds"]["max"]))])>1e-6:raise AssertionError("Safe stop lacks full-body support")
    proof.update(status="complete-source-geometry-authoring-passed",stairSweeps=routes,turnLandingCrossing={"fullFootprintSweptSupport":True,"bodySweepClear":True},notProved=["Actual installed SDK motion/support/collision or binding validation","Stair save/reload/restore and authoritative story effects","Renderer integration or playable scene"])
    proof["unbuiltShamblesStop"]={"physicalSourcePoint":boundary["position"],"safeCenterStop":stop,"fullFootprintSupport":True,"capabilityRefusalOnly":True}
    proof["rearToStairApproach"]={"points":[point(p) for p in approach],"fullFootprintSweptSupport":True,"bodySweepClear":True}
    data["authoringStatus"]="complete measured authoring; independent C4 SDK proof required"
    data["authoringRevision"]="a2-complete-v1"
    data["sceneComposition"]={"path":"assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf","omittedAcceptedMeshIds":["gullet-shadow-shell"],"replacementMeshIds":["a2-gullet-clearance-shell"],"nativeCoordinateTransform":"identity; C4 query-world translation is separate"}
    data["coverageLimits"][3]="Measured stair route points/headroom are artist geometric evidence. Independent installed SDK support, collision, motion and restore proof is mandatory."


def negatives(data):
    index=ObstacleIndex(data["blockers"])
    covers=[rect(vec(s["bounds"]["min"]),vec(s["bounds"]["max"])) for s in data["supports"] if abs(s["surfaceH"]-H)<1e-6]
    cases=[]
    for name,p,prefix,height in [
      ("far-wall",[9.75,5.8,H],"blocker.waiting-room-far-wall",HEIGHT),
      ("pen-bars-and-too-narrow-gaps",[6.175,6.8,H],"blocker.holding-pen-bar-",HEIGHT),
      ("reckoning-counter",[8.4,4.2,H],"blocker.reckoning-counter",HEIGHT),
      ("bench",[5.1,8.65,H],"blocker.worn-bench-seat-",HEIGHT),
      ("tall-body-at-side-lintel",[3.1,4.8,H],"blocker.arrival-collar-lintel",2.9),
      ("overhead-teeth-off-route-probe",[0,.60,H],"blocker.dripstone-fang-",4.8)]:
        hits=index.hits(p,p,height)
        expected=[h for h in hits if h.startswith(prefix)]
        if not expected:raise AssertionError("Missing negative obstruction: "+name)
        cases.append({"id":name,"position":point(p),"queryHeightM":height,"bodyRadiusM":R,"expected":"blocked","matchingBlockerIds":expected,"note":"Tall/off-route probes are negative geometry queries, not accepted alternate actor profiles." if height!=HEIGHT else "Declared standing body obstruction."})
    for name,p in [("jaw-floor-edge",[-3.45,1.15,H]),("unbound-water",[0,1.1,H]),("unfilled-stairwell",[1.325,10.6,H])]:
        p=np.array(p);missing=uncovered(rect(p-[R,R,0],p+[R,R,0]),covers)
        if missing<=1e-6:raise AssertionError("Unsupported-floor case incorrectly granted: "+name)
        cases.append({"id":name,"position":point(p),"expected":"unsupported-footprint","uncoveredAreaM2":missing})
    primer=next(a for a in data["anchors"] if a["id"]=="interaction.primer")
    wrong=np.array([-3.15,.10,H]);target=vec(primer["position"])
    side=float((wrong-target)@vec(primer["inwardNormal"]))
    if side>=0:raise AssertionError("Wrong-side primer probe passed inward-side policy")
    cases.append({"id":"primer-wrong-side","position":point(wrong),"signedInwardDistanceM":side,"expected":"refused by inward-side and support policy"})
    p,q=[5.1,4.8,H],[5.1,8.15,H]
    if index.hits(p,q):raise AssertionError("Source's open pen exit was accidentally locked")
    if uncovered(rect(np.minimum(p,q)-[R,R,0],np.maximum(p,q)+[R,R,0]),covers)>1e-6:raise AssertionError("Open pen path lacks support")
    return {"status":"passed","negativeCases":cases,"positiveOpenPenPath":{"from":point(p),"to":point(q),"continuousSweepClear":True,"wholeFootprintSupport":True},"limits":"Artist source/proxy evidence only. SDK refusal and host command/restore behavior belong to C4."}


def evidence(data,records):
    by={r["name"]:r for r in records};certs=[]
    for s in data["supports"]:
        cover=[]
        for name in s["sourceMeshIds"]:
            r=by[name]
            for f in r["faces"]:
                p=r["pos"][f]
                if np.max(abs(p[:,2]-s["surfaceH"]))<2e-6:cover.append([tuple(q[:2]) for q in p])
        lo=vec(s["bounds"]["min"]);hi=vec(s["bounds"]["max"])
        missing=uncovered(rect(lo,hi),cover)
        if missing>1e-6:raise AssertionError(f'Source support gap {s["id"]}: {missing} square metres')
        certs.append({"supportId":s["id"],"uncoveredAreaM2":missing,"sourceMeshIds":s["sourceMeshIds"]})
    paths=[{"id":"path.jaw-arrivals","points":[[0,2.08,H],[0,4.8,H],[5.1,4.8,H]],"expectedCrossings":["passage.hub-arrivals"]},
           {"id":"path.rear-approach","points":[[5.1,4.8,H],[0,4.8,H],[0,9.1,H]],"expectedCrossings":["passage.hub-arrivals","passage.hub-rear-throat"]},
           {"id":"path.inward-primer","points":[[0,2.08,H],[0,1.80,H],[-3.15,1.80,H],[-3.15,1.15,H]],"expectedCrossings":[]}]
    cover=[rect(vec(s["bounds"]["min"]),vec(s["bounds"]["max"])) for s in data["supports"] if abs(s["surfaceH"]-H)<1e-5]
    index=ObstacleIndex(data["blockers"])
    for p in paths:
        for a,b in zip(p["points"],p["points"][1:]):
            if a[0]!=b[0] and a[1]!=b[1]:raise AssertionError("Early path segments must be axial for exact swept support certificate")
            lo=np.minimum(a,b)-np.array([R,R,0]);hi=np.maximum(a,b)+np.array([R,R,0])
            if uncovered(rect(lo,hi),cover)>1e-6:raise AssertionError("Incomplete swept footprint support: "+p["id"])
            hits=index.hits(a,b)
            if hits:raise AssertionError("Body sweep blocked: "+p["id"]+" "+str(hits[:5]))
        p["wholeFootprintContinuousSupport"]=True;p["conservativeAABBSweepClear"]=True
    primer=next(a for a in data["anchors"] if a["id"]=="interaction.primer")
    standing=next(a for a in data["anchors"] if a["id"]=="standing.primer")
    origin=vec(standing["position"])+np.array([0,0,primer["interactionOriginOffsetH"]]);target=vec(primer["position"])
    distance=float(np.linalg.norm(target-origin))
    if distance>primer["maxReachM"]:raise AssertionError("Primer contact outside upper-body reach")
    endpoints=[]
    for route in data["stairRoutes"]:
        for side in ["from","to"]:
            anchor=next(a for a in data["anchors"] if a["id"]==route[side+"AnchorId"])
            s=next(s for s in data["supports"] if s["id"]==route[side+"SupportId"])
            p=vec(anchor["position"]);radius=route["endpointSupportQueryRadiusM"]
            missing=uncovered(rect(p-[radius,radius,0],p+[radius,radius,0]),[rect(vec(s["bounds"]["min"]),vec(s["bounds"]["max"]))])
            if missing>1e-6:raise AssertionError("Insufficient declared-width stair endpoint support")
            endpoints.append({"routeId":route["id"],"endpoint":side,"supportId":s["id"],"floorId":s["floorId"],"queryWidthM":radius*2,"position":anchor["position"],"uncoveredAreaM2":missing,"sdkProviderNotExecuted":True})
    return {"schemaVersion":1,"status":"early-flat-feasibility-passed","mapId":data["mapId"],"supports":certs,"paths":paths,"stairEndpointSupport":endpoints,"primer":{"standingPosition":standing["position"],"upperBodyInteractionOrigin":point(origin),"contactPoint":primer["position"],"distanceM":distance,"reachM":primer["maxReachM"],"a1ReferenceRetained":True,"correctApproachSide":"positive native y, toward inward face"},"notProved":["SDK motion/collision/support","stair sweeps/headroom/traversal or restore","complete story crossing/save implementation","rendered or playable scene"]}


def review_corrections(records):
    from PIL import Image,ImageDraw
    from render_kit import raster,annotate,project,font,INK,PAPER,ACCENT
    sheet=Image.new("RGB",(2400,1960),INK);d=ImageDraw.Draw(sheet)
    d.text((34,22),"A2 / THREE EXPLICIT LOCAL CORRECTIONS",font=font(42,True),fill=PAPER)
    d.text((36,79),"Offline asset inspection / native metres / source-linked authoring evidence / SDK motion not executed",font=font(22),fill=ACCENT)
    a1=read_gltf(ASSET/"hellmouth-production.gltf")
    cases=[("Primer register continuation",[-.5,5.0,3.0],[-3.1,.5,1.1],4.5,[r for r in records if r["module"]=="jaw" or r["name"].startswith("a2-primer")],[-3.15,1.15,H],"A1 reference retained; exposed A2 contact at h=2.16 m"),
           ("Lower endpoint landing",[6,5,3],[1.325,10,-1.4],5.0,[r for r in records if r["module"]=="stairs" or r["name"].startswith("a2-rear-endpoint")],[1.325,9.05,-2.7],"1.55 x 1.10 m landing; 1.0 m endpoint query support"),
           ("A1 gullet edge / clearance defect",[-5,9.6,2.0],[-.8,12.9,.5],4.4,[r for r in a1 if r["module"]=="stairs" or r["name"]=="gullet-shadow-shell"],[-1.325,12.50,-1.05],"Original shell intersects standing body beside first flight"),
           ("A2 gullet edge / explicit replacement",[-5,9.6,2.0],[-.8,12.9,.5],4.4,[r for r in records if r["module"]=="stairs" or r["name"]=="a2-gullet-clearance-shell"],[-1.325,12.50,-1.05],"Local h relief <= .42 m; floors, treads and body unchanged")]
    for i,(title,eye,target,span,recs,guide,subtitle) in enumerate(cases):
        im=raster(recs,eye,target,span,size=(1180,850))
        im=annotate(im,title,subtitle,1,eye,target,span)
        # Draw the exact declared square body, rather than a stylized head/limbs.
        offsets=np.array([[x,y,h] for h in [0,HEIGHT] for y in [-R,R] for x in [-R,R]])
        points=project(offsets+guide,eye,target,im.width,im.height,span)
        overlay=ImageDraw.Draw(im)
        for a,b in [(0,1),(1,3),(3,2),(2,0),(4,5),(5,7),(7,6),(6,4),(0,4),(1,5),(2,6),(3,7)]:overlay.line([tuple(points[a,:2]),tuple(points[b,:2])],fill=(239,204,130),width=3)
        footer=ImageDraw.Draw(im);footer.rectangle((0,im.height-64,820,im.height),fill=INK)
        footer.text((34,im.height-43),"A2 REVIEW / GOLD WIRE: 1.75 M HIGH, .50 X .50 M BODY",font=font(16),fill=PAPER)
        sheet.paste(im,(10+1200*(i%2),145+900*(i//2)))
    path=DOC/"review/a2-corrections.png";path.parent.mkdir(parents=True,exist_ok=True);sheet.save(path)


def main():
    correction=build_corrections()
    compose_scene()
    records=read_gltf(ASSET/"hellmouth-a2-layout-a.gltf")
    data=author(records)
    finish_stairs(data)
    proof=evidence(data,records)
    full_clearance(data,proof)
    negative=negatives(data)
    dump(ASSET/"traversal-v1.json",data)
    dump(DOC/"a2-feasibility.json",proof)
    dump(DOC/"a2-negative-cases.json",negative)
    review_corrections(records)
    print(json.dumps({"supports":len(data["supports"]),"blockers":len(data["blockers"]),"passages":len(data["passages"]),"correctionTriangles":correction["productionTriangles"],"flatPaths":len(proof["paths"]),"status":proof["status"]}))


if __name__=="__main__":main()
