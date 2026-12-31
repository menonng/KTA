# 양화로 151 (욱도빌딩), the coffee shop's own building: a picture of the whole front in an advertiser's leaflet. The camera, the
# width of the front and the heights are solved together; the shop's band of tile (3.92-5.32 m, hollys.py) gives the scale.
import numpy as np
from scipy.optimize import least_squares
CX,CY=531,565
K=['x','y','z','yaw','pit','rol','f','W','ub','g0','g1','rt','rb','ad','lt','l0','l1','D0','D1','Dt','wl']
def P(c,u,y,d):
    x,h,z,yaw,pit,rol,f=c; a,b,e=u-x,y-h,z-d
    s,co=np.sin(yaw),np.cos(yaw); r=a*co-e*s; w=a*s+e*co; sp,cp=np.sin(pit),np.cos(pit); zz=w*cp+b*sp; yy=-w*sp+b*cp
    sr,cr=np.sin(rol),np.cos(rol); return np.array([CX+f*(r*cr+yy*sr)/zz,CY-f*(-r*sr+yy*cr)/zz])
def obs(v):
    W=v['W']; T=.53
    return [((0,5.32,T),(301,938.5)),((0,3.92,T),(297,972)),((W,5.32,T),(704.5,950)),((W,3.92,T),(706.5,987.5)),
     ((0,.95,.5),(287.5,1043)),((W,.95,.5),(711,1068)),
     ((v['ub'],v['rt'],.7),(366,419)),((v['ub'],v['rb'],.7),(362,452)),((W-v['ub'],v['rt'],.7),(668,381)),((W-v['ub'],v['rb'],.7),(670.5,411)),
     ((v['ub'],v['ad'],.7),(317.5,844)),((W-v['ub'],v['ad'],.7),(692,846)),
     ((v['g0'],5.32,0),(337,936.5)),((v['g1'],5.32,0),(659,946.5)),((v['g0'],7.9,0),(343,868)),((v['g1'],7.9,0),(657,872)),
     ((v['l0'],v['lt'],0),(396,275)),((v['l1'],v['lt'],0),(649,227)),((v['l0'],v['rt'],0),(385,417)),((v['l1'],v['rt'],0),(653,384)),
     ((v['D0'],v['Dt'],-.05),(561,997)),((v['D1'],v['Dt'],-.05),(615,997)),((v['wl'],3.92,0),(520,982)),((v['wl'],2,0),(520,1030))]
def res(q,full=False):
    v=dict(zip(K,q)); c=q[:7]; r=[P(c,*p)-np.array(o) for p,o in obs(v)]
    if full: return r
    return np.r_[np.concatenate(r),(v['y']-1.6)/.15,v['rol']/.03,(v['Dt']-3.2)/.08,(v['f']-900)/400]
if __name__=='__main__':
    best=None
    for x in (4,9,14):
      for z in (20,35):
        s=least_squares(res,[x,1.6,z,0,.4,0,900,16,.3,1.6,14.5,31,30,9,38,1,15,10,12,3.2,8.5],loss='soft_l1',f_scale=2,x_scale=[5,1,10,.1,.1,.02,200,1,.3,.3,.3,2,2,1,3,.5,.5,.5,.5,.2,.5],max_nfev=3000)
        if best is None or s.cost<best.cost: best=s
    r=res(best.x,True); print(round(best.cost,1),{k:round(float(a),2) for k,a in zip(K,best.x)}); print([np.round(q,1).tolist() for q in r]); np.save('/tmp/ukdo.npy',best.x)
