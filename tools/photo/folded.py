import sys
# The folded net (와우산로 83) and the arched stone building beside it (와우산로 81) from three photographs at once:
# one from across the street, high up, two from its pavements. All have their uprights upright (a shifted
# lens), so a camera is x, y, z, yaw, f and the horizon's row. The stone building stands on the map's own
# outline, its crown at the height the map gives (30.4 m, which also gives a parked lorry its two metres); the net's corners, all heights and the leg's foot are found. World frame as the game's, y from the
# pavement at the net's door.
import numpy as np
from scipy.optimize import least_squares
G={'AL':(-197.9,624.7),'AR':(-193.8,609.7),'WL':(-196.3,609.0),'WR':(-194.1,601.3)}  # stone front, its wing's front
PW={**G,'E0':(-192.8,600.7),'E1':(-189.0,588.8),'N':(-200.9,585.1),'S':(-198.5,602.5),'HL':(-194,600),'HR':(-193,597)}
SIG={'AL':.6,'AR':.6,'WL':.6,'WR':.6,'E0':4.,'E1':4.,'N':6.,'S':4.,'HL':4.,'HR':4.}
names=list(PW)
# x-only sightings of uprights, then points: (photo, px, py, a, b, s, level) at a + s(b-a)
V=[(0,347,'AL'),(0,612,'AR'),(0,627,'WL'),(0,750,'WR'),(0,762,'E0'),(0,1031,'E1'),(1,72,'AL'),(1,249,'AR'),(1,296,'E0'),(1,621,'E1'),(2,272,'AR'),(2,378,'WR'),(2,585,'E0'),(2,774,'E1')]
K=[(0,762,388,0,'top'),(0,1031.6,388.8,1,'top'),(0,762,580,0,'j5'),(0,1031,580,1,'j5'),(0,762,746,0,'j3'),(0,1031,746,1,'j3'),(0,898,580,.5,'j5'),(0,897,746,.5,'j3'),(0,830,496,.25,'j6'),(0,965,496,.75,'j6'),
(0,830,663,.25,'j4'),(0,965,663,.75,'j4'),(0,965,828,.75,'j2'),
(1,618,197,1,'top'),(1,296,425,0,'top'),(1,294,699,0,'j5'),(1,623,565,1,'j5'),(1,623,862,1,'j3'),(1,535,445,.75,'j6'),(1,367,540,.25,'j6'),(1,437,625,.5,'j5'),(1,527,736,.75,'j4'),(1,364,800,.25,'j4'),(1,436,900,.5,'j3'),
(1,526,1016,.75,'j2'),(1,362,1040,.25,'j2'),(1,437,1187,.5,'j1'),(0,838,988,'foot','zero'),(1,370,1300,'foot','zero'),
(2,585,246,0,'top'),(2,774,482,1,'top'),(2,586,572,0,'j5'),(2,642,486,.25,'j6'),(2,736,556,.75,'j6'),(2,694,646,.5,'j5'),(2,642,752,.25,'j4'),(2,774,733,1,'j5'),(2,683,1160,.5,'j1'),(2,585,1157,0,'j1'),(1,695,494,'q1','j6','E1','N'),(1,753,709,'q2','j5','E1','N'),(1,796,639,'q3','j6','E1','N'),(2,486,482,'s1','j6','E0','S'),(2,647,1277,'foot','zero')]
P=[(1,839,565,'N','top'),(2,396,376,'S','top'),(2,396,654,'S','j5'),(2,534,159,'HL','hut'),(2,587,224,'HR','hut'),(0,775,316,'HL','hut'),(0,832,316,'HR','hut')]
A=[(0,478,397,.5,'arch'),(1,176,629,.5,'arch')]
lev=['top','j6','j5','j4','j3','j2','j1','arch','hut']
SS=['foot','q1','q2','q3','s1']
size=((1800,1143),(1096,1500),(1060,1500))
def proj(c,p,y):
    x,h,z,yaw,f,cy=c; dx,dz=p[0]-x,p[1]-z; s,co=np.sin(yaw),np.cos(yaw)  # yaw 0 looks west (-x), positive to the north (-z)
    w=-dx*co-dz*s; r=-dz*co+dx*s
    return r/w*f,cy-(y-h)/w*f,w
def unpack(v):
    c=[v[0:6],v[6:12],v[12:18]]; pl={n:v[18+2*i:20+2*i] for i,n in enumerate(names)}; k=18+2*len(names); L=dict(zip(lev,v[k:k+len(lev)])); L['zero']=0.; return c,pl,L,v[k+len(lev):]
def lerp(pl,a,b,s): return pl[a]+(pl[b]-pl[a])*s
def res(v):
    c,pl,L,foot=unpack(v); r=[]
    for i,x,n in V: r.append(proj(c[i],pl[n],0)[0]+size[i][0]/2-x)
    for i,x,y,s,l,*w in K:
        q=proj(c[i],lerp(pl,*(w or ('E0','E1')),s if not isinstance(s,str) else foot[SS.index(s)]),L[l]); r+=[q[0]+size[i][0]/2-x,q[1]-y]
    for i,x,y,s,l in A:
        q=proj(c[i],lerp(pl,'AL','AR',s),L[l]); r+=[q[0]+size[i][0]/2-x,q[1]-y]
    for i,x,y,n,l in P:
        q=proj(c[i],pl[n],L[l]); r+=[q[0]+size[i][0]/2-x,q[1]-y]
    for n in names: r+=list((pl[n]-np.array(PW[n]))/SIG[n])
    r+=[(c[1][1]-1.6)/.4,(c[2][1]-1.6)/.4,(L['arch']-30.6)/.15,(c[0][0]+120)/12,(c[0][5]-571)/80,(c[1][5]-1150)/400]
    return np.array(r)
if __name__=='__main__':
    best=None
    for f0 in (900,1300,1800):
      for f1 in (1000,1500):
        v0=np.r_[-160,18,600,-.2,f0,540, -165,1.6,580,-.5,f1,1230, -178,1.6,645,.9,f1,1200, np.ravel([PW[n] for n in names]),27,23,20,16,12,8,4,28,34,.3,.25,.5,.75,.5]
        s=least_squares(res,v0,loss='soft_l1',f_scale=3,x_scale=np.r_[5,2,5,.1,200,50,5,.3,5,.1,200,50,5,.3,5,.1,200,50,np.ones(2*len(names)),np.ones(9),.1*np.ones(5)],max_nfev=4000)
        if best is None or s.cost<best.cost: best=s
    v=best.x; c,pl,L,foot=unpack(v); r=res(v); n=len(V)+2*len(K)+2*len(A)+2*len(P); print('cost',best.cost,'err',abs(r[:n]).mean().round(2),abs(r[:n]).max().round(1)); print([(q,float(w)) for q,w in zip([o for o in K for _ in (0,1)],r[len(V):].round(1)) if abs(w)>4])
    print([list(map(float,q.round(3))) for q in c]); print({k:list(map(float,p.round(2))) for k,p in pl.items()}); print({k:round(float(q),2) for k,q in L.items()},dict(zip(SS,foot.round(3))),'W',np.linalg.norm(pl['E1']-pl['E0']))
    np.save('/tmp/folded.npy',v)
def on(c,i,px,a,b,off=0):
    """image point -> metres along a-b (from a) and height, on the wall a-b moved out by off (towards the street)"""
    x,h,z,yaw,f,cy=c; s,co=np.sin(yaw),np.cos(yaw); r=(px[0]-size[i][0]/2)/f; v=-(px[1]-cy)/f
    d=np.array([-co+r*s,-s-r*co]); a=np.array(a,float); b=np.array(b,float); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]])
    a=a+n*off; t,q=np.linalg.solve(np.array([[d[0],-u[0]],[d[1],-u[1]]]),a-[x,z]); return float(round(q,2)),float(round(h+v*t,2))
