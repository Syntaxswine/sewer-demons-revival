
"""Offline art review from the actual production glTF buffers, never a runtime renderer."""
from pathlib import Path
from html import escape
import argparse,copy,hashlib,json,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,OUT,DOC,HERE,CFG,read,ref,dump,sha,load_tool
from raster import render
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
from review_page import check_html
scene=load_tool('pump_review_actual_scene','tools/art/room-archetypes/service_cells/scene_io.py')
def need(v,m):
 if not v:raise ValueError(m)
def font(n):return ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n) if Path('C:/Windows/Fonts/segoeui.ttf').exists() else ImageFont.load_default(size=n)
def cut(mid):
 return mid.startswith(('wall.right','cap.return')) or ('.vault.cell-' in mid and int(mid.rsplit('-',1)[1])<24)
def draw_plan():
 im=Image.new('RGB',(1200,980),'#e8e3d7');d=ImageDraw.Draw(im)
 def p(x,y):return (int(480+x*52),int(830-y*52))
 def rect(b,fill,outline=None):d.rectangle([p(b['min']['x'],b['max']['y']),p(b['max']['x'],b['min']['y'])],fill=fill,outline=outline)
 d.text((35,20),'PUMPROOM — measured empty configuration',font=font(29),fill='#282c2a');d.text((35,61),'New local metres; complete source effects retained as unexecuted data',font=font(18),fill='#4b504a')
 g=read(OUT/'geometry.json');a=read(OUT/'archetype.json')
 for s in g['supports'][:74]:rect(s['bounds'],'#a7a59b','#dbd4c1')
 for b in g['blockers']:
  if b['bounds']['min']['h']<.1:rect(b['bounds'],'#6a6260')
 colours=['#847682','#73888e','#aa9177','#ad9b73']
 for zone,c in zip(a['reservedZones'],colours):rect(zone['bounds'],None,c)
 for v in a['anchors']:
  x,y=p(v['position']['x'],v['position']['y']);d.rectangle((x-26,y-26,x+26,y+26),outline='#467b79',width=2);d.ellipse((x-4,y-4,x+4,y+4),fill='#203f40')
 for port in a['ports']:
  y=port['position']['y'];x0,yy=p(-.5,y);x1,_=p(.5,y);d.line((x0,yy,x1,yy),fill='#b04835',width=5);d.text((555,yy-12),'FAR Backflow (unbuilt)' if port['normal']['y']>0 else 'Confluence (unbuilt)',font=font(17),fill='#742e25')
 d.text((35,895),'Red: exact decoded outer seam. Teal squares: full 1×1m inward standing footprint.',font=font(18),fill='#343f3b')
 d.text((35,923),'Outlined reserves are EMPTY hypotheses; no machines, door leaf, pipes or after-contents fit.',font=font(17),fill='#343f3b')
 x=750;y=180
 for i,label in enumerate(['Interior 6×12m (new authored)','Spring 4.50 /crown 6.00m','Physical opening 1.8×2.9m','Guaranteed lane 1×2.4m','Ordinary body 1.75m/r.25','Pump/plinth row reserved','Overhead pipes reserved','Door still shuts in original','Rest stays automatic source','No water/exterior floor']):
  d.text((x,y+i*37),label,font=font(18),fill='#343d3b')
 return im
def save_image(path,im,write):
 import io
 out=io.BytesIO();im.save(out,format='PNG');data=out.getvalue()
 if write:path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(data)
 else:need(path.read_bytes()==data,'Actual view regeneration differs '+path.name)
def rel(p):return os.path.relpath(p,DOC).replace('\\','/')
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check')
 spec=[('01-inside-near.png',[1.8,1.1,1.60],[0,9,2.6],None,None),('02-inside-far.png',[1.8,10.8,1.60],[0,2,2.6],None,None),('03-roof-and-row-space.png',[1.7,3.2,1.6],[-1.2,8.8,4.2],None,None),('04-cutaway.png',[9,-8,10],[0,6,2.1],cut,17)]
 provenance=[]
 for name,eye,target,hidden,ortho in spec:
  im,removed=render(dict(profileId=CFG['profileId'],levelId='L2'),eye,target,hidden,ortho);path=DOC/'views'/name;save_image(path,im,a.write)
  provenance.append(dict(image=ref(path),eyeNativeM=eye,targetNativeM=target,verticalFovDeg=70 if ortho is None else None,orthographicHeightM=ortho,hiddenExactSourceIds=removed,viewScope='Actual exported buffer geometry with explicit review-only hidden solids' if removed else 'Actual exported buffers, no hidden geometry',drawable=list(im.size)))
 save_image(DOC/'plan.png',draw_plan(),a.write)
 sheet=Image.new('RGB',(1200,470),'#ded9ce');d=ImageDraw.Draw(sheet)
 for i,img in enumerate(read(OUT/'production.gltf')['images']):
  texture=(OUT/img['uri']).resolve();tile=Image.open(texture).convert('RGB').resize((360,360));sheet.paste(tile,(20+i*395,50));d.text((20+i*395,15),texture.stem,font=font(19),fill='#28332f')
 d.text((20,420),'Original broad asymmetric neutral patches; geometry reuse keeps original UVs. Human tiling approval open.',font=font(18),fill='#28332f');save_image(DOC/'skin-contact.png',sheet,a.write)
 records=dict(profile='actual-pump-gltf-review-v1',query=ref(OUT/'geometry.json'),visualManifest=ref(OUT/'visual-manifest.json'),views=provenance,plan=ref(DOC/'plan.png'),skinContact=ref(DOC/'skin-contact.png'),renderer=ref(HERE/'raster.py'),viewGenerator=ref(HERE/'review.py'),scope='CPU art-review captures only; no browser/game renderer, native movement or performance claim')
 def out(p,v):
  data=(json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
  if a.write:p.write_bytes(data)
  else:need(p.read_bytes()==data,'Review record differs')
 out(DOC/'view-provenance.json',records)
 source=read(SRC/'source-binding-evidence.json');cost=read(OUT/'reuse-costs.json');comp=read(OUT/'complexity.json');art=ROOT/source['art']['image']['path'];snapshot=ROOT/source['art']['source']['snapshotPath']
 figures=''.join('<figure><a href="'+rel(DOC/'views'/r[0])+'"><img src="'+rel(DOC/'views'/r[0])+'" alt="'+r[0]+'"></a><figcaption>'+escape(r[0])+(' — explicit cutaway; see exact hidden IDs' if r[3] else ' — full actual-buffer view')+'</figcaption></figure>' for r in spec)
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PumpRoom — measured empty configuration</title><style>body{max-width:1160px;margin:auto;padding:24px;background:#e5e0d5;color:#292f2d;font:17px/1.5 system-ui}img{max-width:100%;height:auto}figure{margin:24px 0}pre{white-space:pre-wrap;background:#f2eee5;padding:20px}a{color:#265c60}table{border-collapse:collapse}td,th{padding:8px;border:1px solid #aaa} @media print{body{padding:0}figure{break-inside:avoid}}</style><h1>PumpRoom</h1><p>ONE newly measured empty tall masonry configuration. Pending Architect review; final human material/tiling approval remains open.</p><p>Original source first; accepted illustration interpretation; newly authored dimensions and component reuse below. No source action, native movement, contents or external route is adopted.</p>'''
 html+='<p><a href="'+rel(DESIGN_PATH())+'">Combined v14 design</a> · <a href="'+rel(SRC/'source-binding-evidence.json')+'">Exact source/exit/effect ledger</a> · <a href="'+rel(OUT/'visual-manifest.json')+'">Complete visual manifest</a> · <a href="'+rel(DOC/'headless-checks.json')+'">Headless evidence</a> · <a href="'+rel(OUT/'public-query-check.json')+'">Detached public proof</a> · <a href="'+rel(DOC/'artist-review.json')+'">Artist QA</a></p>'
 html+='<h2>Source ThePumpRoom · L2</h2><a href="'+rel(art)+'"><img src="'+rel(art)+'" alt="Selected source illustration"></a><pre>'+escape(source['fullOriginalText'])+'</pre><p><a href="'+rel(snapshot)+'">Unchanged original passage bytes</a> · <a href="'+rel(SRC/'source-contexts.json')+'">Confluence/Backflow directed approach witnesses</a> · <a href="'+rel(SRC/'rest-context.json')+'">Original REST_TIME context</a></p><h2>Measured shell</h2>'+figures
 html+='<h2>Finite support and empty reserves</h2><img src="plan.png" alt="Measured local plan"><p>Core6×12m, spring4.5m, inner crown 6m. Two opposing physical apertures are authored interpretation; the original does not prove a doorway count. Mesh float32 planes are recorded separately from nominal±0.24m collar values. Query support bounds are exact decoded mesh extents, not tolerance-expanded floors.</p><h2>Original regional skins</h2><img src="skin-contact.png" alt="Original skin contact sheet"><h2>Actual costs</h2><p>'+str(comp['source']['triangles'])+' source → '+str(comp['production']['triangles'])+' production triangles ('+str(round(comp['productionFraction']*100,3))+'%). New extracted buffer1,824B; unique architecture'+str(cost['newUniqueGeometryBytes'])+'B. Original full backing201,552B is provenance only and is not reachable from this glTF. New skins, mesh identities and buffers are separately charged; no whole-form or processor benefit is claimed.</p>'
 html+='<p><a href="'+rel(OUT/'reuse-costs.json')+'">Reachable/active/unused cost report</a> · <a href="'+rel(OUT/'extraction-provenance.json')+'">Exact POSITION/NORMAL/UV/index extraction</a> · <a href="'+rel(SRC/'source.obj')+'">Editable dense OBJ</a> · <a href="'+rel(OUT/'production.gltf')+'">Production glTF</a> · <a href="'+rel(DOC/'view-provenance.json')+'">Camera and explicit cutaway records</a></p><h2>Open boundaries</h2><p>Backflow basin, Confluence, water and all outside support are unbuilt. Machine row/plinths, overhead pipe runs, entry door leaf, control board, chair and jacket are empty reservations. Ordinary1.75m/r.25 and full1×2.4m local envelopes are checked separately, before contents. Automatic conditional source rest remains data. No source trigger, native/provider, campaign, rendering-conformance or gameplay claim.</p></html>'
 data=(html+'\n').encode()
 if a.write:(DOC/'index.html').write_bytes(data)
 else:need((DOC/'index.html').read_bytes()==data,'Gallery differs')
 links=check_html(DOC/'index.html',ROOT)
 report=dict(result='pass',actualBufferViews=4,relativeLinks=links,images=[v['image'] for v in provenance],browserLayoutChecked=False,sourceImageInspectedInArtistSession=True,finalHumanArtApproval=False)
 out(DOC/'review-links.json',report);print(json.dumps(dict(result='pass',views=4,relativeLinks=links)))
def DESIGN_PATH():return ROOT/'assets/room-archetypes/catalogue-v14.json'
if __name__=='__main__':main()
