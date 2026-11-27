"""Generate a compact metre plan and review inventory from measured outputs."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image,ImageDraw
from render_kit import INK,PAPER,ACCENT,font

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/art"
ASSET=ROOT/"assets/rooms/hellmouth"


def main():
    m=json.loads((ASSET/"measurements.json").read_text())
    p=json.loads((ASSET/"ports.json").read_text())
    im=Image.new("RGB",(1600,1500),INK);d=ImageDraw.Draw(im)
    d.text((43,30),"HELLMOUTH / MEASURED ART PLAN",font=font(43,True),fill=PAPER)
    d.text((47,92),"XYH metres / datum at jaw lip / AABB outlines are not walkable support or collision",font=font(22),fill=ACCENT)
    def xy(x,y):return (245+(x+4.5)*48,1250-(y+6)*48)
    for x in range(-4,11):d.line([xy(x,-6),xy(x,15)],fill=(47,59,61),width=1)
    for y in range(-6,16):d.line([xy(-4.5,y),xy(10.3,y)],fill=(47,59,61),width=1)
    colors=[(115,80,64),(203,184,134),(161,96,96),(186,127,111),(120,80,83),(145,151,133),(181,173,148)]
    for i,mod in enumerate(m["modules"]):
        lo,hi=mod["boundsXYH"]["min"],mod["boundsXYH"]["max"]
        a=xy(lo[0],hi[1]);b=xy(hi[0],lo[1])
        d.rectangle([a,b],outline=colors[i],width=4)
        ox,oy,_=mod["originXYH"]
        px,py=xy(ox,oy)
        d.line([(px-6,py),(px+6,py)],fill=colors[i],width=2);d.line([(px,py-6),(px,py+6)],fill=colors[i],width=2)
        d.text((a[0]+7,a[1]+7),mod["moduleId"],font=font(18),fill=colors[i],stroke_width=2,stroke_fill=INK)
    for i,port in enumerate(p["ports"]):
        x,y,h=port["positionXYH"];px,py=xy(x,y)
        nx,ny,_=port["outwardNormalXYH"]
        d.ellipse((px-7,py-7,px+7,py+7),fill=PAPER)
        d.line([(px,py),(px+nx*32,py-ny*32)],fill=PAPER,width=3)
        ly=240+150*i
        d.line([(px,py),(1035,ly+28)],fill=(121,137,132),width=2)
        d.text((1060,ly),port["portId"],font=font(23,True),fill=PAPER)
        d.text((1060,ly+38),f"({x:g}, {y:g}, {h:g}) m",font=font(19),fill=ACCENT)
    x,y=xy(-3,-4)
    d.line([(x,y),(x,y-90)],fill=PAPER,width=3)
    d.text((x+10,y-100),"+y / inward",font=font(19),fill=PAPER)
    d.text((47,1330),"+ marks = editable module origins. Side connector has two opposing, coincident mating ports.",font=font(23),fill=PAPER)
    d.text((47,1376),"Rear return endpoint h=-2.70 m. L5 is narrative identity; physical floor IDs are deliberately unbound.",font=font(22),fill=ACCENT)
    d.text((47,1422),"Declared apertures are design intentions pending body-clearance, support and traversal checks.",font=font(22),fill=(169,184,176))
    im.save(OUT/"review/08-measured-plan.png")
    lines=["# Hellmouth A1: measured handoff", "",
      "Prototype for Architect acceptance. Dense sculpture and production glTF are editable; this packet does not certify collision, navigation, support, liquids or a playable map.","",
      "![Hellmouth contact sheet](review/hellmouth-contact-sheet.png)","",
      "![Measured art plan](review/08-measured-plan.png)","",
      "![Two assembly variants](review/07-layout-variation.png)","",
      f'**Complexity:** {m["triangles"]["source"]:,} source triangles -> {m["triangles"]["production"]:,} production triangles ({m["productionFraction"]:.6%}). {m["drawPrimitives"]} named mesh primitives; batching/instancing is a later optimization, not a measured performance win.',"",
      "Dense parametric surfaces are constructed first. Production retains every third longitudinal sample row, with radial samples/endpoints preserved. This is sampled sculpt reduction, not a claimed quadric decimator. Shallow wear, incisions, woodcut, ledger marks, sack weave and seams use skins; teeth, bars, ledges and stairs retain real depth.","",
      "The geometry is authored in `{x,y,h}` metres, inward `+y`; glTF/Three uses `{x,h,y}` with Y up. The root datum is the lip. Narrative `L5` is independent of physical elevations and floor IDs. Metres are new artist proposals; the prose gives relations rather than a surveyed scale.","",
      "| Module | Origin x,y,h m | Footprint x × y m (AABB) | Height range m | Source / production tris | Largest AABB change m |", "| --- | --- | --- | --- | --- | --- |"]
    for mod in m["modules"]:
        lo=np.array(mod["boundsXYH"]["min"]);hi=np.array(mod["boundsXYH"]["max"]);dim=hi-lo
        origin=", ".join(f"{v:.2f}" for v in mod["originXYH"])
        lines.append(f'| {mod["moduleId"]} | {origin} | {dim[0]:.3f} × {dim[1]:.3f} | {lo[2]:.3f} to {hi[2]:.3f} | {mod["triangles"]["source"]:,} / {mod["triangles"]["production"]:,} | {mod["boundsMaxDeltaM"]:.5f} |')
    lines += ["", "Bounds compare the exported sample sets. The separate per-module sample-to-retained-row interpolation error is in [measurements.json](../../assets/rooms/hellmouth/measurements.json); it is a conservative parameter-correspondence measure, not a Hausdorff distance or clearance test.","",
      "Five named route/design ports, two connector mating ports and seven interaction anchors are specified in [ports.json](../../assets/rooms/hellmouth/ports.json). Opposing normals and shared positions let a later adapter mate the side connector without guessing its origin. Port apertures are design intentions only.","",
      "## Source and semantic binding", "",
      "The protected physical assembly is **Hellmouth -> TheThroat -> rear stairs**, with **TheArrivals aside**. The brick sewer is exterior and pours in. The register/woodcut face inward; its lower end can be inspected from the fused lip. Uvula touching, rest, coin sweeping, front releases and signing are host-owned actions.","",
      "The live `WriggleFree` passage at the original pin sends an unbound arrival to `TheArrivals`; its stale comment says hub. Existing work bindings can send the player to a posting. This art makes no change to entry, costs, flags, RNG, rest or save semantics.","",
      "[C1 correspondence](../../art-source/reference/c1-art-correspondence.json) retains all 14 L5 source exit IDs, including the 11 listed as required semantic ports in accepted catalogue `0c483f395ad3a5fc87c20c8caafda393b22ea358`. These IDs are semantic requirements, not metre coordinates. The byte-preserved catalogue snapshot and its blob/SHA256 identity make correspondence reproducible without another checkout.","",
      "**Decision for Architect/Coder:** the catalogue lists `TheIndenture` separately. Art retains the content identity at the Arrivals counter, with no fourth physical room. Its cage/vats postings are story transfers. This is a proposed art binding, not an edit to the shared contract or Coder's catalogue.","",
      "## Review and limitations", "",
      "Review the close inward view for readable incisions and reachable lower register, Arrivals for its ordinary waiting-room contrast, and rear view for the stair/uvula relationship. Cutaway renders hide roof shell meshes explicitly; assembled and editable exports keep them. Human figures in review images are 1.75 m schematic guides only.","",
      "The two artist layout samples change whole-bundle yaw/translation, shorten the inlet 6 -> 4 m and extend the side connector 1.35 -> 3.35 m. They keep local jaw/throat/rear-stair relations. They are concrete geometric assembly examples, not seed variation or generator tests. Independent room permutation, mirrored inscriptions and filler rooms are excluded.","",
      "The base-color atlas is a built-in image_gen result, copied unchanged; its exact prompt and provenance are in [materials](../../art-source/hellmouth/materials/paint-source.json). The original 1254 × 1254 raster has no recovered paint layers. Editable glyph/mural/ripple work is supplied as SVG plus its generated alpha texture; UVs are in both glTF exports. Textures are shared by 10 materials, use no external URLs and are not a PBR/normal bake from the high mesh.","",
      "The offline CPU renderer verifies these exported buffers with simple two-sided diffuse lighting and alpha skins. It does not prove an installed Nautilus/Three renderer closure. Open surfaces, cutaway-friendly shells, no L2/L6 destination geometry, no final NPC cast and many editing primitives make this an acceptance prototype. Body clearance, collision, support, routes, stair traversal, fluids/hazards, lighting/animation and production batching need explicit later bindings.","",
      "UI palette/semantics: [paint source](../../art-source/hellmouth/materials/paint-source.json) supplies shared bone, rust, coral and rain colors. Bone lightness does not mean safe; coral warmth does not mean walkable. Route status needs readable host-supplied labels/shapes as well as color. Grime should frame text rather than consume its contrast.","",
      "## Files and reproduction", "",
      "- Production: [hellmouth-production.gltf](../../assets/rooms/hellmouth/hellmouth-production.gltf), adjacent binary/materials, [layout B](../../assets/rooms/hellmouth/hellmouth-layout-b.gltf).",
      "- Source: [sculpt.json](../../art-source/hellmouth/sculpt.json), [dense glTF](../../art-source/hellmouth/hellmouth-source.gltf), material/UV recipes and the editable builder.",
      "- Atlas: [nine-level direction](nine-level-atlas.md), [passage art index](passage-parts-index.md), [machine-readable atlas](../../art-source/nine-level-atlas.json).",
      "- Personal project: [After the Tide](https://github.com/Syntaxswine/sewer-demons-revival/tree/5ca2cec37be46faf2aacde9bd4557094982454d4/art-source/studies/after-the-tide), retained on the Artist branch and excluded from this game import.","",
      "Use Python 3.12+ with `tools/art/requirements.txt` (tested with bundled numpy 2.3.5 / Pillow 13.0.0). Run from the artist worktree:","", "```powershell",
      "python tools/art/run.py tools/art/build_hellmouth.py", "python tools/art/run.py tools/art/atlas.py", "python tools/art/run.py tools/art/render_kit.py", "python tools/art/run.py tools/art/handoff.py", "python tools/art/run.py tools/art/check_art.py", "```", "",
      "Initial source intake needs the exact original commit in Git objects, not a sibling checkout. Subsequent atlas builds use the preserved original references and accepted C1 snapshot; all build/review commands above work offline without Git metadata or a donor checkout. No root package files, runtime dependencies, consumer pins or deployment settings are changed.","",
      "Build/review helpers run one foreground command and exit. `tools/art/run.py` records exact PID/creation FILETIME, executable, owner, purpose, no ports, an end condition and restart arguments in ignored `tmp/art-helper-records/`. No retained services or browser sessions are required. There is no background cleanup daemon.",""]
    (OUT/"hellmouth-handoff.md").write_text("\n".join(lines),encoding="utf-8")
    # Stable inventory covers the distributable room only; does not recurse into itself.
    entries=[]
    for path in sorted(ASSET.rglob("*")):
        if path.is_file() and path.name!="asset-integrity.json":
            b=path.read_bytes();entries.append({"path":path.relative_to(ASSET).as_posix(),"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest()})
    (ASSET/"asset-integrity.json").write_text(json.dumps({"schemaVersion":1,"files":entries},indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"inventoryFiles":len(entries),"productionTriangles":m["triangles"]["production"]}))


if __name__=="__main__":main()
