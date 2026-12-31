# Camera of a photo from known/unknown wall coordinates. Wall frame: u along (right), y up, d out (towards the viewer).
# obs: (px,py,u,y,d): each of u,y,d a number or a name (unknown, shared between points).
import numpy as np
from scipy.optimize import least_squares
def proj(c, P):  # c: u0,y0,d0,yaw,pitch,roll,f
    P=np.atleast_2d(P); q=P-np.array(c[:3]); yaw,pit,rol,f=c[3:7]
    # yaw 0 looks straight at the wall (-d); positive turns to the right (+u)
    s,co=np.sin(yaw),np.cos(yaw)
    x=q[:,0]*co+q[:,2]*s; z=q[:,0]*s-q[:,2]*co   # right, forward
    y=q[:,1]; sp,cp=np.sin(pit),np.cos(pit)
    zz=z*cp+y*sp; yy=-z*sp+y*cp
    sr,cr=np.sin(rol),np.cos(rol); xx=x*cr+yy*sr; yy=-x*sr+yy*cr
    return np.c_[f*xx/zz, -f*yy/zz], zz
def ray(c, px, W, H, d=None, y=None, u=None):
    """pixel to wall coordinates on plane d= or y= or u="""
    yaw,pit,rol,f=c[3:7]; a,b=(px[0]-W/2)/f, -(px[1]-H/2)/f
    sr,cr=np.sin(rol),np.cos(rol); x=a*cr-b*sr; yy=a*sr+b*cr; sp,cp=np.sin(pit),np.cos(pit)
    z=cp-yy*sp; y1=sp+yy*cp; s,co=np.sin(yaw),np.cos(yaw)
    D=np.array([x*co+z*s, y1, x*s-z*co]); o=np.array(c[:3])
    t=(d-o[2])/D[2] if d is not None else (y-o[1])/D[1] if y is not None else (u-o[0])/D[0]
    return o+D*t
def solve(obs, W, H, c0, v0={}, prior={}, fix={}):
    names=sorted({q for o in obs for q in o[2:5] if isinstance(q,str)})
    x0=np.r_[c0,[v0.get(n,0.) for n in names]]
    pix=np.array([o[:2] for o in obs],float)-[W/2,H/2]
    val=lambda q,x: x[7+names.index(q)] if isinstance(q,str) else q
    def res(x):
        P=np.array([[val(q,x) for q in o[2:5]] for o in obs]); p,z=proj(x[:7],P)
        r=((p-pix)).ravel(); r=np.where(np.isfinite(r),r,1e4)
        e=[(x[7+names.index(n)]-m)/s for n,(m,s) in prior.items() if n in names]+[(x[i]-m)/s for i,(m,s) in fix.items()]
        return np.r_[r,e,np.minimum(z,0)*1e3]
    s=least_squares(res,x0,x_scale=np.r_[1,1,1,.1,.1,.02,300,np.ones(len(names))],loss='soft_l1',f_scale=3,max_nfev=4000)
    c=s.x[:7]; out=dict(zip(names,s.x[7:])); r=res(s.x)[:2*len(obs)].reshape(-1,2)
    return c,out,r
