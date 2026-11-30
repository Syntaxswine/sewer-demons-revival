"""Actual glTF buffer/material CPU renderer. Declared review lighting, no runtime claim."""
from pathlib import Path
import json,math,hashlib,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,OUT,DOC,dump,sha,NAME
LIGHTS=[
 dict(id='review.warm-near',position=[-.55,-2.25,2.65],target=[0,.25,.6],rgb=[1.0,.86,.68],power=4.0,fov=145),
 dict(id='review.cool-far',position=[1.10,1.65,2.45],target=[0,-.2,.7],rgb=[.69,.78,1.0],power=2.1,fov=150)]
VIEWS=[
 dict(id='01-near-eye',eye=[.12,-2.55,1.60],target=[.15,1.7,1.30],fov=70,label='Near approach / eye 1.60 m'),
 dict(id='02-far-eye',eye=[-.15,2.48,1.60],target=[-.05,-1.85,1.20],fov=70,label='Far approach / eye 1.60 m'),
 dict(id='03-sacks-shelves',eye=[.38,-1.43,1.40],target=[-1.56,-.52,1.00],fov=58,label='Shelf / tied, burst and hardened sacks'),
 dict(id='04-powder-remains',eye=[.14,-2.11,.66],target=[.96,-1.03,.035],fov=57,label='Dry drift / small preserved remains'),
 dict(id='05-shelf-backed-space',eye=[-.2,.63,1.60],target=[1.35,-1.5,.65],fov=65,label='Shelf-backed rest space / source action unexecuted')]
def scene():
 doc=json.loads((OUT/'room.gltf').read_text(encoding='utf-8'));buffers=[(OUT/b['uri']).read_bytes() for b in doc['buffers']]
 def acc(i):
  a=doc['accessors'][i];b=doc['bufferViews'][a['bufferView']];n={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']];dt={5126:'<f4',5125:'<u4'}[a['componentType']]
  return np.frombuffer(buffers[b['buffer']],dt,count=a['count']*n,offset=b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).astype(float if dt=='<f4' else int)
 meshes=[]
 for node in doc['nodes']:
  if 'mesh' not in node:continue
  x,y,z,w=node.get('rotation',[0,0,0,1]);rot=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
  if abs(np.linalg.det(rot)-1)>1e-10 or 'scale' in node:raise ValueError('Only rigid scene instances')
  p=doc['meshes'][node['mesh']]['primitives'][0];v=acc(p['attributes']['POSITION'])@rot.T+node.get('translation',[0,0,0]);n=acc(p['attributes']['NORMAL'])@rot.T
  meshes.append(dict(id=node['name'],vertices=v[:,[0,2,1]]*[1,-1,1],normals=n[:,[0,2,1]]*[1,-1,1],uv=acc(p['attributes']['TEXCOORD_0']),triangles=acc(p['indices']).reshape(-1,3),materialIndex=p['material'],extra=node.get('extras',{}),custom=bool(node.get('extras',{}).get('assetId'))))
 textures=[]
 for mat in doc['materials']:
  p=mat['pbrMetallicRoughness'];im=doc['images'][doc['textures'][p['baseColorTexture']['index']]['source']]
  textures.append(np.asarray(Image.open(OUT/im['uri']).convert('RGB'),float)/255)
 return doc,meshes,textures
def basis(eye,target):
 f=np.array(target,float)-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);return r,u,f
def clipped(vertices,near=.035):
 out=[]
 for a,b in zip(vertices,vertices[1:]+vertices[:1]):
  ia=a[0][2]>=near;ib=b[0][2]>=near
  if ia:out.append(a)
  if ia!=ib:
   t=(near-a[0][2])/(b[0][2]-a[0][2]);out.append(tuple(x+(y-x)*t for x,y in zip(a,b)))
 return out
def fragments(meshes,eye,target,fov,w,h,cull):
 eye=np.array(eye,float);r,u,f=basis(eye,target);focal=h/(2*math.tan(math.radians(fov)*.5))
 for m in meshes:
  pos=m['vertices'];normal=m['normals'];uv=m['uv'];delta=pos-eye;cam=np.column_stack([delta@r,delta@u,delta@f])
  for face in m['triangles']:
   if cull:
    tri=pos[face];geon=np.cross(tri[1]-tri[0],tri[2]-tri[0])
    if geon@(eye-tri.mean(0))<=0:continue
   if cam[face,2].max()<.035:continue
   poly=clipped([(cam[k],pos[k],normal[k],uv[k]) for k in face])
   for j in range(1,len(poly)-1):
    data=[poly[0],poly[j],poly[j+1]];c=np.array([x[0] for x in data]);screen=np.column_stack([w/2+c[:,0]/c[:,2]*focal,h/2-c[:,1]/c[:,2]*focal])
    x0=max(0,int(np.floor(screen[:,0].min())));x1=min(w-1,int(np.ceil(screen[:,0].max())));y0=max(0,int(np.floor(screen[:,1].min())));y1=min(h-1,int(np.ceil(screen[:,1].max())))
    if x0>x1 or y0>y1:continue
    a,b,cc=screen;den=(b[1]-cc[1])*(a[0]-cc[0])+(cc[0]-b[0])*(a[1]-cc[1])
    if abs(den)<1e-10:continue
    yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
    wa=((b[1]-cc[1])*(xx-cc[0])+(cc[0]-b[0])*(yy-cc[1]))/den;wb=((cc[1]-a[1])*(xx-cc[0])+(a[0]-cc[0])*(yy-cc[1]))/den;wc=1-wa-wb
    inside=(wa>=-1e-8)&(wb>=-1e-8)&(wc>=-1e-8)
    if not np.any(inside):continue
    weights=np.stack([wa,wb,wc],2)/c[:,2];weights/=np.maximum(weights.sum(2,keepdims=True),1e-20);depth=1/np.maximum((np.stack([wa,wb,wc],2)/c[:,2]).sum(2),1e-20)
    yield m,(x0,y0,x1,y1),inside,depth,weights,np.array([x[1] for x in data]),np.array([x[2] for x in data]),np.array([x[3] for x in data])
def shadow(meshes,light,size=768):
 z=np.full((size,size),np.inf)
 for m,(x0,y0,x1,y1),inside,depth,*other in fragments(meshes,light['position'],light['target'],light['fov'],size,size,False):
  dest=z[y0:y1+1,x0:x1+1];np.minimum(dest,np.where(inside,depth,np.inf),out=dest)
 return z
def visibility(points,light,z):
 size=len(z);eye=np.array(light['position']);r,u,f=basis(eye,light['target']);d=points-eye;cam=np.column_stack([d@r,d@u,d@f]);focal=size/(2*math.tan(math.radians(light['fov'])/2));safe=np.maximum(cam[:,2],1e-10)
 xx=size/2+cam[:,0]/safe*focal;yy=size/2-cam[:,1]/safe*focal;valid=(cam[:,2]>.035)&(xx>=2)&(xx<size-2)&(yy>=2)&(yy<size-2)
 out=np.ones(len(points));ind=np.flatnonzero(valid)
 if not len(ind):return out
 accum=np.zeros(len(ind));x=xx[ind].astype(int);y=yy[ind].astype(int)
 for dx,dy in [(0,0),(-1,0),(1,0),(0,-1),(0,1),(-2,-2),(2,2),(-2,2),(2,-2)]:
  hit=z[y+dy,x+dx];bias=.018+.001*safe[ind];accum+=(safe[ind]<=hit+bias)
 out[ind]=accum/9
 return out
def render(view,meshes,textures,empty=False):
 chosen=[m for m in meshes if not empty or not m['custom']];w,h=1280,940
 rgb=np.empty((h,w,3));rgb[:]=[.055,.052,.065];z=np.full((h,w),np.inf);world=np.zeros((h,w,3));norm=np.zeros_like(world);albedo=np.zeros_like(world);midbuf=np.full((h,w),-1,int)
 for m,(x0,y0,x1,y1),inside,depth,weights,ps,ns,us in fragments(chosen,view['eye'],view['target'],view['fov'],w,h,True):
  dest=z[y0:y1+1,x0:x1+1];good=inside&(depth<dest)
  if not good.any():continue
  ww=weights[good];uv=ww@us;tex=textures[m['materialIndex']];th,tw=tex.shape[:2]
  # Bilinear repeat sampling in the exact exported UVs.
  sx=(uv[:,0]%1)*tw-.5;sy=(uv[:,1]%1)*th-.5;ix=np.floor(sx).astype(int);iy=np.floor(sy).astype(int);fx=(sx-ix)[:,None];fy=(sy-iy)[:,None]
  sample=tex[iy%th,ix%tw]*(1-fx)*(1-fy)+tex[iy%th,(ix+1)%tw]*fx*(1-fy)+tex[(iy+1)%th,ix%tw]*(1-fx)*fy+tex[(iy+1)%th,(ix+1)%tw]*fx*fy
  albedo[y0:y1+1,x0:x1+1][good]=sample;world[y0:y1+1,x0:x1+1][good]=ww@ps
  n=ww@ns;n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12);norm[y0:y1+1,x0:x1+1][good]=n;midbuf[y0:y1+1,x0:x1+1][good]=m['materialIndex'];dest[good]=depth[good]
 visible=np.isfinite(z);points=world[visible];n=norm[visible];col=albedo[visible]
 # Declared nonphotometric review ambient with cool/ochre relation, plus two actual shadow maps.
 illum=np.tile([.30,.315,.355],(len(points),1))
 for light in LIGHTS:
  sd=shadow(chosen,light);vis=visibility(points,light,sd)
  delta=np.array(light['position'])-points;dist=np.linalg.norm(delta,axis=1);direction=delta/np.maximum(dist[:,None],1e-12);nd=np.maximum(0,np.sum(n*direction,axis=1))
  strength=light['power']/(.85+dist*dist*.30)
  illum+=np.array(light['rgb'])*(strength*nd*(.18+.82*vis))[:,None]
 # Analytic near-floor/wall ambient darkening is declared art-review shading,
 # not a collision proxy, physical bake, story illumination or support surface.
 edge=np.minimum(2-np.abs(points[:,0]),np.abs(points[:,2]))
 ao=.79+.21*np.clip(edge/.18,0,1)
 linear=col**2.2*illum*ao[:,None];rgb[visible]=np.clip(linear,0,1)**(1/2.2)
 return Image.fromarray(np.uint8(np.rint(rgb*255))),int(visible.sum())
def main():
 doc,meshes,tex=scene();(DOC/'views').mkdir(parents=True,exist_ok=True);records=[]
 for v in VIEWS:
  im,pixels=render(v,meshes,tex);p=DOC/'views'/f"{v['id']}.png";im.save(p,compress_level=6);records.append(dict(**v,path=p.relative_to(ROOT).as_posix(),sha256=sha(p),visiblePixels=pixels,empty=False));print(v['id'],flush=True)
 empty,_=render(VIEWS[0],meshes,tex,True);p=DOC/'views/00-empty-same-pose.png';empty.save(p,compress_level=6);records.append(dict(**VIEWS[0],path=p.relative_to(ROOT).as_posix(),sha256=sha(p),empty=True))
 dressed=Image.open(DOC/'views/01-near-eye.png');comparison=Image.new('RGB',(2560,1010),(232,225,207));comparison.paste(empty,(0,70));comparison.paste(dressed,(1280,70));d=ImageDraw.Draw(comparison)
 font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',27) if Path('C:/Windows/Fonts/arial.ttf').exists() else None
 d.text((24,21),'EMPTY / same room-study skins, pose and light',fill=(48,51,48),font=font);d.text((1304,21),'DRESSED / actual exported geometry',fill=(48,51,48),font=font);comparison.save(DOC/'views/comparison.png',compress_level=6)
 source=[OUT/'room.gltf',*(OUT/b['uri'] for b in doc['buffers']),*(OUT/i['uri'] for i in doc['images'])]
 dump(DOC/'view-provenance.json',dict(schemaVersion=1,scene=dict(path=(OUT/'room.gltf').relative_to(ROOT).as_posix(),sha256=sha(OUT/'room.gltf')),reachableVisualResources=[dict(path=p.resolve().relative_to(ROOT).as_posix(),sha256=sha(p)) for p in source],views=records,lights=LIGHTS,rendering=dict(renderer='Original NumPy actual-buffer CPU perspective raster',shadowMapResolution=768,shadowCompareBiasM='.018 +.001*lightDepth, render-only; never a geometric tolerance',filter='9-tap PCF; bilinear repeat textures',ambient=[.30,.315,.355],analyticAmbient='Declared art-review near-floor/wall darkening; no physical bake claim',exposure='1.0; gamma2.2 approximation',background='dark rays beyond unbuilt apertures; no invented exterior',emptyComparison='Only new contents are removed; exact same camera, shell geometry, study materials and lighting parameters'),limits=['Offline actual-export art views; not installed-engine/runtime/renderer conformance.','Review lights have no story-source object and no gameplay effect.','No hidden geometry or retouched generated render pixels.']))
if __name__=='__main__':main()
