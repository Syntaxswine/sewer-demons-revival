"""Original full-kit finish masters. No first-bay pixels are edited."""
import copy,math,shutil
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from common import *
from visual_v2 import VOUT,VSRC

def write_surface(name,image,height,span,svg):
 source=VSRC/'materials';target=VOUT/'materials';source.mkdir(parents=True,exist_ok=True);target.mkdir(parents=True,exist_ok=True)
 color=source/(name+'.png');normal=source/(name+'-normal.png');image.save(color)
 a=np.asarray(height,dtype=float)/255;gy,gx=np.gradient(a);gx*=.0015*image.width/span[0];gy*=.0015*image.height/span[1]
 v=np.dstack([-gx,-gy,np.ones_like(a)]);v/=np.linalg.norm(v,axis=2,keepdims=True);Image.fromarray(np.clip((v*.5+.5)*255,0,255).astype('uint8')).save(normal)
 (source/(name+'.svg')).write_text(svg,encoding='utf-8',newline='\n')
 dump(source/(name+'.json'),dict(id=name,author='Original Artist procedural/vector finish',nativeSpanM=span,seed=370611,cosmeticOnly=True,displacementApplied=False,firstBayPixelsChanged=False,rule='Broad unequal neutral patches; joints carry the structure, wear remains subordinate.'))
 for p in [color,normal]:shutil.copyfile(p,target/p.name)
 return dict(color=ref(target/color.name),normal=ref(target/normal.name),masters=[ref(source/(name+x)) for x in ['.png','-normal.png','.svg','.json']])

def masonry(name,span,resolution,base,floor=False,cap=False):
 w,h=resolution;rng=np.random.default_rng(370611+(11 if cap else 3 if floor else 0));mortar=(105,108,98) if floor else (69,74,69)
 image=Image.new('RGB',(w,h),mortar);height=Image.new('L',(w,h),107);draw=ImageDraw.Draw(image);hd=ImageDraw.Draw(height);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="rgb{mortar}"/>']
 rows=[.65,.80,.55,.90,1.10] if floor else [.48]*10
 z=0
 for row,rh in enumerate(rows):
  x=-.43*(row%2);cell=0
  while x<span[0]:
   width=[.84,1.08,.73,1.23][(cell+row)%4] if floor else [.60,.74,.83,.67][(cell+2*row)%4]
   px0=x*w/span[0];px1=(x+width)*w/span[0];py0=h-(z+rh)*h/span[1];py1=h-z*h/span[1];gap=(.004 if floor else .006)*w/span[0]
   poly=[(px0+gap,py0+gap),(px1-gap,py0+gap+rng.uniform(-1,1)),(px1-gap-rng.uniform(0,2),py1-gap),(px0+gap+rng.uniform(0,2),py1-gap)]
   tone=int(rng.integers(-8,9));color=tuple(int(np.clip(v+tone,0,255)) for v in base);draw.polygon(poly,fill=color);hd.polygon(poly,fill=132+tone//3)
   svg.append('<polygon points="'+' '.join(f'{a:.3f},{b:.3f}' for a,b in poly)+'" fill="rgb'+str(color)+'"/>')
   mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon(poly,fill=255)
   marks=Image.new('RGBA',(w,h));md=ImageDraw.Draw(marks)
   # A small number of broad asymmetrical scumbles; no repeated scratch stamp.
   for j in range(2 if floor else 1):
    cx=rng.uniform(px0,px1);cy=rng.uniform(py0,py1);ww=(px1-px0)*rng.uniform(.32,.8);hh=(py1-py0)*rng.uniform(.22,.55)
    p=[(cx-ww*.6,cy-hh*.35),(cx+ww*.12,cy-hh*.55),(cx+ww*.52,cy-hh*.13),(cx+ww*.34,cy+hh*.35),(cx-ww*.18,cy+hh*.5),(cx-ww*.48,cy+hh*.08)]
    col=[(173,166,146,38),(143,151,143,39),(157,144,154,31)][(row+cell+j)%3];md.polygon(p,fill=col)
   alpha=Image.fromarray((np.asarray(marks.getchannel('A'),dtype=np.uint16)*np.asarray(mask,dtype=np.uint16)//255).astype('uint8'));marks.putalpha(alpha);image=Image.alpha_composite(image.convert('RGBA'),marks).convert('RGB');draw=ImageDraw.Draw(image)
   x+=width;cell+=1
  z+=rh
 if cap:
  # Metric painted voussoirs follow the existing real arch opening. No cut or
  # displacement is inferred from this image; the measured mesh stays distinct.
  d=ImageDraw.Draw(image);dd=ImageDraw.Draw(height)
  for i in range(11):
   a=i*math.pi/11+.008;b=(i+1)*math.pi/11-.008;points=[]
   for rx,rz,angles in [(.76,.56,np.linspace(a,b,5)),(1.02,.80,np.linspace(b,a,5))]:
    for t in angles:points.append(((2+rx*math.cos(t))*w/span[0],h-(2.6+rz*math.sin(t))*h/span[1]))
   col=tuple(v+[-11,0,8][i%3] for v in base);d.polygon(points,fill=col);d.line(points+[points[0]],fill=(74,78,71),width=3);dd.polygon(points,fill=137)
   svg.append('<polygon points="'+' '.join(f'{x:.3f},{y:.3f}' for x,y in points)+'" fill="rgb'+str(col)+'" stroke="#4a4e47" stroke-width="3"/>')
 svg.append('</svg>');return write_surface(name,image,height.filter(ImageFilter.GaussianBlur(.65)),span,''.join(svg))

def stone():
 size=1024;rng=np.random.default_rng(8706);image=Image.new('RGB',(size,size),(140,139,124));d=ImageDraw.Draw(image);svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#8c8b7c"/>']
 colors=[(151,146,130),(128,137,131),(143,132,144),(160,153,132)]
 for i in range(15):
  x,y=rng.uniform(0,size,2);w,h=rng.uniform(180,580,2);p=[(x-w*.5,y-h*.1),(x-w*.15,y-h*.48),(x+w*.32,y-h*.35),(x+w*.5,y+h*.12),(x+w*.04,y+h*.4),(x-w*.38,y+h*.3)]
  d.polygon(p,fill=colors[i%len(colors)]);svg.append('<polygon points="'+' '.join(f'{a:.3f},{b:.3f}' for a,b in p)+'" fill="rgb'+str(colors[i%4])+'"/>')
 svg.append('</svg>');height=Image.new('L',(size,size),128);return write_surface('stone-field-v2',image,height,[2,2],''.join(svg))

def main():
 floor=masonry('floor-atlas-v2',[4,4],[2048,2048],(151,149,134),floor=True);cap=masonry('cap-courses-v2',[4,4.6],[1792,2061],(139,139,123),cap=True);field=stone()
 roles={};origins=[]
 for role in ['shelf-wood','rag-cloth','sack-cloth','hard-lime','lime-powder']:
  roles[role]=dict(color=ref(OUT/'materials'/(role+'.png')),normal=ref(OUT/'materials'/(role+'-normal.png')),normalScale=.50 if 'cloth' in role else .65,pbr=dict(pbrMetallicRoughness=dict(baseColorFactor=[.94,.94,.90,1],metallicFactor=0,roughnessFactor=.97),doubleSided=role in ['rag-cloth','sack-cloth','lime-powder']))
 roles['floor-finish-v2']=dict(color=floor['color'],normal=floor['normal'],normalScale=.35,pbr=dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.98),doubleSided=False))
 roles['cap-finish-v2']=dict(color=cap['color'],normal=cap['normal'],normalScale=.50,pbr=dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.98),doubleSided=False))
 for role,factor in [('stone-warm-v2',[1,.96,.89,1]),('stone-cool-v2',[.91,.98,1.00,1]),('stone-gray-v2',[.97,.97,.92,1])]:roles[role]=dict(color=field['color'],normal=field['normal'],normalScale=.25,pbr=dict(pbrMetallicRoughness=dict(baseColorFactor=factor,metallicFactor=0,roughnessFactor=.98),doubleSided=False))
 roles['mortar-v2']=dict(pbr=dict(pbrMetallicRoughness=dict(baseColorFactor=[.12,.135,.12,1],metallicFactor=0,roughnessFactor=1),doubleSided=False))
 for item in [floor,cap,field]:
  for r in [item['color'],item['normal'],*item['masters']]:origins.append(dict(copy=r,purpose='Original full-kit v2 finish; source masters and rendered payloads explicit'))
 # Reused cloth/wood/powder images remain byte-exact references inside this kit.
 for role in ['shelf-wood','rag-cloth','sack-cloth','hard-lime','lime-powder']:
  for fieldname in ['color','normal']:origins.append(dict(copy=roles[role][fieldname],purpose='Unchanged first-phase original image payload'))
 result=dict(id='artist-full-kit-finish-v2',roles=roles,materialOrigins=origins,floorAtlasNativeSpanM=[4,4],cosmeticPaintDoesNotAlterSupport=True,privatePhotographsUsed=False,firstBayMaterialsEdited=False)
 dump(VSRC/'materials.json',result);print('Original quiet floor, stone and arch finish masters built')
 return result
if __name__=='__main__':main()
