# The braced tower (와우산로 179) and the red corner building beside it, from two photographs at once: one from
# the pavement across, one from over the crossing. The red building stands on the map's outline; the tower's
# corners and all heights are found (its own outline on the map is only a starting point). Uprights are upright.
import sys, numpy as np
from scipy.optimize import least_squares
PW={'R0':(520.8,55.4),'R1':(519.,49.1),'R2':(510.5,45.),'P0':(518.3,72.7),'P1':(523.5,63.8),'P2':(522.,59.),'P3':(516.,56.),'T':(523.,61.)}
SIG={'R0':.4,'R1':.4,'R2':.4,'P0':2.5,'P1':2.5,'P2':3.,'P3':3.,'T':3.}
names=list(PW); lev=['base','s1','s2','s3','s4','s5','s6','s7','s8','r0','r1','rT','red','low','hP3','gr']; size=((1000,1500),(1800,1200))
d1=lambda x,y:(x/4.5+820,y/4.5+180); d2=lambda x,y:(x/4.5+820,y/4.5+570); d3=lambda x,y:(x/5+1060,y/5+660); d4=lambda x,y:(x/4+300,y/4+960)
V=[(0,318,'P0'),(0,626,'P1'),(0,713.5,'T'),(0,731,'P2'),(1,843.3,'P0'),(1,897.8,'P1'),(1,1051,'P2'),(1,1114.4,'P3'),(1,1013,'T'),(1,1084,'R0'),(1,1257,'R1'),(1,1398,'R2')]
K=[(0,626,1307,'P1','gr'),(1,897.8,966,'P1','gr'),(0,*d4(1305,1130),'P1','base'),(0,*d4(1305,300),'P1','s1'),(0,*d4(70,300),'P0','s1'),(0,626,828,'P1','s2'),(0,318,830,'P0','s2'),(0,626,637,'P1','s3'),(0,318,636,'P0','s3'),(0,626,433,'P1','s4'),(0,626,238,'P1','s5'),(0,318,238,'P0','s5'),(0,713.5,1067,'T','s1'),(0,713.5,753,'T','s3'),(0,713.5,440,'T','s5'),(0,713.5,132,'T','s7'),(0,731,1089,'P2','s1'),(0,731,786,'P2','s3'),(0,731,484,'P2','s5'),(0,731,203,'P2','s7'),(1,*d1(870,800),'T','s7'),(1,*d1(870,1545),'T','s5'),(1,*d2(870,530),'T','s3'),(1,*d2(870,1275),'T','s1'),(1,*d1(870,1180),'T','s6'),
(1,*d2(350,1665),'P1','base'),(1,*d2(350,1300),'P1','s1'),(1,*d2(1040,1275),'P2','s1'),(1,*d2(350,930),'P1','s2'),(1,*d2(1040,905),'P2','s2'),(1,*d2(350,585),'P1','s3'),(1,*d2(1040,530),'P2','s3'),(1,*d2(350,205),'P1','s4'),(1,*d2(1040,150),'P2','s4'),(1,*d1(350,1612),'P1','s5'),(1,*d1(105,1745),'P0','s5'),(1,*d1(350,1220),'P1','s6'),(1,*d1(105,1430),'P0','s6'),(1,*d1(350,895),'P1','s7'),(1,*d1(105,1095),'P0','s7'),(1,*d1(350,505),'P1','s8'),(1,*d1(105,790),'P0','s8'),
(1,*d1(345,245),'P1','r1'),(1,*d1(95,670),'P0','r0'),(1,*d1(865,58),'T','rT'),(1,*d3(985,108),'R1','red'),(1,*d3(120,190),'R0','red'),(1,*d3(1690,232),'R2','red'),(1,*d3(985,1650),'R1','low'),(1,*d1(1325,815),'P3','hP3'),(1,*d1(1040,748),'P2','hP3')]
def proj(c,p,y):
    x,h,z,yaw,f,cy=c; dx,dz=p[0]-x,p[1]-z; s,co=np.sin(yaw),np.cos(yaw); w=-dx*co-dz*s; r=-dz*co+dx*s
    return r/w*f,cy-(y-h)/w*f,w
def unpack(v):
    k=12+2*len(names); return [v[:6],v[6:12]],{n:v[12+2*i:14+2*i] for i,n in enumerate(names)},dict(zip(lev,v[k:]))
def res(v):
    c,pl,L=unpack(v); r=[proj(c[i],pl[n],0)[0]+size[i][0]/2-x for i,x,n in V]
    for i,x,y,n,l in K: r.append(proj(c[i],pl[n],L[l])[1]-y)
    for n in names: r+=list((pl[n]-np.array(PW[n]))/SIG[n]*1.5)
    r+=[(L['rT']-35.8)/.4,(L['red']-L['low']-13.8)/.5,(c[0][1]-L['gr']-2.)/.5,(c[1][1]-L['gr']-1.6)/.6,(c[0][5]-1230)/300,(c[1][5]-960)/150]
    return np.array(r)
def on(c,i,px,a,b,off=0):
    x,h,z,yaw,f,cy=c; s,co=np.sin(yaw),np.cos(yaw); r=(px[0]-size[i][0]/2)/f; v=-(px[1]-cy)/f
    d=np.array([-co+r*s,-s-r*co]); a=np.array(a,float); b=np.array(b,float); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]]); a=a+n*off
    t,q=np.linalg.solve(np.array([[d[0],-u[0]],[d[1],-u[1]]]),a-[x,z]); return float(round(q,2)),float(round(h+v*t,2))
if __name__=='__main__':
    best=None
    for f0 in (1000,1500):
      for f1 in (1200,1800):
        for yb in (0.,.4):
          v0=np.r_[545,1.5,75,.1,f0,1290, 570,1.5,60,yb,f1,960, np.ravel([PW[n] for n in names]), .9,4.6,8.3,12,15.6,19.3,23,26.7,30.3,31,33,35.8,13.5,-.3,29,-.1]
          s=least_squares(res,v0,loss='soft_l1',f_scale=3,x_scale=np.r_[5,1,5,.1,200,40,5,1,5,.1,200,40,np.ones(2*len(names)+len(lev))],max_nfev=6000)
          if best is None or s.cost<best.cost: best=s
    v=best.x; c,pl,L=unpack(v); r=res(v); n=len(V)+len(K); print('cost',round(best.cost,1),'err',abs(r[:n]).mean().round(2),abs(r[:n]).max().round(1)); print([(o,float(q)) for o,q in zip(V+K,r[:n].round(1)) if abs(q)>3])
    print([list(map(float,q.round(3))) for q in c]); print({k:list(map(float,p.round(2))) for k,p in pl.items()}); print({k:round(float(q),2) for k,q in L.items()})
    D=lambda a,b:float(np.linalg.norm(pl[a]-pl[b]).round(2)); print('F1',D('P0','P1'),'F2',D('P1','P2'),'F3',D('P2','P3'),'T from P1',D('P1','T'),'T-P2',D('T','P2'),'red',D('R0','R1'),D('R1','R2'))
    np.save('/tmp/brace.npy',v)
