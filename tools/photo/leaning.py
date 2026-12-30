# The concrete building that leans back from its street (와우산로18길 34), from two photographs at once: one close to
# its corner, one from the lane. Uprights are upright; points seen in both are found in space, held near the
# map's outline and its height (22.6 m). World frame as the game's, y from the pavement at the wall's foot.
import sys, numpy as np
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
size=((1003,1500),(1000,1500))
# point: first photo, second photo (None where hidden), prior x,y,z and its spread
P={'SW0':((885,1312),None,(-136.85,0,622.4),(.7,.15,.7)),'SWt':((885,236),(901,291),(-136.85,21.5,622.4),(.7,2,.7)),
'PK':((870,208),(888,273),(-136.9,22.5,621.8),(.7,.5,1)),'FT':((850,1320),(848,1312),(-137.1,0,618),(.5,.15,4)),'AP':((497,903),(612,1018),(-137.3,6,614.5),(.8,3,3)),
'NE':((120,1250),None,(-125,0,611.9),(1.5,.6,1.5)),'TL':((410,600),(290,350),(-123,20,621),(1,4,1.2)),
'O1':((400,692),(318,545),(-126,12,616),(4,6,5)),'O2':((455,580),(375,375),(-126,17,618),(4,6,5)),'O3':((605,476),(606,360),(-131,18,618),(4,6,5)),'O4':((572,560),(570,493),(-131,13,617),(4,6,5)),
'A1':((293,920),(214,862),(-126,6,614),(4,5,5)),'A2':((302,890),(225,820),(-126,7,614),(4,5,5)),'A3':((325,878),(267,814),(-127,7,614),(4,5,5)),'A4':((318,908),(258,858),(-127,6,614),(4,5,5)),
'C1':((282,1042),(300,1050),(-129,3.5,613),(4,3,5)),'C2':((305,998),(303,988),(-129,5,613),(4,3,5)),'C3':((340,975),(361,983),(-130,5,613),(4,3,5)),'C4':((322,1015),(335,1045),(-130,4,613),(4,3,5)),
'D1':((215,1038),(107,1007),(-126,3.4,613),(3,3,4)),'D3':((229,1015),(132,981),(-126,4,613),(3,3,4)),
'S1':((885,660),(901,693),(-136.85,13,622.4),(.7,4,.7)),'S2':((885,705),(901,740),(-136.85,12,622.4),(.7,4,.7))}
names=list(P)
def proj(c,p):
    x,h,z,yaw,f,cy=c; dx,dz=p[0]-x,p[2]-z; s,co=np.sin(yaw),np.cos(yaw)  # yaw 0 looks south (+z), positive to the east
    w=dz*co+dx*s; r=-dx*co+dz*s
    return r/w*f,cy-(p[1]-h)/w*f,w
def res(v,full=False):
    c=[v[:6],v[6:12]]; X=v[12:].reshape(-1,3); r=[]; tag=[]
    for n,p in zip(names,X):
        for i in (0,1):
            o=P[n][i]
            if o is None: continue
            q=proj(c[i],p); r+=[q[0]+size[i][0]/2-o[0],q[1]-o[1]]; tag+=[(n,i,'x'),(n,i,'y')]
    k=len(r); D=dict(zip(names,X))
    for n,p in zip(names,X): r+=list((p-np.array(P[n][2]))/np.array(P[n][3]))
    a,b=D['SW0'],np.array((-137.3,0,614.05)); 
    for n in ('SWt','S1','S2'): r+=list((D[n]-a)[[0,2]]/.02)
    t=(D['FT']-a)[[0,2]]; t=t/np.linalg.norm(t)
    for n,s in (('PK',.05),('AP',.4)): d=(D[n]-a)[[0,2]]; r.append((d[0]*t[1]-d[1]*t[0])/s)
    e=np.array((2.05,9.45))/9.67
    for n in ('NE','D1','TL'): d=(D[n]-np.array((-125.,0,611.9)))[[0,2]]; r.append((d[0]*e[1]-d[1]*e[0])/.35)  # the east side stands on the map's line
    r+=[(t[0]+.054)/.06,(c[0][1]-1.5)/.4,(c[1][1]-1.5)/1.,(c[0][5]-1200)/200,(c[1][5]-1230)/200,(c[1][0]+162)/5,(c[1][2]-583)/6]
    return (np.array(r),tag,k) if full else np.array(r)
if __name__=='__main__':
    best=None
    for f0 in (900,1300):
      for f1 in (1200,2000):
        for d in (12,25):
          v0=np.r_[-141,1.5,600,.3,f0,1200, -143,1.5,612-d*1.6,.2,f1,1230, np.ravel([P[n][2] for n in names])]
          s=least_squares(res,v0,loss='soft_l1',f_scale=3,x_scale=np.r_[5,1,5,.1,200,50,5,1,5,.1,200,50,np.ones(3*len(names))],max_nfev=120)
          if best is None or s.cost<best.cost: best=s
    v=best.x; r,tag,k=res(v,True); print('cost',round(best.cost,1),'err',abs(r[:k]).mean().round(2),abs(r[:k]).max().round(1)); print([(t,float(q)) for t,q in zip(tag,r[:k].round(1)) if abs(q)>4])
    print([list(map(float,v[i:i+6].round(3))) for i in (0,6)])
    for n,p in zip(names,v[12:].reshape(-1,3)): print(n,p.round(2))
    np.save('/tmp/leaning.npy',v)
def ray(c,i,px):
    x,h,z,yaw,f,cy=c; s,co=np.sin(yaw),np.cos(yaw); r=(px[0]-size[i][0]/2)/f; u=-(px[1]-cy)/f
    return np.array([x,h,z]),np.array([s-r*co,u,co+r*s])
