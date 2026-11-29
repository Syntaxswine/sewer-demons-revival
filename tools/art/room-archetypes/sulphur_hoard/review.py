"""Actual-buffer views and offline source review for empty grown SulphurHoard."""
from pathlib import Path
from html import escape
import argparse,io,json,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,OUT,DOC,HERE,CFG,read,ref,dump,sha
from raster import render
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
from review_page import check_html
def need(v,m):
 if not v:raise ValueError(m)
def font(n):return ImageFont.load_default(size=n)
def cut(mid):return mid.startswith(('enclosure.vault.','enclosure.end.yellowhall.','enclosure.wall.right.','enclosure.cove.right.'))
def plan():
 im=Image.new('RGB',(1250,1200),'#e7dfd1');d=ImageDraw.Draw(im)
 def p(x,y):return(int(435+x*72),int(920-y*72))
 def rect(b,fill,outline=None):d.rectangle([p(b['min']['x'],b['max']['y']),p(b['max']['x'],b['min']['y'])],fill=fill,outline=outline,width=2)
 d.text((30,25),'SULPHUR HOARD / bare construction BEFORE growth',font=font(29),fill='#303a35')
 d.text((30,72),'Two opposite approaches are new authoring, not a source doorway-count or exterior-route proof.',font=font(19),fill='#53594f')
 g=read(OUT/'geometry.json');form=read(OUT/'archetype.json')
 for s in g['supports']:rect(s['bounds'],'#c0ad73','#8f906b')
 for b in g['blockers']:
  if b['bounds']['min']['h']<.01:rect(b['bounds'],'#8b8054')
 for z,c in zip(form['reservedZones'],['#986b91','#758c9d','#b17d57','#9b6d5d','#686b93']):rect(z['bounds'],None,c)
 centre=p(0,4.8)
 for a in form['anchors']:
  x,y=p(a['position']['x'],a['position']['y']);d.line([centre,(x,y)],fill='#4f7e73',width=2);d.rectangle((x-36,y-36,x+36,y+36),outline='#477b77',width=2);d.ellipse((x-5,y-5,x+5,y+5),fill='#274943')
 for port in form['ports']:
  y=port['position']['y'];a,b=p(-.5,y),p(.5,y);d.line((*a,*b),fill='#a74737',width=5);d.text((a[0]-70,a[1]+12 if y<1 else a[1]-38),port['portId'],font=font(18),fill='#943f32')
 lines=['Bare substrate 9.6 x 9.6 m','Outer crown max 6.80 m','Local h0, not realm height','Four fixed 4.8 m basal tiles','Two fixed 2.4 x .3 m collars','Guaranteed lane 1 x 2.4 m','Body 1.75 m /radius .25 m','Inward setback about1.05 m','Red: unmatched outer planes','Teal: full1m inward squares','Outline: EMPTY reservations','','No grown crystal stock','No loose shards or coin','No vent light/heat/optics','No after-contents footing','No external support/floors']
 for i,line in enumerate(lines):d.text((845,230+i*34),line,font=font(18),fill='#303a35')
 d.text((30,1020),'Reserved growth and fallen-shard volumes are empty. Current paths may cross them only BEFORE contents.',font=font(19),fill='#35443e')
 d.text((30,1060),'Court / YellowHall source IDs remain distinct. TheTribute incoming, CourtCleared and CORE find stay exact data.',font=font(18),fill='#35443e')
 d.text((30,1100),'No shared world floor, source trigger, reciprocal edge, pickup or source action is supplied.',font=font(18),fill='#35443e')
 d.text((30,1140),'Metres and opening arrangement are new interpretation. This drawing is authoring evidence, not runtime motion.',font=font(17),fill='#35443e')
 return im
def image(path,im,write):
 b=io.BytesIO();im.save(b,format='PNG')
 if write:path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b.getvalue())
 else:need(path.read_bytes()==b.getvalue(),'Image regeneration drift '+path.name)
def rel(path):return os.path.relpath(path,DOC).replace('\\','/')
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check')
 specs=[('01-complete-enclosure.png',[12,-11,11],[0,4.8,2.5],None,17.5),('02-from-yellowhall-approach.png',[0,.9,1.6],[0,8.8,2.7],None,None),('03-return-toward-yellowhall.png',[.3,8.5,1.6],[-.1,.9,2.1],None,None),('04-explicit-cutaway.png',[12,-11,11],[0,4.8,2],cut,17.5)]
 views=[]
 for name,eye,target,hidden,ortho in specs:
  im,removed=render(dict(profileId=CFG['profileId'],levelId='L9'),eye,target,hidden,ortho);path=DOC/'views'/name;image(path,im,a.write);views.append(dict(image=ref(path),eyeNativeM=eye,targetNativeM=target,verticalFovDeg=70 if ortho is None else None,orthographicHeightM=ortho,hiddenExactSourceIds=removed,constructionState=CFG['constructionState'],viewScope='Actual exported buffers; explicit review-only cutaway' if removed else 'Actual exported buffers; all geometry active',drawable=list(im.size)))
 image(DOC/'plan.png',plan(),a.write);sheet=Image.new('RGB',(900,480),'#ded5c4');d=ImageDraw.Draw(sheet)
 for i,row in enumerate(read(OUT/'production.gltf')['images']):
  p=(OUT/row['uri']).resolve();sheet.paste(Image.open(p).convert('RGB').resize((390,390)),(20+i*440,50));d.text((20+i*440,15),p.stem,font=font(18),fill='#303a35')
 d.text((20,450),'Original broad mineral patches. Stock/glow absent; human tiling approval open.',font=font(17),fill='#303a35');image(DOC/'skin-contact.png',sheet,a.write)
 def out(p,value):
  data=(json.dumps(value,indent=2,ensure_ascii=False)+'\n').encode()
  if a.write:p.write_bytes(data)
  else:need(p.read_bytes()==data,'Review record drift '+p.name)
 out(DOC/'view-provenance.json',dict(profile='actual-sulphur-hoard-gltf-review-v1',query=ref(OUT/'geometry.json'),visualManifest=ref(OUT/'visual-manifest.json'),views=views,plan=ref(DOC/'plan.png'),skinContact=ref(DOC/'skin-contact.png'),renderer=ref(HERE/'raster.py'),viewGenerator=ref(HERE/'review.py'),constructionState=CFG['constructionState'],scope='CPU art-review views only; no physical light/heat/optics, actual native/runtime or browser layout claim.'))
 s=read(SRC/'source-binding-evidence.json');art=ROOT/s['art']['image']['path'];source=ROOT/s['art']['source']['snapshotPath'];cost=read(OUT/'reuse-costs.json');counts=read(OUT/'complexity.json');selected=read(ROOT/'source/room-art-selection.json')['selected']
 figures=''.join('<figure><a href="'+rel(DOC/'views'/name)+'"><img src="'+rel(DOC/'views'/name)+'" alt="'+name+'"></a><figcaption>'+name+(' / explicit roof/front/right review cutaway' if hidden else ' / complete active scene')+'</figcaption></figure>' for name,eye,target,hidden,ortho in specs)
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SulphurHoard / measured empty configuration</title><style>body{max-width:1200px;margin:auto;padding:26px;background:#e7dfd1;color:#303a35;font:18px/1.6 system-ui}img{max-width:100%;height:auto}figure{margin:28px 0}pre{white-space:pre-wrap;background:#f2ebdf;padding:20px}a{color:#72516c}@media print{body{padding:0}figure{break-inside:avoid}}</style><h1>SulphurHoard</h1><p>ONE empty measured grown enclosure and bare substrate, BEFORE intergrowths and shards. This is not a looted state or a complete as-described hoard. Pending Architect review; final human material/tiling approval remains open.</p><p>Court and YellowHall retain separate original source exit IDs. Two opposite construction apertures are a new authored hypothesis; their counterparts, external support and source-entry triggers remain unbound. Crystal stock, coin, fallen shards and vent-glow/material response are unbuilt.</p>'''
 html+='<p><a href="'+rel(ROOT/'assets/room-archetypes/catalogue-v16.json')+'">Combined v16 design</a> | <a href="'+rel(SRC/'source-binding-evidence.json')+'">Source/effect ledger</a> | <a href="'+rel(OUT/'visual-manifest.json')+'">Separate complete visual closure</a> | <a href="headless-checks.json">Headless evidence</a> | <a href="'+rel(OUT/'public-query-check.json')+'">Detached public proof</a> | <a href="artist-review.json">Artist QA</a></p><h2>TheSulphurHoard / L9 / original source and selected art</h2>'
 html+='<a href="'+rel(art)+'"><img src="'+rel(art)+'" alt="Accepted original hoard illustration with still-unbuilt contents"></a><pre>'+escape(s['fullOriginalText'])+'</pre><p><a href="'+rel(source)+'">Exact original passage</a> | <a href="'+rel(SRC/'source-contexts.json')+'">Full incoming/return/Court state contexts</a> | <a href="'+rel(SRC/'core-find-evidence.json')+'">CORE finds/reset/eligibility/goodfind action</a></p>'
 html+='<details><summary>Selected YellowHall and Court context pictures</summary>'
 for cid in ['TheYellowHall','TheCourt']:
  row=next(x for x in selected if x['contentId']==cid);path=ROOT/row['image']['path'];html+='<p>'+cid+'</p><a href="'+rel(path)+'"><img src="'+rel(path)+'" alt="'+cid+' source context"></a>'
 html+='</details><h2>Measured empty construction views</h2>'+figures
 html+='<h2>Finite bare substrate and empty reserves</h2><img src="plan.png" alt="Measured finite local plan"><p>New9.6 by9.6m substrate, maximum outer crown6.8m, cove and wide sagging vault. The full declared1 by2.4m lane is checked separately from the1.75m/r.25m body. Port planes retain exact decoded collar edges; nominal dimensions never round support outward. No source doorway-count, exterior floor or assembly/native datum is inferred.</p><p>The original source requires intergrown tooth-to-door-sized crystals and fallen shards. Those reserves remain EMPTY, and the current bare paths supply no guarantee after they exist. Source crystal sizes must not be reduced to make a future content fit.</p><h2>Original regional skins</h2><img src="skin-contact.png" alt="Original broad neutral mineral paint patches"><h2>Real component costs</h2>'
 html+='<p>'+str(counts['source']['triangles'])+' source to '+str(counts['production']['triangles'])+' production triangles ('+str(round(counts['productionFraction']*100,3))+'%). Unchanged selected basal/threshold streams:1,824B in a new compact buffer. New grown enclosure geometry '+str(cost['newUniqueGeometryBytes'])+'B. Original backing '+str(cost['fullOriginalReferencedBuffersBytes'])+'B is provenance-only; '+str(cost['originalBackingBytesOutsideSelectedStreams'])+'B of that backing is unrelated to the extracted streams. All reachable/active/unique/new resource costs are reported without a memory/CPU/FPS or whole-shell claim.</p>'
 html+='<p><a href="'+rel(OUT/'reuse-costs.json')+'">Reachable/active/unused cost report</a> | <a href="'+rel(OUT/'extraction-provenance.json')+'">Exact accessor origins</a> | <a href="'+rel(SRC/'source.obj')+'">Editable dense OBJ</a> | <a href="'+rel(OUT/'production.gltf')+'">Production glTF</a> | <a href="view-provenance.json">Cameras and explicit hidden IDs</a></p><p>Original CORE find8..13 has no fresh field. Its reset/eligibility/goodfind action and both sulphurHoardLooted text branches remain exact unexecuted data, not automatic entry loot, Tallow semantics or a source action supplied by this geometry. No contents/stock, source effect, shared world floor, SDK/provider/campaign or runtime renderer adoption follows.</p></html>\n'
 if a.write:(DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 else:need((DOC/'index.html').read_text(encoding='utf-8')==html,'Gallery drift')
 links=check_html(DOC/'index.html',ROOT);out(DOC/'review-links.json',dict(result='pass',actualBufferViews=4,relativeLinks=links,browserLayoutChecked=False,sourceImagesInspectedInArtistSession=True,finalHumanArtApproval=False))
 print(json.dumps(dict(result='pass',actualViews=4,relativeLinks=links)))
if __name__=='__main__':main()
