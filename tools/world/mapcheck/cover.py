import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import base64; from rasterio import features; from rasterio.transform import Affine
R=2.0; X0,Z0,X1,Z1=-5000,-12000,9000,9000
W,H=int((X1-X0)/R),int((Z1-Z0)/R); TF=Affine(R,0,X0,0,R,Z0)
BLD,ROAD,WALK,RAIL,GREEN,SCHOOL,CAMPUS,COMPLEX,RIVER,OTHER=range(1,11)
def ras(gs,v,a):
    gs=[g for g in gs if not g.is_empty]
    if gs: features.rasterize(((g,v) for g in gs),out=a,transform=TF)
def cover():
    a=np.zeros((H,W),np.uint8); g,b,o=game(); D_=os.environ.get('KTADATA',WT+'web/public/data')+'/seoul.'
    J=lambda n: json.load(open(D_+n+'.json'))
    rb=J('riverbank'); rs=lambda q: np.array(q).reshape(-1,2)
    rv=shapely.make_valid(shapely.Polygon(np.vstack([rs(rb['banks'][0]),rs(rb['banks'][1])]))); ras([rv],RIVER,a)
    import PIL.Image as I
    im=np.asarray(I.open(D_+'riversdf.png').convert('RGB')); bx=J('river')['box']; hh,ww=im.shape[:2]  # the riverside parks' lawn (riverground.ts)
    iz=np.clip(((Z0+(np.arange(H)+.5)*R-bx[1])/(bx[3]-bx[1])*hh).astype(int),0,hh-1); ix=np.clip(((X0+(np.arange(W)+.5)*R-bx[0])/(bx[2]-bx[0])*ww).astype(int),0,ww-1); t=im[iz][:,ix]
    a[(a==0)&(t[...,2]>127)]=GREEN; a[(a==0)&(t[...,0]>128)]=RIVER
    ras([shapely.LineString([q[:2] for q in J('downtown')['cheonggye']['centre']]).buffer(16)],OTHER,a)
    ras([shapely.box(4590,-970,4690,-850),shapely.box(4490,-2010,4560,-1190)],OTHER,a)  # plazas.ts
    # complexes
    f=J('complexes')['flat']; i=0; cx=[]
    while i+6<=len(f):
        n=int(f[i+5]); i+=6; cx.append(shapely.make_valid(shapely.Polygon(np.array(f[i:i+2*n]).reshape(-1,2)))); i+=2*n
        n=int(f[i]); i+=1+6*n; n=int(f[i]); i+=1+3*n; n=int(f[i]); i+=1+3*n
    ras(cx,COMPLEX,a)
    pl=J('places')['places']; sp=lambda k:[shapely.make_valid(shapely.Polygon(np.array(p['poly']).reshape(-1,2))) for p in pl if len(p['poly'])>5 and (p['k'] in k)]
    ras(sp(('school',)),SCHOOL,a); ras(sp(('university','hospital','police','fire')),CAMPUS,a)
    f=J('campus')['flat']; i=1; cm=[]
    for _ in range(int(f[0])):
        n=int(f[i+1]); i+=2; cm.append(shapely.make_valid(shapely.Polygon(np.array(f[i:i+2*n]).reshape(-1,2)))); i+=2*n
    ras(cm,CAMPUS,a)
    G=0
    for q in J('parks')['blocks']:
        by=base64.b64decode(q['g']+'='*(-len(q['g'])%4)); c=np.zeros(62500,np.uint8); o_=v=sh=0
        for t in by:
            v|=(t&127)<<sh; sh+=7
            if t<128: c[o_:o_+(v>>4)]=v&15; o_+=v>>4; v=sh=0
        c=c.reshape(250,250)[::2,::2]; x=int((q['b'][0]*250-X0)/R); z=int((q['b'][1]*250-Z0)/R)
        if 0<=x<W-125 and 0<=z<H-125: w=a[z:z+125,x:x+125]; w[c>0]=GREEN; G+=(c>0).sum()
    L=lambda q:shapely.LineString(q['p'])
    ras([L(q).buffer(q['w']/2+2,quad_segs=2) for q in o if q['t']=='k'],RAIL,a)
    rd=[q for q in o if q['t']=='r']
    ras([L(q).buffer(q['w']/2+(4 if q['k'] in(1,2,3,8,10) else 1.0),quad_segs=2) for q in rd],WALK,a)
    ras([L(q).buffer(q['w']/2,quad_segs=2) for q in rd],ROAD,a)
    ras(list(g),BLD,a)
    for k in J('landmarks')['landmarks']: ras([shapely.Point(k['x'],k['z']).buffer(45)],OTHER,a)
    return a
if __name__=='__main__':
    a=cover(); e=np.zeros_like(a); ras([extent()],1,e); a[e==0]=255
    np.savez_compressed(D+'out/cover.npz',a=a); k,n=np.unique(a,return_counts=True); print({int(p):round(q*R*R/1e6,2) for p,q in zip(k,n)})
