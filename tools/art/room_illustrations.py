"""Source-linked room illustration queue, offline review gallery and fixed-Git bundle.

Generation remains one built-in ImageGen call per asset; this tool never calls
an image provider. It reads, records, checks, makes review thumbnails and bundles.
"""
from pathlib import Path
from html import escape
from html.parser import HTMLParser
from urllib.parse import quote,unquote,urlsplit
from functools import lru_cache
import argparse
import copy
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import zipfile
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
ART="art-source/room-illustrations"
DOC="docs/art/room-illustrations"
SOURCE="0f3451fc69956d68219d75f6c40928527c88e0ae"
BASE="dabd1eed94409a02de012f4f13ac131fd68ff7a3"
CATALOGUE_HASH_POLICY="generated-catalogue-crlf-to-lf-v1"


def sha(data):return hashlib.sha256(data).hexdigest()


def catalogue_sha(data):
    """Generated catalogue identity accepts LF/CRLF, following C1 inventory policy.

    Only CRLF pairs become LF. All other bytes, whitespace, content and BOMs
    remain significant. This policy never applies to Twine, prompts or images.
    """
    return sha(data.replace(b"\r\n",b"\n"))


def dump(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n",encoding="utf-8",newline="\n")


def load(path):return json.loads(path.read_text(encoding="utf-8-sig"))


def git(*args):return subprocess.check_output(["git","-C",str(ROOT),*args])


@lru_cache(None)
def source_file(path):
    preserved=ROOT/"art-source/reference/twine"/path
    if (ROOT/".git").exists():
        raw=git("show",f"{SOURCE}:{path}")
        if preserved.exists() and preserved.read_bytes()!=raw:raise ValueError("Preserved original differs from fixed Git object: "+path)
    else:
        # Clean archives have no Git metadata. Revalidate the accepted byte
        # capture against both recorded SHA-256 and original Git blob identity.
        provenance=load(ROOT/"art-source/reference/twine/provenance.json")
        if provenance["commit"]!=SOURCE:raise ValueError("Unexpected preserved source pin")
        rec=next(f for f in provenance["files"] if f["path"]==path)
        raw=preserved.read_bytes();blob=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
        if sha(raw)!=rec["sha256"] or blob!=rec["gitBlob"]:raise ValueError("Preserved source bytes changed: "+path)
    return raw


@lru_cache(None)
def passages(path):
    raw=source_file(path);lines=raw.decode("utf-8-sig").splitlines(keepends=True)
    headers=[(i,re.match(r"^::\s+(.+?)(?:\s+\[.*\])?\s*$",line)) for i,line in enumerate(lines) if line.startswith(":: ")]
    out={}
    for n,(i,m) in enumerate(headers):
        end=headers[n+1][0] if n+1<len(headers) else len(lines)
        body="".join(lines[i+1:end]);name=m[1]
        blob=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
        out[name]={"startLine":i+1,"endLine":end,"raw":"".join(lines[i:end]),"body":body,"sourceFileSha256":sha(raw),"gitBlob":blob}
    return out


def opening(body):
    text=re.sub(r"/\*.*?\*/","",body,flags=re.S)
    cut=re.search(r"<<(?:if|link|linkreplace)\b|\[\[",text)
    if cut:text=text[:cut.start()]
    text=re.sub(r"<<.*?>>","",text,flags=re.S)
    text=re.sub(r"<[^>]*>","",text)
    text=text.replace("//","").replace("''","").replace("*","")
    return "\n\n".join(re.sub(r"\s+"," ",p).strip() for p in re.split(r"\n\s*\n",text) if p.strip())


def description(p,selection=None):
    """Optional exact prose span for an explicitly pictured conditional state."""
    if selection is None:return opening(p["body"]),None
    start=selection.get("startLine");end=selection.get("endLine")
    if type(start) is not int or type(end) is not int or not p["startLine"]<start<=end<=p["endLine"]:raise ValueError("Description excerpt escapes original passage")
    label=selection.get("label")
    if not isinstance(label,str) or not label.strip():raise ValueError("Description excerpt needs its illustrated state label")
    raw="".join(p["raw"].splitlines(keepends=True)[start-p["startLine"]:end-p["startLine"]+1])
    if "<<" in raw or "[[" in raw or re.search(r"^:: ",raw,re.M):raise ValueError("Description excerpt contains a control macro or passage header")
    text=opening(raw)
    if not text:raise ValueError("Empty original prose excerpt")
    return text,{"startLine":start,"endLine":end,"label":label,"sha256":sha(raw.encode("utf-8"))}


def title(id):
    text=re.sub(r"(?<=[a-z])(?=[A-Z])"," ",id)
    return " ".join(word.lower() if i and word in {"Of","And","The","On","In","For"} else word for i,word in enumerate(text.split()))


def project_reference(path):
    p=Path(path)
    if not p.is_absolute():p=ROOT/p
    p=p.resolve()
    if not p.is_relative_to(ROOT):raise ValueError("Generation reference is not preserved in the project: "+str(path))
    if not p.is_file():raise ValueError("Missing reference image: "+str(path))
    return p.relative_to(ROOT).as_posix()


def sync():
    cat=load(ROOT/"source/catalogue.json")
    if cat["sourceCommit"]!=SOURCE or len(cat["places"])!=187:raise ValueError("Unexpected catalogue identity")
    grouped={}
    for p in cat["passages"]:
        path=p["source"]["path"]
        if path not in grouped:grouped[path]=passages(path)
    overrides=load(ROOT/ART/"dispositions.json")
    notes_path=ROOT/ART/"passage-details.json"
    passage_notes=load(notes_path) if notes_path.exists() else {}
    if set(passage_notes)-{p["passageId"] for p in cat["passages"]}:raise ValueError("Unknown passage in art assessment")
    records={}
    for path in sorted((ROOT/ART).glob("L*/*/v*.record.json")):
        r=load(path);id=r["canonicalPlaceId"]
        if r["sourceCommit"]!=SOURCE or r["assignmentCommit"]!=BASE:raise ValueError("Unexpected image source/assignment")
        p=grouped[r["sourceFile"]][r["sourcePassageId"]]
        if r["sourceSpan"]!={"startLine":p["startLine"],"endLine":p["endLine"]}:raise ValueError("Incorrect source span: "+str(path))
        prompt=path.with_name(f'v{r["version"]}.prompt.txt')
        if prompt.read_text(encoding="utf-8")!=r["request"]["prompt"]:raise ValueError("Prompt bytes differ from recorded request")
        image=ROOT/r["imagePath"]
        with Image.open(image) as im:
            width,height=im.size
            if width*2!=height*3:raise ValueError("Expected 3:2 landscape: "+str(image))
            thumb=f'{DOC}/thumbnails/{r["levelId"]}-{id}-v{r["version"]}.jpg'
            (ROOT/thumb).parent.mkdir(parents=True,exist_ok=True)
            t=im.convert("RGB");t.thumbnail((576,384),Image.Resampling.LANCZOS)
            t.save(ROOT/thumb,quality=86,subsampling=0,optimize=True)
        if "projectReferencePaths" not in r:r["projectReferencePaths"]=[project_reference(x) for x in r["request"].get("referenced_image_paths",[])]
        if len(r["projectReferencePaths"])!=len(r["request"].get("referenced_image_paths",[])):raise ValueError("Reference input count differs from recorded request")
        refs=[{"path":x,"sha256":sha((ROOT/x).read_bytes())} for x in r["projectReferencePaths"]]
        r["captured"]={"imageSha256":sha(image.read_bytes()),"imageSize":{"width":width,"height":height},"promptSha256":sha(prompt.read_bytes()),"referenceImages":refs,"sourceFileSha256":p["sourceFileSha256"],"sourceGitBlob":p["gitBlob"]}
        dump(path,r)
        records.setdefault(id,[]).append({"version":r["version"],"path":r["imagePath"],"sha256":r["captured"]["imageSha256"],"dimensions":r["captured"]["imageSize"],"thumbnailPath":thumb,"thumbnailSha256":sha((ROOT/thumb).read_bytes()),"recordPath":path.relative_to(ROOT).as_posix(),"promptPath":prompt.relative_to(ROOT).as_posix(),"promptSha256":r["captured"]["promptSha256"],"qa":r["qa"],"reviewStatus":r["reviewStatus"],"reviewEvidence":r.get("reviewEvidence"),"kind":r["kind"],"physicalLocationId":r.get("physicalLocationId",id),"references":refs})
        if r.get("sourceDescriptionSelection") is not None:records[id][-1]["sourceDescriptionSelection"]=r["sourceDescriptionSelection"]
    first=["Hellmouth","TheThroat","TheArrivals","TheIndenture"]
    ordered=sorted(cat["places"],key=lambda p:(0,first.index(p["contentId"])) if p["contentId"] in first else (int(p["levelId"][1:]),p["source"]["line"]))
    rooms=[]
    for number,place in enumerate(ordered,1):
        id=place["contentId"];p=grouped[place["source"]["path"]][id]
        versions=sorted(records.get(id,[]),key=lambda v:v["version"])
        chosen=[v for v in versions if v["qa"]["status"]=="artist-selected"]
        selected=chosen[-1] if chosen else None
        disposition=overrides.get(id,{"kind":"pending-source-read","physicalLocationId":None,"reason":"Canonical place candidate awaiting individual source/physical-location reading; no separate room is invented by the queue."})
        if selected and disposition["kind"]=="pending-source-read":
            disposition={"kind":selected["kind"],"physicalLocationId":selected["physicalLocationId"],"reason":"Artist read source and declared the scene kind in the selected image record."}
        snapshot=f"{ART}/source-passages/{place['levelId']}-{id}.twee"
        if selected:
            target=ROOT/snapshot;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(p["raw"].encode("utf-8"))
        prose,description_selection=description(p,selected.get("sourceDescriptionSelection") if selected else None)
        if selected and not prose:raise ValueError("Selected room needs a curated source description: "+id)
        status=selected["reviewStatus"] if selected and selected["reviewStatus"] in {"ready-for-user-feedback","accepted-by-architect"} else "artist-reviewed-pending-architect" if selected else "queued-no-image"
        rooms.append({"canonicalPlaceId":id,"title":title(id),"levelId":place["levelId"],"queueOrder":number,"passageIds":place["passageIds"],"source":{"commit":SOURCE,"path":place["source"]["path"],"span":{"startLine":p["startLine"],"endLine":p["endLine"]},"fileSha256":p["sourceFileSha256"],"gitBlob":p["gitBlob"],"passageSha256":sha(p["raw"].encode("utf-8")),"snapshotPath":snapshot if selected else None},"originalDescription":prose,"disposition":disposition,"coverageStatus":status,"selectedVersion":selected["version"] if selected else None,"versions":versions})
        if description_selection:rooms[-1]["source"]["descriptionSelection"]=description_selection
    by={r["canonicalPlaceId"]:r for r in rooms};passage_dispositions=[]
    for p in cat["passages"]:
        c=p["classification"];canonical=p.get("contentId")
        if c=="place":disposition="canonical-place-entry"
        elif c=="state-variant":disposition="same-physical-location-as-canonical-place; supplemental state view to assess at its room batch"
        elif c=="ending":disposition="ending/action outcome; no invented standalone physical room"
        else:disposition="system/action/return/support passage; no invented standalone physical room"
        passage_dispositions.append({"passageId":p["passageId"],"sourceClassification":c,"canonicalPlaceId":canonical,"source":p["source"],"coverageDisposition":disposition,"imageCoverage":by[canonical]["coverageStatus"] if canonical in by else "no-room-image-required-by-this-classification"})
        if p["passageId"] in passage_notes:passage_dispositions[-1]["artAssessment"]=passage_notes[p["passageId"]]
    manifest={"schemaVersion":1,"assignmentCommit":BASE,"originalSourceCommit":SOURCE,"cataloguePath":"source/catalogue.json","catalogueHashPolicy":CATALOGUE_HASH_POLICY,"catalogueSha256":catalogue_sha((ROOT/"source/catalogue.json").read_bytes()),"format":{"aspectRatio":"3:2","generation":"built-in image_gen, one call per asset/revision","presentation":"static offline HTML; no account, CDN, build or server"},"counts":{"canonicalPlaces":187,"allPassageDispositions":len(passage_dispositions),"selectedIllustrations":sum(r["selectedVersion"] is not None for r in rooms),"queuedPlaces":sum(r["selectedVersion"] is None for r in rooms),"totalPhysicalRooms":"not asserted before individual source reading; canonical place count is not a physical-room count"},"levels":cat["levels"],"queue":rooms,"passageDispositions":passage_dispositions,"limits":["Finished environment illustrations, not replacement geometry or map adoption","State/action/ending identities do not create extra rooms","Exact model/seed metadata is unavailable unless actually returned by the built-in tool","Artist QA and Architect acceptance are separate"]}
    dump(ROOT/ART/"coverage.json",manifest)
    build_gallery(manifest,ROOT/DOC)
    return manifest


CSS="""*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#171e20;color:#e7dfcc;font:17px/1.6 system-ui,Segoe UI,sans-serif}main,header,footer{max-width:1480px;margin:auto;padding:28px 38px}header{border-bottom:1px solid #59605a}h1,h2,h3{font-family:Georgia,serif;line-height:1.2}h1{font-size:2.5rem;margin:.25em 0}h2{font-size:1.8rem;margin:1.4em 0 .7em}a{color:#e5b68b;text-underline-offset:3px}nav{display:flex;flex-wrap:wrap;gap:10px 20px;margin:18px 0}.muted{color:#b5beb5}.badge{display:inline-block;font-size:.84rem;padding:4px 10px;border:1px solid #7f7762;border-radius:5px;margin:2px 5px 3px 0}.pending{background:#403a2c}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:22px}.card{background:#222b2d;border:1px solid #49514e;padding:14px}.card img{display:block;width:100%;height:auto}.card h3{margin:.7em 0 .2em}.card p{margin:.45em 0}.scene{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(330px,1fr);gap:30px;align-items:start}.scene img{width:100%;height:auto;display:block}.scene figure{margin:0;position:sticky;top:20px}.scene aside{min-width:0}.source{border-left:3px solid #9b876c;padding-left:20px;font-family:Georgia,serif;font-size:1.06rem}.source p{margin:0 0 1.1em}.caption{font-size:.88rem;color:#b5beb5;margin-top:10px}.queue{columns:3;column-gap:30px}.queue li{break-inside:avoid;margin:0 0 8px;padding-right:12px}code{font-size:.91em;overflow-wrap:anywhere;color:#d5d8cb}details{padding:14px 0;border-top:1px solid #49514e}summary{cursor:pointer;font-weight:600}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 ui-monospace,Consolas,monospace;background:#11191b;padding:18px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #49514e}ul{padding-left:22px}footer{font-size:.9rem;color:#b5beb5}@media(max-width:900px){.scene{display:block}.scene figure{position:static}.queue{columns:2}main,header,footer{padding:22px}.scene aside{margin-top:25px}}@media(max-width:600px){.queue{columns:1}h1{font-size:2rem}}@media print{body{background:white;color:#111;font-size:11pt}a,code,.muted,.caption,footer{color:#333}.card{background:white}.scene{display:block}.scene figure{position:static}.scene img{max-height:130mm;object-fit:contain}nav,.no-print{display:none}.source{border-color:#777}.badge{background:none;color:#222}section{break-inside:avoid}pre{background:#eee;color:#111}h2{break-after:avoid}}
"""


def build_gallery(manifest,folder,portable=False,commit=None,reader=None):
    folder.mkdir(parents=True,exist_ok=True)
    read=reader or (lambda p:(ROOT/p).read_bytes())
    resources={}
    def resource(path):
        if not portable:return ROOT/path
        if path not in resources:
            if path.startswith("assets/illustrations/rooms/"):name="images/"+path.removeprefix("assets/illustrations/rooms/")
            elif "/thumbnails/" in path:name="thumbnails/"+path.split("/thumbnails/",1)[1]
            elif path.startswith(ART+"/"):name="provenance/"+path.removeprefix(ART+"/")
            else:name="references/"+path
            dest=folder/name;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(read(path));resources[path]=dest
        return resources[path]
    def link(page,path):return quote(os.path.relpath(resource(path),page.parent).replace(os.sep,"/"),safe="/.-_")
    def page(path,title,content,nav=""):
        path.parent.mkdir(parents=True,exist_ok=True)
        css=quote(os.path.relpath(folder/"styles.css",path.parent).replace(os.sep,"/"))
        index=quote(os.path.relpath(folder/"index.html",path.parent).replace(os.sep,"/"))
        stamp=f"Fixed batch {escape(commit)}" if commit else "Artist review packet; fixed commit supplied with the batch handoff"
        html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' · Sewer Demons Revival</title><link rel="stylesheet" href="'+css+'"></head><body><header><a href="'+index+'">Sewer Demons Revival · room illustrations</a><h1>'+escape(title)+'</h1><p class="muted">'+stamp+'</p>'+nav+'</header><main>'+content+'</main><footer>Review by stable room ID in chat. Each picture carries its current review status; artist selection and review acceptance are distinct. Illustrations supply appearance and source relationships; map, collision and playability adoption are separate work.</footer></body></html>'
        path.write_text(html,encoding="utf-8",newline="\n")
    (folder/"styles.css").write_text(CSS,encoding="utf-8",newline="\n")
    selected=[r for r in manifest["queue"] if r["selectedVersion"] is not None]
    def selected_version(room):return next(v for v in room["versions"] if v["version"]==room["selectedVersion"])
    def room_page(room):return folder/"rooms"/(room["levelId"]+"-"+room["canonicalPlaceId"]+".html")
    def local(page,target):return quote(os.path.relpath(target,page.parent).replace(os.sep,"/"))
    def cards(rooms,current):
        parts=[]
        for room in rooms:
            v=selected_version(room);dest=room_page(room)
            scene_kind=room["disposition"]["kind"]
            if scene_kind.startswith("co-located"):
                prefix="Counter vignette within " if scene_kind=="co-located-counter-vignette" else "Ascent vignette within " if scene_kind=="co-located-ascent-vignette" else "Scene within "
                kind=prefix+title(room["disposition"]["physicalLocationId"])
            else:kind="Room illustration"
            parts.append('<article class="card"><a href="'+local(current,dest)+'"><img loading="lazy" src="'+link(current,v["thumbnailPath"])+'" alt="'+escape(room["title"]+' illustration',quote=True)+'"></a><h3><a href="'+local(current,dest)+'">'+escape(room["title"])+'</a></h3><p><code>'+escape(room["canonicalPlaceId"])+'</code> · '+room["levelId"]+' · v'+str(v["version"])+'</p><p class="badge pending">'+escape(v["reviewStatus"].replace("-"," "))+'</p><p>'+escape(kind)+'</p><p class="muted">'+escape(room["originalDescription"][:190])+'…</p><a href="'+link(current,v["path"])+'">Full-resolution image</a> · <a href="'+local(current,dest)+'">Description and revisions</a></article>')
        return '<div class="grid">'+''.join(parts)+'</div>' if parts else '<p class="muted">No finished pictures in this level yet.</p>'
    def queued(rooms):
        return '<details><summary>Queued — '+str(len(rooms))+' canonical places with no finished image</summary><p>Room/scene disposition remains pending individual source reading. This list does not invent '+str(len(rooms))+' separate physical rooms.</p><ul class="queue">'+''.join('<li>'+escape(r["title"])+' <code>'+escape(r["canonicalPlaceId"])+'</code></li>' for r in rooms)+'</ul></details>' if rooms else ''
    index=folder/"index.html";level_nav='<nav>'+''.join('<a href="level-'+l["levelId"]+'.html">'+l["levelId"]+' · '+escape(l["title"])+'</a>' for l in manifest["levels"])+'</nav>'
    sections=[]
    for level in manifest["levels"]:
        allrooms=[r for r in manifest["queue"] if r["levelId"]==level["levelId"]];done=[r for r in allrooms if r["selectedVersion"] is not None];pending=[r for r in allrooms if r["selectedVersion"] is None]
        body=cards(done,index)+queued(pending)
        sections.append('<section id="'+level["levelId"]+'"><h2><a href="level-'+level["levelId"]+'.html">'+level["levelId"]+' · '+escape(level["title"])+'</a></h2><p class="muted">'+str(len(done))+' selected illustrations · '+str(len(pending))+' queued canonical places</p>'+body+'</section>')
        lp=folder/("level-"+level["levelId"]+".html")
        page(lp,level["levelId"]+' · '+level["title"],'<p>'+str(len(done))+' selected illustrations; '+str(len(pending))+' queued canonical places.</p>'+cards(done,lp)+queued(pending),level_nav)
    featured='<section id="pictures"><h2>Pictures ready for review</h2>'+cards(selected[-4:],index)+'</section>' if selected else ''
    page(index,"Room illustration review",'<p>'+str(len(selected))+' selected pictures · '+str(187-len(selected))+' queued canonical places · all nine levels indexed</p><p>Click a picture for its original description, stable feedback ID, prompt, references and retained revisions. Queued entries and failed drafts are not finished pictures.</p><p><a href="'+link(index,ART+'/coverage.json')+'">Complete machine-readable coverage and passage dispositions</a></p>'+featured+''.join(sections),level_nav)
    for n,room in enumerate(selected):
        path=room_page(room);v=selected_version(room)
        nav='<nav><a href="../level-'+room["levelId"]+'.html">Back to '+room["levelId"]+'</a>'
        if n:nav+='<a href="'+local(path,room_page(selected[n-1]))+'">Previous picture</a>'
        if n+1<len(selected):nav+='<a href="'+local(path,room_page(selected[n+1]))+'">Next picture</a>'
        nav+='</nav>'
        disposition=room["disposition"]
        caption='<p><code>'+escape(room["canonicalPlaceId"])+'</code> · '+room["levelId"]+' · version '+str(v["version"])+'</p><p class="badge pending">'+escape(v["reviewStatus"].replace("-"," "))+'</p><p>'+escape(disposition["reason"])+'</p>'
        source=room["source"]
        desc=''.join('<p>'+escape(p)+'</p>' for p in room["originalDescription"].split("\n\n"))
        if source.get("descriptionSelection"):
            excerpt=source["descriptionSelection"]
            desc='<p class="caption">Illustrated source state: '+escape(excerpt["label"])+'. Exact prose lines '+str(excerpt["startLine"])+'–'+str(excerpt["endLine"])+'.</p>'+desc
        body=caption+'<div class="scene"><figure><a href="'+link(path,v["path"])+'"><img src="'+link(path,v["path"])+'" alt="'+escape(room["title"],quote=True)+'"></a><figcaption class="caption">Click image to open the full-resolution '+str(v["dimensions"]["width"])+' × '+str(v["dimensions"]["height"])+' file.</figcaption></figure><aside><h2>Original room description</h2><div class="source">'+desc+'</div><p class="caption">'+escape(source["path"])+', passage '+escape(room["canonicalPlaceId"])+', lines '+str(source["span"]["startLine"])+'–'+str(source["span"]["endLine"])+'. Original commit <code>'+SOURCE+'</code>. Formatting marks omitted; conditional/action text remains in the full original passage.</p><a href="'+link(path,source["snapshotPath"])+'">Full original passage</a></aside></div>'
        body+='<details><summary>Artist QA and incidental interpretation</summary><h3>Source fidelity</h3><ul>'+''.join('<li>'+escape(s)+'</li>' for s in v["qa"].get("strengths",[]))+'</ul><h3>Findings / limitations</h3><ul>'+''.join('<li>'+escape(s)+'</li>' for s in v["qa"].get("findings",[]))+'</ul><h3>Incidental interpretation</h3><ul>'+''.join('<li>'+escape(s)+'</li>' for s in v["qa"].get("incidentalInterpretation",[]))+'</ul></details>'
        body+='<details><summary>Exact prompt, spatial references and provenance</summary><p>Built-in ImageGen. Model identifier and seed were not returned; none are invented.</p><p><a href="'+link(path,v["promptPath"])+'">Exact prompt file</a> · <a href="'+link(path,v["recordPath"])+'">Generation/provenance record</a></p><pre>'+escape(read(v["promptPath"]).decode("utf-8"))+'</pre><ul>'+''.join('<li><a href="'+link(path,x["path"])+'">'+escape(x["path"])+'</a> · <code>'+x["sha256"]+'</code></li>' for x in v["references"])+'</ul></details>'
        body+='<details><summary>Retained image versions ('+str(len(room["versions"]))+')</summary><div class="grid">'
        for old in room["versions"]:
            body+='<article class="card"><a href="'+link(path,old["path"])+'"><img loading="lazy" src="'+link(path,old["thumbnailPath"])+'" alt="'+escape(room["title"]+' version '+str(old["version"]),quote=True)+'"></a><h3>Version '+str(old["version"])+'</h3><p>'+escape(old["qa"]["status"])+' · '+escape(old["reviewStatus"])+'</p><ul>'+''.join('<li>'+escape(s)+'</li>' for s in old["qa"].get("findings",[]))+'</ul><a href="'+link(path,old["recordPath"])+'">Version provenance and QA</a> · <a href="'+link(path,old["promptPath"])+'">Exact prompt</a><details><summary>Version reference images</summary><ul>'+''.join('<li><a href="'+link(path,x["path"])+'">'+escape(x["path"])+'</a></li>' for x in old["references"])+'</ul></details></article>'
        body+='</div></details>'
        page(path,room["title"],body,nav)
    return resources


class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.ids=set();self.scripts=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if "id" in a:self.ids.add(a["id"])
        if tag=="script":self.scripts=True
        for k in ["href","src"]:
            if k in a:self.links.append(a[k])


def check_links(folder,allowed_root):
    count=0
    for path in folder.rglob("*.html"):
        parser=Links();parser.feed(path.read_text(encoding="utf-8"))
        if parser.scripts:raise ValueError("Offline gallery must not require scripts")
        for href in parser.links:
            u=urlsplit(href)
            if u.scheme or u.netloc:raise ValueError("External dependency in gallery: "+href)
            target=(path.parent/unquote(u.path)).resolve() if u.path else path.resolve()
            if not target.is_relative_to(allowed_root.resolve()) or not target.is_file():raise ValueError("Broken/escaping gallery link: "+str(path)+" -> "+href)
            if u.fragment and target.suffix==".html":
                other=Links();other.feed(target.read_text(encoding="utf-8"))
                if u.fragment not in other.ids:raise ValueError("Missing HTML anchor: "+href)
            count+=1
    return count


def validate_queue(m,cat,catalogue_bytes=None):
    if m.get("catalogueHashPolicy")!=CATALOGUE_HASH_POLICY:raise ValueError("Unsupported catalogue hash policy")
    raw=(ROOT/"source/catalogue.json").read_bytes() if catalogue_bytes is None else catalogue_bytes
    if m["catalogueSha256"]!=catalogue_sha(raw):raise ValueError("Catalogue changed")
    if {r["canonicalPlaceId"] for r in m["queue"]}!={p["contentId"] for p in cat["places"]} or len(m["queue"])!=187:raise ValueError("Canonical place queue is incomplete")
    if {p["passageId"] for p in m["passageDispositions"]}!={p["passageId"] for p in cat["passages"]} or len(m["passageDispositions"])!=245:raise ValueError("Passage dispositions are incomplete")
    for room in m["queue"]:
        if room["selectedVersion"] is not None:
            chosen=[v for v in room["versions"] if v["version"]==room["selectedVersion"]]
            if len(chosen)!=1 or chosen[0]["qa"]["status"]!="artist-selected" or chosen[0]["reviewStatus"]=="not-submitted":raise ValueError("Failed/unreviewed draft was presented as selected")
            p=passages(room["source"]["path"])[room["canonicalPlaceId"]]
            expected,excerpt=description(p,chosen[0].get("sourceDescriptionSelection"))
            if room["originalDescription"]!=expected or room["source"].get("descriptionSelection")!=excerpt:raise ValueError("Gallery description differs from its exact original source prose")
        if room["canonicalPlaceId"]=="TheIndenture" and (room["disposition"]["kind"]!="co-located-counter-vignette" or room["disposition"]["physicalLocationId"]!="TheArrivals"):raise ValueError("Indenture is co-located at the Arrivals counter, not a fourth room")
        if room["canonicalPlaceId"]=="ExitShaft" and room["selectedVersion"] is not None and (room["disposition"]["kind"]!="co-located-ascent-vignette" or room["disposition"]["physicalLocationId"]!="Maintenance"):raise ValueError("ExitShaft is the rope-secured stage of the Maintenance ascent, not a separate shaft")


def check():
    m=load(ROOT/ART/"coverage.json");cat=load(ROOT/"source/catalogue.json")
    validate_queue(m,cat)
    raw_lf=(ROOT/"source/catalogue.json").read_bytes().replace(b"\r\n",b"\n")
    eol_cases=[]
    for label,raw in [("LF",raw_lf),("CRLF",raw_lf.replace(b"\n",b"\r\n"))]:
        validate_queue(m,json.loads(raw),raw);eol_cases.append({"case":label,"result":"accepted"})
    needle=b'"title": "The Storm Drains"'
    if needle not in raw_lf:raise ValueError("Catalogue content-mutation fixture missing")
    changed=raw_lf.replace(needle,b'"title": "The Storm Drains changed"',1)
    try:validate_queue(m,json.loads(changed),changed)
    except ValueError as error:eol_cases.append({"case":"actual catalogue title changed","result":"refused","reason":str(error)})
    else:raise AssertionError("Changed catalogue content accepted")
    refused=[]
    def reject(name,change):
        bad=copy.deepcopy(m);change(bad)
        try:validate_queue(bad,cat)
        except ValueError as e:refused.append({"case":name,"reason":str(e)});return
        raise AssertionError("Invalid queue accepted: "+name)
    reject("missing-canonical-place",lambda d:d["queue"].pop())
    reject("variant-invented-as-extra-room",lambda d:d["queue"].append({"canonicalPlaceId":"TheCleanPoolWon"}))
    reject("failed-draft-marked-selected",lambda d:next(r for r in d["queue"] if r["canonicalPlaceId"]=="Hellmouth").update(selectedVersion=1))
    reject("indenture-invented-as-fourth-room",lambda d:next(r for r in d["queue"] if r["canonicalPlaceId"]=="TheIndenture")["disposition"].update(kind="room",physicalLocationId="TheIndenture"))
    if next(r for r in m["queue"] if r["canonicalPlaceId"]=="ExitShaft")["selectedVersion"] is not None:
        reject("exitshaft-invented-as-separate-room",lambda d:next(r for r in d["queue"] if r["canonicalPlaceId"]=="ExitShaft")["disposition"].update(kind="room",physicalLocationId="ExitShaft"))
    selected_pool=next(r for r in m["queue"] if r["canonicalPlaceId"]=="TheCleanPool")
    if selected_pool["selectedVersion"] is not None:
        def change_excerpt(d,**values):
            room=next(r for r in d["queue"] if r["canonicalPlaceId"]=="TheCleanPool")
            version=next(v for v in room["versions"] if v["version"]==room["selectedVersion"])
            version["sourceDescriptionSelection"].update(**values)
        reject("description-excerpt-outside-passage",lambda d:change_excerpt(d,endLine=447))
        reject("description-excerpt-includes-control",lambda d:change_excerpt(d,startLine=380))
    images=0;selected=0
    for room in m["queue"]:
        for version in room["versions"]:
            for key,hashkey in [("path","sha256"),("promptPath","promptSha256"),("thumbnailPath","thumbnailSha256")]:
                if sha((ROOT/version[key]).read_bytes())!=version[hashkey]:raise ValueError("Artifact bytes drifted: "+version[key])
            for ref in version["references"]:
                if sha((ROOT/ref["path"]).read_bytes())!=ref["sha256"]:raise ValueError("Reference bytes drifted")
            images+=1
        if room["selectedVersion"] is not None:
            selected+=1;p=passages(room["source"]["path"])[room["canonicalPlaceId"]]
            if (ROOT/room["source"]["snapshotPath"]).read_bytes()!=p["raw"].encode("utf-8"):raise ValueError("Source passage snapshot changed")
            # validate_queue independently rechecks ordinary openings and any
            # explicitly selected state excerpt against the fixed original.
            if room["disposition"]["kind"].startswith("co-located") and room["disposition"]["physicalLocationId"] not in {p["contentId"] for p in cat["places"]}:raise ValueError("Unbound co-location")
    links=check_links(ROOT/DOC,ROOT)
    receipt={"status":"passed","canonicalPlaces":187,"passageDispositions":245,"selectedIllustrations":selected,"retainedImageVersions":images,"queuedPlaces":187-selected,"localHtmlLinksVerified":links,"externalGalleryDependencies":0,"sourceCommit":SOURCE,"catalogueIdentity":{"policy":CATALOGUE_HASH_POLICY,"sha256":m["catalogueSha256"]},"catalogueLineEndingAndContentCases":eol_cases,"refusedCoverageMutations":refused,"scope":"Source/image/provenance/coverage/offline-link checks; visual QA remains recorded per image"}
    dump(ROOT/DOC/"check-results.json",receipt)
    return receipt


def bundle(commit,out):
    fixed=git("rev-parse",commit+"^{commit}").decode().strip()
    if fixed!=commit or not re.fullmatch(r"[0-9a-f]{40}",fixed):raise ValueError("Use a full fixed commit identity")
    def read(path):return git("show",fixed+":"+path)
    m=json.loads(read(ART+"/coverage.json"))
    out=out.resolve()
    if out.exists():raise FileExistsError("Choose a new bundle path; existing review artifacts are retained")
    resources=build_gallery(m,out,portable=True,commit=fixed,reader=read)
    dump(out/"bundle-info.json",{"fixedCommit":fixed,"assignmentCommit":BASE,"canonicalPlaces":187,"selectedIllustrations":m["counts"]["selectedIllustrations"],"resources":[{"projectPath":key,"bundlePath":str(p.relative_to(out)).replace(os.sep,"/"),"sha256":sha(p.read_bytes())} for key,p in resources.items()],"open":"Double-click index.html. No account, network, server or build is needed."})
    links=check_links(out,out)
    archive=out.with_suffix(".zip")
    if archive.exists():raise FileExistsError("Existing ZIP is retained")
    with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(out.rglob("*")):
            if p.is_file():z.write(p,p.relative_to(out).as_posix())
    with zipfile.ZipFile(archive) as z:
        if z.testzip() is not None:raise ValueError("ZIP CRC failure")
        for key,p in resources.items():
            if sha(z.read(p.relative_to(out).as_posix()))!=sha(read(key)):raise ValueError("ZIP differs from fixed Git bytes")
    receipt={"status":"passed","fixedCommit":fixed,"galleryIndex":str(out/"index.html"),"zip":str(archive),"zipSha256":sha(archive.read_bytes()),"resourceFiles":len(resources),"htmlLinksVerified":links,"zipCrcAndFixedGitResourceBytesVerified":True,"selectedIllustrations":m["counts"]["selectedIllustrations"],"retainedServerOrHelper":False}
    dump(out.with_name(out.name+"-receipt.json"),receipt)
    return receipt


def main():
    parser=argparse.ArgumentParser();parser.add_argument("command",choices=["sync","check","bundle"]);parser.add_argument("--commit");parser.add_argument("--out",type=Path);args=parser.parse_args()
    if args.command=="sync":
        m=sync();print(json.dumps(m["counts"]))
    elif args.command=="check":print(json.dumps(check()))
    else:
        if not args.commit or not args.out:parser.error("bundle needs --commit FULL_SHA --out DIRECTORY")
        print(json.dumps(bundle(args.commit,args.out)))


if __name__=="__main__":main()
