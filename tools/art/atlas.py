"""Source-linked nine-level art atlas and semantic-port correspondence, not a generator."""
from pathlib import Path
import hashlib
import json
import math
import re
import subprocess
import textwrap
from PIL import Image,ImageDraw
from render_kit import font,INK,PAPER,ACCENT

ROOT=Path(__file__).resolve().parents[2]
DATA=json.loads((ROOT/"art-source/nine-level-atlas.json").read_text())
INDEX=json.loads((ROOT/"art-source/reference/passage-reading-index.json").read_text())
BY_ID={p["passageId"]:p for p in INDEX}
OUT=ROOT/"docs/art"
CANDIDATE="0c483f395ad3a5fc87c20c8caafda393b22ea358"


def refs(ids):
    return ", ".join(f'[{i}]({BY_ID[i]["url"]})' for i in ids)


def classify(p):
    name=p["passageId"]
    if "ending" in p["tags"] or name.startswith("Ending"):return "ending / no room mesh"
    if name.endswith(("Cleared","Won","Kept")):return "state / return variant of existing asset"
    if name in ["TheIndenture","TheFlyOnTheWall","TheDrinkingContest"]:return "local action/dialogue; co-locate art (proposal)"
    return "source place candidate / geometry unbuilt except L5"


def documents():
    header=["# Nine-level visual and parts atlas", "",
      "A1 art proposal from the exact original Twine commit `"+DATA["sourceCommit"]+"`.",
      "Only the Hellmouth kit has 3D meshes here. The other eight plates are visual/parts direction, not completed levels or accepted generation constraints.", "",
      "![Nine-level visual atlas](review/nine-level-atlas.png)", "",
      "The diagram plates are deliberately schematic. Narrative L1–L9 is not a floor index, metre elevation or a set of equally spaced storeys. Physical dimensions are supplied only for the Hellmouth prototype.", "",
      "Reusable form means a mesh/material family may repeat. Movable place means an artist proposes relocating its whole identity, subject to the Coder/Architect retaining eligible source exits and predicates. Protected bundles keep their declared local relationships; this document does not authorize arbitrary rewiring or override the original prose.", "",
      "The original source files, README, contemporary direction notes and legacy Hellmouth image are preserved as bytes in [reference intake](../../art-source/reference/twine/provenance.json). No donor image or sprite is used as a production texture. No LICENSE/NOTICE/COPYING file was found at the original pin; no license is inferred from repository visibility. These are private project review references.", "",
      "The [complete 218-passage art reading index](passage-parts-index.md) separates place candidates, local actions, state/return variants and endings. It is an art proposal, not a replacement for the story parser.", ""]
    for level in DATA["levels"]:
        header += [f'## {level["levelId"]} — {level["title"]}',"",level["register"],"",level["surfaces"],"",
                   "| Part or assembly | Art class | Original passages |","| --- | --- | --- |"]
        for p in level["parts"]:header.append(f'| {p["part"]} | {p["class"]} | {refs(p["passageIds"])} |')
        for p in level["landmarks"]:header.append(f'| {p["part"]} | unique landmark | {refs(p["passageIds"])} |')
        header += ["","Protected local bundles:",""]
        for b in level["protectedBundles"]:header.append(f'- **{b["id"]}:** {b["relation"]} Sources: {refs(b["passageIds"])}.')
        header += ["", "Variation proposal: "+level["variation"],""]
    header += ["## First conversion batches", "",
       "A1 stops at the Hellmouth prototype. After its review: first reuse the approved brick/ledge family for a source-linked L2 machine bay; then the L3 aged-vault/flowstone family and L4 flooded-column family. Carnival, living town, industrial tallow and canary-sulphur families remain separate briefs. Do not turn a single common material into a reskin that erases their silhouettes or story identity.","",
       "For every batch retain dense editable sculpture, sampled production mesh, UVs, painterly skins, source IDs and a measured port sheet. Shallow handles/straps/seams stay in skins; silhouette and functional depth stay in geometry. Accept source interpretation before making playable maps.",""]
    (OUT/"nine-level-atlas.md").write_text("\n".join(header),encoding="utf-8")
    lines=["# Passage-to-art reading index", "", "218 passages in the nine original layer files. Counts below include endings and variants; they are not room counts. Core intro, UI, combat and endings outside the layer files are not silently promoted to places.","",
           "Art classification is provisional. All entries link to the original passage; current atlas bundle membership is shown when curated. The retained full prose remains authoritative.","",
           "| Layer | Passage | Art reading | Curated bundle |","| --- | --- | --- | --- |"]
    for p in INDEX:
        bundles=[b["id"] for l in DATA["levels"] for b in l["protectedBundles"] if p["passageId"] in b["passageIds"]]
        lines.append(f'| {p["levelId"]} | {refs([p["passageId"]])} | {classify(p)} | {", ".join(bundles) or "not yet assigned"} |')
    (OUT/"passage-parts-index.md").write_text("\n".join(lines)+"\n",encoding="utf-8")


def motif(draw,kind,origin,palette):
    ox,oy=origin
    c=palette[0];dark=palette[-1];accent=palette[1]
    def line(points,fill=PAPER,width=7):draw.line([(ox+x,oy+y) for x,y in points],fill=fill,width=width,joint="curve")
    def poly(points,fill,outline=PAPER):draw.polygon([(ox+x,oy+y) for x,y in points],fill=fill,outline=outline,width=3)
    def ellipse(bounds,fill,outline=PAPER,width=4):draw.ellipse([ox+bounds[0],oy+bounds[1],ox+bounds[2],oy+bounds[3]],fill=fill,outline=outline,width=width)
    poly([(-300,65),(0,-75),(310,70),(0,220)],dark,accent)
    if kind=="grates":
        poly([(-290,52),(-110,-30),(195,114),(18,197)],accent)
        poly([(-50,-36),(0,-65),(290,70),(236,96)],c)
        for k in range(7):line([(-240+39*k,40+18*k),(-93+39*k,-25+18*k)],dark,10)
        for k in range(4):line([(-170+80*k,-120),(-170+80*k,5)],c,3)
    elif kind=="valve":
        poly([(-240,60),(-180,30),(235,78),(180,106)],accent)
        ellipse((-98,-98,100,100),dark,c,18)
        for k in range(6):
            a=k*math.tau/6;line([(0,0),(80*math.cos(a),80*math.sin(a))],c,10)
        ellipse((-20,-20,20,20),accent)
        for x in [-235,235]:line([(x,70),(x,-65)],accent,20)
    elif kind in ["old-arch","jaw"]:
        points=[(-245*math.cos(t*math.pi/40),110-235*math.sin(t*math.pi/40)) for t in range(41)]
        line(points,c,42 if kind=="jaw" else 36)
        if kind=="old-arch":
            for k in range(11):
                a=(k+.5)*math.pi/11;line([(-226*math.cos(a),110-216*math.sin(a)),(-266*math.cos(a),110-256*math.sin(a))],dark,5)
            line([(-260,117),(265,117)],accent,18)
            poly([(-190,90),(-40,-10),(10,18),(-110,103)],accent)
        else:
            for k in range(11):
                a=.18+k*(math.pi-.36)/10;x=-230*math.cos(a);y=100-213*math.sin(a)
                poly([(x-12,y),(x+14,y),(x+3,y+52+(k%3)*11)],c,c)
            line([(-245,110),(0,145),(245,110)],c,20)
            line([(200,60),(310,110),(310,165)],accent,18)
    elif kind=="reflection":
        for x,y in [(-180,20),(-70,-20),(45,30),(155,80)]:
            poly([(x-16,y),(x+15,y+13),(x+15,y-150),(x-16,y-163)],c)
            line([(x,y+14),(x,y+120)],accent,3)
        for k in range(5):line([(-240+k*14,110+k*13),(190-k*10,156+k*4)],accent,3)
    elif kind=="canopy":
        poly([(-240,10),(0,-145),(230,30)],c)
        poly([(-240,10),(-215,40),(0,-110),(230,30),(202,62),(0,-75)],accent)
        for x in [-220,210]:line([(x,20),(x,150)],c,11)
        line([(-230,132),(0,38),(226,137)],c,15)
        for k in range(7):line([(-210+k*70,-102+15*math.sin(k)),(-190+k*70,-67+15*math.sin(k))],accent,6)
    elif kind=="ribs":
        for k in range(6):
            points=[(-195*math.cos(t*math.pi/24)+k*34,115-170*math.sin(t*math.pi/24)+k*10) for t in range(25)]
            line(points,c,16)
        ellipse((-65,-10,42,95),accent,c,10)
    elif kind=="vat":
        poly([(-150,-25),(-150,112),(150,112),(150,-25)],accent)
        ellipse((-150,55,150,165),accent)
        ellipse((-150,-80,150,30),c,dark,7)
        ellipse((-125,-64,125,15),palette[2],dark,3)
        line([(-260,170),(-260,-10),(245,-10)],c,11)
        for k in range(4):line([(-80+k*55,-90),(-100+k*55,-122),(-68+k*55,-163)],palette[2],4)
    elif kind=="vents":
        for k in range(9):
            a=k*math.tau/9;x=210*math.cos(a);y=70*math.sin(a)+65
            poly([(x-24,y+15),(x-18,y-45),(x+17,y-48),(x+29,y+15)],accent)
            ellipse((x-18,y-58,x+18,y-36),dark,c,3)
            line([(x,y-60),(x-10,y-90),(x+7,y-125)],c,4)
        poly([(-63,25),(-63,-60),(-22,-85),(0,-45),(23,-88),(64,-62),(64,25)],c)


def plate():
    canvas=Image.new("RGB",(3000,3080),INK)
    draw=ImageDraw.Draw(canvas)
    draw.text((60,38),"NINE REGISTERS / A PARTS ATLAS",font=font(56,True),fill=PAPER)
    draw.text((64,111),"Original prose -> artist interpretation -> protected assemblies -> reviewed maps",font=font(28),fill=ACCENT)
    draw.text((64,153),"Schematic motif plates, not completed room meshes. Only L5 has an A1 3D kit. L1–L9 are narrative identities, not metre elevations.",font=font(23),fill=(163,178,173))
    for i,l in enumerate(DATA["levels"]):
        x=50+(i%3)*985;y=235+(i//3)*930
        draw.rounded_rectangle((x,y,x+940,y+890),radius=12,fill=(30,39,43),outline=(70,84,83),width=2)
        draw.text((x+32,y+25),l["levelId"]+"  /  "+l["band"].upper(),font=font(25),fill=(177,192,186))
        draw.text((x+32,y+72),l["title"],font=font(34,True),fill=PAPER)
        motif(draw,l["motif"],(x+465,y+310),l["palette"])
        yy=y+553
        for line in textwrap.wrap(l["register"],66):
            draw.text((x+32,yy),line,font=font(23),fill=PAPER);yy+=29
        draw.text((x+32,y+650),"REPEAT  /  "+l["parts"][0]["part"],font=font(20),fill=(164,182,175))
        label=l["landmarks"][0]["part"]
        draw.text((x+32,y+692),"KEEP  /  "+label,font=font(20),fill=ACCENT)
        ids=list(dict.fromkeys(l["landmarks"][0]["passageIds"]+l["parts"][0]["passageIds"]))
        for k,line in enumerate(textwrap.wrap("Sources: "+", ".join(ids),77)):
            draw.text((x+32,y+736+26*k),line,font=font(19),fill=(150,166,166))
        for k,color in enumerate(l["palette"]):draw.rectangle((x+32+218*k,y+830,x+230+218*k,y+849),fill=color)
    draw.text((61,3050),"PIN 0f3451fc69956d68219d75f6c40928527c88e0ae  /  exact passage links and modularity classifications in docs/art/nine-level-atlas.md",font=font(20),fill=(164,182,175))
    canvas.save(OUT/"review/nine-level-atlas.png")


def correspondence():
    snapshot=ROOT/"art-source/reference/c1-accepted-catalogue.json"
    if not snapshot.exists():
        # Initial capture only. Afterwards a clean checkout/archive rebuild is offline.
        data=subprocess.check_output(["git","-C",str(ROOT),"show",f"{CANDIDATE}:source/catalogue.json"])
        snapshot.write_bytes(data)
    data=snapshot.read_bytes()
    cat=json.loads(data)
    mapping={"Hellmouth:exit:0":"jaw.throat","Hellmouth:exit:1":"sewer.upstream","Hellmouth:exit:2":"throat.side", "Hellmouth:exit:3":"jaw.front-release","Hellmouth:exit:4":"jaw.front-release",
      "TheThroat:exit:0":"stairs.shambles","TheThroat:exit:1":"throat.swallow","TheThroat:exit:2":"jaw.throat",
      "TheArrivals:exit:0":"arrivals.gate","TheArrivals:exit:1":"arrivals.counter","TheArrivals:exit:2":"arrivals.gate",
      "TheIndenture:exit:0":"arrivals.counter","TheIndenture:exit:1":"arrivals.counter","TheIndenture:exit:2":"arrivals.counter"}
    places=[p for p in cat["places"] if p["levelId"]=="L5"]
    exits=[e for e in cat["exits"] if e["passageId"] in [p["contentId"] for p in places]]
    blob=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    out={"schemaVersion":1,"catalogueCommit":CANDIDATE,"catalogueBlob":blob,"catalogueSnapshot":"art-source/reference/c1-accepted-catalogue.json",
         "catalogueSha256":hashlib.sha256(data).hexdigest(),"status":"C1 catalogue accepted by Architect at this fixed identity. Correspondence retains semantic IDs; physical art binding still awaits A1 acceptance.",
         "places":places,"exits":[{"sourceExitId":e["exitId"],"targetPassageId":e["targetPassageId"],"candidateKind":e["kind"],"candidateClassification":e["classification"],"artPortOrAnchor":mapping[e["exitId"]]} for e in exits],
         "reviewDecision":"Catalogue lists TheIndenture as a distinct semantic place and calls its local transitions physical. A1 keeps its identity but proposes co-locating it at the Arrivals counter. Architect/Coder should settle whether this stays a distinct overmap place or a local action. No fourth physical room or posting corridor was added."}
    (ROOT/"art-source/reference/c1-art-correspondence.json").write_text(json.dumps(out,indent=2)+"\n",encoding="utf-8")


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    all_refs=[pid for l in DATA["levels"] for category in ["parts","landmarks","protectedBundles"] for p in l[category] for pid in p["passageIds"]]
    missing=sorted(set(all_refs)-set(BY_ID))
    if missing:raise ValueError(f"Unknown source passages: {missing}")
    documents();plate();correspondence()
    print(json.dumps({"levels":len(DATA["levels"]),"layerPassages":len(INDEX),"curatedSourcePassages":len(set(all_refs))}))


if __name__=="__main__":main()
