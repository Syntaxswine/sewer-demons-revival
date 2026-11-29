"""Small offline geometry views decoded from production glTF, not ImageGen."""
from pathlib import Path
import json,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from check_authoring import read_gltf,read,vector
from build_shell import ROOT,OUT,dump,sha

DOC=ROOT/'docs/art/room-archetypes'
VIEW=DOC/'views'


def font(size):return ImageFont.load_default(size=size)


def clipped(poly,near=.05):
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        inside_a=a[0][2]>=near;inside_b=b[0][2]>=near
        if inside_a:out.append(a)
        if inside_a!=inside_b:
            t=(near-a[0][2])/(b[0][2]-a[0][2])
            out.append(tuple(x+(y-x)*t for x,y in zip(a,b)))
    return out


def render(eye,target,size=(1200,900),hidden=None,ortho=None):
    meshes=read_gltf(OUT/'production.gltf')
    meta=read(OUT/'production-mesh.json')
    roles={m['id']:m['material'] for m in meta['meshes']}
    textures={r:np.array(Image.open(OUT/'materials'/f'{r}.png').convert('RGB'),dtype=float)/255
              for r in ['old-stone','dry-floor','rib-stone']}
    eye=np.array(eye,dtype=float);target=np.array(target,dtype=float)
    forward=target-eye;forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0,0,1]);right/=np.linalg.norm(right)
    up=np.cross(right,forward)
    w,h=size
    rgb=np.full((h,w,3),[.085,.099,.098],dtype=float)
    zbuf=np.full((h,w),np.inf)
    focal=h/(2*math.tan(math.radians(70)/2))
    light=np.array([-.45,-.6,1.]);light/=np.linalg.norm(light)
    removed=[]
    for mid,m in meshes.items():
        if hidden and hidden(mid):removed.append(mid);continue
        p=m['vertices'];norm=m['normals'];uv=m['uv']
        cam=np.column_stack([(p-eye)@right,(p-eye)@up,(p-eye)@forward])
        texture=textures[roles[mid]]
        for face in m['triangles']:
            if np.dot(norm[face[0]],eye-p[face].mean(axis=0))<=0:continue
            poly=clipped([(cam[k],p[k],norm[k],uv[k]) for k in face])
            for j in range(1,len(poly)-1):
                data=[poly[0],poly[j],poly[j+1]]
                c=np.array([d[0] for d in data]);pos=np.array([d[1] for d in data])
                ns=np.array([d[2] for d in data]);us=np.array([d[3] for d in data])
                if ortho:screen=np.column_stack([w/2+c[:,0]*h/ortho,h/2-c[:,1]*h/ortho])
                else:screen=np.column_stack([w/2+c[:,0]/c[:,2]*focal,h/2-c[:,1]/c[:,2]*focal])
                a,b,cc=screen
                x0=max(0,int(np.floor(screen[:,0].min())));x1=min(w-1,int(np.ceil(screen[:,0].max())))
                y0=max(0,int(np.floor(screen[:,1].min())));y1=min(h-1,int(np.ceil(screen[:,1].max())))
                if x0>x1 or y0>y1:continue
                den=(b[1]-cc[1])*(a[0]-cc[0])+(cc[0]-b[0])*(a[1]-cc[1])
                if abs(den)<1e-10:continue
                yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
                wa=((b[1]-cc[1])*(xx-cc[0])+(cc[0]-b[0])*(yy-cc[1]))/den
                wb=((cc[1]-a[1])*(xx-cc[0])+(a[0]-cc[0])*(yy-cc[1]))/den;wc=1-wa-wb
                inside=(wa>=-1e-8)&(wb>=-1e-8)&(wc>=-1e-8)
                weights=np.stack([wa,wb,wc],axis=2)
                if not ortho:
                    weights/=c[:,2];weights/=np.maximum(weights.sum(axis=2,keepdims=True),1e-12)
                z=weights@c[:,2];dest=zbuf[y0:y1+1,x0:x1+1]
                good=inside&(z<dest)
                if not np.any(good):continue
                ww=weights[good];coords=ww@us
                texel=texture[np.floor((coords[:,1]%1)*512).astype(int)%512,
                              np.floor((coords[:,0]%1)*512).astype(int)%512]
                nn=ww@ns;nn/=np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-12)
                to_eye=eye-ww@pos;to_eye/=np.maximum(np.linalg.norm(to_eye,axis=1)[:,None],1e-12)
                shade=.40+.34*np.maximum(0,nn@light)+.26*np.maximum(0,np.sum(nn*to_eye,axis=1))
                rgb[y0:y1+1,x0:x1+1][good]=np.clip(texel*shade[:,None],0,1)
                dest[good]=z[good]
    return Image.fromarray(np.uint8(np.rint(rgb*255))),removed


def panel(image,title,subtitle,path):
    w,h=image.size
    sheet=Image.new('RGB',(w,h+136),(25,31,31));sheet.paste(image,(0,136))
    d=ImageDraw.Draw(sheet)
    d.text((26,22),title,font=font(32),fill=(235,222,192))
    d.text((27,75),subtitle,font=font(20),fill=(174,194,187))
    sheet.save(path)


def plan():
    a=read(OUT/'authoring.json');im=Image.new('RGB',(1080,1320),(238,231,210));d=ImageDraw.Draw(im)
    ink=(40,51,48);accent=(158,103,61);scale=101;cx=540;cy=665
    def point(x,y):return cx+x*scale,cy-y*scale
    def rect(b):
        p0=point(b['min']['x'],b['max']['y']);p1=point(b['max']['x'],b['min']['y']);return [*p0,*p1]
    d.text((28,24),'LIMEVAULT / FINITE FLOOR + PORTS',font=font(31),fill=ink)
    d.text((30,76),'A5 authored metres. Source narrative level L3 is not a physical elevation.',font=font(20),fill=ink)
    for n in range(-4,5):
        d.line([point(-3,n),point(3,n)],fill=(218,210,189),width=1)
    for n in range(-3,4):d.line([point(n,-4.5),point(n,4.5)],fill=(218,210,189),width=1)
    fills=[(211,212,175),(218,210,171),(218,210,171),(192,213,194),(192,213,194)]
    for s,c in zip(a['supports'],fills):d.rectangle(rect(s['bounds']),fill=c,outline=(103,122,103),width=2)
    for b in a['blockers']:
        if b['bounds']['min']['h']<1.75:d.rectangle(rect(b['bounds']),fill=(96,94,79),outline=(79,80,69))
    lane={'min':dict(x=-.5,y=-3.95),'max':dict(x=.5,y=3.95)}
    d.rectangle(rect(lane),outline=(61,119,125),width=3)
    for p in a['ports']:
        xy=vector(p['position']);normal=vector(p['outwardNormal']);sign=normal[1]
        d.line([point(-.8,xy[1]),point(.8,xy[1])],fill=(172,94,64),width=5)
        d.line([point(0,xy[1]),point(0,xy[1]+sign*.36)],fill=(172,94,64),width=4)
        x,y=point(0,xy[1]+sign*.36)
        d.polygon([(x,y),(x-7,y+sign*12),(x+7,y+sign*12)],fill=(172,94,64))
        yp=sign*3.45
        d.rectangle([*point(-.5,yp+.5),*point(.5,yp-.5)],outline=(44,114,88),width=4)
        d.ellipse([cx-5,cy-yp*scale-5,cx+5,cy-yp*scale+5],fill=(44,114,88))
    for z in a['reservedZones']:
        rr=rect(z['bounds']);d.rectangle(rr,outline=accent,width=3)
        for y in np.arange(z['bounds']['min']['y'],z['bounds']['max']['y'],.35):
            d.line([point(z['bounds']['min']['x'],y),point(z['bounds']['max']['x'],min(y+.35,z['bounds']['max']['y']))],fill=(191,166,126),width=1)
    d.text((30,132),'FAR door: semantic exit0 -> DeadLetterDrain',font=font(23),fill=ink)
    d.text((30,168),'Seam y=+4; supported approach y=+3.45; normal +y',font=font(20),fill=ink)
    d.text((30,1125),'RETURN: semantic exit1 -> ChokedArch',font=font(23),fill=ink)
    d.text((30,1161),'Seam y=-4; supported approach y=-3.45; normal -y',font=font(20),fill=ink)
    d.text((30,1210),'Clear interior 4 x 6m / opening 1.6 x 2.4m / lane square 1 x 1m',font=font(21),fill=ink)
    d.text((30,1246),'Green: full-width approach. Ochre hatch: empty shelf reservation.',font=font(20),fill=ink)
    d.text((30,1280),'Roof blockers above standing body omitted here. Unmated outer seam cannot be crossed.',font=font(18),fill=ink)
    im.save(VIEW/'03-plan-clearance.png')


def build():
    VIEW.mkdir(parents=True,exist_ok=True)
    im,_=render([0,-3.72,1.60],[0,2.5,1.45])
    panel(im,'EMPTY DRY VAULT / NATIVE-SCALE INTERIOR',
          'Eye 1.60m / 70deg review camera. Proposed geometry, not runtime capture or original dimensions.',VIEW/'01-interior.png')
    hide=lambda mid:mid.startswith('wall.right.') or mid.startswith('end.return.') or mid.startswith('roof.bay-0.') or mid.startswith('roof.bay-1.')
    im,removed=render([7,-10,7],[0,0,1.1],hidden=hide,ortho=10.5)
    panel(im,'REVIEW CUTAWAY / ORIGINAL PAINTERLY SKINS',
          'Named near/right/roof parts hidden for this view only. Export remains complete; no runtime cap removal.',VIEW/'02-cutaway.png')
    plan()
    dump(DOC/'view-provenance.json',dict(schemaVersion=1,kind='offline actual-export geometry review',
         sourceGltf={'path':str((OUT/'production.gltf').relative_to(ROOT)).replace('\\','/'),'sha256':sha(OUT/'production.gltf')},
         sourceBinarySha256=sha(OUT/'production.bin'),
         views=[dict(path=str((VIEW/n).relative_to(ROOT)).replace('\\','/'),sha256=sha(VIEW/n))
                for n in ['01-interior.png','02-cutaway.png','03-plan-clearance.png']],
         interior={'eyeNative':[0,-3.72,1.6],'targetNative':[0,2.5,1.45],'verticalFovDegrees':70,'hiddenMeshIds':[]},
         cutaway={'eyeNative':[7,-10,7],'targetNative':[0,0,1.1],'orthographicVerticalSpanM':10.5,'hiddenMeshIds':removed},
         limits=['CPU geometry review; no game renderer, collision, actual public SDK motion or phone performance proof.',
                 'Neutral review light is an art-view setting, not a new scene capability.']))
    print(json.dumps({'reviewViews':3,'cutawayHiddenMeshIds':len(removed),'runtimeClaim':False}))


if __name__=='__main__':build()
