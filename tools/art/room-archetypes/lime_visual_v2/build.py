"""Separately measured LimeVault visual revision. No canonical/native/source change."""
from pathlib import Path
import math,json,hashlib,copy,struct
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from common import *
from geom import *
MATS=['wall-stone','arch-stone','floor-stone','shelf-wood','rust-iron','sack-cloth','rag-cloth','hard-lime','lime-powder','bone-ivory','door-wood']
def stable(name):return int(hashlib.sha256(name.encode()).hexdigest()[:8],16)
def join_parts(name,parts,mat):return join(name,parts,mat)
def extrude(name,poly,z0,z1,mat):
 top=earclip(poly);v=[[x,y,z0] for x,y in poly]+[[x,y,z1] for x,y in poly];n=len(poly);tri=[[a,c,b] for a,b,c in top]+[[a+n,b+n,c+n] for a,b,c in top]
 for i in range(n):j=(i+1)%n;tri.extend([[i,j,j+n],[i,j+n,i+n]])
 return mesh(name,v,tri,mat)
def arch_stone(name,y0,y1,a,b,r,base,rise,thickness,mat,subdiv=3):
 v=[];uv=[];tri=[];ns=[]
 # Curved inner/outer faces with analytic normals, hard mortar/end edges.
 for outer in [False,True]:
  rr=r+(thickness if outer else 0);hh=rise+(thickness if outer else 0);st=len(v)
  for yy in [y0,y1]:
   for j in range(subdiv+1):
    t=a+(b-a)*j/subdiv;v.append([rr*math.cos(t),yy,base+hh*math.sin(t)]);uv.append([yy*.33,t*.55])
    normal=normalise(np.array([math.cos(t)/rr,0,math.sin(t)/hh]));ns.append(normal if outer else -normal)
  for j in range(subdiv):
   aa=st+j;bb=aa+1;cc=bb+subdiv+1;dd=aa+subdiv+1
   if outer:tri.extend([[aa,cc,bb],[aa,dd,cc]])
   else:tri.extend([[aa,bb,cc],[aa,cc,dd]])
 faces=[]
 for yy in [y0,y1]:
  for j in range(subdiv):
   t=a+(b-a)*j/subdiv;u=a+(b-a)*(j+1)/subdiv
   faces.append([[r*math.cos(t),yy,base+rise*math.sin(t)],[(r+thickness)*math.cos(t),yy,base+(rise+thickness)*math.sin(t)],[(r+thickness)*math.cos(u),yy,base+(rise+thickness)*math.sin(u)],[r*math.cos(u),yy,base+rise*math.sin(u)]])
 for t in [a,b]:faces.append([[r*math.cos(t),y0,base+rise*math.sin(t)],[r*math.cos(t),y1,base+rise*math.sin(t)],[(r+thickness)*math.cos(t),y1,base+(rise+thickness)*math.sin(t)],[(r+thickness)*math.cos(t),y0,base+(rise+thickness)*math.sin(t)]])
 surface=mesh(name+'.curved',v,tri,mat,uv,ns)
 centre=np.array([r*math.cos((a+b)/2),(y0+y1)/2,base+rise*math.sin((a+b)/2)])
 oriented=[]
 for face in faces:
  p=np.array(face)
  if np.cross(p[1]-p[0],p[2]-p[0])@(p.mean(0)-centre)<0:p=p[::-1]
  oriented.append(p)
 end=face_mesh(name+'.ends',oriented,mat,.33)
 # Keep analytic inner normals rather than recomputing them on flat chords.
 off=len(surface['vertices']);surface['vertices']+=end['vertices'];surface['uv']+=end['uv'];surface['normals']+=end['normals'];surface['triangles'] += [[i+off for i in f] for f in end['triangles']];surface['id']=name;surface['bounds']=bounds(surface['vertices']);return surface
def architecture(dense):
 result={'floor.finite-study':floor_mesh()};n=18;curve_samples=6 if dense else 3
 # Continuous longitudinal vault with narrow dry mortar joints; actual stone wedges.
 for k in range(n):
  offset=.38 if k%2 else 0
  edges=sorted(set([-6.25,6.25]+[round(-6.25+offset+i*.78,5) for i in range(18) if -6.25<-6.25+offset+i*.78<6.25]))
  for bay,(ya,yb) in enumerate(zip(edges,edges[1:])):
   if yb-ya<.05:continue
   a=k*math.pi/n+.003;b=(k+1)*math.pi/n-.003
   m=arch_stone(f'vault.{bay}.{k:03d}',ya+.01,yb-.01,a,b,1.8,2.85,1.40,.25,'wall-stone',curve_samples);result[m['id']]=m
 # Continuous mortar backing closes all joints; it supplies no floor.
 for k in range(18):
  m=arch_stone(f'vault.mortar.{k}',-6.25,6.25,k*math.pi/18,(k+1)*math.pi/18,1.815,2.85,1.415,.25,'mortar',curve_samples);result[m['id']]=m
 for side in [-1,1]:
  spans=[(-6.25,6.25)] if side>0 else [(-6.25,-5.475),(-4.125,6.25)]
  for j,(a,b) in enumerate(spans):
   lo=[1.815,a,0] if side>0 else [-2.075,a,0];hi=[2.075,b,2.85] if side>0 else [-1.815,b,2.85]
   m=box(f'wall.mortar.{side}.{j}',lo,hi,'mortar');result[m['id']]=m
 # Lower walls; the side-return opening is cut in the actual left-wall geometry.
 for side in [-1,1]:
  for row in range(6):
   h0=row*.475+.008;h1=h0+.457;offset=.40*(row%2)
   edges=sorted(set([-6.,6.]+[round(-6+offset+i*.82,5) for i in range(16) if -6<-6+offset+i*.82<6]))
   for j,(ya,yb) in enumerate(zip(edges,edges[1:])):
    spans=[(ya,yb)]
    if side<0:spans=[(a,b) for a,b in [(ya,min(yb,-5.475)),(max(ya,-4.125),yb)] if b-a>.025]
    for si,(a,b) in enumerate(spans):
     name=f'wall.{side}.{row}.{j}.{si}';size=[.25,b-a-.014,h1-h0]
     if size[1]<=0:continue
     m=chipped_stone(name,size,.025,'wall-stone',dense,stable(name)%100);m=transform(m,[side*1.925,(a+b)/2,h0]);result[name]=m
 # End walls have unchanged clear new aperture parameters, not a copied old door.
 for end,y in [('near',-6.125),('far',6.125)]:
  if end=='near':
   for j in range(6):
    m=transform(rounded_box(f'end.near.{j}',[3.6,.25,.46],.015,'wall-stone',dense),[0,y,j*.475]);result[m['id']]=m
  else:
   for side in [-1,1]:
    for j in range(5):
     m=transform(rounded_box(f'end.far.jamb.{side}.{j}',[1.125,.25,.46],.015,'wall-stone',dense),[side*1.2375,y,j*.475]);result[m['id']]=m
   for k in range(12 if dense else 8):
    a=k*math.pi/(12 if dense else 8);b=(k+1)*math.pi/(12 if dense else 8)
    m=arch_stone(f'end.far.arch.{k}',6,6.25,a,b,.675,2.35,.35,.22,'arch-stone');result[m['id']]=m
   # Solid upper spandrel is above the whole2.4m lane; no new opening.
   pass
 # End spandrels close the roof and the sides above the far jambs.
 for end,y0,y1 in [('near',-6.25,-6),('far',6,6.25)]:
  xs=sorted(set([-1.8,1.8,-.675,.675]+[round(-1.8+i*.15,8) for i in range(25)]))
  for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
   xm=(x0+x1)/2
   def lower(x):
    if end=='near':return 2.84
    return 2.35+.35*math.sqrt(max(0,1-(x/.675)**2)) if abs(xm)<.675 else 2.35
   def upper(x):return 2.85+1.4*math.sqrt(max(0,1-(x/1.8)**2))
   pts=[[x0,y0,lower(x0)],[x1,y0,lower(x1)],[x1,y0,upper(x1)],[x0,y0,upper(x0)],[x0,y1,lower(x0)],[x1,y1,lower(x1)],[x1,y1,upper(x1)],[x0,y1,upper(x0)]]
   inds=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
   centre=np.mean(pts,0);faces=[]
   for f in inds:
    p=np.array(pts)[f]
    if np.cross(p[1]-p[0],p[2]-p[0])@(p.mean(0)-centre)<0:p=p[::-1]
    faces.append(p)
   m=face_mesh(f'end.{end}.spandrel.{i}',faces,'wall-stone');result[m['id']]=m
 # The side-return has a full clear1x2.4m arch, outward normal-x.
 nn=16 if dense else 10
 for k in range(nn):
  m=arch_stone(f'return.arch.{k}',-2.05,-1.8,k*math.pi/nn,(k+1)*math.pi/nn,.675,2.40,.40,.20,'arch-stone')
  # Local arch x is opening transverse(y); local extrusion y maps to world x.
  v=np.array(m['vertices']);v=v[:,[1,0,2]]*[1,-1,1];v[:,1]+=-4.8
  m['vertices']=v.tolist();ns=np.array(m['normals']);m['normals']=(ns[:,[1,0,2]]*[1,-1,1]).tolist();m['bounds']=bounds(v);result[m['id']]=m
 # Side-return upper spandrel follows the actual opening curve.
 for i in range(12):
  y0=-5.475+i*1.35/12;y1=y0+1.35/12
  z0=2.40+.40*math.sqrt(max(0,1-((y0+4.8)/.675)**2));z1=2.40+.40*math.sqrt(max(0,1-((y1+4.8)/.675)**2))
  faces=[[[-2.075,y0,z0],[-1.8,y0,z0],[-1.8,y1,z1],[-2.075,y1,z1]],[[-2.075,y0,2.86],[-2.075,y1,2.86],[-1.8,y1,2.86],[-1.8,y0,2.86]],[[-2.075,y0,z0],[-2.075,y0,2.86],[-1.8,y0,2.86],[-1.8,y0,z0]],[[-2.075,y1,z1],[-1.8,y1,z1],[-1.8,y1,2.86],[-2.075,y1,2.86]],[[-2.075,y0,z0],[-2.075,y1,z1],[-2.075,y1,2.86],[-2.075,y0,2.86]],[[-1.8,y0,z0],[-1.8,y0,2.86],[-1.8,y1,2.86],[-1.8,y1,z1]]]
  m=face_mesh('return.spandrel.'+str(i),faces,'wall-stone');result[m['id']]=m
 result['end.near.mortar']=box('end.near.mortar',[-1.8,-6.28,0],[1.8,-6.25,2.86],'mortar')
 for side in [-1,1]:
  lo=[.675,6.25,0] if side>0 else [-1.8,6.25,0];hi=[1.8,6.28,2.86] if side>0 else [-.675,6.28,2.86]
  m=box('end.far.mortar.'+str(side),lo,hi,'mortar');result[m['id']]=m
 # Thick structural ribs and weathered pier feet give a heavy foreground frame.
 for ri,y in enumerate([-3.75,-.7,2.35,5.35]):
  for k in range(n):
   m=arch_stone(f'rib.{ri}.{k:03d}',y-.12,y+.12,k*math.pi/n+.001,(k+1)*math.pi/n-.001,1.71,2.85,1.32,.30,'arch-stone',curve_samples);result[m['id']]=m
  for side in [-1,1]:
   for j in range(6):
    m=transform(chipped_stone(f'pier.{ri}.{side}.{j}',[.48,.52,.468] if ri==0 else [.30,.38,.468],.035,'arch-stone',dense,ri*19+j*3+side),[side*(1.56 if ri==0 else 1.67),y,j*.475]);result[m['id']]=m
 # Restrained thick chalked wear on the near pier is actual volume.
 for j in range(6):
  m=transform(chipped_stone('near-pier.chalk.'+str(j),[.025,.40,.34+.035*(j%2)],.006,'hard-lime',dense,j+23),[-1.307,-3.75,j*.475+.055])
  result[m['id']]=m
 return result

def crust_edge(name,dense,variant=0):
 # Separate accumulations with real gaps, irregular lobes and a few hard lip flakes.
 rng=np.random.default_rng(770+variant);parts=[]
 for i in range(2+variant):
  L=float(rng.uniform(.20,.39));W=float(rng.uniform(.17,.24))
  yy=-.45+i*.28+float(rng.uniform(-.05,.05))
  m=mound(name+'.lobe.'+str(i),W,L,float(rng.uniform(.055,.12)),i+variant,dense)
  parts.append(transform(m,[-.02,yy,0],float(rng.uniform(-.15,.15))))
  if i%2==variant%2:
   poly=[[.012,yy-L*.35],[.082,yy-L*.26],[.10,yy+L*.08],[.055,yy+L*.33],[-.018,yy+L*.2]]
   parts.append(extrude(name+'.flake.'+str(i),poly,-float(rng.uniform(.03,.085)),.035,'lime-powder'))
 return join(name,parts,'lime-powder')

def original_bone_streams():
 # Reuse exact selected c1 production accessor streams, not pre-clean source-library arrays.
 path=ROOT/'assets/room-archetypes/lime-vault-detailed-v1/room.gltf';doc=read(path);buffers=[(path.parent/b['uri']).read_bytes() for b in doc['buffers']]
 def accessor(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];n={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
  return np.frombuffer(buffers[v['buffer']],dtype='<f4' if a['componentType']==5126 else '<u4',count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],n)
 result={}
 for m in doc['meshes']:
  if not m['name'].startswith(('rat.','bird.')):continue
  p=m['primitives'][0];v=accessor(p['attributes']['POSITION'])[:,[0,2,1]]*[1,-1,1];n=accessor(p['attributes']['NORMAL'])[:,[0,2,1]]*[1,-1,1]
  result[m['name']]=mesh(m['name'],v,accessor(p['indices']).reshape(-1,3),'bone-ivory',accessor(p['attributes']['TEXCOORD_0']),n)
 return result

def assets(dense):
 a={}
 # Different cloth constructions and mass distributions. No uniformly inflated lathe family.
 for k,size in enumerate([(.84,.66,.70),(.73,.61,.55),(.91,.69,.64)]):
  m=weighted_bag('bag.weighted.'+str(k),size,k+1,dense);a[m['id']]=m
 for k in range(2):
  m=burst_cloth('bag.torn.'+str(k),.83+.06*k,.76-.08*k,.66-.12*k,k+1,dense);a[m['id']]=m
  m=mound('bag.fill.'+str(k),.63,.83,.31-.04*k,k+4,dense);a[m['id']]=m
 for k in range(2):
  m=loose_cloth('bag.empty.'+str(k),.86,.67,k+1,dense);a[m['id']]=m
 for k,size in enumerate([(.83,.64,.66),(.74,.67,.52),(.86,.66,.62)]):
  m=hardened_bag('bag.hardened.'+str(k),size,k+1,dense);a[m['id']]=m
 # A smaller tucked load fits beside a large sack without interpenetrating two large blocks.
 a['bag.tucked']=weighted_bag('bag.tucked',(.48,.53,.46),7,dense)
 a['bag.hero-open']=burst_cloth('bag.hero-open',.69,.52,.68,5,dense)
 a['bag.hero-fill']=mound('bag.hero-fill',.48,.48,.30,7,dense)
 # Useful fixed-size metal/timber parts, placed rigidly rather than scaled.
 for k,L in enumerate([1.48,1.60,1.20]):
  m=rounded_box('board.'+str(k),[.93,L,.085],.013,'shelf-wood',dense);a[m['id']]=m
 a['post.tall']=extrude('post.tall',[[-.032,-.034],[.032,-.034],[.032,-.024],[-.022,-.024],[-.022,.034],[-.032,.034]],0,2.78,'rust-iron')
 a['rail.cross']=rounded_box('rail.cross',[.84,.05,.055],.008,'rust-iron',dense)
 a['brace']=tube('brace',[[-.34,0,0],[.34,0,.50]],.018,'rust-iron',dense)
 for k in range(3):
  m=crust_edge('crust.edge.'+str(k),dense,k);a[m['id']]=m
 for k in range(5):
  m=mound('bank.'+str(k),.94+.06*k,1.55+.15*(k%3),.30+.055*k,k+2,dense);a[m['id']]=m
 a['spill.shelf']=mound('spill.shelf',.81,1.40,.10,8,dense)
 a['spill.shelf-short']=mound('spill.shelf-short',.81,1.12,.10,10,dense)
 a['spill.floor']=mound('spill.floor',.9,1.2,.14,9,dense)
 a['remains.dry-bed']=mound('remains.dry-bed',.56,.68,.045,12,dense)
 # Deliberate exact production-stream reuse; copied bytes are charged in the new buffer.
 a.update(original_bone_streams())
 return a
def place(geometry,lib):
 ins=[]
 def add(name,asset,pos,yaw=0,collision='solid',support=None):
  ins.append(dict(instanceId=name,assetId=asset,position=pos,yawRad=yaw,collisionTreatment=collision,restsOn=support))
 rng=np.random.default_rng(91007)
 # Left shelves begin beyond the side entry; right shelves come farther forward.
 for side,x,ys in [('left',-1.34,[-2.82,-1.45,.05,1.55,3.05,4.55]),('right',1.34,[-4.49,-2.88,-1.27,.34,1.95,3.56])]:
  sign=-1 if side=='left' else 1;board=0 if side=='left' else 1
  heights=[.31,1.10,2.03,2.82] if side=='left' else [.24,.91,1.78,2.43]
  for bi,y in enumerate(ys):
   for j,h in enumerate(heights):
    if side=='right' and j==3 and bi in [0,3,5]:continue
    if side=='left' and j==1 and bi==4:continue
    if side=='left' and j==3 and bi in [2,4]:continue
    hh=h+([0,.045,-.025,.02,0,-.015][bi] if j else 0)
    boardid=f'{side}.board.{bi}.{j}';add(boardid,'board.'+str(2 if side=='left' and bi==0 else board),[x,y,hh-.085],support='rack')
    if (bi*2+j)%4!=1 and not (bi==2 and j==0):add(f'{side}.crust.{bi}.{j}','crust.edge.'+str((j%2) if side=='left' and bi==0 else (bi+j)%3),[x-sign*.40,y+(.2 if bi%2 else -.22),hh+.012],0, support=boardid)
    for k,dy in enumerate([0] if side=='left' and bi==0 else [-.28,.46]):
     choice=(bi*5+j*3+k+(1 if side=='right' else 0))%10
     asset=['bag.hardened.0','bag.weighted.1','bag.torn.0','bag.hardened.2','bag.weighted.0','bag.empty.0','bag.hardened.1','bag.torn.1','bag.weighted.2','bag.empty.1'][choice]
     if side=='left' and bi==0 and j in [0,1]:asset='bag.hero-open'
     if side=='left' and j==3:asset='bag.tucked' if k==0 else 'bag.empty.0'
     if k==1:asset='bag.tucked' if (bi+j)%2==0 else 'bag.empty.1'
     a=float((rng.random()-.5)*.10);yaw=(-math.pi/2 if side=='left' else math.pi/2)+a
     if asset=='bag.hero-open':yaw=-2.14
     pos=[x+float((rng.random()-.5)*.06),y+dy,hh]
     id=f'{side}.bag.{bi}.{j}.{k}'
     vv=np.array(lib[asset]['vertices']);bottom=vv[np.abs(vv[:,2]-vv[:,2].min())<1e-7]
     c,sn=math.cos(yaw),math.sin(yaw);rr=np.array([[c,-sn],[sn,c]])
     bb=bottom[:,:2]@rr.T
     halfy=.60 if side=='left' and bi==0 else (.74 if side=='left' else .80)
     for ax,half in [(0,.465),(1,halfy)]:
      low=(x if ax==0 else y)-half+.016;high=(x if ax==0 else y)+half-.016
      if bb[:,ax].max()-bb[:,ax].min()>high-low:raise ValueError('Bag base does not fit authored shelf')
      pos[ax]=min(max(pos[ax],low-bb[:,ax].min()),high-bb[:,ax].max())
     add(id,asset,pos,yaw,support=boardid)
     if asset=='bag.hero-open':add(id+'.lime-fill','bag.hero-fill',[pos[0],pos[1],hh+.008],yaw,support=boardid)
     if asset.startswith('bag.torn.'):
      fill='bag.fill.'+asset[-1];add(id+'.lime-fill',fill,[pos[0],pos[1],hh+.015],yaw,support=boardid)
    if True:add(f'{side}.shelf-powder.{bi}.{j}','spill.shelf-short' if side=='left' and bi==0 else 'spill.shelf',[x,y,hh+.001],-.03,support=boardid)
   # Posts/diagonals are not duplicated per board; the racks are intentionally uneven.
   for yy in [y-(.55 if side=='left' and bi==0 else .70),y+(.55 if side=='left' and bi==0 else .70)]:
    for xx in [x-.38,x+.38]:add(f'{side}.post.{bi}.{yy}.{xx}','post.tall',[xx,yy,0],support='floor.finite-study')
    for j,h in enumerate(heights):
     if h>2.8:continue
     add(f'{side}.cross.{bi}.{yy}.{j}','rail.cross',[x,yy,h-.115],support='posts')
    add(f'{side}.brace.{bi}.{yy}','brace',[x,yy,.34],support='posts')
   # Dry banks join the shelf feet; rest pocket on right is deliberately unbanked.
   if not (side=='right' and bi==1):
    add(f'{side}.bank.{bi}','bank.'+str(bi%5),[sign*1.22,y,0],0,support='floor.finite-study')
 # Fallen and almost empty bags at irregular shelf feet, outside the main envelope.
 for i,(side,x,y,asset,yaw) in enumerate([('left',-1.22,-3.15,'bag.torn.1',-2.14),('right',1.27,-4.65,'bag.hardened.2',1.7),('left',-1.29,1.15,'bag.empty.1',-.4),('right',1.29,2.9,'bag.weighted.1',1.4)]):
  add('fallen.'+str(i),asset,[x,y,0],yaw,support='floor.finite-study')
  if asset.startswith('bag.torn'):add('fallen.fill.'+str(i),'bag.fill.'+asset[-1],[x,y,.005],yaw,support='floor.finite-study')
 # Static open far leaf preserves the full route; no closed-door permission.
 geometry['door.static-open']=transform(rounded_box('door.static-open',[.075,1.12,2.53],.012,'door-wood'),[-1.04,5.48,0],math.radians(42))
 for i,h in enumerate([.38,1.30,2.2]):
  geometry['door.band.'+str(i)]=transform(box('door.band.'+str(i),[-.05,-.56,h],[.05,.56,h+.05],'rust-iron'),[-1.04,5.48,0],math.radians(42))
 # Small remains remain subordinate; nesting in a new shallow bank is cosmetic only for bones.
 for group,pos,yaw in [('rat',[.86,-2.70,.008],-.35),('bird',[1.10,-2.20,.008],-.5)]:
  for key in lib:
   if key.startswith(group+'.'):add('remains.'+key,key,pos,yaw,'cosmetic','floor.finite-study')
 return ins

def paint():
 palettes={
 'wall-stone':[(120,115,105),(141,132,115),(108,110,119),(132,137,127)],
 'arch-stone':[(151,143,126),(174,162,138),(125,123,132),(148,154,138)],
 'floor-stone':[(198,192,175),(221,213,193),(179,175,180),(197,202,185)],
 'shelf-wood':[(95,80,62),(139,118,88),(114,111,116),(153,146,125)],
 'rust-iron':[(72,56,43),(123,86,51),(81,84,91),(150,126,85)],
 'sack-cloth':[(178,169,148),(211,202,177),(144,142,149),(174,184,164)],
 'rag-cloth':[(179,171,151),(213,204,178),(154,151,155),(180,188,169)],
 'hard-lime':[(201,195,176),(223,215,194),(176,170,175),(199,204,186)],
 'lime-powder':[(211,205,186),(230,223,202),(188,183,190),(210,216,198)],
 'bone-ivory':[(195,184,156),(224,211,178),(170,163,163),(192,199,176)],
 'door-wood':[(62,55,45),(103,84,56),(65,67,75),(108,105,85)],
 'mortar':[(94,89,78),(113,105,91),(82,85,91),(102,108,94)]}
 for role,pal in palettes.items():
  size=(1024,2048) if role=='floor-stone' else (1024,1024) if role in ['sack-cloth','rag-cloth','wall-stone','arch-stone'] else (512,512)
  rng=np.random.default_rng(stable(role));im=Image.new('RGB',size,pal[0]);d=ImageDraw.Draw(im,'RGBA');marks=[];W,H=size
  for i in range(36):
   x,y=rng.uniform(-.15,1.05,2)*[W,H];w,h=rng.uniform(.10,.55)*W,rng.uniform(.025,.18)*H
   if role in ['shelf-wood','door-wood']:w,h=rng.uniform(.012,.045)*W,rng.uniform(.25,.9)*H
   pts=[(int(x),int(y)),(int(x+w*.36),int(y-h*.07)),(int(x+w),int(y+h*.14)),(int(x+w*.91),int(y+h*.65)),(int(x+w*.51),int(y+h)),(int(x+w*.09),int(y+h*.61))]
   c=pal[int(rng.integers(1,4))];alpha=int(rng.integers(16,44))
   d.polygon(pts,fill=(*c,alpha));marks.append(dict(points=pts,color=c,alpha=alpha))
  # Broad asymmetric scumbles; small grains stay subordinate.
  for i in range(115):
   x,y=rng.uniform(-.05,1.05,2)*[W,H];ww,hh=rng.uniform(.025,.15)*W,rng.uniform(.01,.055)*H
   c=pal[int(rng.integers(1,4))];pts=[(int(x),int(y)),(int(x+ww*.6),int(y-hh*.12)),(int(x+ww),int(y+hh*.3)),(int(x+ww*.63),int(y+hh)),(int(x+ww*.1),int(y+hh*.74))]
   d.polygon(pts,fill=(*c,int(rng.integers(36,104))))
  for i in range(3000):
   x,y=int(rng.integers(W)),int(rng.integers(H));c=pal[int(rng.integers(4))];alpha=int(rng.integers(12,38))
   d.line([(x,y),(x+int(rng.integers(1,5)),y)],fill=(*c,alpha),width=1)
  if role in ['sack-cloth','rag-cloth']:
   # Broad edge wear and sparse thread marks; material detail follows cloth panels.
   for xx in [16,W-20]:
    d.line([(xx,0),(xx+9,H)],fill=(*pal[2],55),width=3)
    for yy in range(0,H,37):d.line([(xx-3,yy),(xx+5,yy+12)],fill=(*pal[1],90),width=2)
  # Original exported normal maps affect shading only, never support.
  hf=Image.new('L',size,128);hd=ImageDraw.Draw(hf)
  for i in range(95):
   x,y=rng.uniform(-.1,1.1,2)*[W,H];ww,hh=rng.uniform(.008,.09)*W,rng.uniform(.005,.05)*H
   pts=[(int(x),int(y)),(int(x+ww),int(y+hh*.2)),(int(x+ww*.72),int(y+hh)),(int(x+ww*.1),int(y+hh*.6))]
   hd.polygon(pts,fill=int(rng.integers(72,181)))
  hf=hf.filter(ImageFilter.GaussianBlur(1.1))
  if role in ['sack-cloth','rag-cloth']:
   hd=ImageDraw.Draw(hf)
   for yy in range(0,H,7):hd.line([(0,yy),(W,yy+2)],fill=119,width=1)
   for xx in range(0,W,7):hd.line([(xx,0),(xx+2,H)],fill=136,width=1)
  if role=='floor-stone':
   # A unique whole-room atlas of irregular, chalked flags.
   y=0
   while y<H:
    nexty=min(H,y+int(rng.integers(112,215)));x=-int(rng.integers(35,140))
    while x<W:
     xx=min(W,x+int(rng.integers(140,315)))
     poly=[(x,y+int(rng.integers(-9,10))),(xx-4,y+int(rng.integers(-9,10))),(xx-8,nexty-6),(x+5,nexty-2)]
     hd=ImageDraw.Draw(hf);hd.polygon(poly,fill=int(rng.integers(104,170)));hd.line(poly+[poly[0]],fill=75,width=3)
     d.polygon(poly,fill=(*pal[int(rng.integers(4))],int(rng.integers(20,58))));d.line(poly+[poly[0]],fill=(86,82,76,40),width=2);x=xx
    y=nexty
   dust=Image.new('RGBA',size,(0,0,0,0));dd=ImageDraw.Draw(dust)
   for side in [0,W]:
    for i in range(15):
     yy=int(rng.integers(H));ww=int(rng.integers(55,260));hh=int(rng.integers(90,310))
     dd.polygon([(side,yy-hh),(side+(-ww if side else ww),yy-hh*.5),(side+(-ww*.8 if side else ww*.8),yy+hh*.5),(side,yy+hh)],fill=(231,223,201,int(rng.integers(85,170))))
   im=Image.alpha_composite(im.convert('RGBA'),dust.filter(ImageFilter.GaussianBlur(9))).convert('RGB');d=ImageDraw.Draw(im,'RGBA')
   for i in range(72):
    x,y=rng.uniform(0,1,2)*[W,H];ww,hh=rng.uniform(.06,.23)*W,rng.uniform(.009,.045)*H
    pts=[(x,y),(x+ww*.73,y-hh*.1),(x+ww,y+hh*.4),(x+ww*.6,y+hh),(x+ww*.08,y+hh*.8)]
    d.polygon(pts,fill=(228,221,201,int(rng.integers(32,82))))
   for x,y in [(150,440),(835,710),(180,1180),(800,1550)]:
    d.polygon([(x-63,y-28),(x+52,y-34),(x+69,y+13),(x+18,y+45),(x-57,y+25)],fill=(231,224,202,72))
  h=np.asarray(hf,float)/255
  gy,gx=np.gradient(h);amount=17.0 if role in ['floor-stone','wall-stone','arch-stone','hard-lime'] else 7.0
  nn=np.dstack([-gx*amount,gy*amount,np.ones_like(h)]);nn/=np.linalg.norm(nn,axis=2,keepdims=True)
  normal=Image.fromarray(np.rint((nn*.5+.5)*255).clip(0,255).astype('uint8'),'RGB')
  outnorm=OUT/'materials'/f'{role}-normal.png';outnorm.parent.mkdir(parents=True,exist_ok=True);normal.save(outnorm,compress_level=6)
  p=OUT/'materials'/f'{role}.png';p.parent.mkdir(parents=True,exist_ok=True);im.save(p,compress_level=6)
  (SRC/'materials').mkdir(parents=True,exist_ok=True)
  svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="100%" height="100%" fill="rgb{pal[0]}"/>']
  svg+=['<polygon points="'+' '.join(f'{x},{y}' for x,y in m['points'])+'" fill="rgb'+str(tuple(m['color']))+'" opacity="'+str(m['alpha']/255)+'"/>' for m in marks];svg.append('</svg>')
  (SRC/'materials'/f'{role}.svg').write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n')
  dump(SRC/'materials'/f'{role}.json',dict(seed=stable(role),palette=pal,resolution=size,broadMarks=marks,grain='Sparse dry horizontal dabs from this complete builder; no external image source.',scope='Original room-study painterly skin; SVG broad marks and full Python recipe.'))
def export_obj(lib,path):
 lines=['# Native x,y,h metres. Original source geometry; UV/material IDs in companion JSON.'];off=1
 for k,m in lib.items():
  lines.append('o '+k);lines+=['v '+' '.join(f'{x:.9f}' for x in p) for p in m['vertices']];lines+=['vt '+' '.join(f'{x:.9f}' for x in p) for p in m['uv']];lines+=['vn '+' '.join(f'{x:.9f}' for x in p) for p in m['normals']];lines+=['f '+' '.join(f'{i+off}/{i+off}/{i+off}' for i in f) for f in m['triangles']];off+=len(m['vertices'])
 path.parent.mkdir(parents=True,exist_ok=True);path.write_text('\n'.join(lines)+'\n',encoding='utf-8',newline='\n')
def clean(m):
 v=np.array(m['vertices']);tri=np.array(m['triangles'],int)
 good=np.linalg.norm(np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]]),axis=1)>1e-12
 tri=tri[good];used=np.unique(tri);idx=np.full(len(v),-1,int);idx[used]=np.arange(len(used));m['vertices']=v[used].tolist();m['uv']=np.array(m['uv'])[used].tolist()
 normals=np.array(m['normals'])[used];normals[np.linalg.norm(normals,axis=1)<1e-8]=[0,0,1];m['normals']=normalise(normals).tolist();m['triangles']=idx[tri].tolist();m['bounds']=bounds(m['vertices']);return m
def export_gltf(architecture,lib,instances):
 mats=MATS+['mortar'];blob=bytearray()
 doc=dict(asset=dict(version='2.0',generator='Sewer Demons Revival / measured LimeVault visual v2'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=NAME,children=[])],meshes=[],buffers=[],bufferViews=[],accessors=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],images=[dict(uri=f'materials/{r}.png') for r in mats],textures=[dict(source=i,sampler=0) for i in range(len(mats))],materials=[],extras=dict(nativeFrame='x,y,h metres',nativeToGltf='(x,h,-y), determinant+1 exactly once',studyShell='new3.6x12m shell; old4x6m canonical shell and c1 source remain fixed',sourceEffectsImplemented=False))
 for i,r in enumerate(mats):
  j=len(doc['images']);doc['images'].append(dict(uri=f'materials/{r}-normal.png'));doc['textures'].append(dict(source=j,sampler=0))
  doc['materials'].append(dict(name=r,pbrMetallicRoughness=dict(baseColorTexture=dict(index=i),metallicFactor=.28 if r=='rust-iron' else 0,roughnessFactor=.96),normalTexture=dict(index=j,scale=1.0),doubleSided=r in ['rag-cloth','sack-cloth','lime-powder']))
 def acc(data,typ,component):
  while len(blob)%4:blob.append(0)
  a=np.asarray(data,dtype='<f4' if component==5126 else '<u4');offset=len(blob);blob.extend(a.tobytes());bv=len(doc['bufferViews']);doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=a.nbytes));record=dict(bufferView=bv,componentType=component,count=len(a),type=typ)
  if typ=='VEC3':record.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  doc['accessors'].append(record);return len(doc['accessors'])-1
 ids={}
 for group in [architecture,lib]:
  for k,m in group.items():
   pos=np.array(m['vertices'])[:,[0,2,1]]*[1,1,-1];normal=np.array(m['normals'])[:,[0,2,1]]*[1,1,-1]
   pr=dict(attributes=dict(POSITION=acc(pos,'VEC3',5126),NORMAL=acc(normal,'VEC3',5126),TEXCOORD_0=acc(m['uv'],'VEC2',5126)),indices=acc(np.array(m['triangles']).reshape(-1),'SCALAR',5125),material=mats.index(m['material']))
   ids[k]=len(doc['meshes']);doc['meshes'].append(dict(name=k,primitives=[pr]))
 for k,m in architecture.items():
  doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(dict(name=k,mesh=ids[k],extras=dict(sourceId=k,collisionTreatment='support' if k.startswith('floor.') else 'solid',assetId=k)))
 for i in instances:
  x,y,h=i['position'];a=i['yawRad'];doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(dict(name=i['instanceId'],mesh=ids[i['assetId']],translation=[x,h,-y],rotation=[0,math.sin(a/2),0,math.cos(a/2)],extras=dict(assetId=i['assetId'],collisionTreatment=i['collisionTreatment'],restsOn=i['restsOn'])))
 (OUT/'room.bin').write_bytes(blob);doc['buffers']=[dict(uri='room.bin',byteLength=len(blob))];dump(OUT/'room.gltf',doc)
def build():
 for p in [SRC,OUT,DOC]:p.mkdir(parents=True,exist_ok=True)
 paint();summaries={};geometries={}
 for dense in [True,False]:
  quality='source' if dense else 'production';geo=architecture(dense);lib=assets(dense);instances=place(geo,lib)
  for k,m in geo.items():
   if not k.startswith('floor.'):
    rnguv=np.random.default_rng(stable(k));m['uv']=(np.array(m['uv'])+rnguv.uniform(-2,2,2)).tolist()
  geo={k:clean(m) for k,m in geo.items()};lib={k:(m if k.startswith(('rat.','bird.')) else clean(m)) for k,m in lib.items()}
  target=SRC if dense else OUT
  dump(target/f'{quality}-architecture.json',dict(frame='native x,y,h metres',meshes=geo));dump(target/f'{quality}-assets.json',dict(frame='native x,y,h metres',meshes=lib))
  export_obj({**geo,**lib},target/f'{quality}.obj')
  summaries[quality]=dict(architecturalTriangles=sum(len(m['triangles']) for m in geo.values()),uniqueContentTriangles=sum(len(m['triangles']) for m in lib.values()),instancedContentTriangles=sum(len(lib[i['assetId']]['triangles']) for i in instances))
  if not dense:
   export_gltf(geo,lib,instances)
   dump(SRC/'composition.json',dict(schemaVersion=1,profile='artist-lime-visual-study-v2',assignmentCommit=BASE,baselineCommit=OLD,authoringCommit=None,roomId='TheLimeVault',shell=dict(widthM=3.6,lengthM=12,springM=2.85,crownM=4.25,wallThicknessM=.25,nearReturnSide='left',farOpeningWidthM=1.35,farOpeningSpringM=2.35,farOpeningCrownM=2.70,frame='native x,y,h metres; all new authored interpretation, not image measurement'),instances=instances,route=dict(waypoints=[[-1.20,-4.8,0],[0,-4.8,0],[0,-3,0],[0,2.8,0],[0,5.55,0]],widthM=1,heightM=2.4),ports=[dict(portId='study.return',sourceExitId='TheLimeVault:exit:1',targetContentId='TheChokedArch',position=[-2.05,-4.8,0],outwardNormal=[-1,0,0],approach=[-1.20,-4.8,0]),dict(portId='study.far',sourceExitId='TheLimeVault:exit:0',targetContentId='TheDeadLetterDrain',position=[0,6.25,0],outwardNormal=[0,1,0],approach=[0,5.55,0])],standingPoints=dict(hero=[-.50,-5.65,0],rest=[.48,-2.9,0],centre=[0,0,0]),sourceEffectsImplemented=False,canonicalKitChanged=False,assemblyFloorId=None,nativeFloorId=None,limits=['New study shell/ports do not inherit old bundle, native or source-entry authority.','Finite study floor alone provides support. All substantive banks/crust/sacks/racks/masonry are obstacles.','Only small preserved bones are cosmetic exclusions. No wet growth, water, source rest, HP, pickup or actors.']))
   dump(OUT/'complexity.json',dict(source=summaries['source'],production=summaries['production'],perAsset=[dict(assetId=k,triangles=len(m['triangles']),instances=sum(i['assetId']==k for i in instances),material=m['material']) for k,m in lib.items()],policy='Flat construction retained. Genuine curved cloth, hard bevels, mound silhouettes and arch samples reduced; no flat quota subdivision. Bone prototypes deliberately reused from c1 at exact geometry, with provenance recorded separately.'))
 print(json.dumps(summaries),flush=True)
if __name__=='__main__':build()
