"""The river's files for the wider map: the old ones as they are up to x 8900, the new ones beyond; its riverside parks
new where the south-east is built."""
import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import json,numpy as np,sys,struct
from PIL import Image,ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from osm import xy
D=REPO+'/web/public/data/'; import subprocess,io
git=lambda f: subprocess.check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/'+f])
ob=json.loads(git('seoul.riverbank.json')); nb=json.load(open('rv/seoul.riverbank.json'))
oi=np.asarray(Image.open(io.BytesIO(git('seoul.riversdf.png'))).convert('RGB')); ni=np.array(Image.open('rv/seoul.riversdf.png').convert('RGB'))
assert oi.shape[0]==ni.shape[0]; n=int((8900+5000)/4); d=np.abs(oi[:,:n,0].astype(int)-ni[:,:n,0]); print('R differs in',(d>0).mean(),'most',d.max())
E=[xy(*p) for p in json.load(open('se_extent.json'))['polys'][0]['ring']]
im=Image.new('1',(ni.shape[1],ni.shape[0])); ImageDraw.Draw(im).polygon([((x+5000)/4,(z-nb['box'][1])/4) for x,z in E],fill=1); E=np.asarray(im)
out=ni.copy(); out[:,:n,0]=oi[:,:n,0]; b=ni[...,2].copy(); b[:,:n]=np.where(E[:,:n],np.maximum(ni[:,:n,2],oi[:,:n,2]),oi[:,:n,2]); out[...,2]=b; out[...,1]=0
print('parks in the old box: new only',((b[:,:n]>0)&(oi[:,:n,2]==0)).sum()*16,'m2')
Image.fromarray(out,'RGB').save(D+'seoul.riversdf.png',optimize=True)
P=lambda k:[(k[i],k[i+1]) for i in range(0,len(k),2)]; F=lambda p:[v for q in p for v in q]
banks=[]
for o,w,c in zip(ob['banks'],nb['banks'],ob['closed']):
    if c: banks.append(o); continue
    o,w=P(o),P(w); rev=o[0][0]>o[-1][0]
    if rev: o,w=o[::-1],w[::-1]
    o=[p for p in o if p[0]<8900] if all(p[0]<8900 for p in o[:10]) else o; k=next(i for i,p in enumerate(w) if p[0]>=8900 and p[0]<9100)
    print('joins',o[-1],w[k]); s=o+w[k:]; banks.append(F(s[::-1] if rev else s))
ob.update(box=nb['box'],banks=banks,_doc=ob['_doc'].replace('relation 152336','relations 152336, 3769500')); json.dump(ob,open(D+'seoul.riverbank.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
import shutil; shutil.copy('river/seoul.river.json',D+'seoul.river.json')
