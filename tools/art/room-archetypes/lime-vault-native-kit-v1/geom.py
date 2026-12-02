"""Original measured mesh construction; flat faces kept, curved samples reduced."""
import math,copy
import numpy as np
def bounds(v):
 a=np.asarray(v,float);return dict(min=dict(zip(['x','y','h'],a.min(0).tolist())),max=dict(zip(['x','y','h'],a.max(0).tolist())))
def normalise(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-14)
def mesh(name,v,tri,material,uv=None,normals=None):
 v=np.asarray(v,float);tri=np.asarray(tri,int)
 if normals is None:
  normals=np.zeros_like(v)
  for f in tri:
   n=np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[0]])
   for i in f:normals[i]+=n
  normals=normalise(normals)
 if uv is None:
  # Metric planar paint coordinates. Instance-specific offsets vary atlas selection.
  uv=np.column_stack([v[:,0]*.41+v[:,1]*.19,v[:,2]*.48+v[:,1]*.10])
 return dict(id=name,material=material,vertices=v.tolist(),normals=np.asarray(normals).tolist(),uv=np.asarray(uv).tolist(),triangles=tri.tolist(),bounds=bounds(v))
def face_mesh(name,faces,material,uv_scale=.5):
 v=[];n=[];uv=[];tri=[]
 for face in faces:
  p=np.asarray(face,float);normal=normalise(np.cross(p[1]-p[0],p[2]-p[0]));start=len(v);v.extend(p);n.extend([normal]*len(p))
  axes={0:(1,2),1:(0,2),2:(0,1)}[int(np.argmax(abs(normal)))];uv.extend(p[:,axes]*uv_scale)
  for i in range(1,len(p)-1):tri.append([start,start+i,start+i+1])
 return mesh(name,v,tri,material,uv,n)
def box(name,lo,hi,material):
 faces=[]
 for axis,sgn in [(0,-1),(0,1),(1,-1),(1,1),(2,-1),(2,1)]:
  axes=[k for k in range(3) if k!=axis];pts=[]
  for a,b in [(0,0),(1,0),(1,1),(0,1)]:
   p=np.array(lo,float);p[axis]=hi[axis] if sgn>0 else lo[axis];p[axes[0]]=hi[axes[0]] if a else lo[axes[0]];p[axes[1]]=hi[axes[1]] if b else lo[axes[1]];pts.append(p)
  if np.cross(pts[1]-pts[0],pts[2]-pts[0])[axis]*sgn<0:pts=pts[::-1]
  faces.append(pts)
 return face_mesh(name,faces,material)
def rounded_box(name,size,bevel,material,dense=False):
 # Flat face quads are unchanged. Only real quarter-cylinder/sphere bevels are sampled.
 lo=-np.array(size,float)/2;hi=-lo;lo[2]=0;hi[2]=size[2];r=min(bevel,min(size)/3);n=3 if dense else 1
 v=[];ns=[];tri=[]
 def quad(points,normals):
  st=len(v);v.extend(points);ns.extend(normals)
  a=np.asarray(points)
  if np.cross(a[1]-a[0],a[2]-a[0])@np.mean(normals,axis=0)<0:tri.extend([[st,st+2,st+1],[st,st+3,st+2]])
  else:tri.extend([[st,st+1,st+2],[st,st+2,st+3]])
 for axis in range(3):
  axes=[k for k in range(3) if k!=axis]
  for sgn in [-1,1]:
   pts=[];normal=np.eye(3)[axis]*sgn
   for a,b in [(0,0),(1,0),(1,1),(0,1)]:
    p=(lo+hi)/2;p[axis]=hi[axis] if sgn>0 else lo[axis];p[axes[0]]=hi[axes[0]]-r if a else lo[axes[0]]+r;p[axes[1]]=hi[axes[1]]-r if b else lo[axes[1]]+r;pts.append(p)
   quad(pts,[normal]*4)
  for s1 in [-1,1]:
   for s2 in [-1,1]:
    for j in range(n):
     pts=[];norm=[]
     for t,u in [(j/n,0),((j+1)/n,0),((j+1)/n,1),(j/n,1)]:
      a=t*math.pi/2;nn=np.zeros(3);nn[axes[0]]=s1*math.cos(a);nn[axes[1]]=s2*math.sin(a)
      p=(lo+hi)/2;p[axis]=hi[axis]-r if u else lo[axis]+r
      for ax,ss in zip(axes,[s1,s2]):p[ax]=hi[ax]-r if ss>0 else lo[ax]+r
      pts.append(p+r*nn);norm.append(nn)
     quad(pts,norm)
 for sx in [-1,1]:
  for sy in [-1,1]:
   for sz in [-1,1]:
    centre=np.array([hi[k]-r if ss>0 else lo[k]+r for k,ss in enumerate([sx,sy,sz])])
    for j in range(n):
     for k in range(n):
      pts=[];norm=[]
      for a,b in [(j/n,k/n),((j+1)/n,k/n),((j+1)/n,(k+1)/n),(j/n,(k+1)/n)]:
       theta=a*math.pi/2;phi=b*math.pi/2;nn=np.array([sx*math.cos(theta)*math.cos(phi),sy*math.sin(theta)*math.cos(phi),sz*math.sin(phi)])
       pts.append(centre+r*nn);norm.append(nn)
      # Degenerate tip triangles are dropped later.
      quad(pts,norm)
 good=[f for f in tri if np.linalg.norm(np.cross(np.array(v[f[1]])-v[f[0]],np.array(v[f[2]])-v[f[0]]))>1e-12]
 return mesh(name,v,good,material,normals=ns)
def chipped_stone(name,size,bevel,material,dense=False,variant=0):
 # Real eroded planar relief and rounded/chipped edges; no subdivided flat quota faces.
 size=np.array(size,float);lo=-size/2;hi=-lo;lo[2]=0;hi[2]=size[2];n=7 if dense else 4
 v=[];tri=[];uv=[]
 for axis in range(3):
  aa=[k for k in range(3) if k!=axis]
  for sign in [-1,1]:
   start=len(v)
   for j in range(n+1):
    for i in range(n+1):
     point=lo.copy();point[axis]=hi[axis] if sign>0 else lo[axis]
     point[aa[0]]=lo[aa[0]]+(hi[aa[0]]-lo[aa[0]])*i/n
     point[aa[1]]=lo[aa[1]]+(hi[aa[1]]-lo[aa[1]])*j/n
     core=np.maximum(lo+bevel,np.minimum(hi-bevel,point));delta=point-core
     normal=normalise(delta);q=core+normal*bevel
     field=.005+.004*math.sin(q[0]*19+q[1]*13+variant)*math.cos(q[2]*23+variant*.3)+.007*max(0,math.sin(q[0]*37-q[1]*11+q[2]*31+variant))
     field=min(field,float(min(size))*.18)
     if q[2]<lo[2]+1e-9:field=0
     q-=normal*field
     v.append(q);uv.append([point[aa[0]]*.65,point[aa[1]]*.65])
   for j in range(n):
    for i in range(n):
     a=start+j*(n+1)+i;b=a+1;c=b+n+1;d=a+n+1
     test=np.cross(np.array(v[b])-v[a],np.array(v[c])-v[a])
     tri.extend([[a,b,c],[a,c,d]] if test[axis]*sign>0 else [[a,c,b],[a,d,c]])
 return weld_normals(mesh(name,v,tri,material,uv))

def tube(name,points,radius,material,dense=False,n=None):
 points=np.asarray(points,float);n=n or (12 if dense else 7);v=[];uv=[];tri=[]
 for j,p in enumerate(points):
  t=normalise(points[min(j+1,len(points)-1)]-points[max(j-1,0)]);ref=np.array([0,0,1.]) if abs(t[2])<.95 else np.array([1.,0,0]);u=normalise(np.cross(t,ref));w=np.cross(t,u)
  for i in range(n+1):
   a=2*math.pi*i/n;v.append(p+radius*(math.cos(a)*u+math.sin(a)*w));uv.append([i/n,j/max(1,len(points)-1)])
 for j in range(len(points)-1):
  for i in range(n):
   a=j*(n+1)+i;b=a+1;c=b+n+1;d=a+n+1;tri.extend([[a,b,c],[a,c,d]])
 for end,rev in [(0,True),((len(points)-1)*(n+1),False)]:
  ci=len(v);v.append(points[0] if rev else points[-1]);uv.append([.5,.5])
  for i in range(n):tri.append([ci,end+i+1,end+i] if rev else [ci,end+i,end+i+1])
 return mesh(name,v,tri,material,uv)
def sheet(name,fn,nu,nv,material,holes=None):
 v=[];uv=[];tri=[]
 for j in range(nv+1):
  for i in range(nu+1):v.append(fn(i/nu,j/nv));uv.append([i/nu,j/nv])
 for j in range(nv):
  for i in range(nu):
   if holes and holes((i+.5)/nu,(j+.5)/nv):continue
   a=j*(nu+1)+i;b=a+1;c=b+nu+1;d=a+nu+1;tri.extend([[a,b,c],[a,c,d]])
 return mesh(name,v,tri,material,uv)
def transform(m,pos=(0,0,0),yaw=0,name=None):
 m=copy.deepcopy(m);c,s=math.cos(yaw),math.sin(yaw);r=np.array([[c,-s,0],[s,c,0],[0,0,1]])
 m['vertices']=(np.array(m['vertices'])@r.T+pos).tolist();m['normals']=(np.array(m['normals'])@r.T).tolist();m['bounds']=bounds(m['vertices'])
 if name:m['id']=name
 return m
def weld_normals(m):
 v=np.array(m['vertices']);groups={}
 for i,p in enumerate(v):groups.setdefault(tuple(np.rint(p*1e8).astype(int)),[]).append(i)
 ns=np.array(m['normals'])
 for ids in groups.values():
  n=normalise(ns[ids].sum(0));ns[ids]=n
 m['normals']=ns.tolist();return m
def weighted_bag(name,size,variant,dense):
 # A loaded sewn envelope: low shoulders, diagonal tucks and a folded-over seam.
 w,d,h=size;nu=42 if dense else 24;nv=28 if dense else 16
 def top(u,v):
  x=(u-.5)*w*(.94-.10*abs(2*v-1)**3);y=(v-.5)*d
  z=h*(.59+.31*math.sin(math.pi*u)*math.sin(math.pi*v))*(1-.20*(v-.5))
  z-=.075*math.exp(-((u+.25*v-.57)/.10)**2)*math.sin(math.pi*v)
  z+=.020*math.sin(u*13+v*6+variant)*math.sin(math.pi*u)*math.sin(math.pi*v)
  x+=.035*math.sin(v*4+variant)*math.sin(math.pi*u)
  return np.array([x,y,z])
 parts=[sheet(name+'.top',top,nu,nv,'sack-cloth')]
 for edge in range(4):
  def fn(u,t,edge=edge):
   if edge==0:p=top(u,0);normal=np.array([0,-1,0])
   elif edge==1:p=top(1,u);normal=np.array([1,0,0])
   elif edge==2:p=top(1-u,1);normal=np.array([0,1,0])
   else:p=top(0,1-u);normal=np.array([-1,0,0])
   base=p.copy();base[0]*=.94;base[1]*=.94;base[2]=0
   point=base*(1-t)+p*t
   tuck=.065*math.exp(-((u-.32-.15*t)/.13)**2)*math.sin(math.pi*t)
   point+=normal*(.035*math.sin(math.pi*t)-tuck)
   point[2]+=.016*math.sin(u*17+t*8+variant)*math.sin(math.pi*t)*math.sin(math.pi*u)
   return point
  m=sheet(name+'.side'+str(edge),fn,nu,nv,'sack-cloth');parts.append(m)
 # Flat underside is a constant polygon fan, not a dense flat grid.
 poly=[(top(u,v)*[.94,.94,0]).tolist() for u,v in [(0,0),(1,0),(1,1),(0,1)]]
 parts.append(mesh(name+'.base',poly,[[0,2,1],[0,3,2]],'sack-cloth',[[0,0],[1,0],[1,1],[0,1]]))
 def flap(u,v):
  point=top(u,.72+.26*v);point[1]+=.045*math.sin(math.pi*v);point[2]+=.045*math.sin(math.pi*v)+.008
  point[0]+=.018*math.sin(u*17+variant)*v
  return point
 parts.append(sheet(name+'.folded-seam',flap,nu,8,'sack-cloth'))
 return join(name,parts,'sack-cloth',smooth=True)
def join(name,parts,material=None,smooth=False):
 v=[];uv=[];ns=[];tri=[]
 for p in parts:
  off=len(v);v+=p['vertices'];uv+=p['uv'];ns+=p['normals'];tri += [[off+i for i in f] for f in p['triangles']]
 m=mesh(name,v,tri,material or parts[0]['material'],uv,None)
 return weld_normals(m) if smooth else m
def loose_cloth(name,width,length,variant,dense):
 n=52 if dense else 28
 def fn(u,v):
  x=(u-.5)*width;y=(v-.5)*length
  z=.012+.10*math.exp(-((u-.68)/.13)**2)*math.sin(v*math.pi)**2
  z+=.07*math.exp(-((v-.3)/.10)**2)*(math.sin(u*math.pi)**2)
  x+=.10*math.sin(v*4+variant)*math.sin(u*math.pi)
  # One end curls back into a folded-over flap, with a torn asymmetric edge.
  if v>.75:
   a=(v-.75)*math.pi*2.5;y=.25*length+.1*math.sin(a);z+=.075*(1-math.cos(a))*(.3+.7*u)
  z+=.013*math.sin(u*21+v*8+variant)*math.sin(u*math.pi)*math.sin(v*math.pi)
  return [x,y,z]
 def holes(u,v):return (u<.10 and .27<v<.40) or (v>.88 and .34<u<.48 and u<.34+(v-.88)*.8)
 return sheet(name,fn,n,n//2,'rag-cloth',holes)
def burst_cloth(name,width,length,height,variant,dense):
 n=52 if dense else 28;k=24 if dense else 13;v=[];uv=[];tri=[]
 # Open horizontal sack: closed rear, ragged mouth tilted towards the aisle.
 for j in range(k+1):
  t=j/k;y=(t-.5)*length;profile=.25+.75*math.sin((.12+.88*t)*math.pi/2)
  for i in range(n+1):
   a=2*math.pi*i/n;x=math.cos(a)*width/2*profile
   z=(.5+.5*math.sin(a))*height*(1-.40*t)
   z+=.055*t**4*math.sin(3*a+variant)+.030*t**3*math.sin(7*a+1)
   x+=.055*t**3*math.sin(a*2+variant);yy=y+.065*t**5*math.cos(a*3+1)
   if math.sin(a)<-.75:z=0
   v.append([x,yy,max(0,z)]);uv.append([i/n,t])
 for j in range(k):
  for i in range(n):
   # Controlled tears reach the mouth; retain irregular flaps rather than a rigid lip.
   if j>k-3 and ((i/n>.17 and i/n<.21) or (i/n>.64 and i/n<.69)):continue
   a=j*(n+1)+i;b=a+1;c=b+n+1;d=a+n+1;tri.extend([[a,c,b],[a,d,c]])
 ci=len(v);v.append([0,-length/2,height*.22]);uv.append([.5,0])
 for i in range(n):tri.append([ci,i,i+1])
 return mesh(name,v,tri,'rag-cloth',uv)
def mound(name,width,length,height,variant,dense):
 nu=38 if dense else 22;nv=max(8,int(nu*length/width))
 def fn(u,v):
  wscale=.86+.08*math.sin(v*9+variant)+.045*math.cos(v*21+1)
  lscale=.94+.05*math.sin(u*11+variant)
  x=(u-.5)*width*wscale;y=(v-.5)*length*lscale
  edge=math.sin(math.pi*u)**1.6*math.sin(math.pi*v)**1.25
  if u in [0,1] or v in [0,1]:edge=0
  lumpy=.68+.18*math.sin(u*7+v*11+variant)+.11*math.cos(u*17-v*5)+.05*math.sin(u*31+v*22)
  return [x,y,height*edge*lumpy]
 top=sheet(name+'.surface',fn,nu,nv,'lime-powder')
 edge=[fn(i/nu,0) for i in range(nu+1)]+[fn(1,j/nv) for j in range(1,nv+1)]+[fn(i/nu,1) for i in range(nu-1,-1,-1)]+[fn(0,j/nv) for j in range(nv-1,0,-1)]
 center=[0,0,0];verts=edge+[center];n=len(edge)
 base=mesh(name+'.base',verts,[[n,(i+1)%n,i] for i in range(n)],'lime-powder')
 return join(name,[top,base],'lime-powder')

def hardened_bag(name,size,variant,dense):
 # A folded, set-in-its-load envelope with an irregular lobed section and uneven top.
 w,d,h=size;n=80 if dense else 42;layers=24 if dense else 13;v=[];uv=[];tri=[]
 rng=np.random.default_rng(900+variant)
 control=rng.uniform(-1,1,12)
 for j in range(layers+1):
  t=j/layers
  for i in range(n):
   a=2*math.pi*i/n
   # Vary the load pressure by angle; upper edges fold inward instead of meeting as a cuboid.
   rr=.80+.20*math.sin(math.pi*t)-.26*t**5
   wrinkle=.035*math.sin(6*a+t*5+variant)*math.sin(math.pi*t)+.024*math.cos(11*a-t*8)*t
   xx=math.copysign(abs(math.cos(a))**.72,math.cos(a))
   yy=math.copysign(abs(math.sin(a))**.72,math.sin(a))
   x=(w/2)*(rr+wrinkle)*xx+.045*math.sin(t*4+variant)*math.sin(math.pi*t)
   y=(d/2)*(rr+wrinkle)*yy
   z=h*t*(.91+.055*math.sin(a*3+variant)+.034*math.cos(a*7+1))
   z-=.035*math.exp(-((math.atan2(math.sin(a-.8),math.cos(a-.8)))/.3)**2)*math.sin(math.pi*t)
   v.append([x,y,z]);uv.append([i/n,t])
 for j in range(layers):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=b+n;dd=a+n;tri.extend([[a,b,c],[a,c,dd]])
 for end,rev in [(0,True),(layers*n,False)]:
  center=len(v);ring=np.array(v[end:end+n]);point=ring.mean(0)
  if not rev:point[2]-=.045
  v.append(point.tolist());uv.append([.5,.5])
  for i in range(n):tri.append([center,end+(i+1)%n,end+i] if rev else [center,end+i,end+(i+1)%n])
 return mesh(name,v,tri,'hard-lime',uv)

def crust_shroud(name,size,variant,dense):
 w,d,h=size;n=46 if dense else 26
 def fn(u,v):
  x=(u-.5)*w;y=(v-.5)*d
  shoulder=1-.16*(abs(2*u-1)**4+abs(2*v-1)**4)
  z=h*shoulder+.018*math.sin(u*17+v*11+variant)
  if v>.64:
   t=(v-.64)/.36;y=.14*d+.19*d*math.sin(t*1.8);z-=h*.55*t
  z+=.025*math.sin(u*22+variant)*v**4
  return [x,y,max(.005,z)]
 def holes(u,v):return (v>.83 and .18<u<.25) or (v>.91 and .63<u<.76)
 return sheet(name,fn,n,n//2,'rag-cloth',holes)

def earclip(poly):
 p=np.asarray(poly,float);ids=list(range(len(p)));tris=[]
 def cross(a,b):return a[0]*b[1]-a[1]*b[0]
 area=sum(cross(p[i],p[(i+1)%len(p)]) for i in range(len(p)))
 if area<0:ids=ids[::-1]
 for _ in range(len(p)**2):
  if len(ids)==3:tris.append(ids[:]);return tris
  found=False
  for j,b in enumerate(ids):
   a=ids[j-1];c=ids[(j+1)%len(ids)];ab=p[b]-p[a];ac=p[c]-p[a]
   if cross(ab,ac)<=1e-12:continue
   inside=False
   for i in ids:
    if i in [a,b,c]:continue
    ap=p[i]-p[a];den=cross(ab,ac);u=cross(ap,ac)/den;v=cross(ab,ap)/den
    if u>=-1e-10 and v>=-1e-10 and u+v<=1+1e-10:inside=True;break
   if inside:continue
   tris.append([a,b,c]);ids.pop(j);found=True;break
  if not found:raise ValueError('Non-simple polygon')
 raise ValueError('Triangulation limit')
def floor_mesh():
 poly=[[-1.8,-6],[1.8,-6],[1.8,6],[.675,6],[.675,6.25],[-.675,6.25],[-.675,6],[-1.8,6],[-1.8,-4.125],[-2.05,-4.125],[-2.05,-5.475],[-1.8,-5.475]]
 triangles=earclip(poly);v=[[x,y,0] for x,y in poly]+[[x,y,-.16] for x,y in poly];tri=triangles+[[a+len(poly),c+len(poly),b+len(poly)] for a,b,c in triangles]
 for i in range(len(poly)):
  j=(i+1)%len(poly);tri.extend([[i,j+len(poly),j],[i,i+len(poly),j+len(poly)]])
 m=mesh('floor.finite-study',v,tri,'floor-stone');m['uv']=[[(p[0]+1.8)/3.6,(p[1]+6)/12] for p in v]
 return m

# Retained original arch construction; new native measurements are explicit.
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
