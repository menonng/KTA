import numpy as np, math
def view(c,a,b,H,S=1,d0=0,u0=0):
    """camera c (wall frame, scaled S) -> game eye/to/fov; wall a->b seen from outside, photo's d=0 at d0 out of the map's line, u=0 at u0"""
    a=np.array(a,float); b=np.array(b,float); t=(b-a)/np.linalg.norm(b-a); n=np.array([-t[1],t[0]])
    u,y,d=c[0]*S+u0,c[1]*S,c[2]*S+d0; e=a+t*u+n*d
    yaw,pit=c[3],c[4]; f=t*math.sin(yaw)*math.cos(pit)-n*math.cos(yaw)*math.cos(pit); q=e+f*20
    return {"eye":[round(float(e[0]),2),round(y,2),round(float(e[1]),2)],"to":[round(float(q[0]),2),round(y+20*math.sin(pit),2),round(float(q[1]),2)],"fov":round(2*math.degrees(math.atan(H/2/c[6])),2),"at":[round(float(e[0]),2),round(float(e[1]),2)]}
