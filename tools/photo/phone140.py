import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The phone maker's store on the corner of 양화로 140: both fronts at once from one photograph of the corner.
# u along the left front (0 at the last mullion before the bend), d out of it; the right front is the plane u = R.
from solve import *
W,H=2000,1125
L=[(219,544,862),(289,524,872),(371,508,886),(470,485,902),(590,458,920),(742,424,947),(935,379,974),(1197,320,1015)]
Q=[(1552,327,1010),(1648,392,968),(1720,436,945),(1777,475,925),(1822,503,905)]
pix=[];key=[]
for i,(x,t,b) in enumerate(L): pix+=[(x,t),(x,b)]; key+=[('l',i-7,1),('l',i-7,0)]
for i,(x,t,b) in enumerate(Q): pix+=[(x,t),(x,b)]; key+=[('r',i,1),('r',i,0)]
pix+=[(78,556),(78,840),(1921,530),(1921,880)]; key+=[('L',0,1),('L',0,0),('R',0,1),('R',0,0)]
pix=np.array(pix,float)-[W/2,H/2]
# x: camera 7, w (pane), T (top), R, c (first right mullion back), w2, le, re
def pts(x):
    w,T,R,c,w2,le,re=x[7:]; P=[]
    for k,i,h in key:
        y=T if h else 0.
        P.append((i*w,y,0.) if k=='l' else (R,y,-c-i*w2) if k=='r' else (le,y,0.) if k=='L' else (R,y,re))
    return np.array(P)
def res(x):
    p,z=proj(x[:7],pts(x)); return np.r_[(p-pix).ravel(),(x[1]-1.6)/.02,x[5]/.02,np.minimum(z,0)*1e3]
best=None
for yaw in (-.5,-.2,.1,.4):
  for f in (900,1300,1800):
    for d in (8,14):
      s=least_squares(res,[2,1.6,d,yaw,0,0,f,3,6,4,3,3,-25,-20],loss='soft_l1',f_scale=3,max_nfev=3000)
      if best is None or s.cost<best.cost: best=s
x=best.x; r=res(x)[:2*len(key)]
S=float(sys.argv[1]) if len(sys.argv)>1 else 1
print('err',round(abs(r).mean(),2),round(abs(r).max(),1),'cam',np.round(np.r_[x[:3]*S,x[3:7]],3)); print(dict(zip('w T R c w2 le re'.split(),np.round(x[7:]*S,2))))
c=x[:7]; R=x[9]
def on(n,q,**k): print(n,'  '.join('%.2f,%.2f,%.2f'%tuple(ray(c,p,W,H,**{a:b/S for a,b in k.items()})*S) for p in q))
for n,f,h in [('man',(745,1035),(745,805)),('woman',(835,1045),(840,817)),('left man',(133,925),(136,783)),('right woman',(1675,1062),(1680,820)),('green',(1812,948),(1810,793))]:
    p=ray(c,f,W,H,y=0)*S; print(n,'at',np.round(p,1),'height',round((ray(c,h,W,H,d=p[2]/S)*S)[1],2))
on('door post foot/head',[(1200,1010),(1198,610)],d=0)
on('brow bottom/top, gap top at left d=0',[(935,379),(935,325),(600,456),(600,410),(1190,322),(1180,258)],d=0)
for D in (0,1,1.6,2.2): on('slab edge bottom/top left d=%.1f'%D,[(660,322),(655,286),(1255,178),(1255,82),(40,535),(40,500)],d=D)
for D in (0,1,1.6,2.2): on('slab right u=R+%.1f'%D,[(1560,180),(1562,85),(1900,440),(1905,420)],u=R*S+D)
for D in (0,1,1.6): on('fins d=%.1f'%D,[(590,300),(655,285),(738,255),(815,230),(905,195),(1010,160),(1125,115),(1240,80)],d=D)
on('notch inner y=7',[(1355,225),(1255,178),(1560,180)],y=7/1.0)
