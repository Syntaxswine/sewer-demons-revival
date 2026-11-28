"""Audit completed illustration coverage; this does not approve art or physical maps."""
from collections import Counter
from pathlib import Path
import hashlib,json,re,sys

ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/"art-source/room-illustrations"
DOC=ROOT/"docs/art/room-illustrations"

def report(manifest,catalogue,l9_text):
    queue=manifest["queue"]
    expected={p["contentId"] for p in catalogue["places"]}
    actual={p["canonicalPlaceId"] for p in queue}
    if len(queue)!=187 or actual!=expected:raise ValueError("Canonical coverage differs")
    dispositions=manifest["passageDispositions"]
    original={p["passageId"]:p for p in catalogue["passages"]}
    if len(dispositions)!=245 or {p["passageId"] for p in dispositions}!=set(original):
        raise ValueError("Passage dispositions differ")
    for p in dispositions:
        if p["sourceClassification"]!=original[p["passageId"]]["classification"]:
            raise ValueError("Original passage classification changed")
    selected=[]
    for room in queue:
        chosen=[v for v in room["versions"] if v["version"]==room["selectedVersion"]]
        if len(chosen)!=1 or chosen[0]["qa"]["status"]!="artist-selected":
            raise ValueError("Queue incomplete or failed draft selected: "+room["canonicalPlaceId"])
        selected.append((room,chosen[0]))
    levels=[]
    for level in manifest["levels"]:
        canonical=sum(p["levelId"]==level["levelId"] for p in catalogue["places"])
        done=sum(p["levelId"]==level["levelId"] for p,v in selected)
        if canonical!=done:raise ValueError("Incomplete level: "+level["levelId"])
        levels.append({"levelId":level["levelId"],"title":level["title"],"canonicalEntries":canonical,"selectedPictures":done})
    l9=[p for p in catalogue["passages"] if p["source"]["path"]=="src/layer9-sulphur-deep.twee"]
    headers=re.findall(r"^:: ([^\s\[]+)",l9_text,re.M)
    if len(headers)!=25 or set(headers)!={p["passageId"] for p in l9}:
        raise ValueError("L9 original headers differ")
    return {"schemaVersion":1,"status":"queue-complete-artist-selected","sourceCommit":manifest["originalSourceCommit"],
      "assignmentCommit":manifest["assignmentCommit"],"canonicalEntries":len(queue),"selectedPictures":len(selected),
      "retainedImageVersions":sum(len(p["versions"]) for p in queue),"queuedEntries":0,"originalPassageDispositions":len(dispositions),
      "levels":levels,"selectedReviewStatusCounts":dict(sorted(Counter(v["reviewStatus"] for p,v in selected).items())),
      "pendingReviewIds":[p["canonicalPlaceId"] for p,v in selected if v["reviewStatus"]!="ready-for-user-feedback"],
      "L9OriginalClosure":{"headers":len(headers),"classifications":dict(sorted(Counter(p["classification"] for p in l9).items()))},
      "physicalRoomCount":"Not asserted; canonical entries include co-located scenes, details and local approaches",
      "limits":["Artist selection and Architect review are separate from final human art approval",
                "Declared incidental/occluded layout, anatomy, cast, stock and effects remain unadopted",
                "No native geometry, support, collision, rig, source-effect or playability certification",
                "Full generated images were visually reviewed; browser layout remains unclaimed"]}

def main():
    manifest_path=ART/"coverage.json"
    manifest=json.loads(manifest_path.read_text(encoding="utf-8"))
    catalogue=json.loads((ROOT/"source/catalogue.json").read_text(encoding="utf-8"))
    l9=(ROOT/"art-source/reference/twine/src/layer9-sulphur-deep.twee").read_text(encoding="utf-8")
    result=report(manifest,catalogue,l9)
    result["coverageManifestSha256"]=hashlib.sha256(manifest_path.read_bytes()).hexdigest()
    result["catalogueIdentity"]={"policy":manifest["catalogueHashPolicy"],"sha256":manifest["catalogueSha256"]}
    raw=json.dumps(result,indent=2,ensure_ascii=False)+"\n"
    if "--write" in sys.argv:
        (DOC/"completion.json").write_text(raw,encoding="utf-8",newline="\n")
        print(json.dumps({k:result[k] for k in ["status","selectedPictures","retainedImageVersions","queuedEntries","originalPassageDispositions"]}))
    else:print(raw,end="")

if __name__=="__main__":main()
