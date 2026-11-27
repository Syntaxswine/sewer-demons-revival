"""Meaningful artifact checks: source bytes, glTF data, reduction, port mates and depth.

Runs against saved exports, not a rebuilt second copy of the geometry algorithm.
Also works in an unpacked source archive without Git metadata or sibling repos.
"""
from pathlib import Path
import hashlib
import json
import re
import numpy as np
from PIL import Image
from render_kit import read_gltf,raster

ROOT=Path(__file__).resolve().parents[2]
ASSET=ROOT/"assets/rooms/hellmouth"
SOURCE=ROOT/"art-source/hellmouth"


def read(path):return json.loads(path.read_text(encoding="utf-8-sig"))


def require(ok,message):
    if not ok:raise AssertionError(message)


def source_bytes():
    base=ROOT/"art-source/reference/twine"
    provenance=read(base/"provenance.json")
    require(provenance["commit"]=="0f3451fc69956d68219d75f6c40928527c88e0ae","Wrong original pin")
    for f in provenance["files"]:
        data=(base/f["path"]).read_bytes()
        require(hashlib.sha256(data).hexdigest()==f["sha256"],f"Changed original bytes: {f['path']}")
        blob=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
        require(blob==f["gitBlob"],f"Original blob mismatch: {f['path']}")
    index=read(ROOT/"art-source/reference/passage-reading-index.json")
    require(len(index)==218 and len({p["passageId"] for p in index})==218,"Passage reading index lost identities")
    for p in index:
        lines=(base/p["sourcePath"]).read_text(encoding="utf-8-sig").splitlines()
        require(lines[p["line"]-1].startswith(":: "+p["passageId"]),f"Broken source line: {p['passageId']}")
    atlas=read(ROOT/"art-source/nine-level-atlas.json")
    require([x["levelId"] for x in atlas["levels"]]==["L"+str(n) for n in range(1,10)],"Atlas missing a narrative level")
    ids={p["passageId"] for p in index}
    for level in atlas["levels"]:
        for category in ["parts","landmarks","protectedBundles"]:
            require(bool(level[category]),f"Unclassified level: {level['levelId']}")
            for item in level[category]:require(set(item["passageIds"])<=ids,"Unknown atlas passage reference")
    paint=read(SOURCE/"materials/paint-source.json")
    raw=(ROOT/paint["asset"]).read_bytes()
    require(hashlib.sha256(raw).hexdigest()==paint["sha256"],"Generated paint original was modified")
    require(raw==(SOURCE/"materials/painterly-atlas-v1.png").read_bytes(),"Editable source paint differs from production")
    return len(provenance["files"])


def gltf_buffers(path):
    doc=read(path)
    require(doc["asset"]["version"]=="2.0","Not glTF 2.0")
    for b in doc["buffers"]:
        require("http" not in b["uri"] and ".." not in b["uri"],"Nonportable external buffer")
        require((path.parent/b["uri"]).stat().st_size==b["byteLength"],"Buffer byte length mismatch")
    for view in doc["bufferViews"]:
        require(view.get("byteOffset",0)%4==0,"Misaligned buffer view")
        require(view.get("byteOffset",0)+view["byteLength"]<=doc["buffers"][view["buffer"]]["byteLength"],"View past buffer")
    for im in doc["images"]:
        require("http" not in im["uri"] and ".." not in im["uri"],"Nonportable image")
        with Image.open(path.parent/im["uri"]) as image:image.verify()
    records=read_gltf(path)
    for r in records:
        require(all(np.isfinite(r[k]).all() for k in ["pos","normal","uv"]),"Nonfinite vertex data")
        require(r["faces"].max()<len(r["pos"]),"Index beyond vertex data")
        require(r["uv"].min()>=-1e-6 and r["uv"].max()<=1+1e-6,"UV outside atlas")
        require(np.allclose(np.linalg.norm(r["normal"],axis=1),1,atol=2e-5),"Nonunit/zero normal")
        tri=r["pos"][r["faces"]]
        area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
        require((area>1e-12).all(),f"Degenerate face: {r['name']}")
    return records


def reduction():
    low=gltf_buffers(ASSET/"hellmouth-production.gltf")
    high=gltf_buffers(SOURCE/"hellmouth-source.gltf")
    alt=gltf_buffers(ASSET/"hellmouth-layout-b.gltf")
    require([r["name"] for r in low]==[r["name"] for r in high],"Lost sculpt mesh identity")
    report=read(ASSET/"measurements.json")
    counts={"source":sum(len(r["faces"]) for r in high),"production":sum(len(r["faces"]) for r in low)}
    require(counts==report["triangles"],"Reported triangles differ from export")
    require(counts["source"]==3*counts["production"],"Production is not one third")
    for a,b in zip(low,high):
        nc=len(np.unique(a["uv"][:,1]))
        nr=len(b["pos"])//nc
        require(np.allclose(a["pos"],b["pos"].reshape(nr,nc,3)[::3].reshape(-1,3),atol=2e-6),"Low mesh not selected from retained source")
    for mod in report["modules"]:
        points=np.concatenate([r["pos"] for r in low if r["module"]==mod["moduleId"]])
        require(np.allclose(points.min(axis=0),mod["boundsXYH"]["min"],atol=2e-6),"Bounds min is stale")
        require(np.allclose(points.max(axis=0),mod["boundsXYH"]["max"],atol=2e-6),"Bounds max is stale")
        require(mod["boundsMaxDeltaM"]<.01,"Reduction changed a physical bound by >= 1 cm")
        require(mod["sampleToRetainedRowLinearInterpolation"]["maxM"]<.05,"Source sample interpolation deviation >= 5 cm")
    require(not np.allclose(low[0]["pos"],alt[0]["pos"]),"Assembly B did not change geometry placement")
    return counts,report


def port_mates():
    p=read(ASSET/"ports.json")
    require(p["narrativeLevelId"]=="L5" and p["physicalFloorId"] is None,"Narrative level conflated with physical floor")
    ports={x["portId"]:x for x in p["ports"]}
    for connector in p["connectorPorts"]:
        mate=ports[connector["matesWith"]]
        require(np.allclose(connector["positionXYH"],mate["positionXYH"]),"Unmated side connector")
        require(np.dot(connector["outwardNormalXYH"],mate["outwardNormalXYH"])==-1,"Mating normals do not oppose")
    # Variant changes connector span while both matching endpoints remain coincident.
    stretch=3.35/1.35
    for connector in p["connectorPorts"]:
        x,y,h=connector["positionXYH"]
        transformed=np.array([2.45+(x-2.45)*stretch,y,h])
        mate=np.array(ports[connector["matesWith"]]["positionXYH"])
        if connector["matesWith"]=="arrivals.gate":mate[0]+=2
        require(np.allclose(transformed,mate),"Variant side connector broke mating position")
    corr=read(ROOT/"art-source/reference/c1-art-correspondence.json")
    anchors={a["anchorId"] for a in p["anchors"]}
    known=set(ports)|anchors
    require(len(corr["exits"])==14,"L5 semantic exit identity lost")
    for e in corr["exits"]:require(e["artPortOrAnchor"] in known,"Unbound semantic art reference")
    required={port for place in corr["places"] for port in place["requiredPorts"]}
    require(len(required)==11,"Unexpected candidate semantic port count")
    require(required<={e["sourceExitId"] for e in corr["exits"]},"Candidate semantic requirement lost")
    require(corr["catalogueCommit"]=="0c483f395ad3a5fc87c20c8caafda393b22ea358","Wrong accepted C1 identity")
    snapshot=(ROOT/corr["catalogueSnapshot"]).read_bytes()
    require(hashlib.sha256(snapshot).hexdigest()==corr["catalogueSha256"],"C1 snapshot bytes changed")
    return len(ports),len(required)


def depth_oracle():
    # Regression for a meaningful visual failure: nearer red must cover far blue.
    pos=np.array([[-1,0,-1],[1,0,-1],[0,0,1]],dtype=float)
    records=[]
    for y,color in [(1,[0,0,255,255]),(-1,[255,0,0,255])]:
        points=pos.copy();points[:,1]=y
        records.append({"name":"occlusion-test","module":"test","pos":points,"normal":np.tile([0,-1,0],(3,1)),"uv":np.zeros((3,2)),"faces":np.array([[0,1,2]]),"factor":np.ones(4),"texture":np.array([[color]],dtype=np.float32)/255,"alpha":False})
    im=np.array(raster(records,[0,-4,0],[0,0,0],3,size=(100,100)))
    require(im[50,50,0]>150 and im[50,50,2]<20,"Renderer depth sorting reversed")


def integrity_and_links():
    inventory=read(ASSET/"asset-integrity.json")
    for f in inventory["files"]:
        raw=(ASSET/f["path"]).read_bytes()
        require(hashlib.sha256(raw).hexdigest()==f["sha256"],"Distributable asset hash mismatch")
    broken=[]
    for doc in (ROOT/"docs/art").rglob("*.md"):
        for target in re.findall(r"\]\(([^)]+)\)",doc.read_text(encoding="utf-8")):
            if "://" in target or target.startswith("#"):continue
            if not (doc.parent/target.split("#")[0]).exists():broken.append(f"{doc.name}: {target}")
    require(not broken,"Broken local documentation links: "+str(broken))


def main():
    n=source_bytes()
    counts,report=reduction()
    ports,semantic=port_mates()
    depth_oracle();integrity_and_links()
    result={"status":"passed","originalFilesVerified":n,"atlasLevels":9,"layerPassages":218,"triangles":counts,
            "productionFraction":counts["production"]/counts["source"],"namedDesignPorts":ports,"semanticRequiredPortsCorrelated":semantic,
            "maximumBoundsChangeM":max(m["boundsMaxDeltaM"] for m in report["modules"]),
            "maximumSampleInterpolationDeviationM":max(m["sampleToRetainedRowLinearInterpolation"]["maxM"] for m in report["modules"]),
            "checks":["original SHA256 and Git blob hashes","original passage line links","nine atlas registers and references","glTF buffers, finite vertices, indices, normals, UVs, nondegenerate faces","retained source to one-third production samples","measured module bounds","paired port positions and normals","L5 semantic exit correspondence","actual geometric assembly variation","near/far occlusion regression","portable asset hashes and local links"],
            "notProved":["official Khronos validator conformance","Nautilus installed renderer adoption","collision, support, body clearance or navigation","campaign generation, gates, clocks or playable progression"]}
    (ROOT/"docs/art/check-results.json").write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result))


if __name__=="__main__":main()
