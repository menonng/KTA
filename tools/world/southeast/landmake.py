"""The land's field for the wider map. part 1: land.bin from the old field (x < 9000) and demfit.py's beyond it, 0 in the
river zone. part 2 (after --patch-railland and river_banks.py lay): the new field only where the south-east is built."""
import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import sys,json,struct,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from osm import xy
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
D=REPO+'/web/public/data/'
b=open('terrain_old.bin','rb').read(); x0,z0,st,nx,nz,u,base=struct.unpack('<3f2I2f',b[8:36]); O=np.frombuffer(b,'<u2',nx*nz,36).reshape(nz,nx); p=36+nx*nz*2
tail=b[p:]; NX=1101
riv=None
if tail[:4]==b'RIVR': nb=(nx*nz+7)//8; riv=np.unpackbits(np.frombuffer(tail[4:4+nb],np.uint8),bitorder='little')[:nx*nz].reshape(nz,nx); tail=tail[4+nb:]
deep=[]
if tail[:4]==b'DEEP':
    n=struct.unpack('<I',tail[4:8])[0]; deep=[struct.unpack('<Ih',tail[8+i*6:14+i*6]) for i in range(n)]; tail=tail[8+n*6:]
print('old',nx,nz,'rivr',riv is not None,'deep',len(deep),'left',len(tail))
E=[xy(*q) for q in json.load(open('se_extent.json'))['polys'][0]['ring']]
im=Image.new('1',(NX,nz)); ImageDraw.Draw(im).polygon([((x-x0)/st,(z-z0)/st) for x,z in E],fill=1,outline=1); E=np.asarray(im)
def write(f,T,riv=None,deep=()):
    with open(f,'wb') as o:
        o.write(b'KTAT'+struct.pack('<I3f2I2f',1,x0,z0,st,NX,nz,u,base)+T.astype('<u2').tobytes())
        if riv is not None: o.write(b'RIVR'+np.packbits(riv.ravel().astype(np.uint8),bitorder='little').tobytes())
        if len(deep): o.write(b'DEEP'+struct.pack('<I',len(deep))+b''.join(struct.pack('<Ih',*d) for d in deep))
if sys.argv[1]=='1':
    q=np.load('dem_se.npz'); Q=q['q']; qx,qz=float(q['x0']),float(q['z0'])
    X=x0+np.arange(NX)*st; Z=z0+np.arange(nz)*st
    S=Q[np.clip(((Z-qz)/20).round().astype(int),0,Q.shape[0]-1)][:,np.clip(((X-qx)/20).round().astype(int),0,Q.shape[1]-1)]
    T=np.zeros((nz,NX)); T[:,:nx]=O*u; seam=gaussian_filter(T[:,nx-1]-S[:,nx-1],2); k=np.arange(nx,NX)
    zero=O[:,nx-1]==0; seam=np.where(zero,0,seam)
    T[:,nx:]=S[:,nx:]+seam[:,None]*np.clip(1-(k-nx)*st/500,0,1)
    a=np.asarray(Image.open(D+'seoul.riversdf.png').convert('RGB')); box=json.load(open(D+'seoul.riverbank.json'))['box']
    hi=(a[...,0]>128)|(a[...,2]>127); j,i=np.nonzero(hi); gx=np.round((box[0]+(i+.5)*4-x0)/st).astype(int); gz=np.round((box[1]+(j+.5)*4-z0)/st).astype(int)
    R=np.zeros((nz,NX),bool); ok=(gx>=0)&(gx<NX)&(gz>=0)&(gz<nz); R[gz[ok],gx[ok]]=True
    mine=E.copy(); mine[:,nx:]=True; T[R&mine]=0
    c=np.clip(np.round(np.maximum(T,0)/u),0,65535)
    write('land.bin',c); print('T east: pct',np.percentile(T[:,nx:][E[:,nx:]],[5,50,95]).round(1))
else:
    g=open('laid.bin','rb').read(); N=np.frombuffer(g,'<u2',NX*nz,36).reshape(nz,NX); q=36+NX*nz*2; nr=np.unpackbits(np.frombuffer(g[q+4:q+4+(NX*nz+7)//8],np.uint8),bitorder='little')[:NX*nz].reshape(nz,NX)
    near=edt(~E)*st<=40; out=np.zeros((nz,NX),np.uint16); out[:,:nx]=O; east=np.zeros_like(E); east[:,nx:]=True
    far=edt(~E)*st>600
    take=near|east; out[take]=N[take]; co=far&east; out[co]=np.round(out[co]/50)*50
    r=np.zeros((nz,NX),np.uint8); r[:,:nx]=riv; r[take]=nr[take]
    # (the deep list counts points of the grid: its numbers follow the wider rows)
    d=[((a//nx)*NX+a%nx,v) for a,v in deep]; d.sort()
    write(D+'seoul.terrain.bin',out,r,d); print('points changed of the old field',(out[:,:nx]!=O).sum(),'of',O.size)
