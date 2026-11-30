"""Actual-buffer dry-islet views and offline source review, with no water scene."""
from pathlib import Path
from html import escape
import argparse,io,json,os,sys
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,OUT,DOC,HERE,CFG,read,ref
from raster import render
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
from review_page import check_html
def need(v,m):
 if not v:raise ValueError(m)
def font(n):return ImageFont.load_default(size=n)
def rel(p):return os.path.relpath(p,DOC).replace('\\','/')
def image(p,im,write):
 b=io.BytesIO();im.save(b,format='PNG')
 if write:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b.getvalue())
 else:need(p.read_bytes()==b.getvalue(),'Image drift '+p.name)
def plan():
 im=Image.new('RGB',(1280,1040),'#e6dfd1');d=ImageDraw.Draw(im);p=lambda x,y:(int(460+x*90),int(800-y*90))
 def rect(b,fill,outline=None):d.rectangle([p(b['min']['x'],b['max']['y']),p(b['max']['x'],b['min']['y'])],fill=fill,outline=outline,width=2)
 d.text((30,24),'TOMB ISLAND | finite bare dry support',font=font(30),fill='#303b39');d.text((30,72),'ZERO canonical travel ports / source port bindings. Surrounding water, causeway and crypt are unbuilt.',font=font(18),fill='#4f5c59')
 form=read(OUT/'archetype.json');g=read(OUT/'geometry.json')
 for s in g['supports']:rect(s['bounds'],'#9da6a5','#657b7c')
 for z in form['reservedZones']:rect(z['bounds'],None,'#b08a69')
 for a in form['anchors']:
  x,y=p(a['position']['x'],a['position']['y'])
  if a['supportId'] is not None:d.rectangle((x-45,y-45,x+45,y+45),outline='#417b70',width=2);d.ellipse((x-4,y-4,x+4,y+4),fill='#27594f')
  else:d.text((x+10,y-20),a['anchorId'].rsplit('.',1)[-1],font=font(18),fill='#8d594c')
 for row in read(DOC/'perimeter-diagnostics.json')['diagnostics']:
  axis=row['axis'];c=row['coordinate'];x,y=p(c if axis=='x' else 0,c if axis=='y' else 3);d.line((x-25,y,x+25,y) if axis=='y' else (x,y-25,x,y+25),fill='#965985',width=4)
 lines=['7.2 x 6 m stepped dry top','4 missing1.2 m corner cells','Nominal dry area37.44 m2','Local top h0; mesh max h0','Query air max h3, no roof','Illustrative flood h-.12','No liquid plane/support','','Body1.75 m /radius.25 m','Full1 x2.4 m art envelopes','4 own-side DIAGNOSTICS','Not canonical port lanes','','3 null-support source marks:','0 SunkenChapel','1 Reliquary','2 ReflectingHall','All crossings UNBOUND']
 for i,line in enumerate(lines):d.text((850,210+i*32),line,font=font(18),fill='#303b39')
 d.text((30,870),'Teal squares: full1m supported footprints. Purple ticks: dry-top boundary diagnostics, not mating/source ports.',font=font(18),fill='#344a44')
 d.text((30,910),'Empty outlines reserve bodies/graves/lamp. Bare paths supply no after-contents clearance or source effect.',font=font(18),fill='#344a44')
 d.text((30,950),'Blank surroundings are unbuilt. No submerged causeway, raised bridge, far bank or exterior landing is supplied.',font=font(18),fill='#344a44')
 d.text((30,990),'All dimensions and marker placement are new authored interpretation; no original doorway count is inferred.',font=font(18),fill='#344a44')
 return im
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check')
 specs=[('01-finite-islet.png',[8,-8,6],[0,3,-.05],9),('02-dry-top-view.png',[.3,1.1,1.6],[-1,4.5,0],None),('03-worn-edge.png',[4.5,2.6,.45],[3.4,3,-.1],1.2),('04-opposite-overview.png',[-8,11,6],[0,3,-.05],9)]
 views=[]
 for name,eye,target,ortho in specs:
  im,removed=render(dict(profileId=CFG['profileId'],levelId='L4'),eye,target,None,ortho);need(not removed,'No hidden geometry');path=DOC/'views'/name;image(path,im,a.write);views.append(dict(image=ref(path),eyeNativeM=eye,targetNativeM=target,orthographicHeightM=ortho,verticalFovDeg=70 if ortho is None else None,hiddenSourceIds=[],scope='Actual buffers only. External review cameras confer no standing support. Dark empty rays are not modelled water or a crypt.',drawable=list(im.size)))
 image(DOC/'plan.png',plan(),a.write);sheet=Image.new('RGB',(1200,470),'#ded8ca');d=ImageDraw.Draw(sheet)
 for i,row in enumerate(read(OUT/'production.gltf')['images']):
  path=OUT/row['uri'];sheet.paste(Image.open(path).convert('RGB').resize((360,360)),(20+i*395,50));d.text((20+i*395,15),path.stem,font=font(18),fill='#303b39')
 d.text((20,425),'Original worn dressed-stone patches; no lamp, corpses, water or source-image pixels. Human tiling approval open.',font=font(16),fill='#303b39');image(DOC/'skin-contact.png',sheet,a.write)
 def out(p,x):
  b=(json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode('utf-8')
  if a.write:p.write_bytes(b)
  else:need(p.read_bytes()==b,'Record drift '+p.name)
 out(DOC/'view-provenance.json',dict(profile='actual-dry-tomb-islet-review-v1',query=ref(OUT/'geometry.json'),visualManifest=ref(OUT/'visual-manifest.json'),views=views,plan=ref(DOC/'plan.png'),skins=ref(DOC/'skin-contact.png'),renderer=ref(HERE/'raster.py'),viewGenerator=ref(HERE/'review.py'),canonicalTravelPorts=0,canonicalPortLanes=0,scope='CPU review only; no water/optics/native/runtime or browser-layout claim.'))
 s=read(SRC/'source-binding-evidence.json');choices=read(SRC/'source-choices.json');selection=read(ROOT/'source/room-art-selection.json')['selected'];cost=read(OUT/'reuse-costs.json');counts=read(OUT/'complexity.json')
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>TombIsland | finite bare dry prototype</title><style>body{max-width:1200px;margin:auto;padding:26px;background:#e6dfd1;color:#303b39;font:18px/1.6 system-ui}img{max-width:100%;height:auto}figure{margin:28px 0}pre{white-space:pre-wrap;background:#f1ecdf;padding:20px}a{color:#665876}@media print{body{padding:0}figure{break-inside:avoid}}</style><h1>TombIsland</h1><p>ONE finite bare dry dressed-stone/tomb-slab prototype, before corpses, graves, lamp, crypt and water. Pending Architect review and final human material/tiling approval. All three original directions are unresolved source associations: canonical travel ports and port bindings are ZERO.</p><p>TheReflection is a genuinely independent proposal-only no-fit for this dry-islet template. Its existing near dry side remains, and it has no far bank. It is distinct from ReflectingHall.</p>'''
 html+='<p><a href="'+rel(ROOT/'assets/room-archetypes/catalogue-v17.json')+'">Combined v17</a> | <a href="'+rel(SRC/'source-choices.json')+'">Source choices / honest no-fit</a> | <a href="'+rel(SRC/'source-binding-evidence.json')+'">Exact mechanics / unbound associations</a> | <a href="'+rel(OUT/'visual-manifest.json')+'">Separate visual identity</a> | <a href="headless-checks.json">Headless evidence</a> | <a href="'+rel(OUT/'public-query-check.json')+'">Public BODY query proof</a> | <a href="artist-review.json">Artist QA</a></p>'
 for cid in ['TheTombIsland','TheReflectingHall','TheStillFont','TheSunkenChapel','TheReliquary','TheReflection']:
  row=next(r for r in selection if r['contentId']==cid);source=ROOT/row['source']['snapshotPath'];art=ROOT/row['image']['path']
  if cid!='TheTombIsland':html+='<details><summary>'+cid+' | exact source and selected reference</summary>'
  else:html+='<h2>TheTombIsland | L4 | exact original source and selected picture</h2>'
  html+='<a href="'+rel(art)+'"><img src="'+rel(art)+'" alt="'+cid+' selected illustration"></a><pre>'+escape(source.read_text(encoding='utf-8'))+'</pre><a href="'+rel(source)+'">Original source bytes</a>'
  if cid!='TheTombIsland':html+='</details>'
 html+='<h2>Actual finite prototype</h2>'
 for name,eye,target,ortho in specs:html+='<figure><a href="views/'+name+'"><img src="views/'+name+'" alt="'+name+'"></a><figcaption>'+name+' | complete actual geometry; no water plane or surrounding crypt</figcaption></figure>'
 html+='<h2>Support and unresolved boundaries</h2><img src="plan.png" alt="Finite support plan with no canonical source ports"><p>The h3 query-air envelope is separate from the low physical mesh, whose top is h0. The air adds no ceiling or support. Local h0 and the illustrative flood reference are not realm, assembly or native elevation. Purple edge diagnostics check only clipped owned-side envelopes; they are not canonical own-side port lanes, landing centres or crossing permissions.</p><p><a href="perimeter-diagnostics.json">Exact separate boundary diagnostics</a> | <a href="'+rel(SRC/'source-contexts.json')+'">Full source/index/actual-line contexts</a> | <a href="'+rel(SRC/'protected-branches.json')+'">Causeway versus legL/filth18 wade; Chapel well versus Choir stair</a></p><h2>Original regional skins</h2><img src="skin-contact.png" alt="Original dressed-stone and worn tomb slab skins">'
 html+='<h2>Real resource costs</h2><p>'+str(counts['source']['triangles'])+' dense triangles to '+str(counts['production']['triangles'])+' production ('+str(round(counts['productionFraction']*100,3))+'%). Only the actual curved worn-edge sectors are simplified; all flat slabs stay unpadded. Exact extracted plain paving '+str(cost['selectedExtractedGeometryBytes'])+'B; new laid-slab/worn-edge module geometry '+str(cost['newUniqueGeometryBytes'])+'B. Within-islet repetition is not independent-room reuse, and no RAM/CPU/FPS benefit is inferred.</p>'
 html+='<p><a href="'+rel(OUT/'reuse-costs.json')+'">Reachable/active/unused/origin costs</a> | <a href="'+rel(OUT/'extraction-provenance.json')+'">Exact original stream signatures</a> | <a href="'+rel(SRC/'source.obj')+'">Editable dense OBJ</a> | <a href="'+rel(OUT/'production.gltf')+'">Production glTF</a> | <a href="view-provenance.json">Exact view controls</a></p><p>Automatic conditional REST_TIME then hp=maxhp and the separate tombDeadKnown/head-filth6 action remain exact unexecuted data. No raised/submerged causeway support, wade ability, crypt, water optics, source action, special item or SDK/native/campaign/renderer adoption follows. No second native profile is built. Browser layout remains unclaimed.</p></html>\n'
 if a.write:(DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 else:need((DOC/'index.html').read_text(encoding='utf-8')==html,'Gallery drift')
 links=check_html(DOC/'index.html',ROOT);out(DOC/'review-links.json',dict(result='pass',actualBufferViews=4,relativeLinks=links,browserLayoutChecked=False,allSixSelectedReferencesInspected=True,finalHumanApproval=False))
 print(json.dumps(dict(result='pass',actualViews=4,relativeLinks=links)))
if __name__=='__main__':main()
