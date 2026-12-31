import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from solve import *
import numpy as np, math
# frame of the cut face (map corner C=(-85.25,72.9)->D=(-85.05,77.2)): u along, left face goes back at angle. Both street faces are ~ +-47 deg off it.
# seen from outside: cut face a=(?)...  left face in the photo = L, right = R. angles of map: cut dir 87.3, one 46.7 (40.6 off), other 139.7 (52.4 off)
W,H=1024*3,682*3
J=lambda x,y:(x*1.08+540,y*1.08+90)
def run(aL,aR,w0=None):
  # left face: from u=0 going to u=-s*cos(aL), d=-s*sin(aL); right face from u=w
  sL=lambda s:(-s*math.cos(aL),-s*math.sin(aL)); 
  names={}
  obs=[]
  # custom param residual
  pts=[ # face, s-name, y-name, px
  ('C','0','top',(832,45)),('C','w','top',(1152,45)),('C','0','y7',(832,352)),('C','w','y7',(1152,352)),('C','0','y6',(832,470)),('C','w','y6',(1152,470)),('C','0','y5',(832,778)),('C','w','y5',(1152,780)),('C','0','y4',(832,900)),('C','w','y4',(1152,900)),('C','0','y3',(828,1210)),('C','w','y3',(1155,1210)),
  ('L','l1','top',(692,115)),('L','l3','top',(458,235)),('L','l5','top',(262,325)),('L','l8','top',(55,425)),
  ('L','l1','y7',(692,400)),('L','l3','y7',(460,495)),('L','l5','y7',(262,562)),('L','l8','y7',(58,652)),
  ('L','l1','y4',(692,915)),('L','l3','y4',(460,965)),('L','l5','y4',(265,1012)),
  ('L','l1','y3',(690,1225)),('L','l8','y3',(75,1290)),
  ('L','0','y2',(822,1330)),('L','l8','y2',(85,1375)),
  ('R','r2','top',(1368,170)),('R','r3','top',(1470,220)),('R','r4','top',(1570,268)),('R','r8','top',(1955,475)),
  ('R','r1','y7',(1255,392)),('R','r3','y7',(1473,490)),('R','r8','y7',(1955,692)),
  ('R','r1','y6',(1257,510)),('R','r3','y6',(1475,592)),
  ('R','r1','y4',(1257,908)),('R','r3','y4',(1475,955)),
  ('R','0','y3',(1160,1210)),('R','0','y2',(1165,1332)),
  ('C','door0','y1',(900,1385)),('C','door1','y1',(1082,1385)),
  ]
  ns=sorted({n for p in pts for n in p[1:3] if n!='0'})
  pix=np.array([J(*p[3]) for p in pts])-[W/2,H/2]
  def P(x):
    v=dict(zip(ns,x[7:])); v['0']=0
    out=[]
    for f,s,y,_ in pts:
      q=v[s]
      if f=='C': out.append((q,v[y],0))
      elif f=='L': a,b=sL(q); out.append((a,v[y],b))
      else: out.append((v['w']+q*math.cos(aR),v[y],-q*math.sin(aR)))
    return np.array(out)
  def res(x):
    p,z=proj(x[:7],P(x)); r=(p-pix).ravel(); r=np.where(np.isfinite(r),r,1e4)
    v=dict(zip(ns,x[7:]))
    return np.r_[r,(x[1]-1.6)/.05,x[5]/.02,(v['l8']-13.3)/.1,(x[2]-24)/8,np.minimum(z,0)*1e3]
  v0={'w':2.8,'top':13.6,'y7':14,'y6':13,'y5':10,'y4':9,'y3':6,'y2':4.4,'y1':3.5,'door0':1,'door1':3.3}
  for i in range(1,9): v0[f'l{i}']=1.5*i; v0[f'r{i}']=1.6*i
  best=None
  for f in (2500,4000):
    x0=np.r_[[2.1,1.6,25,0,.25,0,f],[v0[n] for n in ns]]
    s=least_squares(res,x0,x_scale=np.r_[1,1,3,.1,.1,.02,300,np.ones(len(ns))],loss='soft_l1',f_scale=3,max_nfev=3000)
    if best is None or s.cost<best.cost: best=s
  return best,dict(zip(ns,best.x[7:])),ns,res,len(pts)
B=None
for aL,aR in ((40.6,52.4),(52.4,40.6),(45,45)):
  s,v,ns,res,n=run(math.radians(aL),math.radians(aR)); e=np.abs(res(s.x)[:2*n]).mean(); print(aL,aR,'err',round(e,2))
  if B is None or e<B[0]: B=(e,s,v,aL,aR)
e,s,v,aL,aR=B; c=s.x[:7]; print('best',aL,aR,'cam',np.round(c,3),'vfov',2*math.degrees(math.atan(H/2/c[6]))); print({k:round(float(q),2) for k,q in v.items()})

r=res(s.x)[:2*n].reshape(-1,2); print(np.round(np.abs(r).max(1)).astype(int))
def plane(f):
  al=math.radians(aL if f=='L' else aR)
  if f=='C': return np.array([0,0,0.]),np.array([1,0,0.]),np.array([0,0,1.])
  if f=='L': return np.array([0,0,0.]),np.array([-math.cos(al),0,-math.sin(al)]),np.array([-math.sin(al),0,math.cos(al)])
  return np.array([v['w'],0,0.]),np.array([math.cos(al),0,-math.sin(al)]),np.array([math.sin(al),0,math.cos(al)])
def R(name,f,q,off=0):
  px=J(*q); o,t,nn=plane(f); 
  p1=ray(c,px,W,H,d=0.123); C=np.array(c[:3]); D=p1-C; k=((o-C)@nn+off)/(D@nn); P=C+D*k; print(f'{name:14s} {f} s {(P-o)@t:6.2f} y {P[1]:5.2f}')
for n,f,q in [('white top C','C',(832,-90)),('white L end top','L',(45,290)),('white L end bot','L',(55,425)),('white R end top','R',(1965,372)),('white R bot','R',(1955,475)),
 ('mull','L',(692,300)),('mull','L',(572,320)),('mull','L',(460,360)),('mull','L',(357,390)),('mull','L',(262,430)),('mull','L',(174,470)),('mull','L',(92,520)),('end','L',(57,560)),
 ('mull','R',(1255,300)),('mull','R',(1368,300)),('mull','R',(1470,350)),('mull','R',(1570,400)),('mull','R',(1660,450)),('mull','R',(1742,480)),('mull','R',(1818,520)),('mull','R',(1888,560)),('end','R',(1957,600)),
 ('greenA l','L',(285,1100)),('greenA r','L',(347,1100)),('greenB','L',(787,1050)),('greenB2','L',(800,1050)),('greenC','R',(1177,1050)),('greenC2','R',(1190,1050)),
 ('top green l','L',(345,400)),('top green l2','L',(290,420)),
 ('sign L','L',(335,1300)),('sign R','L',(690,1290)),('sign cap t','L',(520,1275)),('sign cap b','L',(520,1318)),('logo t','L',(442,1270)),('logo b','L',(442,1332)),
 ('sign2 L','R',(1505,1300)),('sign2 R','R',(1768,1310)),('cap t','R',(1660,1298)),('cap b','R',(1660,1335)),
 ('neon L','L',(425,1150)),('neon R','L',(730,1140)),('neon t','L',(580,1105)),('neon b','L',(580,1190)),
 ('door L','C',(903,1500)),('door R','C',(1080,1500)),('door band t','C',(990,1385)),('door band b','C',(990,1418)),
 ('band L top','L',(822,1230)),('ground','C',(990,1610)),
 ('green top C l','C',(898,200)),('green top C r','C',(1075,200)),('C green top','C',(990,68))]: R(n,f,q)
from view import view; import json
# corner cut as built (corner.ts): between C0 and C1
A0,A1,B0,B1=[np.array(p) for p in ([-94.15,63.45],[-85.25,72.9],[-85.05,77.2],[-94.65,85.35])]
a,b,cc,dd=A1[0]-A0[0],A1[1]-A0[1],B1[0]-B0[0],B1[1]-B0[1]; t=((B0[0]-A0[0])*dd-(B0[1]-A0[1])*cc)/(a*dd-b*cc); X=A0+np.array([a,b])*t
C0=X+(A1-X)*.637; C1=X+(B0-X)*.637
print('cut',np.linalg.norm(C0-C1)); print('VIEW',json.dumps({"name":"olive",**view(c,C1,C0,H)})); print('VIEW2',json.dumps({"name":"olive2",**view(c,C0,C1,H)}))
