"""Offline texture-mapped review renders from the actual exported glTF buffers.

Orthographic CPU z-buffer, two-sided diffuse lighting and alpha skins. No claims
about engine renderer adoption. Python, numpy and Pillow only; no helper server.
"""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[2]
ASSET=ROOT/"assets/rooms/hellmouth"
OUT=ROOT/"docs/art/review"
INK=(22,29,33)
PAPER=(225,216,191)
ACCENT=(203,137,108)


def font(size,serif=False):
    candidates=["C:/Windows/Fonts/georgia.ttf" if serif else "C:/Windows/Fonts/trebuc.ttf",
                "C:/Windows/Fonts/arial.ttf"]
    for path in candidates:
        if Path(path).exists(): return ImageFont.truetype(path,size)
    return ImageFont.load_default(size=size)


def read_gltf(path):
    doc=json.loads(path.read_text())
    buffers=[(path.parent/b["uri"]).read_bytes() for b in doc["buffers"]]
    def acc(i):
        a=doc["accessors"][i]
        v=doc["bufferViews"][a["bufferView"]]
        dtype={5126:"<f4",5125:"<u4",5123:"<u2"}[a["componentType"]]
        n={"VEC3":3,"VEC2":2,"SCALAR":1}[a["type"]]
        array=np.frombuffer(buffers[v["buffer"]],dtype=dtype,count=a["count"]*n,offset=v.get("byteOffset",0)+a.get("byteOffset",0))
        return array.reshape(-1,n)
    textures=[np.asarray(Image.open(path.parent/im["uri"]).convert("RGBA"),dtype=np.float32)/255 for im in doc["images"]]
    records=[]
    def visit(idx,parent,module):
        node=doc["nodes"][idx]
        matrix=np.eye(4)
        if "rotation" in node:
            x,y,z,w=node["rotation"]
            matrix[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                           [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                           [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
        matrix[:3,:3]=matrix[:3,:3]@np.diag(node.get("scale",[1,1,1]))
        matrix[:3,3]=node.get("translation",[0,0,0])
        matrix=parent@matrix
        if idx>0 and "authoringOriginXYH" in node.get("extras",{}): module=node["name"]
        if "mesh" in node:
            for p in doc["meshes"][node["mesh"]]["primitives"]:
                pos0=acc(p["attributes"]["POSITION"])
                pos=(pos0@matrix[:3,:3].T+matrix[:3,3])[:,[0,2,1]]
                n=(acc(p["attributes"]["NORMAL"])@np.linalg.inv(matrix[:3,:3]))[:,[0,2,1]]
                n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12)
                faces=acc(p["indices"]).reshape(-1,3)
                mat=doc["materials"][p["material"]]
                pr=mat["pbrMetallicRoughness"]
                records.append({"name":node["name"],"module":module,"pos":pos,"normal":n,
                                "uv":acc(p["attributes"]["TEXCOORD_0"]),"faces":faces,
                                "factor":np.array(pr.get("baseColorFactor",[1,1,1,1])),
                                "texture":textures[pr["baseColorTexture"]["index"]],"alpha":mat.get("alphaMode")=="BLEND"})
        for child in node.get("children",[]): visit(child,matrix,module)
    for root in doc["scenes"][doc["scene"]]["nodes"]: visit(root,np.eye(4),"")
    return records


def project(points,eye,target,width,height,span):
    forward=np.asarray(target,dtype=float)-np.asarray(eye,dtype=float)
    forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0,0,1]);right/=np.linalg.norm(right)
    up=np.cross(right,forward)
    delta=points-np.asarray(target)
    scale=height/span
    return np.stack([width/2+delta@right*scale,height/2-delta@up*scale,delta@forward],axis=1)


def raster(records,eye,target,span,size=(1500,1050),hide=(),only=None):
    w,h=size
    y=np.linspace(0,1,h)[:,None,None]
    rgb=np.broadcast_to(np.array([.115,.147,.16])[None,None,:]*(1-.18*y),(h,w,3)).copy()
    zbuf=np.full((h,w),np.inf,dtype=np.float32)
    light=np.array([-.5,-.8,1.6]);light/=np.linalg.norm(light)
    order=sorted(records,key=lambda r:r["alpha"])
    for rec in order:
        if any(rec["name"].startswith(s) for s in hide) or (only and rec["module"] not in only): continue
        projected=project(rec["pos"],eye,target,w,h,span)
        tex=rec["texture"]
        for face in rec["faces"]:
            tri=projected[face]
            minx=max(0,int(np.floor(tri[:,0].min())));maxx=min(w-1,int(np.ceil(tri[:,0].max())))
            miny=max(0,int(np.floor(tri[:,1].min())));maxy=min(h-1,int(np.ceil(tri[:,1].max())))
            if minx>maxx or miny>maxy: continue
            a,b,c=tri
            denom=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(denom)<1e-6: continue
            yy,xx=np.mgrid[miny:maxy+1,minx:maxx+1]
            xx=xx+.5;yy=yy+.5
            wa=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/denom
            wb=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/denom
            wc=1-wa-wb
            depth=wa*a[2]+wb*b[2]+wc*c[2]
            destz=zbuf[miny:maxy+1,minx:maxx+1]
            mask=(wa>=-1e-6)&(wb>=-1e-6)&(wc>=-1e-6)&(depth<destz+(.007 if rec["alpha"] else 0))
            if not mask.any():continue
            weights=np.stack([wa[mask],wb[mask],wc[mask]],axis=1)
            uv=weights@rec["uv"][face]
            tx=np.clip((uv[:,0]*(tex.shape[1]-1)).astype(int),0,tex.shape[1]-1)
            ty=np.clip((uv[:,1]*(tex.shape[0]-1)).astype(int),0,tex.shape[0]-1)
            color=tex[ty,tx]*rec["factor"]
            ns=weights@rec["normal"][face]
            ns/=np.maximum(np.linalg.norm(ns,axis=1)[:,None],1e-9)
            diffuse=np.abs(ns@light)
            shade=.60+.40*diffuse
            values=color[:,:3]*shade[:,None]
            dest=rgb[miny:maxy+1,minx:maxx+1]
            if rec["alpha"]:
                alpha=color[:,3,None]
                dest[mask]=dest[mask]*(1-alpha)+values*alpha
            else:
                dest[mask]=values
                destz[mask]=depth[mask]
    return Image.fromarray(np.clip(rgb*255,0,255).astype(np.uint8))


def annotate(im,title,subtitle,scale,eye,target,span,anchors=(),mannequin=None):
    d=ImageDraw.Draw(im)
    w,h=im.size
    d.rectangle([0,0,w,103],fill=INK)
    d.text((34,20),title,font=font(33,True),fill=PAPER)
    d.text((35,66),subtitle,font=font(17),fill=(172,181,175))
    d.rectangle([0,h-64,w,h],fill=INK)
    d.text((34,h-43),"SEWER DEMONS REVIVAL   /   A1 ART PROTOTYPE   /   METRES",font=font(16),fill=PAPER)
    length=scale*h/span
    start=(w-65-length,h-30)
    d.line([start,(w-65,h-30)],fill=PAPER,width=3)
    d.text((int(start[0]),h-54),f"{scale:g} m",font=font(15),fill=PAPER)
    for point,label,offset in anchors:
        p=project(np.array([point]),eye,target,w,h,span)[0]
        x,y=p[:2];dx,dy=offset
        d.ellipse((x-4,y-4,x+4,y+4),fill=ACCENT)
        d.line([(x,y),(x+dx,y+dy)],fill=ACCENT,width=2)
        textx=x+dx+6 if dx>=0 else x+dx-8
        texty=y+dy-15
        d.text((textx,texty),label,font=font(17),fill=PAPER,anchor="la" if dx>=0 else "ra",stroke_width=2,stroke_fill=INK)
    if mannequin:
        x,y,h0=mannequin
        # Explicitly a 1.75 m scale schematic overlay, never an exported game actor.
        pts=np.array([[x,y,h0],[x,y,h0+1.75],[x,y,h0+1.45],[x,y,h0+.70],[x-.18,y,h0],[x+.18,y,h0],
                      [x-.24,y,h0+.93],[x+.24,y,h0+.93]])
        p=project(pts,eye,target,w,h,span)
        head=p[1,:2];neck=p[2,:2];hip=p[3,:2]
        r=h/span*.115
        d.ellipse([head[0]-r,head[1]-r,head[0]+r,head[1]+r],fill=(207,196,169),outline=INK,width=2)
        for a,b in [(neck,hip),(hip,p[4,:2]),(hip,p[5,:2]),(neck,p[6,:2]),(neck,p[7,:2])]:d.line([tuple(a),tuple(b)],fill=(207,196,169),width=5)
        d.text((int(head[0]+15),int(head[1]-12)),"1.75 m guide",font=font(15),fill=PAPER,stroke_width=2,stroke_fill=INK)
    return im


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    recs=read_gltf(ASSET/"hellmouth-production.gltf")
    counts=json.loads((ASSET/"measurements.json").read_text())["triangles"]
    roof=("municipal-brick-vault","pink-throat-vault","gullet-shadow-shell")
    views=[
      ("01-assembly",[16,-19,15],[2,4.3,.5],23,(),None,"The threshold keeps its accounts","Assembled production mesh / exterior sewer meets bone, then throat",[
          ([0,0,4.6],"HM-02 / fused jaw",(-175,-90)),([7,7,1],"HM-07 / side Arrivals",(150,-45)),([0,-5,.5],"HM-01 / incoming sewer",(-135,55))],None),
      ("02-cutaway",[18,-15,22],[2.4,4.5,0],25,roof,None,"One mouth, three places","Cutaway: roof shells hidden / ribs and floor retained / no route rewiring",[
          ([0,11.65,2.2],"uvula / story snare",(100,-60)),([-1.2,11.8,-1],"rear switchback",(-170,55)),([3.1,4.8,0],"side port",(100,50))],[-1.55,3,-.1]),
      ("03-inward-inscription",[0,5.2,2.25],[-.4,0,2.6],7.8,(),{"jaw"},"Read by the already swallowed","Inside-facing name band and woodcut / native metre scale / invented marks",[
          ([-2.85,.6,2],"reachable from fused lip",(140,60))],[-1.8,.9,.2]),
      ("04-arrivals",[15,-1,10],[7.3,6.6,.8],10,roof,{"arrivals","collar"},"The horror of an ordinary waiting room","Open pen, hard benches, ledger and discarded sacks / no final NPC cast",[
          ([8.4,4.2,1.3],"Indenture stays at counter",(-135,-65)),([9.3,8,.6],"sack heap",(105,-45))],[5.0,5.5,-.1]),
      ("05-back-of-throat",[-7,5,8],[0,11.6,.4],10,roof,{"stairs","uvula","throat"},"The stairs are at the back","Two nine-riser flights / 0.15 m risers / -2.70 m art endpoint",[
          ([0,11.65,2.25],"swallow trigger anchor",(120,-55)),([1.3,9.6,-2.7],"to Shambles / visual port",(100,65))],[-1.3,9.8,-.15]),
      ("06-source-silhouette",[12,-18,10],[.1,0,2.3],8,(),{"jaw"},"Complex source retained",f'{counts["source"]:,} source triangles across kit / dense sculpture sampled to one third',[],None)
    ]
    for filename,eye,target,span,hide,only,title,sub,anchors,guide in views:
        records=recs
        if filename=="06-source-silhouette": records=read_gltf(ROOT/"art-source/hellmouth/hellmouth-source.gltf")
        im=raster(records,eye,target,span,hide=hide,only=only)
        im=annotate(im,title,sub,2,eye,target,span,anchors,guide)
        im.save(OUT/(filename+".png"))
        print(filename,flush=True)
    sheet=Image.new("RGB",(1800,2000),INK)
    d=ImageDraw.Draw(sheet)
    d.text((32,22),"HELLMOUTH / SOURCE TO PARTS",font=font(36,True),fill=PAPER)
    d.text((34,71),f'A1 review contact sheet  |  production {counts["production"]:,} triangles  |  source {counts["source"]:,}  |  1:3',font=font(19),fill=ACCENT)
    for i,(name,*_) in enumerate(views):
        im=Image.open(OUT/(name+".png"))
        im.thumbnail((850,595),Image.Resampling.LANCZOS)
        x=30+(i%2)*885;y=118+(i//2)*620
        sheet.paste(im,(x,y))
    sheet.save(OUT/"hellmouth-contact-sheet.png")
    b=read_gltf(ASSET/"hellmouth-layout-b.gltf")
    variants=Image.new("RGB",(2400,1100),INK)
    vd=ImageDraw.Draw(variants)
    vd.text((38,24),"Same threshold, fresh assembly",font=font(42,True),fill=PAPER)
    vd.text((40,82),"Two explicit artist samples / whole-bundle placement + connector spans / not generator-seed evidence",font=font(23),fill=ACCENT)
    for i,(rs,eye,target,label) in enumerate([
        (recs,[18,-15,22],[2.4,4.5,0],"A / inlet 6 m, side span 1.35 m, root (0,0,0)"),
        (b,[38,-18,22],[15.5,-1.6,0],"B / inlet 4 m, side span 3.35 m, yaw 90 deg")]):
        im=raster(rs,eye,target,25,size=(1180,880),hide=roof)
        variants.paste(im,(10+1200*i,150))
        vd.text((45+1200*i,1020),label,font=font(23),fill=PAPER)
    variants.save(OUT/"07-layout-variation.png")


if __name__=="__main__":main()
