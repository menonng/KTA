"""Blocks for seoul.plains.json in the south-east: surface car parks, building sites and the still water (석촌호수), from
OpenStreetMap, less streets, houses and the parks already drawn."""
import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import sys,json,base64,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,REPO+'/tools/world')
from osm import *
from PIL import Image,ImageDraw
def runs(s,n):
    b=base64.b64decode(s+'='*(-len(s)%4)); out=np.zeros(n,np.uint8); o=v=sh=0
    for c in b:
        v|=(c&127)<<sh; sh+=7
        if c<128: out[o:o+(v>>4)]=v&15; o+=v>>4; v=sh=0
    return out
o=Osm('data-src/osm/se.osm'); E=shapely.Polygon([xy(*p) for p in json.load(open('se_extent.json'))['polys'][0]['ring']]); R=2; x0,z0,x1,z1=[int(v//250)*250 for v in E.bounds]; x1+=250; z1+=250
w,h=(x1-x0)//R+1,(z1-z0)//R+1; im=Image.new('L',(w,h)); d=ImageDraw.Draw(im); q=lambda L:[((x-x0)/R,(z-z0)/R) for x,z in L]
def fill(g,v):
    for p in ([g] if g.geom_type=='Polygon' else getattr(g,'geoms',[])):
        if p.geom_type=='Polygon': d.polygon(q(p.exterior.coords),fill=v); [d.polygon(q(r.coords),fill=0) for r in p.interiors]
n={}
for want,v in ((lambda t:t.get('amenity')=='parking' and t.get('parking','surface')=='surface' and 'building' not in t,7),(lambda t:t.get('landuse') in('construction','brownfield'),9)):
    for t,g,i in o.areas(want):
        if g is not None and g.area>150: fill(g,v); n[v]=n.get(v,0)+1
site=np.array(im)==9
import pickle; P=pickle.load(open('river/g.pkl','rb')); 
for k in('r9856886','w1004877289'): fill(P[k],12)
pond=np.array(im)==12; A=np.array(im); m=Image.new('L',(w,h)); dd=ImageDraw.Draw(m)
for l in open('mapall.jsonl'):
    r=json.loads(l)
    if r['t']=='b': dd.polygon(q(r['p']),fill=1)
    elif r['t']=='r' and len(r['p'])>1: dd.line(q(r['p']),fill=1,width=max(1,round((r['w']+(0 if (r['k']&127)>=5 else 6))/R)))
mask=np.array(m)>0; A[mask&~pond]=0
for b in json.load(open(REPO+'/web/public/data/seoul.parks.json'))['blocks']:
    i,j=(b['b'][0]*250-x0)//R,(b['b'][1]*250-z0)//R
    if 0<=i<w-126 and 0<=j<h-126: c=runs(b['g'],126*126).reshape(126,126)
    else: continue
    s=A[j:j+126,i:i+126]; s[(c>0)&(s!=12)]=0
# the channels' own ground (streams) keeps clear by itself (streamclear)
from scipy import ndimage as nd
for v in(7,9):
    l,k=nd.label(A==v); s=np.bincount(l.ravel()); s[0]=99; A[(s<20)[l]]=0
def enc(a):
    a=a.ravel(); c=np.flatnonzero(np.diff(a))+1; at=np.r_[0,c]; ln=np.diff(np.r_[at,len(a)]); out=bytearray()
    for p,k in zip(at,ln):
        v=(int(k)<<4)|int(a[p])
        while v>127: out.append(v&127|128); v>>=7
        out.append(v)
    return base64.b64encode(bytes(out)).decode().rstrip('=')
import subprocess; t=subprocess.check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/seoul.plains.json']).decode(); have={tuple(b['b']) for b in json.loads(t)['blocks']}; new=[]
for bj in range(z0//250,z1//250):
    for bi in range(x0//250,x1//250):
        if (bi,bj) in have: continue
        a=np.zeros((126,126),np.uint8); s=A[(bj*250-z0)//R:,(bi*250-x0)//R:][:126,:126]; a[:s.shape[0],:s.shape[1]]=s
        if a.any(): new.append(dict(b=[bi,bj],g=enc(a),o=[]))
k=t.rindex(']}'); nl='\n' if t[:k].endswith('\n') else ''; k=len(t[:k].rstrip()); D=REPO+'/web/public/data/seoul.plains.json'
open(D,'w').write(t[:k]+''.join(',\n'+json.dumps(x,separators=(',',':')) for x in new)+nl+t[k:].lstrip()); json.load(open(D)); print(n,len(new),'blocks; m2',{v:int((A==v).sum()*4) for v in(7,9,12)})
