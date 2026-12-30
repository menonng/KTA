import sys
# The tower with the big screen at 양화로 175: two photographs from the advertiser's page, solved together. Control: the
# dotted-glass shop in front of it (measured before, dotted.py), the map's corners, and the screen, whose size is given
# (10 x 20 m). Left free, the shop's own offset (ds) would lift all heights by 1.4 m: take them as good to 2-3 %. World frame as the game's: x east, z south, y up from the pavement.
import numpy as np
from scipy.optimize import least_squares
W8,H8=(42,94,774,645),(42,94,774,645)
S0,S1=np.array([-132.35,-4.9]),np.array([-103.75,-30.75]); su=(S1-S0)/np.linalg.norm(S1-S0); w=np.linalg.norm(S1-S0)/11
A,B,B2,C,R=map(np.array,((-117.3,-52.45),(-110.8,-45.35),(-107.55,-40.4),(-101.2,-33.45),(-79.35,-53.4)))
ROWS=[5.98,11.15,15.9,20.67,25.4]
q8=lambda x,y:(240+x/5,94+y/5); qm=lambda x,y:(420+x*.365,40+y*.365)
S=lambda j,y:(*(S0+su*w*j),y)
hs=(C-B2)/np.linalg.norm(C-B2); hn=np.array([-hs[1],hs[0]])  # along the strip to the street corner; out of it
if hn@np.array([-1,1.])<0: hn=-hn
def pts(h):
    top,ha,pod,rb,fh,lb,lu,lw,lh,lo,ds,ks=h; rows=[ds+ks*q for q in ROWS]; T,M=rows[4],rows[2]; L=lambda u,y:(*(B2+hs*(lu+u*lw)+hn*lo),lb+y*lh)
    c=lambda P,y:(P[0],P[1],y)
    a=[(S(11,y),q8(*p)) for y,p in zip(rows,((660,1980),(650,1727),(633,1505),(625,1290),(612,1100)))]
    a+=[(S(j,T),q8(*p)) for j,p in ((10,(498,1068)),(9,(370,1030)),(8,(250,990)),(7,(110,955)))]
    a+=[(S(j,M),q8(*p)) for j,p in ((10,(520,1482)),(9,(395,1455)),(8,(262,1432)),(7,(110,1408)))]
    a+=[(S(j,rows[1]),q8(*p)) for j,p in ((10,(528,1710)),(8,(265,1685)),(7,(120,1668)))]
    a+=[(L(0,1),q8(350,350)),(L(1,1),q8(610,185)),(L(1,0),q8(642,935)),(L(0,0),q8(370,1030))]
    a+=[(c(C,pod),q8(745,1668)),(c(R,pod),q8(1498,1760)),(c(R,top),q8(1290,262)),(c(A,ha),q8(85,318)),(c(B,ha),q8(290,165))]
    a+=[(c(C,rb+i*fh),q8(x,y)) for i,x,y in ((0,765,1635),(2,745,1370),(3,735,1240),(7,697,775),(8,688,665),(9,680,555),(10,672,450))]
    b=[(S(0,y),qm(437,p)) for y,p in zip(rows,(1757,1503,1272,1047,800))]+[(S(11,T),qm(980,1075))]
    b+=[(S(j,T),qm(*p)) for j,p in ((1,(494,832)),(3,(602,890)),(5,(697,938)),(7,(786,983)),(9,(870,1020)))]
    b+=[(L(0,1),qm(613,212)),(L(1,1),qm(965,187)),(L(1,0),qm(978,910)),(L(.27,0),qm(715,930))]
    b+=[(c(C,pod),qm(1003,1552)),(c(R,top),qm(1225,130)),(c(R,pod),qm(1277,1600))]
    b+=[(c(C,rb+i*fh),qm(x,y)) for i,x,y in ((10,993,455),)]
    return a,b
def proj(c,P,cx,cy):
    x,y,z,yaw,pit,rol,f=c; q=np.array([[p[0]-x,p[2]-y,p[1]-z] for p in P])
    s,co=np.sin(yaw),np.cos(yaw); r=q[:,0]*co+q[:,2]*s; ww=q[:,0]*s-q[:,2]*co
    sp,cp=np.sin(pit),np.cos(pit); zz=ww*cp+q[:,1]*sp; yy=-ww*sp+q[:,1]*cp
    sr,cr=np.sin(rol),np.cos(rol); return np.c_[cx+f*(r*cr+yy*sr)/zz, cy-f*(-r*sr+yy*cr)/zz]
CC=((408,369.5),(720,407))
def res(v,full=False):
    a,b=pts(v[14:]); r=[]
    for c,o,cc in ((v[:7],a,CC[0]),(v[7:14],b,CC[1])): r.append(proj(c,[p for p,_ in o],*cc)-np.array([q for _,q in o]))
    if full: return r
    h=v[14:]; e=np.r_[r[0].ravel(),r[1].ravel()*.8]
    return np.r_[e,(h[8]-20.4)/.1,(h[7]-10.4)/.15,(h[9]-.8)/.4,(v[1]-1.7)/.3,(v[8]-1.7)/.4,h[10]/.01,(h[11]-1)/.001,v[5]/.03,v[12]/.03]
h0=[62,56,7.5,8.5,3.2,22,-.3,10.4,20.4,.8,0,1]
if __name__=='__main__':
    best=None
    for x8,z8,xm,zm in ((-75,10,-190,60),(-85,0,-170,40),(-80,20,-210,80),(-90,15,-230,100)):
        ya=np.arctan2(-105-x8,-(-45-z8)); ym=np.arctan2(-105-xm,-(-45-zm))
        s=least_squares(res,[x8,1.7,z8,ya,.35,0,700, xm,1.7,zm,ym,.2,0,1700,*h0],loss='soft_l1',f_scale=2,x_scale=[10,1,10,.1,.1,.02,200]*2+[3,3,1,1,.2,2,.5,.3,.3,.3,1,.05],max_nfev=800)
        print(round(s.cost,1),s.x[:3].round(1),s.x[7:10].round(1))
        if best is None or s.cost<best.cost: best=s
    v=best.x; r=res(v,True)
    print('err',[round(float(np.hypot(*q.T).mean()),2) for q in r]); print('cams',v[:7].round(3),v[7:14].round(3)); print(dict(zip('top ha pod rb fh lb lu lw lh lo ds ks'.split(),v[14:].round(2))))
    for q in r: print(np.hypot(*q.T).round(1))
    np.save('/tmp/hood.npy',v)
