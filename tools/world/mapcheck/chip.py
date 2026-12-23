import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *; from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
SZ=int(os.environ.get('SZ','300'))
_d={}
def rgb(tag,x,z,h):
    d=_d.setdefault(tag,s2(tag)); u=np.linspace(-h,h,SZ); X,Z=np.meshgrid(x+u,z+u); e,n=utm(X,Z); r,c=(B0[3]-n)/10-.5,(e-B0[0])/10-.5
    return np.dstack([np.clip((map_coordinates(d[k],[r,c],order=1)-150)/(3200 if tag=='26spring' else 2300),0,1)**.65*255 for k in('red','green','blue')]).astype(np.uint8)
def chips(items,out,tags=('18fall','22fall','26fall'),cols=1,mark=None):
    g,b,o=game(); og,O=ov('building'); T,OT=STRtree(g),STRtree(og); rd=[q for q in o if q['t']=='r']; RT=STRtree([shapely.LineString(q['p']) for q in rd]); lg,L=ov('land_use'); LT=STRtree(lg)
    n=len(tags)+1; rows=[]
    for name,x,z,h in items:
        im=Image.new('RGB',(SZ*n,SZ+14),(20,20,20)); 
        for k,t in enumerate(tags): im.paste(Image.fromarray(rgb(t,x,z,h)),(k*SZ,14))
        p=Image.new('RGB',(SZ*2,SZ*2),(238,234,226)); D2=ImageDraw.Draw(p); bx=shapely.box(x-h,z-h,x+h,z+h); f=lambda c:[((q[0]-x+h)/h*SZ,(q[1]-z+h)/h*SZ) for q in c]
        polys=lambda G:[r for r in getattr(G,'geoms',[G]) if r.geom_type=='Polygon']
        for i in LT.query(bx):
            cl=L[i]['class']; col={'construction':(240,200,120),'brownfield':(220,190,140),'park':(190,220,170),'residential':(228,222,236),'military':(215,215,190),'school':(235,225,170),'railway':(210,200,215)}.get(cl)
            if col and lg[i].area<3e6: 
                for r in polys(lg[i]): D2.polygon(f(r.exterior.coords),fill=col)
        for i in RT.query(bx): D2.line(f(rd[i]['p']),fill=(255,255,255) if rd[i]['k']<7 else (250,220,200),width=max(1,int(rd[i]['w']/h*SZ)))
        for i in OT.query(bx):
            isO=O[i]['sources'][0]['dataset']=='OpenStreetMap'
            for r in polys(og[i]): D2.polygon(f(r.exterior.coords),fill=(120,190,215) if isO else (190,225,190))
        for i in T.query(bx):
            for r in polys(g[i]):
                if mark is not None and mark[i]: D2.polygon(f(r.exterior.coords),fill=(250,170,60))
                D2.line(f(r.exterior.coords),fill=(200,30,30) if b[i]['h']<16 else (120,0,120),width=2)
        im.paste(p.resize((SZ,SZ),Image.LANCZOS),((n-1)*SZ,14)); ImageDraw.Draw(im).text((3,1),f'{name} ({x:.0f},{z:.0f}) +-{h:.0f}m  {" ".join(tags)} | red: game, blue: OSM, green: CLSM',fill=(255,255,255)); rows.append(im)
    R_=math.ceil(len(rows)/cols); sh=Image.new('RGB',(rows[0].width*cols,rows[0].height*R_))
    for i,r in enumerate(rows): sh.paste(r,((i%cols)*r.width,(i//cols)*r.height))
    sh.save(out)
if __name__=='__main__':
    # chip.py <out.png> name,x,z,half ...   (MARK=1: fill the buildings buildcheck.py calls gone)
    it=[]
    for a in sys.argv[2:]: v=a.split(','); it.append((v[0],float(v[1]),float(v[2]),float(v[3])))
    chips(it,sys.argv[1],cols=1 if len(it)<5 else 2 if len(it)<15 else 3,mark=np.load(D+'out/bc.npz')['gone'] if os.environ.get('MARK') else None)
