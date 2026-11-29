"""CPU review pictures from actual transformed, multi-buffer production glTF."""
from pathlib import Path
import json,math,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,LIB,CFG,dump,sha,vec
from scene_io import read_scene
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_views import clipped

DOC=ROOT/'docs/art/room-archetypes/service-cells-v1'
VIEW=DOC/'views'
def font(n):return ImageFont.load_default(size=n)


def render(p,eye,target,hidden=None,ortho=None):
    out=ROOT/'assets/room-archetypes'/p['profileId'];doc,meshes=read_scene(out/'production.gltf')
    textures=[np.array(Image.open((out/i['uri']).resolve()).convert('RGB'),dtype=float)/255 for i in doc['images']]
    eye=np.array(eye,dtype=float);target=np.array(target,dtype=float);forward=target-eye;forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,forward)
    w,h=1200,860;focal=h/(2*math.tan(math.radians(70)/2));background=[.63,.70,.69] if p['levelId']=='L1' else [.085,.099,.098]
    rgb=np.full((h,w,3),background);zbuf=np.full((h,w),np.inf)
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
                shade=.44+.30*np.maximum(0,nn@light)+.26*np.maximum(0,np.sum(nn*to_eye,axis=1))
                rgb[y0:y1+1,x0:x1+1][good]=np.clip(tex*shade[:,None],0,1);dest[good]=z[good]
    return Image.fromarray(np.uint8(np.rint(rgb*255))),removed


def caption(image,title,text,path):
    sheet=Image.new('RGB',(image.width,image.height+136),(25,31,31));sheet.paste(image,(0,136));d=ImageDraw.Draw(sheet)
    d.text((25,22),title,font=font(31),fill=(235,222,192));d.text((26,76),text,font=font(19),fill=(174,194,187));sheet.save(path)


def plan(p,path):
    out=ROOT/'assets/room-archetypes'/p['profileId'];g=json.loads((out/'geometry.json').read_text(encoding='utf-8'));a=json.loads((out/'authoring.json').read_text(encoding='utf-8'))
    f=p['floorH'];L=p['clearLengthM'];scale=155;cx=540;cy=620
    im=Image.new('RGB',(1080,1280),(238,231,210));d=ImageDraw.Draw(im);ink=(40,51,48)
    def point(x,y):return cx+x*scale,cy-y*scale
    def rect(b):return [*point(b['min']['x'],b['max']['y']),*point(b['max']['x'],b['min']['y'])]
    d.text((28,23),p['contentId']+' / FINITE DRY SUPPORT',font=font(29),fill=ink)
    d.text((29,75),f"Native proposed metres; floor h={f:g}. One return seam. No exterior support.",font=font(20),fill=ink)
    for y in np.arange(-3,3.1,.5):d.line([point(-2.1,y),point(2.1,y)],fill=(219,210,190))
    for x in np.arange(-2,2.1,.5):d.line([point(x,-2.5),point(x,2.5)],fill=(219,210,190))
    for s in g['supports']:d.rectangle(rect(s['bounds']),fill=(211,214,181),outline=(115,130,108),width=2)
    for b in g['blockers']:
        if b['bounds']['min']['h']<f+1.75:d.rectangle(rect(b['bounds']),fill=(98,96,80))
    for z in a['archetype']['reservedZones']:d.rectangle(rect(z['bounds']),outline=(161,124,73),width=3)
    port=a['archetype']['ports'][0];anchor=next(x for x in a['archetype']['anchors'] if x['anchorId']=='approach.return');x,y,h=vec(anchor['position'])
    d.rectangle([*point(x-.5,y+.5),*point(x+.5,y-.5)],outline=(41,112,83),width=4)
    seam=port['position']['y'];d.line([point(-.7,seam),point(.7,seam)],fill=(173,90,62),width=5)
    d.line([point(0,seam),point(0,seam-.25)],fill=(173,90,62),width=4)
    xx,yy=point(0,seam-.25);d.polygon([(xx,yy),(xx-7,yy-12),(xx+7,yy-12)],fill=(173,90,62))
    if p['levelId']=='L1':
        d.line([point(-1.6,-.8),point(-1.6,.8)],fill=(62,117,133),width=5)
        d.text((29,132),'HIGH SLOT: visual light opening; no route/port/support at its height.',font=font(19),fill=(45,86,93))
        d.text((29,172),'BACK HATCH: provisional recess; source JunctionVault exit stays unbound.',font=font(19),fill=(121,78,57))
    else:
        d.text((29,132),'Blind back. Sole original return is DeepHub; neighbor floor is unbuilt.',font=font(20),fill=ink)
        d.text((29,172),'Flood h=0 is a comparison datum only: no floor, liquid mesh or wet apron.',font=font(19),fill=(45,86,93))
    d.text((29,1040),f"Return plane y={seam:g}; inward pad y={y:g}; setback0.55m",font=font(22),fill=ink)
    d.text((29,1090),'Physical arch crown2.2m; verified full-width rectangular lane1 x 2.0m',font=font(21),fill=ink)
    d.text((29,1140),'Green square: supported full-lane pad. Ochre: empty contents reservation.',font=font(19),fill=ink)
    d.text((29,1190),'The unmated boundary is not a full-body landing and does not authorize crossing.',font=font(18),fill=ink)
    d.text((29,1230),'Above-body roof blockers omitted from plan. Native geometry/query/view are separate evidence.',font=font(17),fill=ink)
    im.save(path)


def build():
    VIEW.mkdir(parents=True,exist_ok=True);records=[]
    for p in CFG['profiles']:
        name='gauge' if p['levelId']=='L1' else 'sump';f=p['floorH'];L=p['clearLengthM']
        eye=[.0,-L/2+.3,f+1.6];target=[-.25,.7,f+1.4]
        im,_=render(p,eye,target);caption(im,p['contentId']+' / EMPTY MEASURED INTERIOR',
            'Actual exported glTF. Eye1.60m above floor / FOV70deg. Offline review, not runtime capture.',VIEW/(name+'-01-interior.png'))
        if name=='gauge':hide=lambda m:m=='roof.flat' or m.startswith('wall.right.') or m.startswith('entry.') or m.startswith('corner.right.')
        else:hide=lambda m:m.startswith('roof.bay-0.') or m.startswith('roof.bay-1.') or m.startswith('wall.right.') or m.startswith('entry.') or m.startswith('roof-cap.front.') or m.startswith('corner.right.')
        im,removed=render(p,[6,-8,f+6],[0,0,f+1.1],hidden=hide,ortho=7.5)
        caption(im,p['contentId']+' / SHARED-CONSTRUCTION CUTAWAY',
            'Only named parts hidden for review. Whole export retained; no trim/cap deletion in geometry.',VIEW/(name+'-02-cutaway.png'))
        plan(p,VIEW/(name+'-03-plan.png'))
        entry_eye=[0,-L/2-3,f+1.6];entry_target=[0,0,f+1.2]
        entry,_=render(p,entry_eye,entry_target)
        caption(entry,p['contentId']+' / SHARED ENTRY + OUTER SEAM',
            'Free review camera outside unbuilt approach. No supported standing pose or route is implied.',VIEW/(name+'-04-entry.png'))
        out=ROOT/'assets/room-archetypes'/p['profileId']
        records.append(dict(contentId=p['contentId'],gltf={'path':(out/'production.gltf').relative_to(ROOT).as_posix(),'sha256':sha(out/'production.gltf')},
             queryGeometrySha256=sha(out/'geometry.json'),interiorCamera={'eyeNative':eye,'targetNative':target,'eyeAboveFloorM':1.6,'verticalFovDegrees':70},
             entryCamera={'eyeNative':entry_eye,'targetNative':entry_target,'standingPoseProved':False},
             cutawayHiddenMeshIds=removed,views=[dict(path=(VIEW/(name+s)).relative_to(ROOT).as_posix(),sha256=sha(VIEW/(name+s))) for s in ['-01-interior.png','-02-cutaway.png','-03-plan.png','-04-entry.png']]))
    dump(DOC/'view-provenance.json',dict(schemaVersion=1,kind='actual-export offline geometry review',profiles=records,
         limits=['No game renderer/camera/input/SDK motion/phone-performance proof.','Sump flood datum is not geometry or support. Hatch is provisional/unbound, slot nonroute.']))
    print(json.dumps({'actualExportViews':8,'profiles':2,'runtimeClaim':False}))


if __name__=='__main__':build()
