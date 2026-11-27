"""Validate saved A2 bytes/geometry and deliberate refusal cases, independently of SDK."""
from pathlib import Path
import copy
import hashlib
import itertools
import json
import math
import re
import numpy as np
from render_kit import read_gltf
from author_traversal import vec,rect,uncovered,ObstacleIndex,evidence,full_clearance,negatives,dump

ROOT=Path(__file__).resolve().parents[2]
ASSET=ROOT/"assets/rooms/hellmouth"
DOC=ROOT/"docs/art"


def require(condition,message):
    if not condition:raise AssertionError(message)


def load(path):return json.loads(path.read_text(encoding="utf-8-sig"))


def triangle_piece(points,path):
    for child in path:
        a,b,c=points;ab=(a+b)/2;bc=(b+c)/2;ca=(c+a)/2
        points=np.array([[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]][child])
    return points


def source_proxies(data,records):
    by={r["name"]:r for r in records};require(len(by)==len(records),"Duplicate active mesh identity")
    require("gullet-shadow-shell" not in by and "a2-gullet-clearance-shell" in by,"A1 gullet replacement was not applied")
    covered=set();triangle_paths={};face_coverage={name:set() for name in by}
    for rec in data["blockers"]:
        names=rec["sourceMeshIds"];covered.update(names)
        if "sourceTriangleIndex" in rec:
            mesh=by[names[0]];index=rec["sourceTriangleIndex"];path=rec["sourceSubtrianglePath"]
            require(len(path)==2 and all(x in range(4) for x in path),"Unbounded/invalid triangle subdivision")
            points=triangle_piece(mesh["pos"][mesh["faces"][index]],path)
            triangle_paths.setdefault((names[0],index),set()).add(tuple(path))
        elif ".cell-" in rec["id"]:
            mesh=by[names[0]];i,j=map(int,rec["id"].rsplit(".cell-",1)[1].split("-"))
            cols=len(np.unique(mesh["uv"][:,1]));grid=mesh["pos"].reshape(-1,cols,3)
            points=grid[i:i+2,j:j+2].reshape(-1,3)
            require(len(points)==4,"Invalid source surface cell")
            start=2*(i*(cols-1)+j);face_coverage[names[0]].update([start,start+1])
        elif "sourceLongitudinalRows" in rec:
            a,b=rec["sourceLongitudinalRows"];require(b==a+1,"Loft proxy must not fill a curved interior")
            mesh=by[names[0]];cols=len(np.unique(mesh["uv"][:,1]));grid=mesh["pos"].reshape(-1,cols,3)
            points=grid[a:b+1].reshape(-1,3)
            face_coverage[names[0]].update(range(2*a*(cols-1),2*b*(cols-1)))
        else:
            points=np.concatenate([by[n]["pos"] for n in names])
            for name in names:face_coverage[name].update(range(len(by[name]["faces"])))
        require((points>=vec(rec["bounds"]["min"])-2e-6).all() and (points<=vec(rec["bounds"]["max"])+2e-6).all(),"Proxy does not contain its actual source geometry: "+rec["id"])
        lo,hi=points.min(axis=0),points.max(axis=0)
        floor=rec["kind"]=="support-volume";pad=np.array([.002,.002,0 if floor else .002])
        if hi[2]-lo[2]<1e-7:lo[2]-=.002
        require(np.allclose(vec(rec["bounds"]["min"]),lo-pad,atol=2e-6,rtol=0) and np.allclose(vec(rec["bounds"]["max"]),hi+pad,atol=2e-6,rtol=0),"Proxy extends beyond its local source geometry/padding: "+rec["id"])
    expected=set(itertools.product(range(4),repeat=2))
    for key,paths in triangle_paths.items():
        require(paths==expected,"Missing subdivided source coverage: "+str(key))
        face_coverage[key[0]].add(key[1])
    visual={"inward-name-register","inside-woodcut","ledger-same-register","painted-channel-ripples","sewer-channel","a2-primer-name-band"}
    outside={r["name"] for r in records if r["module"]=="inlet"}
    require(set(by)<=covered|visual|outside,"Active physical mesh omitted from proxy coverage")
    for name in set(by)-visual-outside:require(face_coverage[name]==set(range(len(by[name]["faces"]))),"Missing physical source face coverage: "+name)
    return {"activeMeshes":len(records),"proxyCoveredMeshes":len(covered),"visualOnlyMeshes":sorted(set(by)&visual-outside),"unsupportedExteriorMeshes":sorted(outside),"completeFineTrianglePartitions":len(triangle_paths)}


def validate(data):
    require(data["schemaVersion"]==1 and data["profileId"]=="hellmouth-authored-aabb-route-v1","Unsupported authoring profile")
    require(data["layoutId"]=="artist-layout-a","Unsupported handedness/layout")
    b=data["bodyProfile"]
    require(b["id"]=="human-standing-175-v1" and b["heightM"]==1.75 and b["radiusM"]==.25 and b["footprintSizeM"]=={"x":.5,"y":.5} and b["walkSpeedMps"]==2.4,"Body profile was silently resized")
    expected={"assets/rooms/hellmouth/"+p for p in ["hellmouth-production.gltf","hellmouth-production.bin","materials/painterly-atlas-v1.png","materials/detail-skins.png","hellmouth-a2-correction.gltf","hellmouth-a2-correction.bin","hellmouth-a2-layout-a.gltf"]}
    require(len(data["sourceFiles"])==len(expected) and {f["path"] for f in data["sourceFiles"]}==expected,"Missing required art input hash")
    for f in data["sourceFiles"]:
        path=(ROOT/f["path"]).resolve();require(path.is_relative_to(ROOT),"Source path escapes project")
        require(hashlib.sha256(path.read_bytes()).hexdigest()==f["sha256"],"Changed source bytes: "+f["path"])
    records=read_gltf(ASSET/"hellmouth-a2-layout-a.gltf");by={r["name"]:r for r in records}
    for category in ["supports","blockers","passages","anchors","stairRoutes","boundaries"]:
        require(len({r["id"] for r in data[category]})==len(data[category]),"Duplicate record ID")
        for r in data[category]:
            require(r["sourceMeshIds"] and set(r["sourceMeshIds"])<=set(by),"Unknown source mesh")
            if "bounds" in r and isinstance(r["bounds"],dict):
                lo,hi=vec(r["bounds"]["min"]),vec(r["bounds"]["max"])
                require(np.isfinite(lo).all() and np.isfinite(hi).all() and (lo<=hi).all(),"Invalid native bounds")
    portals={p["id"]:p for p in data["passages"]}
    rear=portals["passage.hub-rear-throat"]
    require(rear["axis"]=="y" and rear["coordinate"]>5.92+.25,"Rear story boundary moved in front of side branch")
    require(rear["positiveSourceExitId"]=="Hellmouth:exit:0" and rear["negativeSourceExitIds"]==["TheThroat:exit:2"],"Lost rear source transition IDs")
    side=portals["passage.hub-arrivals"]
    require(side["axis"]=="x" and side["positiveSourceExitId"]=="Hellmouth:exit:2" and side["negativeSourceExitIds"]==["TheArrivals:exit:0","TheArrivals:exit:2"],"Lost conditional Arrivals departure IDs")
    unbuilt=next(b for b in data["boundaries"] if b["id"]=="boundary.unbuilt-shambles")
    require(unbuilt["position"]=={"x":1.325,"y":8.50,"h":-2.7} and unbuilt["outwardNormal"]=={"x":0.0,"y":-1.0,"h":0.0},"Physical unbuilt-Shambles point was changed")
    floors={s["id"]:s for s in data["supports"]}
    anchors={a["id"]:a for a in data["anchors"]}
    for route in data["stairRoutes"]:
        require(route["sourceStairWidthM"]==1.55 and route["proposedClearWidthM"]==1 and route["endpointSupportQueryRadiusM"]==.5,"Flight/query widths drifted")
        require(route["fromSupportId"] in floors and route["toSupportId"] in floors,"Unknown endpoint support")
        require(len(route["points"])>=4 and len(route["segmentPhases"])==len(route["points"])-1,"Incomplete stair route")
        ps=[vec(p) for p in route["points"]]
        require(np.allclose(ps[0],vec(anchors[route["fromAnchorId"]]["position"])) and np.allclose(ps[-1],vec(anchors[route["toAnchorId"]]["position"])) ,"Route endpoint/standing anchor mismatch")
        require(all(np.linalg.norm(q[:2]-p[:2])>1e-6 for p,q in zip(ps,ps[1:])),"Zero horizontal route tangent")
        require(abs(sum(np.linalg.norm(q-p) for p,q in zip(ps,ps[1:]))-route["lengthM"])<1e-6,"Incorrect route length")
    proof=evidence(data,records);full_clearance(data,proof);negative=negatives(data)
    mesh_coverage=source_proxies(data,records)
    dense=read_gltf(ROOT/"art-source/hellmouth/a2/hellmouth-a2-correction-source.gltf")
    low=read_gltf(ASSET/"hellmouth-a2-correction.gltf")
    counts={"source":sum(len(r["faces"]) for r in dense),"production":sum(len(r["faces"]) for r in low)}
    require(counts["source"]==counts["production"]*3,"A2 corrections lost one-third reduction")
    for a,b in zip(low,dense):
        cols=len(np.unique(a["uv"][:,1]));source=b["pos"].reshape(-1,cols,3)[::3].reshape(-1,3)
        require(a["name"]==b["name"] and np.allclose(a["pos"],source,atol=2e-6),"Production correction differs from retained dense source samples")
    return proof,negative,mesh_coverage,counts


def rejected_mutations(data):
    results=[]
    def reject(name,change):
        bad=copy.deepcopy(data);change(bad)
        try:validate(bad)
        except (AssertionError,KeyError,ValueError) as error:results.append({"case":name,"result":"refused","reason":str(error)[:180]});return
        raise AssertionError("Unsafe mutated artifact accepted: "+name)
    reject("body-shrinking",lambda d:d["bodyProfile"].update(heightM=1.60))
    reject("foreign-body-radius",lambda d:d["bodyProfile"].update(radiusM=.20))
    reject("altered-source-hash",lambda d:d["sourceFiles"][0].update(sha256="0"*64))
    reject("missing-source-hash",lambda d:d["sourceFiles"].pop())
    reject("unknown-source-mesh",lambda d:d["supports"][0].update(sourceMeshIds=["invented-floor"]))
    reject("rear-boundary-at-art-seam",lambda d:d["passages"][1].update(coordinate=2.1))
    def unsafe_stop(d):
        next(b for b in d["boundaries"] if b["id"]=="boundary.unbuilt-shambles")["safeCenterStop"]["coordinate"]=8.50
    reject("physical-edge-used-as-body-centre-stop",unsafe_stop)
    def missing_shell_cell(d):
        d["blockers"]=[b for b in d["blockers"] if b["id"]!="blocker.a2-gullet-clearance-shell.cell-07-09"]
    reject("missing-curved-shell-cell",missing_shell_cell)
    def bridge(d):
        d["supports"].append({"id":"unsafe.stairwell-bridge","floorId":"floor.hellmouth.flat","surfaceH":-.1,"bounds":{"min":{"x":.7,"y":9.5,"h":-.1},"max":{"x":1.8,"y":11,"h":-.1}},"sourceMeshIds":["soft-throat-floor"]})
    reject("room-AABB-bridges-stairwell-hole",bridge)
    def full_width(d):
        for r in d["stairRoutes"]:r["proposedClearWidthM"]=1.55;r["endpointSupportQueryRadiusM"]=.775
    # This also guards the declared profile; independently prove the real full
    # width failure geometrically at the turn, rather than relying on that guard.
    reject("unsupported-full-flight-width-query",full_width)
    middle=next(a for a in data["anchors"] if a["id"]=="standing.stairs.turn-right")
    s=next(s for s in data["supports"] if s["id"]=="support.rear.turn-landing")
    p=vec(middle["position"])
    missing=uncovered(rect(p-[.775,.775,0],p+[.775,.775,0]),[rect(vec(s["bounds"]["min"]),vec(s["bounds"]["max"]))])
    require(missing>0,"Full 1.55 m query unexpectedly fits middle landing")
    results.append({"case":"1.55-metre-query-actual-middle-landing","result":"unsupported-footprint","uncoveredAreaM2":missing})
    index=ObstacleIndex(data["blockers"])
    for route in data["stairRoutes"]:
        points=[vec(p) for p in route["points"]]
        hits=index.hits(points[0],points[-1])
        require(bool(hits),"Unsafe direct landing-centre diagonal was not obstructed")
        results.append({"case":"direct-diagonal-"+route["id"],"result":"blocked","blockers":hits[:5]})
    return results


def main():
    data=load(ASSET/"traversal-v1.json")
    proof,negative,coverage,counts=validate(copy.deepcopy(data))
    refused=rejected_mutations(data)
    saved=load(DOC/"a2-feasibility.json")
    require(saved==proof,"Saved geometry evidence does not reproduce from saved sidecar/mesh inputs")
    require(load(DOC/"a2-negative-cases.json")==negative,"Saved negative evidence is stale")
    # A genuine hole and a swept thin obstruction catch centre-only algorithms.
    ring=[rect([0,0],[.5,2]),rect([1.5,0],[2,2]),rect([.5,0],[1.5,.5]),rect([.5,1.5],[1.5,2])]
    require(abs(uncovered(rect([0,0],[2,2]),ring)-1)<1e-8,"Polygon coverage filled a hole")
    thin=ObstacleIndex([{"id":"thin","bounds":{"min":{"x":0,"y":-.01,"h":0},"max":{"x":.01,"y":.01,"h":1.7}}}])
    require(thin.hits([-1,0,0],[1,0,0])==["thin"],"Continuous sweep skipped an obstacle between endpoints")
    result={"status":"passed","scope":"Saved native source/proxy authoring only; no SDK motion claim","mapId":data["mapId"],"supports":len(data["supports"]),"blockers":len(data["blockers"]),"passages":len(data["passages"]),"standardBody":data["bodyProfile"],"sourceMeshCoverage":coverage,"correctionTriangles":counts,"stairSweeps":proof["stairSweeps"],"negativeGeometryCases":len(negative["negativeCases"]),"rejectedOrUnsupportedMutations":refused,"artToQueryTransformApplied":False}
    dump(DOC/"a2-check-results.json",result)
    print(json.dumps({"status":result["status"],"supports":result["supports"],"blockers":result["blockers"],"stairRoutes":len(result["stairSweeps"]),"negativeCases":result["negativeGeometryCases"],"refusalChecks":len(refused),"correctionTriangles":counts}))


if __name__=="__main__":main()
