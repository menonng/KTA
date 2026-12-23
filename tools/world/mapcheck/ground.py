"""What each plain really is: gives every empty 2 m cell of the plains (plains.py) a ground class from
OpenStreetMap and, where nothing is mapped, from Sentinel-2; writes out/plains.csv (one row a plain:
what, source, confidence) and out/ground.npz (the raster). Usage: MAPCHECK=... python3 -I ground.py
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cover import *; from scipy import ndimage as nd; import csv
from buildcheck import name,upd,rid
NONE,LAWN,SOIL,WOODS,BED,TURF,PAVE,LOT,GRAVEL,SITE,YARD,STREAM,POND=range(13)
CN=['','lawn','bare soil','trees','planting','sports turf','paving','car park','railway land / ballast','construction site','works yard','stream','pond']
def main():
    L=np.load(D+'out/plains_lab.npz')['L']; P=json.load(open(D+'out/plains_raw.json')); keep={q['id'] for q in P}
    m=np.isin(L,list(keep)); yy,xx=np.nonzero(m); x=X0+(xx+.5)*R; z=Z0+(yy+.5)*R
    e,n=utm(x,z); fr=[(B0[3]-n)/10-.5,(e-B0[0])/10-.5]; smp=lambda b: nd.map_coordinates(b,fr,order=1,mode='nearest')
    F,Sp=s2('26fall'),s2('26spring'); nv=lambda d:(smp(d['nir'])-smp(d['red']))/(smp(d['nir'])+smp(d['red'])+1)
    v1,v2=nv(F),nv(Sp); v=np.minimum(v1,v2); red=smp(F['red']); rb=red/np.maximum(smp(F['blue']),1)
    c=np.where(v>.62,WOODS,np.where(v>.38,LAWN,np.where((rb>1.55)&(red>1450),SOIL,PAVE))).astype(np.uint8)
    lg,LU=ov('land_use'); dg,LA=ov('land'); ig,IN=ov('infrastructure'); wg,WA=ov('water')
    poly=[(p,r) for q in((lg,LU),(dg,LA),(ig,IN),(wg,WA)) for p,r in zip(*q) if p.geom_type in('Polygon','MultiPolygon')]
    src=np.full(len(x),-1,np.int32); veg=np.where(v>.62,WOODS,np.where(v>.33,LAWN,0)).astype(np.uint8)
    def lay(cl,f):
        """cl: class name(s) of OSM; f(mask)->classes; the smaller polygon wins."""
        ks=[k for k,(p,r) in enumerate(poly) if r['class'] in cl]
        if not ks: return
        a=np.zeros((H,W),np.int32); ks.sort(key=lambda k:-poly[k][0].area); features.rasterize(((poly[k][0],k+1) for k in ks),out=a,transform=TF)
        h=a[yy,xx]; i=h>0; w=f(i); i2=i&(w>0); c[i2]=w[i2]; src[i2]=h[i2]-1
    K=lambda k:(lambda i:np.full(len(x),k,np.uint8)); G=lambda k:(lambda i:np.where(veg>0,veg,k).astype(np.uint8))
    lay(('military','base','training_area','range'),G(PAVE)); lay(('commercial','retail','hospital','school','university','college','education','residential','religious','resort'),G(PAVE))
    lay(('industrial','plant','works'),G(YARD)); lay(('railway',),G(GRAVEL)); lay(('substation',),G(GRAVEL))
    lay(('park','garden','village_green','recreation_ground','cemetery','grave_yard'),lambda i:np.where(v>.55,WOODS,np.where(v>.3,LAWN,PAVE)).astype(np.uint8))
    lay(('wood','forest','scrub','shrub','heath'),K(WOODS)); lay(('grass','grassland','meadow','golf_course','camp_site'),K(LAWN)); lay(('flowerbed','farmland','allotments'),K(BED))
    lay(('sand','bare_rock'),K(SOIL)); lay(('pedestrian','plaza','platform','helipad'),K(PAVE)); lay(('track',),K(TURF)); lay(('pitch','driving_range'),lambda i:np.where((rb>1.5)&(v<.3),SOIL,TURF).astype(np.uint8))
    lay(('parking','parking_space'),K(LOT)); lay(('construction','brownfield','greenfield'),lambda i:np.where(v1<.5,SITE,veg).astype(np.uint8)); lay(('river','stream','water'),K(STREAM)); lay(('pond','reservoir'),K(POND))
    sj=json.load(open(os.path.join(D,'..','geo','streams.json')))
    st=[shapely.LineString([a[:2],b[:2]]).buffer((a[5]+b[5])/4+4) for q in sj.values() for a,b in zip(q['rows'],q['rows'][1:]) if math.dist(a[:2],b[:2])<200]
    a=np.zeros((H,W),np.uint8); ras(st,1,a); i=a[yy,xx]>0; c[i&(src<0)]=STREAM; u=i&(src>=0); c[u&np.isin(c,(LAWN,WOODS,PAVE,SOIL,BED,GRAVEL))]=STREAM
    saet=shapely.union_all([p for p,r in poly if (name(r) or '')=='여의도샛강생태공원']); a[:]=0; ras([saet],1,a); river=(a[yy,xx]>0)  # the 샛강 park: built by the streams layer
    A=np.zeros((H,W),np.uint8); A[yy,xx]=c
    # majority over 7 cells so the 10 m image pixels leave no crumbs; mapped areas keep their edge
    best=np.zeros((H,W),np.float32)-1; B=np.zeros((H,W),np.uint8)
    for k in range(1,13): t=nd.uniform_filter((A==k).astype(np.float32),7); w=t>best; best[w]=t[w]; B[w]=k
    q=src<0; A[yy[q],xx[q]]=B[yy[q],xx[q]]; Q=np.zeros((H,W),np.uint8); Q[yy[river],xx[river]]=1; np.savez_compressed(D+'out/ground.npz',a=A,saet=Q)
    c=A[yy,xx]; lab=L[yy,xx]; o=np.argsort(lab,kind='stable'); lab,c,src,v=lab[o],c[o],src[o],v[o]; cut=np.searchsorted(lab,np.array([[p['id'],p['id']+1] for p in P])); 
    _,_,oth=game(); rd=[q for q in oth if q['t']=='r' and q['n']]; RT=STRtree([shapely.LineString(q['p']) for q in rd]); rows=[]; tot=collections.Counter(); big=[r for r in poly]
    named=[(p,name(r)) for p,r in poly if name(r) and r['class'] in('residential','commercial','retail','park','industrial','military','construction','railway','school','university','hospital','stadium','plant','substation','brownfield','parking','pedestrian','plaza') and p.area<8e5]; NT=STRtree([p for p,_ in named])
    for r_,(p,(i,j)) in enumerate(zip(P,cut)):
        s=c[i:j]; k=np.bincount(s,minlength=13); w=k.argsort()[::-1]; N=j-i; t=src[i:j]; ms=(t>=0).mean(); u=collections.Counter(t[t>=0].tolist()).most_common(2); 
        for a_ in range(13): tot[CN[a_]]+=k[a_]*R*R
        ob=[f"{poly[a][1]['class']} {rid(poly[a][1])} {upd(poly[a][1])}" for a,_ in u]
        nm=next((name(poly[a][1]) for a,_ in u if name(poly[a][1])),'')
        if not nm: d=NT.query_nearest(shapely.Point(p['x'],p['z']),max_distance=250); nm='near '+named[d[0]][1] if len(d) else ''
        what=' + '.join(f"{CN[a]} {k[a]/N:.0%}" for a in w[:3] if k[a]/N>.12)
        cf='high' if ms>.7 else 'medium' if ms>.35 or np.mean(v[i:j]>.6)>.6 else 'low'
        rows.append([r_+1,p['id'],round(p['area']),p['x'],p['z'],nm,rd[RT.nearest(shapely.Point(p['x'],p['z']))]['n'],what,'; '.join(ob+['Sentinel-2 2026-05-31, 2026-10-08'] if ms<.98 else ob),cf,p['ds'],p['dm'],round(ms,2)])
    with open(D+'out/plains.csv','w',newline='',encoding='utf8') as f: w=csv.writer(f); w.writerow('rank id area_m2 x z place street what source confidence station_m main_road_m mapped'.split()); w.writerows(rows)
    print({k:round(q/1e6,2) for k,q in tot.most_common()},collections.Counter(r[9] for r in rows),len(rows))
    for r in rows[:62]: print(*r[:1],*r[2:8],r[9],sep=' | ')
if __name__=='__main__': main()
