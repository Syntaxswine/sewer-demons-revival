"""Editable parametric sculpture -> sampled production glTF, UVs, measured handoff.

Python + numpy + Pillow. No Blender, donor runtime, network or game package needed.
All authoring coordinates are x,y,h metres; exports use glTF x,h,y (Y up).
Dense surfaces are made first. Production retains every third longitudinal row.
"""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "art-source/hellmouth"
OUT = ROOT / "assets/rooms/hellmouth"
CFG = json.loads((SOURCE / "sculpt.json").read_text())
TAU = math.tau
MESHES = []
ORIGINS = {
    "inlet": [0, -6, .65], "jaw": [0, 0, 0], "throat": [0, 2.1, 0],
    "stairs": [0, 9.6, 0], "uvula": [0, 11.6, 0],
    "arrivals": CFG["arrivals"]["origin"], "collar": [3.1, 4.8, 0]
}
RECTS = json.loads((SOURCE / "materials/paint-source.json").read_text())["rectangles"]
MAT_NAMES = ["brick", "bone", "throat", "burlap", "iron", "water", "shadow", "glyph", "mural", "ripple"]


def surface(name, module, fn, rows, cols, material="bone", uv=None):
    """Store dense sculpt, then select low rows from that actual sampled grid."""
    dense = np.array([[fn(i / (rows * 3), j / cols) for j in range(cols + 1)]
                      for i in range(rows * 3 + 1)], dtype=np.float32)
    rec = {"name": name, "module": module, "material": material, "grids": {}, "uv": {}, "rows": rows, "cols": cols}
    rect = uv or RECTS.get(material, RECTS["bone"])
    for quality, grid in (("source", dense), ("production", dense[::3])):
        nr, nc = grid.shape[:2]
        rec["grids"][quality] = grid.reshape(-1, 3)
        uvs = np.array([[rect[0] + (rect[2] - rect[0]) * i / (nr - 1),
                         rect[1] + (rect[3] - rect[1]) * j / (nc - 1)]
                        for i in range(nr) for j in range(nc)], dtype=np.float32)
        faces = []
        for i in range(nr - 1):
            for j in range(nc - 1):
                a = i * nc + j
                faces.extend([[a, a + nc, a + 1], [a + 1, a + nc, a + nc + 1]])
        rec["uv"][quality] = (uvs, np.asarray(faces, dtype=np.uint32))
    MESHES.append(rec)


def patch(name, module, p00, p10, p01, p11, material, rows=2, cols=2, uv=None):
    points = [np.asarray(p) for p in (p00, p10, p01, p11)]
    def f(u, v):
        a, b, c, d = points
        return a * (1-u) * (1-v) + b * u * (1-v) + c * (1-u) * v + d * u * v
    surface(name, module, f, rows, cols, material, uv)


def box(name, module, lo, hi, material="bone"):
    a, b, c = lo
    d, e, f = hi
    sides = [((a,b,c),(d,b,c),(a,e,c),(d,e,c)), ((a,b,f),(a,e,f),(d,b,f),(d,e,f)),
             ((a,b,c),(a,b,f),(d,b,c),(d,b,f)), ((a,e,c),(d,e,c),(a,e,f),(d,e,f)),
             ((a,b,c),(a,e,c),(a,b,f),(a,e,f)), ((d,b,c),(d,b,f),(d,e,c),(d,e,f))]
    for k, ps in enumerate(sides):
        patch(f"{name}.{k}", module, *ps, material, rows=1, cols=1)


def tube(name, module, path, radius, rows=24, cols=10, material="bone", axis=(0,1,0), relief=.018):
    axis = np.asarray(axis, dtype=float)
    def f(u, v):
        center = np.asarray(path(u), dtype=float)
        tangent = np.asarray(path(min(1,u+.0001))) - np.asarray(path(max(0,u-.0001)))
        tangent /= np.linalg.norm(tangent)
        normal = np.cross(tangent, axis)
        normal /= np.linalg.norm(normal)
        binormal = np.cross(tangent, normal)
        theta = v * TAU
        r = radius(u) if callable(radius) else radius
        # Chisel relief has zero displacement at endpoints; no low-only invention.
        r += relief * math.sin(math.pi*u) * math.sin(47*math.pi*u) * math.sin(3*theta)
        return center + r * (normal * math.cos(theta) + binormal * math.sin(theta))
    surface(name, module, f, rows, cols, material)


def ellipsoid(name, module, center, radii, material="bone", rows=12, cols=12):
    def f(u, v):
        # Small flat end discs avoid zero-area pole triangles.
        theta = .025 + u * (math.pi - .05)
        p = np.array([math.sin(theta)*math.cos(v*TAU), math.sin(theta)*math.sin(v*TAU), math.cos(theta)])
        p *= np.asarray(radii)
        p += np.asarray(center)
        return p
    surface(name, module, f, rows, cols, material)


def skin_sources():
    """Vector-authored glyphs/mural/ripples: separate from AI base color, editable."""
    W, H = 1024, 1024
    im = Image.new("RGBA", (W,H), (0,0,0,0))
    d = ImageDraw.Draw(im)
    paths = []
    def line(points, color=(38,31,28,215), width=4):
        d.line(points, fill=color, width=width, joint="curve")
        rgb = f"rgb({color[0]},{color[1]},{color[2]})"
        paths.append(f'<polyline points="{" ".join(f"{x},{y}" for x,y in points)}" fill="none" stroke="{rgb}" stroke-opacity="{color[3]/255:.3f}" stroke-width="{width}" stroke-linejoin="round"/>')
    # Invented non-linguistic marks, not a translation, safe for the unreadable ledger.
    for row in range(4):
        for k in range(17):
            x, y = 20 + 57*k, 22 + 51*row
            line([(x,y),(x+7,y+30),(x+23,y+12),(x+31,y+35)])
            line([(x+4,y+20),(x+30,y+22)], width=3)
            if (row+k)%3 == 0:
                line([(x+17,y+2),(x+16,y+39)], width=2)
    # Inside-facing woodcut: jaw, teeth, falling human marks, ordinary horror symbolism.
    line([(120,470),(170,340),(310,275),(530,258),(750,285),(894,370),(920,480)],width=11)
    line([(120,470),(210,495),(360,467),(530,492),(760,472),(920,480)],width=9)
    for k in range(11):
        x=220+k*58
        line([(x,320),(x+17,362),(x+32,311)],width=5)
    for k in range(7):
        x,y=260+k*77,378+(k%2)*19
        line([(x,y),(x+9,y+18),(x-5,y+38)],width=4)
        line([(x+6,y+16),(x+23,y+7)],width=4)
        line([(x+5,y+19),(x+27,y+40)],width=4)
    # Cool ripple strokes on the lower half, no water simulation encoded.
    for k in range(23):
        x,y=40+(k*97)%810,570+(k*47)%380
        pts=[(x+j*12,y+int(4*math.sin(j*.7+k))) for j in range(11)]
        line(pts,(147,169,144,160),3)
    im.save(OUT / "materials/detail-skins.png")
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">\n'+"\n".join(paths)+"\n</svg>\n"
    (SOURCE / "materials/detail-skins.svg").write_text(svg,encoding="utf-8")


def sculpt():
    j = CFG["jaw"]
    # Upstream sewer is exterior to the jaw. Two metre channel, one metre side ledges.
    def inlet_vault(u,v):
        t=v*math.pi
        y=-6+5.25*u
        floor=.65*(1-u)
        return [2.85*math.cos(t), y, floor+.65+2.65*math.sin(t)]
    surface("municipal-brick-vault", "inlet", inlet_vault, 12, 20, "brick")
    for side in [-1,1]:
        x1,x2=sorted([side*1.02,side*2.02])
        patch(f"inlet-walk-{side}","inlet",[x1,-6,.65],[x1,-.65,0],[x2,-6,.65],[x2,-.65,0],"brick",8,3)
        patch(f"inlet-spandrel-{side}","inlet",[side*2.85,-6,.65],[side*2.85,-.65,0],[side*2.85,-6,1.3],[side*2.85,-.65,.65],"brick",8,2)
    patch("sewer-channel", "inlet", [-1,-6,.50],[-1,1.5,-.09],[1,-6,.50],[1,1.5,-.09],"water",15,4)
    patch("painted-channel-ripples","inlet",[-.97,-6,.505],[-.97,1.5,-.085],[.97,-6,.505],[.97,1.5,-.085],"ripple",12,3,uv=[0,.52,1,1])
    # Stone/bone lip and major fused brow.
    box("bone-threshold-floor","jaw",[-3.6,-.7,-.35],[3.6,2.4,-.10])
    tube("fused-bone-brow", "jaw", lambda u:[-j["halfWidth"]*math.cos(u*math.pi),0,j["springHeight"]+j["archRise"]*math.sin(u*math.pi)],
         lambda u:j["browRadius"]*(1+.12*math.sin(7*u*math.pi)),32,12)
    for side in [-1,1]:
        tube(f"jaw-root-{side}","jaw",lambda u,s=side:[s*(3.55-.10*math.sin(u*math.pi)),.12+.25*u,.05+1.15*u],lambda u:.48-.08*u,8,12)
    tube("lower-jaw-lip","jaw",lambda u:[3.3*math.cos(math.pi*u),.55*math.sin(math.pi*u),.06+.12*math.sin(math.pi*u)],.27,64,10)
    # Dripstone teeth need silhouette depth, so they stay geometry.
    for i in range(j["upperTeeth"]):
        t=.13+(.87-.13)*i/(j["upperTeeth"]-1)
        x=-3.55*math.cos(t*math.pi)
        h=1.15+3.9*math.sin(t*math.pi)
        length=.58+.75*(.5+.5*math.sin(i*2.6))
        tube(f"dripstone-fang-{i:02}","jaw",lambda u,x=x,h=h,L=length:[x+.18*math.sin(x)*u,.08+.42*u,h-L*u],lambda u:.19*(1-u)**.7+.017,9,8,axis=(0,1,0),relief=.011)
    for i in range(j["lowerTeeth"]):
        x=-2.9+5.8*i/(j["lowerTeeth"]-1)
        h=.37+.15*(i%3)
        tube(f"fused-lip-tooth-{i:02}","jaw",lambda u,x=x,h=h:[x,.50+.12*u,.06+h*u],lambda u:.21*(1-u)**.6+.025,6,8)
    # Name band follows the inward face of brow. Low ends remain reachable from lip.
    def inscription(u,v):
        t=.06+.88*u
        return [-3.55*math.cos(t*math.pi), .47+.02*math.sin(t*math.pi), 1.15+3.9*math.sin(t*math.pi)+.08-.23*v]
    surface("inward-name-register", "jaw", inscription,32,2,"glyph",uv=[0,0,1,.22])
    box("woodcut-bone-backing","jaw",[-3.55,.28,1.30],[-2.60,.59,2.10])
    patch("inside-woodcut", "jaw",[-3.48,.60,1.36],[-2.67,.60,1.36],[-3.48,.60,2.04],[-2.67,.60,2.04],"mural",6,3,uv=[.1,.24,.92,.49])
    # Bone jaw transitions to a pink ribbed throat; branch aperture is intentionally open.
    tcfg=CFG["throat"]
    def throat_surface(u,v):
        t=v*math.pi
        y=tcfg["startY"]+(tcfg["backY"]-tcfg["startY"])*u
        r=1-.18*u+.025*math.sin(12*u*math.pi)
        return [tcfg["halfWidth"]*r*math.cos(t),y,.32+tcfg["height"]*r*math.sin(t)-.20*u]
    for part,(start,end,vstart) in enumerate([(2.1,3.8,0),(3.8,5.92,.25),(5.92,11.6,0)]):
        surface(f"pink-throat-vault-{part}","throat",lambda u,v,a=start,b=end,c=vstart:throat_surface((a+(b-a)*u-2.1)/9.5,c+(1-c)*v),12,20,"throat")
    patch("soft-throat-floor","throat",[-2.8,2.1,-.1],[-2.4,9.6,-.1],[2.8,2.1,-.1],[2.4,9.6,-.1],"throat",24,8)
    box("central-swallow-approach","throat",[-.5,9.6,-.25],[.5,12.0,-.10],"throat")
    for i,y in enumerate([2.4,4.1,6.2,8.3,10.4]):
        rr=1-.18*(y-2.1)/9.5
        v0=.25 if 3.8<y<5.92 else 0
        tube(f"throat-rib-{i}","throat",lambda u,y=y,rr=rr,v0=v0:[2.8*rr*math.cos(math.pi*(v0+(1-v0)*u)),y,.25+4.1*rr*math.sin(math.pi*(v0+(1-v0)*u))],.12,24,8,"throat")
    # The open side doorway carries a short connector, never a separate story room.
    box("arrival-collar-floor","collar",[2.45,3.8,-.13],[3.8,5.8,-.10],"bone")
    for y in [3.68,5.8]:
        box(f"arrival-collar-jamb-{y}","collar",[2.45,y,-.1],[3.8,y+.12,2.6],"bone")
    box("arrival-collar-lintel","collar",[2.45,3.68,2.6],[3.8,5.92,2.76],"bone")
    # Back-of-throat two-flight switchback. Exactly .15 m visual risers, no nav claim.
    sc=CFG["stairs"]
    for i in range(sc["stepCountPerFlight"]):
        y=sc["startY"]+(sc["landingY"]-sc["startY"])*i/9
        dy=(sc["landingY"]-sc["startY"])/9
        h=-sc["stepRise"]*(i+1)
        box(f"rear-stair-first-{i}","stairs",[-2.1,y,h-.18],[-.55,y+dy,h],"throat")
        h2=-1.35-sc["stepRise"]*(9-i)
        box(f"rear-stair-return-{i}","stairs",[.55,y,h2-.18],[2.1,y+dy,h2],"throat")
    box("rear-switchback-landing","stairs",[-2.1,13,-1.53],[2.1,14.2,-1.35],"throat")
    # Curved rail silhouette; shallow fittings are omitted from geometry.
    for side in [-1,1]:
        tube(f"switchback-rail-{side}","stairs",lambda u,s=side:[s*2.16,9.6+3.4*u,.85-1.35*u if s<0 else -1.85+1.35*u],.045,12,6,"iron",axis=(1,0,0),relief=0)
    tube("uvula-stem","uvula",lambda u:[0,11.65,4.02-1.45*u],lambda u:.11+.11*u,10,10,"throat")
    ellipsoid("bell-sized-uvula","uvula",[0,11.65,2.25],[.48,.47,.70],"throat",16,14)
    def dark(u,v):
        t=v*math.pi
        return [1.65*math.cos(t)*(1-.25*u),12.4+2*u,.35+3.25*math.sin(t)*(1-.10*u)]
    surface("gullet-shadow-shell","uvula",dark,8,18,"shadow")
    # Side arrivals: hard ordinary benches, clerk desk, open pen, discarded sacks.
    a=CFG["arrivals"]
    ox,oy,_=a["origin"]
    box("waiting-room-slab","arrivals",[ox,oy,-.32],[ox+a["width"],oy+a["length"],-.1])
    box("waiting-room-back","arrivals",[ox,oy+a["length"]-.18,-.1],[ox+a["width"],oy+a["length"],2.75])
    box("waiting-room-far-wall","arrivals",[ox+a["width"]-.18,oy,-.1],[ox+a["width"],oy+a["length"],2.75])
    for i in range(2):
        x=4.25+2.65*i
        box(f"worn-bench-seat-{i}","arrivals",[x,8.5,.42],[x+2.05,9.0,.57])
        box(f"worn-bench-back-{i}","arrivals",[x,8.99,.55],[x+2.05,9.1,1.12])
        for xx in [x+.12,x+1.72]:
            box(f"bench-foot-{i}-{xx}","arrivals",[xx,8.57,-.1],[xx+.15,8.9,.42])
    box("reckoning-counter","arrivals",[7.4,3.85,-.1],[9.7,4.55,1.12])
    box("counter-ledge","arrivals",[7.23,3.72,1.12],[9.82,4.65,1.24])
    box("open-ledger","arrivals",[8.15,3.96,1.24],[8.85,4.43,1.29],"burlap")
    patch("ledger-same-register","arrivals",[8.17,4,1.295],[8.83,4,1.295],[8.17,4.40,1.295],[8.83,4.40,1.295],"glyph",4,2,uv=[0,0,.5,.22])
    # Pen has an open gap: source open far gate, no locked grille invented.
    for xx in np.arange(6.0,9.31,.35):
        tube(f"holding-pen-bar-{xx:.2f}","arrivals",lambda u,x=float(xx):[x,6.8,-.1+1.65*u],.028,3,6,"iron",axis=(0,1,0),relief=0)
    for h in [.28,1.35]:
        box(f"holding-pen-rail-{h}","arrivals",[5.98,6.78,h],[9.4,6.85,h+.045],"iron")
    for i in range(7):
        x=9.0+(i%2)*.33
        y=7.3+(i//2)*.41
        h=.18+.20*(i%3)
        ellipsoid(f"discarded-sack-{i}","arrivals",[x,y,h],[.42,.55,.28],"burlap",9,10)
    # A gutter is shallow paint/material separation, not individual coins/phone handles.
    box("reckoning-gutter","arrivals",[7.35,4.7,-.096],[9.5,4.91,-.085],"iron")


def normals(pos, faces):
    n = np.zeros_like(pos)
    tri = pos[faces]
    fn = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    for k in range(3):
        np.add.at(n,faces[:,k],fn)
    norm=np.linalg.norm(n,axis=1)
    n /= np.maximum(norm[:,None],1e-12)
    return n.astype(np.float32)


def export_gltf(quality, directory):
    directory.mkdir(parents=True,exist_ok=True)
    gltf={"asset":{"version":"2.0","generator":"Sewer Demons Revival parametric art A1"},
          "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":"hellmouth-protected-bundle","children":[]}],
          "meshes":[],"accessors":[],"bufferViews":[],"buffers":[],"materials":[],
          "images":[{"uri":"materials/painterly-atlas-v1.png"},{"uri":"materials/detail-skins.png"}],
          "samplers":[{"magFilter":9729,"minFilter":9729,"wrapS":33071,"wrapT":33071}],
          "textures":[{"source":0,"sampler":0},{"source":1,"sampler":0}]}
    for mat in MAT_NAMES:
        factors={"iron":[.22,.27,.25,1],"water":[.24,.31,.24,1],"shadow":[.15,.08,.09,1]}
        detail=mat in ["glyph","mural","ripple"]
        pbr={"baseColorTexture":{"index":1 if detail else 0},"baseColorFactor":factors.get(mat,[1,1,1,1]),"metallicFactor":.12 if mat=="iron" else 0,"roughnessFactor":.92}
        m={"name":mat,"pbrMetallicRoughness":pbr,"doubleSided":True}
        if detail:
            m["alphaMode"]="BLEND"
        gltf["materials"].append(m)
    binary=bytearray()
    def accessor(array, typ, component, target, bounds=False):
        while len(binary)%4: binary.append(0)
        offset=len(binary)
        binary.extend(array.tobytes())
        vi=len(gltf["bufferViews"])
        gltf["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":array.nbytes,"target":target})
        a={"bufferView":vi,"componentType":component,"count":len(array),"type":typ}
        if bounds:
            a.update(min=array.min(axis=0).tolist(),max=array.max(axis=0).tolist())
        gltf["accessors"].append(a)
        return len(gltf["accessors"])-1
    module_nodes={}
    for name,origin in ORIGINS.items():
        idx=len(gltf["nodes"])
        module_nodes[name]=idx
        gltf["nodes"][0]["children"].append(idx)
        gltf["nodes"].append({"name":name,"translation":[origin[0],origin[2],origin[1]],"children":[],"extras":{"authoringOriginXYH":origin,"units":"m"}})
    for rec in MESHES:
        pos=rec["grids"][quality]-np.asarray(ORIGINS[rec["module"]],dtype=np.float32)
        pos=pos[:,[0,2,1]].copy()
        uv,faces=rec["uv"][quality]
        faces=faces[:,[0,2,1]].copy()  # XYH -> XHY changes handedness.
        n=normals(pos,faces)
        attrs={"POSITION":accessor(pos,"VEC3",5126,34962,True),"NORMAL":accessor(n,"VEC3",5126,34962),"TEXCOORD_0":accessor(uv,"VEC2",5126,34962)}
        inds=accessor(faces.reshape(-1),"SCALAR",5125,34963)
        mesh=len(gltf["meshes"])
        gltf["meshes"].append({"name":rec["name"],"primitives":[{"attributes":attrs,"indices":inds,"material":MAT_NAMES.index(rec["material"])}]})
        ni=len(gltf["nodes"])
        gltf["nodes"].append({"name":rec["name"],"mesh":mesh})
        gltf["nodes"][module_nodes[rec["module"]]]["children"].append(ni)
    gltf["buffers"]=[{"uri":f"hellmouth-{quality}.bin","byteLength":len(binary)}]
    (directory/f"hellmouth-{quality}.bin").write_bytes(binary)
    (directory/f"hellmouth-{quality}.gltf").write_text(json.dumps(gltf,separators=(",",":"))+"\n",encoding="utf-8")
    return gltf


def measure():
    modules=[]
    for name,origin in ORIGINS.items():
        recs=[r for r in MESHES if r["module"]==name]
        points=np.concatenate([r["grids"]["production"] for r in recs])
        high=np.concatenate([r["grids"]["source"] for r in recs])
        counts={q:sum(len(r["uv"][q][1]) for r in recs) for q in ["source","production"]}
        errors=[]
        for r in recs:
            dense=r["grids"]["source"].reshape(r["rows"]*3+1,r["cols"]+1,3)
            low=dense[::3]
            for k in [1,2]:
                interpolated=low[:-1]*(1-k/3)+low[1:]*(k/3)
                errors.extend(np.linalg.norm(dense[k::3]-interpolated,axis=2).ravel().tolist())
        delta=max(abs(points.min(axis=0)-high.min(axis=0)).max(),abs(points.max(axis=0)-high.max(axis=0)).max())
        modules.append({"moduleId":name,"originXYH":origin,"boundsXYH":{"min":points.min(axis=0).tolist(),"max":points.max(axis=0).tolist()},"sourceBoundsXYH":{"min":high.min(axis=0).tolist(),"max":high.max(axis=0).tolist()},"triangles":counts,"productionFraction":counts["production"]/counts["source"],"meshCount":len(recs),"boundsMaxDeltaM":float(delta),"sampleToRetainedRowLinearInterpolation":{"maxM":max(errors),"rmsM":float(np.sqrt(np.mean(np.square(errors))))}})
    total={q:sum(m["triangles"][q] for m in modules) for q in ["source","production"]}
    report={"schemaVersion":1,"assetId":CFG["assetId"],"units":"m","authoringAxes":"x,y,h; inward +y; up +h","glTFAxes":"x,h,y; Y up","modules":modules,"triangles":total,"productionFraction":total["production"]/total["source"],"drawPrimitives":len(MESHES),"method":CFG["sampling"],"limitations":["Visual prototype only: no collision, support, pathfinding, door or hazard providers.","Many primitives are intentionally named for editing; production batching is pending.","Texture-only shallow detail; generated base-color raster has no paint-layer reconstruction.","Metre dimensions are artist interpretations. Narrative L5 is not h=5m or floor 5."]}
    (OUT/"measurements.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"triangles":total,"fraction":report["productionFraction"],"primitives":len(MESHES)}))


def alternate_layout():
    path=OUT/"hellmouth-production.gltf"
    doc=json.loads(path.read_text())
    doc["nodes"][0].update(translation=[20,0,-4],rotation=[0,-math.sin(math.pi/4),0,math.cos(math.pi/4)])
    doc["nodes"][0]["extras"]={"sample":"artist-layout-b","provenance":"Explicit artist assembly variant, not evidence of a campaign generator.","inletLengthM":4,"sideConnectorSpanM":3.35}
    for node in doc["nodes"]:
        if node.get("name")=="arrivals":node["translation"][0]+=2
        elif node.get("name")=="collar":
            stretch=3.35/1.35
            node["translation"][0]=2.45+(3.1-2.45)*stretch
            node["scale"]=[stretch,1,1]
        elif node.get("name")=="inlet":
            node["translation"][2]=-4
            node["scale"]=[1,1,3.35/5.35]
    (OUT/"hellmouth-layout-b.gltf").write_text(json.dumps(doc,separators=(",",":"))+"\n",encoding="utf-8")


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/"materials").mkdir(exist_ok=True)
    skin_sources()
    sculpt()
    export_gltf("production",OUT)
    # Source glTF keeps the same relative material URIs for portable editing.
    import shutil
    (SOURCE/"materials").mkdir(exist_ok=True)
    for f in ["painterly-atlas-v1.png","detail-skins.png"]:
        shutil.copyfile(OUT/"materials"/f,SOURCE/"materials"/f)
    export_gltf("source",SOURCE)
    measure()
    alternate_layout()


if __name__=="__main__":
    main()
