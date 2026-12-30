import os, sys, json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The avenue at 홍대입구역 looking north-east (a photograph of 2019): the camera from the map's own corners of five
# buildings (upright edges at two heights each), then the heights of what stands on those corners.
# World frame as the game's: x east, z south, y up. The land is taken as level (it is, to a metre).
import numpy as np
from scipy.optimize import least_squares
W,H=1900,1068
E={'pierE':(-146,9),'dotC':(-132,-5),'dotR':(-109,-27),'hoodL':(-117,-53),'hoodC':(-101,-34),'hoodR':(-79,-54),'cinC':(-76,9),'cinF':(-39,-28),'sqF':(-76,14),'sqC':(-97,33)}
# upright edges: name, two image points
o=[('pierE',285,0),('pierE',208,770),('dotC',456,453),('dotC',424,790),('dotR',634,580),('dotR',628,800),('hoodL',398,188),('hoodL',377,440),('hoodC',690,180),('hoodC',650,700),('hoodR',760,315),('hoodR',746,740),
('cinC',1333,55),('cinC',1366,500),('cinF',1233,320),('cinF',1248,770),('sqF',1368,530),('sqC',1510,380)]
def proj(c,P):
    x,y,z,yaw,pit,rol,f=c; q=np.atleast_2d(P)-[x,y,z]
    # yaw 0 looks along -z (north), positive to the east
    s,co=np.sin(yaw),np.cos(yaw); r=q[:,0]*co+q[:,2]*s; w=q[:,0]*s-q[:,2]*co
    sp,cp=np.sin(pit),np.cos(pit); zz=w*cp+q[:,1]*sp; yy=-w*sp+q[:,1]*cp
    sr,cr=np.sin(rol),np.cos(rol); return np.c_[W/2+f*(r*cr+yy*sr)/zz, H/2-f*(-r*sr+yy*cr)/zz], zz
def ray(c,px):
    x,y,z,yaw,pit,rol,f=c; a,b=(px[0]-W/2)/f,-(px[1]-H/2)/f; sr,cr=np.sin(rol),np.cos(rol); r=a*cr-b*sr; yy=a*sr+b*cr
    sp,cp=np.sin(pit),np.cos(pit); w=cp-yy*sp; v=sp+yy*cp; s,co=np.sin(yaw),np.cos(yaw); return np.array([r*co+w*s,v,r*s-w*co])
def high(c,px,e):
    d=ray(c,px); p=np.array(E.get(e,e),float); t=np.hypot(p[0]-c[0],p[1]-c[2])/np.hypot(d[0],d[2]); return c[1]+d[1]*t
def on(c,px,a,b):
    """image point -> along the wall a-b (m from a) and height"""
    d=ray(c,px); a=np.array(a,float); b=np.array(b,float); u=(b-a)/np.linalg.norm(b-a); M=np.array([[d[0],-u[0]],[d[2],-u[1]]]); t,s=np.linalg.solve(M,a-[c[0],c[2]]); return s,c[1]+d[1]*t
def res(v):
    c=v[:7]; r=[]
    for n,x,y in o:
        h=high(c,(x,y),n); p,z=proj(c,[E[n][0],h,E[n][1]]); r.append(p[0][0]-x)
    # people's heads and the bus tops lie on the horizon near the eye's height
    return np.r_[r,(c[1]-1.7)/.15,c[5]/.02]
if __name__=='__main__':
    best=None
    for x,z in ((-190,70),(-230,110),(-210,90),(-170,50)):
      for f in (1100,1500,2000):
        s=least_squares(res,[x,1.7,z,.82,.15,0,f],loss='soft_l1',f_scale=4,x_scale=[10,1,10,.1,.1,.02,300],max_nfev=3000)
        if best is None or s.cost<best.cost: best=s
    c=best.x; r=res(c)[:-2]; print('err',round(abs(r).mean(),1),round(abs(r).max(),1),'cam',[round(float(q),3) for q in c]); print([(n,round(float(q),1)) for (n,_,_),q in zip(o,r)])
    np.save('/tmp/avenue.npy',c)
    for n,q in {'hoodL':[(398,188)],'hoodC':[(690,178),(665,540)],'hoodR':[(760,312)],'dotC':[(456,453),(432,680),(425,795)],'dotR':[(634,580)],'cinC':[(1333,55),(1370,560)],'cinF':[(1233,320)],'sqC':[(1510,378)],'sqF':[(1368,528)],'pierE':[(210,770)]}.items(): print(n,[round(float(high(c,p,n)),1) for p in q])
