"""The text file crates/kta-core/examples/complex_geo.rs reads (see tools/world/complex_osm.py), from
the Overture land use and buildings and the start_date tags of the OSM boxes; and drops the use
sites (seoul.uses.json) whose building was taken out.
Usage: MAPCHECK=<work folder> python3 -I complexes.py txt <out.txt> | uses <uses.json>
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import re,glob
from buildcheck import name
def txt(out):
    """Rings and apartment blocks with their years."""
    year={}; way=re.compile(r'<(?:way|relation) id="(\d+)"'); st=re.compile(r'k="(?:building:)?start_date" v="(\d{4})')
    for f in glob.glob(D+'raw/osm/c_*.osm'):
        cur=None
        for l in open(f,encoding='utf8'):
            m=way.search(l)
            if m: cur=m[1]; continue
            m=st.search(l)
            if m and cur and 1900<int(m[1])<2035: year[cur]=int(m[1])
    num=lambda r: re.sub(r'^[wr](\d+).*',r'\1',r['sources'][0]['record_id'] or '0')
    E=extent(); lg,LU=ov('land_use'); bg,B=ov('building'); n=k=0
    with open(out,'w') as o:
        for p,r in zip(lg,LU):
            if r['class']!='residential' or not E.intersects(p): continue
            nm=name(r) or ''; ph=re.search(r'(\d{1,2})\s*(단지|차)',nm); apt=bool(re.search(r'아파트|단지|맨션|타운|빌리지|자이|래미안|푸르지오|아이파크|힐스테이트|e편한|롯데캐슬|센트레빌|더샵|SK뷰|데시앙|두산위브|꿈에그린|IPark|Apt|apartment',nm,re.I))
            for q in getattr(p,'geoms',[p]):
                if q.geom_type!='Polygon': continue
                xy=np.array(q.exterior.coords)[:-1]; o.write(f"L {num(r)} {int(bool(nm))} {year.get(num(r),0)} {int(apt)} {min(int(ph[1]),31) if ph else 0} {len(xy)} "+' '.join('%.1f %.1f'%tuple(v) for v in xy)+'\n'); n+=1
        for p,r in zip(bg,B):
            if r['class']=='apartments' and E.intersects(p): c=p.centroid; o.write(f"A {year.get(num(r),0)} {int(r['num_floors'] or 0)} {c.x:.1f} {c.y:.1f}\n"); k+=1
    print(n,'rings',k,'apartments',len(year),'years')
def uses(path):
    g,b,_=game(); gone=np.load(D+'out/bc.npz')['gone']; T=STRtree(g[gone]); K=STRtree(g[~gone]); s=open(path).read(); d=json.loads(s); cut={}
    for k,n,o in(('sites',9,2),('restyle',4,0)):
        v=d[k]; a=s.index('"'+k+'":[')+len(k)+4; e=s.index(']',a); f=s[a:e].split(','); keep=[]
        for i in range(0,len(v),n):
            p=shapely.Point(v[i+o],v[i+o+1])
            if not(len(T.query(p,predicate='intersects')) and not len(K.query(p,predicate='intersects'))): keep+=f[i:i+n]
        cut[k]=(len(v)-len(keep))//n
        s=s[:a]+','.join(keep)+s[e:]
    json.loads(s); open(path,'w').write(s); print('dropped',cut)
if __name__=='__main__': {'txt':txt,'uses':uses}[sys.argv[1]](sys.argv[2])
