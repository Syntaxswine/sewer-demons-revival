"""One furnished dry LimeVault. Original native shapes/paint; no source execution."""
from pathlib import Path
import json,hashlib,math,struct,copy,sys
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4]
NAME='lime-vault-detailed-v1'
SRC=ROOT/'art-source/room-archetypes'/NAME
OUT=ROOT/'assets/room-archetypes'/NAME
DOC=ROOT/'docs/art/room-archetypes'/NAME
SHELL=ROOT/'assets/room-archetypes/dry-masonry-vaulted-bay-v1'
BASE='189a6c08768abea28addc9c6006c88a93a8166dc'
ROLES=['vault-stone','vault-floor','rib-lime','sack-canvas','hardened-lime','shelf-wood','worn-iron','dry-powder','bone-ivory']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,d):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def bounds(v):
 v=np.asarray(v);return {'min':dict(zip(['x','y','h'],v.min(0).tolist())),'max':dict(zip(['x','y','h'],v.max(0).tolist()))}
def mesh(name,v,tri,material,uv=None,normals=None):
 v=np.asarray(v,float);tri=np.asarray(tri,int)
 if normals is None:
  normals=np.zeros_like(v)
  for f in tri:
   n=np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[0]])
   for j in f:normals[j]+=n
  normals/=np.maximum(np.linalg.norm(normals,axis=1)[:,None],1e-14)
 if uv is None:uv=v[:,[0,2]]
 return dict(id=name,vertices=v.tolist(),triangles=tri.tolist(),normals=np.asarray(normals).tolist(),uv=np.asarray(uv).tolist(),material=material,bounds=bounds(v))
def box(name,lo,hi,mat):
 v=[];ns=[];uv=[];tri=[]
 for axis,sgn in [(0,-1),(0,1),(1,-1),(1,1),(2,-1),(2,1)]:
  rest=[k for k in range(3) if k!=axis];pts=[]
  for a,b in [(0,0),(1,0),(1,1),(0,1)]:
   p=np.array(lo,float);p[axis]=hi[axis] if sgn>0 else lo[axis];p[rest[0]]=hi[rest[0]] if a else lo[rest[0]];p[rest[1]]=hi[rest[1]] if b else lo[rest[1]];pts.append(p)
  if np.cross(pts[1]-pts[0],pts[2]-pts[0])[axis]*sgn<0:pts=pts[::-1]
  st=len(v);v.extend(pts);ns.extend([np.eye(3)[axis]*sgn]*4)
  # metre-scale timber grain; shallow surface details belong to paint.
  uv.extend([p[rest]*[1,1] for p in pts]);tri.extend([[st,st+1,st+2],[st,st+2,st+3]])
 return mesh(name,v,tri,mat,uv,ns)
def tube(name,points,radius,mat,n=7):
 points=np.asarray(points,float);v=[];uv=[];tri=[]
 for j,p in enumerate(points):
  tangent=points[min(j+1,len(points)-1)]-points[max(0,j-1)]
  tangent/=np.linalg.norm(tangent);ref=np.array([0,0,1.]) if abs(tangent[2])<.95 else np.array([1.,0,0])
  u=np.cross(tangent,ref);u/=np.linalg.norm(u);w=np.cross(tangent,u)
  for i in range(n):
   a=2*math.pi*i/n;v.append(p+radius*(math.cos(a)*u+math.sin(a)*w));uv.append([i/n,j/max(1,len(points)-1)])
 for j in range(len(points)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d=(j+1)*n+i;tri.extend([[a,b,c],[a,c,d]])
 for end,reverse in [(0,True),((len(points)-1)*n,False)]:
  ci=len(v);v.append(points[0] if reverse else points[-1]);uv.append([.5,.5])
  for i in range(n):
   a=end+i;b=end+(i+1)%n;tri.append([ci,b,a] if reverse else [ci,a,b])
 return mesh(name,v,tri,mat,uv)
def bag(name,width,depth,height,kind,dense):
 n=36 if dense else 14;zs=np.array([0,.06,.19,.40,.65,.83,.96,1.]);v=[];uv=[];tri=[]
 for j,z in enumerate(zs):
  if kind=='collapsed':
   scale=[.76,.95,1,.93,.8,.6,.4,.14][j];zz=z*height
  elif kind=='hard':
   scale=[.80,.94,1,1,.97,.91,.8,.55][j];zz=z*height
  elif kind=='burst':
   scale=[.72,.94,1,.97,.88,.84,.87,.98][j];zz=z*height
  else:scale=[.68,.9,1,.98,.86,.68,.34,.16][j];zz=z*height
  for i in range(n):
   a=2*math.pi*i/n
   # Rounded rectangular bag with broad folds; same analytic shape sampled twice.
   c,s=math.cos(a),math.sin(a);xx=math.copysign(abs(c)**.63,c);yy=math.copysign(abs(s)**.63,s)
   fold=1+.035*math.sin(5*a+z*7)+.026*math.sin(9*a-z*4)
   h=zz
   if j==0:h=0
   elif kind=='burst' and j>=6:h+=.045*math.sin(3*a+1)+.018*math.sin(7*a)
   else:h+=.012*math.sin(3*a+z*3)*math.sin(math.pi*z)
   v.append([width*.5*xx*scale*fold+.018*math.sin(z*3),depth*.5*yy*scale*fold,h]);uv.append([i/n,z])
 for j in range(len(zs)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d=(j+1)*n+i;tri.extend([[a,b,c],[a,c,d]])
 ci=len(v);v.append([0,0,0]);uv.append([.5,0])
 for i in range(n):tri.append([ci,(i+1)%n,i])
 if kind=='burst':
  # Empty torn mouth dips inward to a visible recessed dry lime surface.
  start=len(v)
  for i in range(n):
   a=2*math.pi*i/n;v.append([width*.25*math.cos(a),depth*.25*math.sin(a),height*.70]);uv.append([i/n,.5])
  for i in range(n):
   a=7*n+i;b=7*n+(i+1)%n;c=start+(i+1)%n;d=start+i;tri.extend([[a,b,c],[a,c,d]])
  ci=len(v);v.append([0,0,height*.69]);uv.append([.5,.5])
  for i in range(n):tri.append([ci,start+i,start+(i+1)%n])
 else:
  ci=len(v);v.append([.018*math.sin(3),0,height]);uv.append([.5,1])
  for i in range(n):tri.append([ci,7*n+i,7*n+(i+1)%n])
 return mesh(name,v,tri,'hardened-lime' if kind=='hard' else 'sack-canvas',uv)
def ellipsoid(name,center,radii,mat,n=12,k=6):
 v=[];uv=[];tri=[]
 for j in range(k+1):
  b=-math.pi/2+math.pi*j/k
  for i in range(n):
   a=2*math.pi*i/n;v.append(np.array(center)+np.array(radii)*[math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)]);uv.append([i/n,j/k])
 for j in range(k):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d=(j+1)*n+i
   if j>0:tri.append([a,b,d])
   if j<k-1:tri.append([b,c,d])
 return mesh(name,v,tri,mat,uv)
def skull(name,center,radii,dense):
 # Open bone shell with explicit side apertures; no eye geometry.
 n=30 if dense else 18;k=14 if dense else 9
 b=ellipsoid(name,center,radii,'bone-ivory',n,k)
 v=np.array(b['vertices']);tri=[]
 for f in b['triangles']:
  c=v[f].mean(0)-np.array(center)
  hole=abs(c[0])>radii[0]*.48 and (c[1]/(radii[1]*.58))**2+((c[2]-.004)/(radii[2]*.63))**2<1
  if not hole:tri.append(f)
 b['triangles']=tri
 return b
def bones(dense):
 n=9 if dense else 6;steps=14 if dense else 7;out=[]
 out.append(skull('rat.skull',[0,.135,.040],[.026,.041,.020],dense))
 out.append(tube('rat.jaw',[[-.019,.135,.019],[0,.183,.021],[.019,.135,.019]],.004,'bone-ivory',n))
 ts=np.linspace(0,1,steps)
 spine=[[.072*math.sin(math.pi*t),.110-.215*t,.027+.009*math.sin(t*math.pi)] for t in ts]
 out.append(tube('rat.spine',spine,.0055,'bone-ivory',n))
 for j,t in enumerate(np.linspace(.06,.73,8)):
  centre=np.array([.072*math.sin(math.pi*t),.110-.215*t])
  tangent=np.array([.072*math.pi*math.cos(math.pi*t),-.215]);tangent/=np.linalg.norm(tangent)
  across=np.array([-tangent[1],tangent[0]])
  for side in [-1,1]:
   p=[]
   for a in np.linspace(0,2.65,steps):
    xy=centre+across*(side*.047*math.sin(a))
    p.append([*xy,.012+.029*math.cos(a*.52)])
   out.append(tube('rat.rib.%02d.%s'%(j,side),p,.0028,'bone-ivory',n))
 for j,(a,b,c) in enumerate([([-.005,.075,.024],[-.055,.08,.01],[-.08,.12,.006]),([.04,.055,.024],[.10,.025,.01],[.13,.08,.006]),([.035,-.07,.022],[-.02,-.10,.01],[-.04,-.045,.006]),([.05,-.07,.022],[.11,-.12,.009],[.14,-.065,.006])]):
  out.append(tube('rat.limb.'+str(j),[a,b,c],.004,'bone-ivory',n))
 out.append(tube('rat.tail',[[.0,-.1,.012],[.035,-.17,.008],[.10,-.15,.007],[.15,-.09,.006]],.0028,'bone-ivory',n))
 out.append(skull('bird.skull',[.0,.12,.030],[.020,.028,.017],dense))
 out.append(tube('bird.beak',[[0,.135,.025],[0,.186,.018]],.0045,'bone-ivory',n))
 out.append(tube('bird.spine',[[0,.1,.026],[0,-.09,.019]],.004,'bone-ivory',n))
 for j,y in enumerate(np.linspace(.065,-.04,7)):
  for side in [-1,1]:
   p=[[side*.034*math.sin(a),y,.009+.025*math.cos(a*.55)] for a in np.linspace(0,2.7,steps)]
   out.append(tube('bird.rib.%s.%s'%(j,side),p,.0022,'bone-ivory',n))
 for side in [-1,1]:
  out.append(tube('bird.wing.'+str(side),[[side*.015,.055,.020],[side*.11,.01,.008],[side*.19,.10,.006],[side*.24,.14,.005]],.0035,'bone-ivory',n))
  out.append(tube('bird.leg.'+str(side),[[side*.014,-.07,.020],[side*.06,-.12,.007],[side*.07,-.19,.005]],.003,'bone-ivory',n))
 return out
def unwrap_seams(m):
 # Duplicate only UV seam vertices; positions/normals and triangle count remain exact.
 copies={}
 for face in m['triangles']:
  us=[m['uv'][i][0] for i in face]
  if max(us)-min(us)<=.5:continue
  for k,i in enumerate(face):
   if m['uv'][i][0]>=.5:continue
   if i not in copies:
    copies[i]=len(m['vertices']);m['vertices'].append(m['vertices'][i][:]);m['normals'].append(m['normals'][i][:]);u,v=m['uv'][i];m['uv'].append([u+1,v])
   face[k]=copies[i]
 return m
def library(dense):
 a={}
 for key,w,d,h,kind in [('sack.tied',.54,.43,.52,'tied'),('sack.settled',.65,.46,.39,'tied'),('sack.burst',.59,.46,.34,'burst'),('sack.hard',.61,.48,.46,'hard'),('sack.collapsed',.68,.45,.12,'collapsed')]:a[key]=bag(key,w,d,h,kind,dense)
 a['shelf.board']=box('shelf.board',[-.34,-2.28,-.045],[.34,2.28,0],'shelf-wood')
 a['shelf.post']=box('shelf.post',[-.032,-.032,0],[.032,.032,1.93],'worn-iron')
 a['shelf.crossbar']=box('shelf.crossbar',[-.34,-.024,-.025],[.34,.024,.025],'worn-iron')
 a['shelf.brace']=tube('shelf.brace',[[-.27,0,.0],[.27,0,.49]],.018,'worn-iron',10 if dense else 6)
 a['sack.tie']=tube('sack.tie',[[-.035,0,0],[.035,0,.025],[.02,0,.055]],.012,'sack-canvas',10 if dense else 6)
 # Low powder ridges lie only at the shelf feet; cosmetic, never standing support.
 n=30 if dense else 12;v=[[0,0,.09]];uv=[[.5,.5]];tri=[]
 for i in range(n):
  t=i*2*math.pi/n;v.append([.40*math.cos(t),.63*math.sin(t),.004]);uv.append([.5+.5*math.cos(t),.5+.5*math.sin(t)])
 for i in range(n):tri.append([0,i+1,(i+1)%n+1])
 a['powder.drift']=mesh('powder.drift',v,tri,'dry-powder',uv)
 n=60 if dense else 22;v=[];uv=[];tri=[]
 for i in range(n):
  t=2*math.pi*i/n
  for radius in [1,.92]:
   v.append([.29*math.copysign(abs(math.cos(t))**.7,math.cos(t))*radius,.22*math.copysign(abs(math.sin(t))**.7,math.sin(t))*radius,.001])
   uv.append([.5+.5*math.cos(t),.5+.5*math.sin(t)])
 for i in range(n):
  a0=2*i;b0=2*((i+1)%n);tri.extend([[a0,b0,b0+1],[a0,b0+1,a0+1]])
 a['powder.bag-shadow']=mesh('powder.bag-shadow',v,tri,'dry-powder',uv)
 for b in bones(dense):a[b['id']]=b
 for key in list(a):
  if key.startswith(('sack.','rat.','bird.')):a[key]=unwrap_seams(a[key])
 return a
def composition():
 instances=[]
 def add(name,asset,pos,yaw=0,collision='solid',restOn=None):
  instances.append(dict(instanceId=name,assetId=asset,position=pos,yawRad=yaw,collisionTreatment=collision,restsOn=restOn))
 for side,x in [('left',-1.56),('right',1.56)]:
  for j,h in enumerate([.25,.92,1.59]):
   add(f'{side}.shelf.{j}','shelf.board',[x,0,h],restOn='shelf.crossbars')
  for k,y in enumerate([-2.23,-.75,.75,2.23]):
   for ix in [-.30,.30]:add(f'{side}.post.{k}.{ix}','shelf.post',[x+ix,y,0],restOn='shell.floor')
   for j,h in enumerate([.19,.86,1.53]):add(f'{side}.bar.{k}.{j}','shelf.crossbar',[x,y,h],restOn='shelf.posts')
   add(f'{side}.brace.{k}','shelf.brace',[x,y,.30],restOn='shelf.posts')
  for row,h in enumerate([.25,.92,1.59]):
   for k,y in enumerate([-1.88,-1.17,-.43,.32,1.03,1.78]):
    choice=['sack.settled','sack.hard','sack.tied','sack.burst','sack.hard','sack.settled'][(k+row+(1 if side=='right' else 0))%6]
    # Leave one shelf bay visually empty and one collapsed outline.
    if side=='right' and row==1 and k==1:continue
    if side=='left' and row==2 and k==4:choice='sack.collapsed'
    add(f'{side}.sack.{row}.{k}',choice,[x+(.025 if k%2 else -.015),y,h],(.08 if k%2 else -.07),restOn=f'{side}.shelf.{row}')
    if choice=='sack.tied':add(f'{side}.tie.{row}.{k}','sack.tie',[x+.015,y,h+.52],.08,'cosmetic',f'{side}.sack.{row}.{k}')
  for k,y in enumerate([-2.12,-.95,.35,1.8]):add(f'{side}.powder.{k}','powder.drift',[x,y,.001],.10*k,'cosmetic','shell.floor')
 add('floor.hardened-bag','sack.hard',[1.49,-2.17,0],-.12,restOn='shell.floor')
 add('floor.burst-bag','sack.burst',[-1.48,-2.39,0],.20,restOn='shell.floor')
 add('floor.collapsed','sack.collapsed',[-1.02,1.95,0],.35,restOn='shell.floor')
 add('ghost.left-bag','powder.bag-shadow',[-.94,-.55,.001],.23,'cosmetic','shell.floor')
 add('ghost.right-bag','powder.bag-shadow',[1.03,.91,.001],-.19,'cosmetic','shell.floor')
 for group,pos,yaw in [('rat',[.83,-1.55,.003],-.50),('bird',[1.02,-.85,.004],-.20)]:
  for key in library(False):
   if key.startswith(group+'.'):add('remains.'+key,key,pos,yaw,'cosmetic','shell.floor')
 return dict(schemaVersion=1,profile='artist-detailed-room-study-v1',roomId='TheLimeVault',studyId=NAME,assignmentCommit=BASE,
  frame='native x,y,h metres; same fixed shell; glTF(x,h,-y) exactly once',shellGeometry=dict(path=(SHELL/'geometry.json').relative_to(ROOT).as_posix(),sha256=sha(SHELL/'geometry.json')),
  sourceRest=dict(original='if hp<maxhp: passTime(REST_TIME); hp=maxhp',implemented=False),
  instances=instances,route=dict(returnApproach=[0,-3.45,0],farApproach=[0,3.45,0],waypoints=[[0,-3.45,0],[0,-2.1,0],[0,0,0],[0,2.1,0],[0,3.45,0]],widthM=1,heightM=2.4),
  standingPoints=dict(centre=[0,0,0],restByHardenedShelf=[.63,-1.4,0],near=[0,-3.45,0],far=[0,3.45,0]),
  constraints=['Dry only; no water, slime, source effect, pickup, cast or inventory.','Full unchanged empty source/catalogue/query/visual bytes stay canonical.','Cosmetic powder and small bone surfaces do not create floor; collision-excluded explicitly.','Review rig is invisible authoring lighting, not a story lamp or escape window.','Canonical ports are not newly bound to outside support.'])
def paint():
 palettes={
 'vault-stone':[(145,133,121),(178,164,143),(193,184,162),(124,119,131),(139,151,143)],
 'vault-floor':[(172,159,140),(207,195,171),(224,214,187),(141,134,143),(157,165,153)],
 'rib-lime':[(174,164,142),(210,199,171),(232,223,197),(141,135,151),(164,174,157)],
 'sack-canvas':[(185,175,151),(218,207,178),(235,224,198),(152,145,157),(164,174,154)],
 'hardened-lime':[(191,183,164),(223,216,192),(235,228,207),(164,157,168),(179,188,173)],
 'shelf-wood':[(107,91,73),(151,130,99),(194,179,144),(111,105,121),(126,134,115)],
 'worn-iron':[(70,67,65),(105,91,77),(154,137,107),(81,83,95),(91,111,102)],
 'dry-powder':[(210,202,180),(226,218,195),(240,233,213),(185,178,193),(199,209,191)],
 'bone-ivory':[(191,179,150),(224,210,177),(239,226,196),(152,145,155),(174,185,167)]
}
 for ri,(role,pal) in enumerate(palettes.items()):
  size=1024 if role in ['vault-stone','vault-floor','sack-canvas'] else 512
  rng=np.random.default_rng(78109+ri);im=Image.new('RGB',(size,size),pal[0]);d=ImageDraw.Draw(im,'RGBA');shapes=[]
  def poly(points,color,alpha):
   d.polygon(points,fill=(*color,alpha));shapes.append(dict(points=points,rgb=color,alpha=alpha))
  for i in range(48):
   x,y=rng.uniform(-.2,1.0,2)*size;w,h=rng.uniform(.12,.58)*size,rng.uniform(.035,.22)*size
   if role=='shelf-wood':w,h=rng.uniform(.015,.06)*size,rng.uniform(.35,1.0)*size
   pts=[(int(x),int(y)),(int(x+w*.56),int(y-h*.17)),(int(x+w),int(y+h*.14)),(int(x+w*.83),int(y+h*.71)),(int(x+w*.35),int(y+h)),(int(x+w*.06),int(y+h*.58))]
   c=pal[int(rng.integers(1,5))];alpha=int(rng.integers(48,145))
   for dx,dy in [(0,0),(-size,0),(0,-size),(-size,-size),(size,0),(0,size)]:
    poly([(a+dx,b+dy) for a,b in pts],c,alpha)
  # A few large broken scumbles carry the edges; never a uniform speckle field.
  for i in range(90):
   x,y=rng.integers(0,size,2);w,h=rng.uniform(.015,.18)*size,rng.uniform(.004,.025)*size
   poly([(int(x),int(y)),(int(x+w),int(y-h*.2)),(int(x+w*.7),int(y+h)),(int(x+w*.1),int(y+h*.5))],pal[2],int(rng.integers(20,85)))
  if role in ['vault-stone','rib-lime']:
   for row in range(9):
    y=row*size/8
    for col in range(-1,6):
     x=col*size/5+(size/10 if row%2 else 0);w=size/5
     poly([(int(x),int(y)),(int(x+w),int(y+2)),(int(x+w),int(y+5)),(int(x),int(y+5))],(76,70,72),110)
     poly([(int(x),int(y)),(int(x+4),int(y)),(int(x+4),int(y+size/8)),(int(x),int(y+size/8))],(78,73,73),105)
     poly([(int(x+5),int(y+6)),(int(x+w*.8),int(y+6)),(int(x+w*.6),int(y+10)),(int(x+5),int(y+9))],pal[2],95)
  if role=='sack-canvas':
   # Broad folds plus sparse woven/stitch clues; not photo texture.
   for k in range(13):
    x=int(size*k/12);poly([(x,0),(x+7,0),(x+22,size),(x+13,size)],pal[3],55)
   for y in [34,size-34]:
    d.line([(0,y),(size,y)],fill=(*pal[3],125),width=3)
    for x in range(0,size,27):d.line([(x,y-7),(x+6,y+7)],fill=(*pal[2],145),width=3)
  if role=='shelf-wood':
   for x in [size*.18,size*.52,size*.84]:d.line([(int(x),0),(int(x+7),size)],fill=(*pal[3],85),width=2)
  out=OUT/'materials'/f'{role}.png';out.parent.mkdir(parents=True,exist_ok=True);im.save(out,compress_level=6)
  svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}"><rect width="100%" height="100%" fill="rgb{pal[0]}"/>']
  for s in shapes:svg.append('<polygon points="'+ ' '.join(f'{x},{y}' for x,y in s['points'])+'" fill="rgb'+str(tuple(s['rgb']))+'" opacity="'+str(s['alpha']/255)+'"/>')
  # JSON is the authoritative complete brush recipe; SVG broad shapes editable.
  svg.append('</svg>');(SRC/'materials').mkdir(parents=True,exist_ok=True);(SRC/'materials'/f'{role}.svg').write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n')
  dump(SRC/'materials'/f'{role}.json',dict(seed=78109+ri,role=role,resolution=[size,size],palette=pal,broadShapes=shapes,shallowDetailPolicy='Builder applies sparse mortar/stitches/grain after editable broad shapes; source code is complete recipe.',externalImageInputs=[],original=True))
def obj_export(lib,path):
 lines=['# Native x,y,h metres. Original editable bespoke assets.'];offset=1
 for key,m in lib.items():
  lines+=['o '+key];lines+=['v '+' '.join(f'{x:.8f}' for x in p) for p in m['vertices']];lines+=['vt '+' '.join(f'{x:.8f}' for x in p) for p in m['uv']];lines+=['vn '+' '.join(f'{x:.8f}' for x in p) for p in m['normals']]
  lines+=['f '+' '.join(f'{offset+i}/{offset+i}/{offset+i}' for i in t) for t in m['triangles']];offset+=len(m['vertices'])
 path.parent.mkdir(parents=True,exist_ok=True);path.write_text('\n'.join(lines)+'\n',encoding='utf-8',newline='\n')
def export(lib,comp):
 doc=json.loads((SHELL/'production.gltf').read_text(encoding='utf-8'));doc['asset']['generator']='Sewer Demons Revival / actual detailed LimeVault study'
 doc['nodes'][0]['name']=NAME;doc['buffers'][0]['uri']='../dry-masonry-vaulted-bay-v1/production.bin'
 doc['images']=[dict(uri='materials/'+r+'.png') for r in ROLES];doc['textures']=[dict(source=i,sampler=0) for i in range(len(ROLES))]
 doc['materials']=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture=dict(index=i),metallicFactor=0,roughnessFactor=.96),doubleSided=False) for i,r in enumerate(ROLES)]
 # The original three shell material indices now select room-study variants.
 doc['extras']=dict(studyId=NAME,canonicalShellUnchanged=True,sourceEffectsImplemented=False,nativeFrame='x,y,h metres',nativeToGltf='(x,h,-y), determinant+1 exactly once')
 blob=bytearray()
 def acc(data,typ,component):
  while len(blob)%4:blob.append(0)
  a=np.asarray(data,dtype='<f4' if component==5126 else '<u4');start=len(blob);blob.extend(a.tobytes());bv=len(doc['bufferViews']);doc['bufferViews'].append(dict(buffer=1,byteOffset=start,byteLength=a.nbytes))
  rec=dict(bufferView=bv,componentType=component,count=len(a),type=typ)
  if typ=='VEC3':rec.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  doc['accessors'].append(rec);return len(doc['accessors'])-1
 assetids={}
 for key,m in lib.items():
  p=np.array(m['vertices'])[:,[0,2,1]]*[1,1,-1];n=np.array(m['normals'])[:,[0,2,1]]*[1,1,-1]
  pr=dict(attributes=dict(POSITION=acc(p,'VEC3',5126),NORMAL=acc(n,'VEC3',5126),TEXCOORD_0=acc(m['uv'],'VEC2',5126)),indices=acc(np.array(m['triangles']).reshape(-1),'SCALAR',5125),material=ROLES.index(m['material']))
  assetids[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[pr]))
 for ins in comp['instances']:
  a=ins['yawRad'];x,y,h=ins['position'];node=dict(name=ins['instanceId'],mesh=assetids[ins['assetId']],translation=[x,h,-y],rotation=[0,math.sin(a/2),0,math.cos(a/2)],extras=dict(assetId=ins['assetId'],collisionTreatment=ins['collisionTreatment'],restsOn=ins['restsOn']))
  doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
 (OUT/'contents.bin').write_bytes(blob);doc['buffers'].append(dict(uri='contents.bin',byteLength=len(blob)));dump(OUT/'room.gltf',doc)
def build():
 for p in [SRC,OUT,DOC]:p.mkdir(parents=True,exist_ok=True)
 paint();dense=library(True);prod=library(False);comp=composition()
 dump(SRC/'dense-assets.json',dict(frame='native x,y,h metres',assets=dense));obj_export(dense,SRC/'dense-assets.obj')
 dump(OUT/'asset-library.json',dict(frame='native x,y,h metres',assets=prod));obj_export(prod,OUT/'production-assets.obj')
 dump(SRC/'composition.json',comp);export(prod,comp)
 records=[]
 for k,p in prod.items():records.append(dict(assetId=k,sourceTriangles=len(dense[k]['triangles']),productionTriangles=len(p['triangles']),instances=sum(x['assetId']==k for x in comp['instances']),material=p['material'],bounds=p['bounds']))
 dump(OUT/'complexity.json',dict(assets=records,sourceTriangles=sum(x['sourceTriangles'] for x in records),productionUniqueTriangles=sum(x['productionTriangles'] for x in records),productionInstancedTriangles=sum(x['productionTriangles']*x['instances'] for x in records),shellTriangles=2196,policy='Real curved sampling reduction only. Flat shelf members unchanged; no quota subdivision. Bones/curved bags measured independently.'))
 print(json.dumps(dict(assets=len(prod),instances=len(comp['instances']),productionUniqueTriangles=sum(x['productionTriangles'] for x in records))))
if __name__=='__main__':build()
