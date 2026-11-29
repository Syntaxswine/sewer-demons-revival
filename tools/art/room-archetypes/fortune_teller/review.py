
"""Actual-buffer FortuneTeller art views and offline source review."""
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
def cut(mid):return mid.startswith(('enclosure.cloth.front-','enclosure.cloth.right.','enclosure.cloth.roof-0.','enclosure.cloth.roof-1.'))
def plan():
 im=Image.new('RGB',(1250,1040),'#e7dfd1');d=ImageDraw.Draw(im)
 def p(x,y):return(int(460+x*180),int(850-y*180))
 def rect(b,fill,outline=None):d.rectangle([p(b['min']['x'],b['max']['y']),p(b['max']['x'],b['min']['y'])],fill=fill,outline=outline)
 d.text((30,25),'FORTUNETELLER / empty withdrawn-flap construction',font=font(29),fill='#303a35');d.text((30,70),'New local measures. Both story directions share one proposed seam; closed-flap passage is unsupported.',font=font(17),fill='#53594f')
 g=read(OUT/'geometry.json');form=read(OUT/'archetype.json');rect(g['supports'][0]['bounds'],'#b5a38b')
 for b in g['blockers']:
  if b['bounds']['min']['h']<.01:rect(b['bounds'],'#6f495b')
 for z,c in zip(form['reservedZones'],['#aa8250','#7e8b92','#9c7e91','#9c8b60']):rect(z['bounds'],None,c)
 for a in form['anchors']:
  x,y=p(a['position']['x'],a['position']['y']);d.rectangle((x-90,y-90,x+90,y+90),outline='#477b77',width=2);d.ellipse((x-5,y-5,x+5,y+5),fill='#274943')
 a,b=p(-.5,0),p(.5,0);d.line((*a,*b),fill='#a74737',width=5)
 x=840
 for i,line in enumerate(['Floor 3.6 x 3.6 m','Outer peak 3.10 m','Cloth eave 2.82 m','Lowest header 2.53 m','Guaranteed lane 1 x 2.4 m','Body 1.75 m /radius .25 m','Unchanged 2.65 m posts','Unchanged 3.6 m beams','Closure reserved, UNBUILT','Teller /table /glass /candle','and chair remain EMPTY','No exterior floor or aisle']):
  d.text((x,200+i*37),line,font=font(18),fill='#303a35')
 d.text((30,910),'Red: outer mating plane. Teal: full 1 x 1 m inward footprints in the EMPTY construction state.',font=font(19),fill='#35443e')
 d.text((30,945),'PuppetShow / Carousel are distinct source IDs. Their counterparts and physical travel remain unbound.',font=font(18),fill='#35443e')
 d.text((30,980),'Outlined volumes reserve source contents/closure; no after-contents or closed-flap movement fit is claimed.',font=font(17),fill='#35443e')
 return im
def image(path,im,write):
 b=io.BytesIO();im.save(b,format='PNG')
 if write:path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b.getvalue())
 else:need(path.read_bytes()==b.getvalue(),'Image regeneration drift '+path.name)
def rel(path):return os.path.relpath(path,DOC).replace('\\','/')
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check')
 specs=[('01-inside-back.png',[.1,.65,1.6],[0,3,1.65],None,None),('02-toward-public-flap.png',[.1,2.8,1.6],[0,.2,1.5],None,None),('03-heavy-roof.png',[.6,1.2,1.6],[-.3,2.5,2.9],None,None),('04-cutaway.png',[5.5,-5.5,5.2],[0,1.8,1.15],cut,5.5)]
 views=[]
 for name,eye,target,hidden,ortho in specs:
  im,removed=render(dict(profileId=CFG['profileId'],levelId='L6'),eye,target,hidden,ortho);path=DOC/'views'/name;image(path,im,a.write);views.append(dict(image=ref(path),eyeNativeM=eye,targetNativeM=target,verticalFovDeg=70 if ortho is None else None,orthographicHeightM=ortho,hiddenExactSourceIds=removed,constructionState=CFG['constructionState'],viewScope='Actual exported buffers;explicit review-only cutaway' if removed else 'Actual exported buffers;all geometry active',drawable=list(im.size)))
 image(DOC/'plan.png',plan(),a.write);sheet=Image.new('RGB',(1200,470),'#ded5c4');d=ImageDraw.Draw(sheet)
 for i,row in enumerate(read(OUT/'production.gltf')['images']):
  p=(OUT/row['uri']).resolve();sheet.paste(Image.open(p).convert('RGB').resize((360,360)),(20+i*395,50));d.text((20+i*395,15),p.stem,font=font(19),fill='#303a35')
 d.text((20,425),'Original broad velvet/wood patches and painted stars. Final human material/tiling approval stays open.',font=font(17),fill='#303a35');image(DOC/'skin-contact.png',sheet,a.write)
 def out(p,value):
  data=(json.dumps(value,indent=2,ensure_ascii=False)+'\n').encode()
  if a.write:p.write_bytes(data)
  else:need(p.read_bytes()==data,'Review record drift '+p.name)
 out(DOC/'view-provenance.json',dict(profile='actual-fortune-gltf-review-v1',query=ref(OUT/'geometry.json'),visualManifest=ref(OUT/'visual-manifest.json'),views=views,plan=ref(DOC/'plan.png'),skinContact=ref(DOC/'skin-contact.png'),renderer=ref(HERE/'raster.py'),viewGenerator=ref(HERE/'review.py'),constructionState=CFG['constructionState'],scope='CPU art-review views only;no physical lighting/acoustics/cloth-physics/runtime/browser claim.'))
 s=read(SRC/'source-binding-evidence.json');art=ROOT/s['art']['image']['path'];source=ROOT/s['art']['source']['snapshotPath'];cost=read(OUT/'reuse-costs.json');counts=read(OUT/'complexity.json')
 figures=''.join('<figure><a href="'+rel(DOC/'views'/name)+'"><img src="'+rel(DOC/'views'/name)+'" alt="'+name+'"></a><figcaption>'+name+(' / explicit cutaway' if hidden else ' / complete active scene')+'</figcaption></figure>' for name,eye,target,hidden,ortho in specs)
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FortuneTeller / measured empty enclosure</title><style>body{max-width:1200px;margin:auto;padding:26px;background:#e7dfd1;color:#303a35;font:18px/1.6 system-ui}img{max-width:100%;height:auto}figure{margin:28px 0}pre{white-space:pre-wrap;background:#f2ebdf;padding:20px}a{color:#72516c}@media print{body{padding:0}figure{break-inside:avoid}}</style><h1>FortuneTeller</h1><p>ONE empty measured heavy-cloth enclosure. Construction state: withdrawn movable flap, with the closure UNBUILT. Pending Architect review; final human material/tiling approval remains open.</p><p>Both PuppetShow and Carousel retain their distinct original exit IDs at one proposed seam. Clear construction geometry does not authorize passage through a closed flap. Source conditions/actions, cloth physics and acoustic hush are unimplemented.</p>'''
 html+='<p><a href="'+rel(ROOT/'assets/room-archetypes/catalogue-v15.json')+'">Combined v15 design</a> | <a href="'+rel(SRC/'source-binding-evidence.json')+'">Source/effect ledger</a> | <a href="'+rel(OUT/'visual-manifest.json')+'">Separate complete visual closure</a> | <a href="headless-checks.json">Headless evidence</a> | <a href="'+rel(OUT/'public-query-check.json')+'">Detached public proof</a> | <a href="artist-review.json">Artist QA</a></p><h2>TheFortuneTeller / L6 / original source and selected art</h2>'
 html+='<a href="'+rel(art)+'"><img src="'+rel(art)+'" alt="Accepted source illustration"></a><pre>'+escape(s['fullOriginalText'])+'</pre><p><a href="'+rel(source)+'">Exact original passage</a> | <a href="'+rel(SRC/'source-contexts.json')+'">PuppetShow/Carousel incoming and return contexts</a> | <a href="'+rel(SRC/'condition-context.json')+'">Original condition-helper context</a></p><h2>Measured construction views</h2>'+figures
 html+='<h2>Finite floor, enclosure and empty reserves</h2><img src="plan.png" alt="Measured local plan"><p>New authored floor 3.6 x 3.6 m, outer peak 3.1 m, eave 2.82 m and lowest front header 2.53 m. Full declared lane 1 x 2.4 m is checked separately from the 1.75 m/r.25 body. The single aperture is an interpretation, with no source doorway-count claim. No exterior aisle, source trigger or counterpart support is supplied.</p><h2>Regional skins</h2><img src="skin-contact.png" alt="Original painted velvet stars and wood skins"><h2>Real component costs</h2><p>'+str(counts['source']['triangles'])+' source to '+str(counts['production']['triangles'])+' production triangles ('+str(round(counts['productionFraction']*100,3))+'%). Exact selected timber streams: 1,824 B in a new compact buffer; new unique enclosure/floor geometry '+str(cost['newUniqueGeometryBytes'])+' B. Original '+str(cost['fullOriginalReferencedBuffersBytes'])+' B backing is provenance-only, not reachable from this glTF. All new skins and actual runtime resources are charged separately. No whole-shell, draw-call, memory or processor benefit is claimed.</p>'
 html+='<p><a href="'+rel(OUT/'reuse-costs.json')+'">Reachable/active/unused cost report</a> | <a href="'+rel(OUT/'extraction-provenance.json')+'">Exact accessor origins</a> | <a href="'+rel(SRC/'source.obj')+'">Editable dense OBJ</a> | <a href="'+rel(OUT/'production.gltf')+'">Production glTF</a> | <a href="view-provenance.json">Cameras and explicit hidden IDs</a></p><p>Teller, table, clouded glass, chair, candle and movable flap are empty reservations. Future customer/contents/closure fit remains unproved. No optional corruption/clue/stat/source branch executes, no QuietBooth or LAF connection is inferred, and no native/provider/campaign/renderer adoption follows from these pictures.</p></html>\n'
 if a.write:(DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 else:need((DOC/'index.html').read_text(encoding='utf-8')==html,'Gallery drift')
 links=check_html(DOC/'index.html',ROOT);out(DOC/'review-links.json',dict(result='pass',actualBufferViews=4,relativeLinks=links,browserLayoutChecked=False,sourceImageInspectedInArtistSession=True,finalHumanArtApproval=False))
 print(json.dumps(dict(result='pass',actualViews=4,relativeLinks=links)))
if __name__=='__main__':main()
