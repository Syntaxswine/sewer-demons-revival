"""Actual-buffer complete industrial pair review rasterizer; directional empty-ray background only.

Derived from the frozen accepted Artist l6_frontages_complete/raster.py renderer. The
only rendering change is the explicit upward-ray review sky below. It is not a
street surface, photometric lighting provider or game/runtime renderer.
"""
from pathlib import Path
import math,sys
import numpy as np
from PIL import Image
from build import ROOT
sys.path.append(str(ROOT/'tools/art/room-archetypes/service_cells'))
from scene_io import read_scene
sys.path.append(str(ROOT/'tools/art/room-archetypes'))
from review_views import clipped

def render(p,eye,target,hidden=None,ortho=None):
    out=ROOT/'assets/room-archetypes'/p['profileId'];doc,meshes=read_scene(out/'production.gltf')
    textures=[np.array(Image.open((out/i['uri']).resolve()).convert('RGB'),dtype=float)/255 for i in doc['images']]
    eye=np.array(eye,dtype=float);target=np.array(target,dtype=float);forward=target-eye;forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,forward)
    w,h=1200,860;focal=h/(2*math.tan(math.radians(70)/2));background=[.63,.70,.69] if p['levelId']=='L1' else [.085,.099,.098]
    # Only upward empty rays receive a light review environment. Horizontal
    # unbuilt continuations remain dark, avoiding an invented bright surface exit.
    yy,xx=np.mgrid[0:h,0:w];rays=forward+(xx[:,:,None]+.5-w/2)/focal*right+(h/2-yy[:,:,None]-.5)/focal*up
    sky=(np.full((h,w),np.clip((forward[2]-.10)/.45,0,1)) if ortho else np.clip((rays[:,:,2]-.10)/.45,0,1)) if p['levelId']=='L1' else np.zeros((h,w))
    rgb=np.array([.085,.099,.098])*(1-sky[:,:,None])+np.array([.63,.70,.69])*sky[:,:,None];zbuf=np.full((h,w),np.inf)
    light=np.array([-.7,-.5,1.]);light/=np.linalg.norm(light);removed=[]
    for mid,m in meshes.items():
        if hidden and hidden(mid):removed.append(mid);continue
        pos=m['vertices'];normal=m['normals'];uv=m['uv'];cam=np.column_stack([(pos-eye)@right,(pos-eye)@up,(pos-eye)@forward])
        material=doc['materials'][m['materialIndex']]['pbrMetallicRoughness'];texture=textures[doc['textures'][material['baseColorTexture']['index']]['source']]
        for face in m['triangles']:
            if np.dot(normal[face[0]],eye-pos[face].mean(0))<=0:continue
            poly=clipped([(cam[k],pos[k],normal[k],uv[k]) for k in face])
            for j in range(1,len(poly)-1):
                data=[poly[0],poly[j],poly[j+1]];c=np.array([d[0] for d in data]);world=np.array([d[1] for d in data]);ns=np.array([d[2] for d in data]);us=np.array([d[3] for d in data])
                screen=np.column_stack([w/2+c[:,0]*h/ortho,h/2-c[:,1]*h/ortho]) if ortho else np.column_stack([w/2+c[:,0]/c[:,2]*focal,h/2-c[:,1]/c[:,2]*focal])
                a,b,cc=screen;x0=max(0,int(np.floor(screen[:,0].min())));x1=min(w-1,int(np.ceil(screen[:,0].max())))
                y0=max(0,int(np.floor(screen[:,1].min())));y1=min(h-1,int(np.ceil(screen[:,1].max())))
                if x0>x1 or y0>y1:continue
                den=(b[1]-cc[1])*(a[0]-cc[0])+(cc[0]-b[0])*(a[1]-cc[1])
                if abs(den)<1e-10:continue
                yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
                wa=((b[1]-cc[1])*(xx-cc[0])+(cc[0]-b[0])*(yy-cc[1]))/den
                wb=((cc[1]-a[1])*(xx-cc[0])+(a[0]-cc[0])*(yy-cc[1]))/den;wc=1-wa-wb
                inside=(wa>=-1e-8)&(wb>=-1e-8)&(wc>=-1e-8);weights=np.stack([wa,wb,wc],axis=2)
                if not ortho:weights/=c[:,2];weights/=np.maximum(weights.sum(2,keepdims=True),1e-12)
                z=weights@c[:,2];dest=zbuf[y0:y1+1,x0:x1+1];good=inside&(z<dest)
                if not np.any(good):continue
                ww=weights[good];coords=ww@us;tex=texture[np.floor((coords[:,1]%1)*512).astype(int)%512,np.floor((coords[:,0]%1)*512).astype(int)%512]
                nn=ww@ns;nn/=np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-12)
                to_eye=eye-ww@world;to_eye/=np.maximum(np.linalg.norm(to_eye,axis=1)[:,None],1e-12)
                shade=.61+.23*np.maximum(0,nn@light)+.16*np.maximum(0,np.sum(nn*to_eye,axis=1))
                rgb[y0:y1+1,x0:x1+1][good]=np.clip(tex*shade[:,None],0,1);dest[good]=z[good]
    return Image.fromarray(np.uint8(np.rint(rgb*255))),removed
