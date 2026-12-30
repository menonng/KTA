import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The second avenue picture: its camera from the corners of buildings already solved (run avenue.py and hood.py first).
import numpy as np, avenue as V, hood as H
from scipy.optimize import least_squares
A,B,B2,C,R=H.A,H.B,H.B2,H.C,H.R
P=lambda p,y:(p[0],p[1],y); s=lambda j,y:(*(H.S0+H.su*H.w*j),y)
h=lambda x,y:(360+x/4,100+y/4)
L=lambda u,y:(*(H.B2+H.hs*(-.94+u*10.25)+H.hn*1.5),y)
k=[(P(A,59),h(165,345)),(P(B,59),h(622,352)),(P(B2,60.9),h(862,312)),(P(C,60.9),h(1345,300)),(P(R,60.9),h(1600,830)),(L(0,50.2),h(820,758)),(L(1,50.2),h(1305,758)),(P(C,43.4),h(1312,1050)),(P(R,44.4),h(1590,1290))]
V_=[('cinC',1333,55),('cinC',1366,500),('cinF',1233,320),('cinF',1248,770)]
def cinx(c):
    r=[]
    for n,x,y in V_:
        hh=V.high(c,(x,y),n); q,_=V.proj(c,[V.E[n][0],hh,V.E[n][1]]); r.append((q[0][0]-x)*.5)
    return np.array(r)
def res(c,h=None):
    p=np.array([[q[0],q[2],q[1]] for q,_ in k]); uv,_=V.proj(c,p); return np.r_[(uv-np.array([o for _,o in k])).ravel(),cinx(c),(c[1]-1.7)/.2,c[5]/.02]
c0=np.load('/tmp/avenue.npy'); print(c0.round(2),res(c0)[:-6].reshape(-1,2).round(0).tolist())
s_=least_squares(res,c0,loss='soft_l1',f_scale=4,x_scale=[10,1,10,.1,.1,.02,300],max_nfev=2000); c=s_.x
print(c.round(3)); print(res(c)[:-6].reshape(-1,2).round(1).tolist()); np.save('/tmp/av2.npy',c)

print('cin x',cinx(c).round(1))
g=lambda x,y:(360+x/4,100+y/4)
print('hood lips',[V.on(c,g(x,y),H.B2+H.hn*0,H.C) for x,y in ((640,140),(1130,130),(880,235),(1210,290),(735,230),(1030,230),(730,345))])
q=lambda x,y:(1180+x/2,y/2)
Cc,Cf=(-76.25,8.65),(-38.7,-27.85); Cs=(-46.45,41.15)
print('sw face', {n:tuple(np.round(V.on(c,q(x,y),Cc,Cs),2)) for n,(x,y) in dict(top=(308,105),bot=(360,1120),open1=(355,115),open2=(492,215),win1a=(603,180),win1b=(673,242),win2a=(616,325),win2b=(688,392),win3=(627,465),win3b=(697,530),win4=(640,607),win4b=(710,675),w5a=(870,320),w5b=(945,392),w6a=(1092,318),w6b=(1165,385),bd1=(365,400),bd2=(530,722),logo1=(360,268),logo2=(612,320),fin1=(775,70),fin1b=(785,255),fin2=(918,70),fin3=(1050,65),cut=(995,100),cut2=(1005,215),frame=(1190,85)).items()})
print('front', {n:tuple(np.round(V.on(c,q(x,y),Cc,Cf),2)) for n,(x,y) in dict(top=(308,105),gltop=(300,250),far=(98,640),step=(235,312),bfar=(110,720),box1=(238,560),box2=(255,945),box3=(125,1130),bot=(360,1140),post=(210,560),logo=(145,700),logob=(185,930),canopy=(160,1400)).items()})
print('square', V.high(c,q(652,752),(-97,33)),V.high(c,q(378,1000),(-76,14)))
