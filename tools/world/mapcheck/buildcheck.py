"""Checks every building of the tiles against sources other than the register they come from.

The tiles' buildings are the national register (국토교통부 GIS건물통합정보, 2026-11-09); it keeps
demolished houses for years and lacks many finished complexes. Compared here with:
  OSM   OpenStreetMap buildings of Overture's release (each with the date of its last edit)
  CLSM  East Asian Buildings (doi 10.5281/zenodo.8174931, CC BY 4.0; read off ~0.5 m imagery of
        about 2020), as Overture carries it where OSM has nothing
  S2    Sentinel-2 L2A, 10 m, autumn 2018/2020/2022/2024/2026: how much the ground changed
Writes out/buildings.csv (a row each: class, source, confidence), out/zones.json (areas whose
register houses are gone), out/missing.csv and out/buildcheck.txt (the counts).
Usage: MAPCHECK=<work folder> python3 -I buildcheck.py     (about a minute)
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import csv
from scipy import ndimage as nd
from scipy.cluster.hierarchy import fcluster,linkage
name=lambda r:(r['names'] or {}).get('primary') or ''
upd=lambda r:(r['sources'][0]['update_time'] or '')[:10]
rid=lambda r:r['sources'][0]['record_id']

# Zones looked at one by one in the before/after images (chip.py) and turned down: old houses that still
# stand, or only a neighbour's shadow that moved.
KEEP=[(1229,-9178,'은평 한옥마을: standing'),(-3277,5085,'shadow'),(3168,-1582,'not certain'),(5631,-949,'shadow of a new tower beside them'),(3901,1973,'shadow'),(4051,2254,'shadow'),
 (1467,321,'standing'),(4762,-1948,'shadow'),(3233,-1647,'standing'),(334,-7253,'standing'),(-2970,2158,'shadow'),(3952,-572,'shadow'),(-1156,5763,'shadow'),(-1224,4006,'shadow')]

def change():
    """Relative change of each 10 m pixel to autumn 2026: rms over five log bands matched by median
    and quartiles, 3x3 mean. Unchanged fabric: median 0.17, 95 % under 0.5."""
    def f(t):
        d=s2(t); v=np.stack([np.log(np.maximum(d[k],30)) for k in BANDS]); m=np.median(v,axis=(1,2),keepdims=True); q=np.percentile(v,[25,75],axis=(1,2))
        return np.stack([nd.uniform_filter(x,3) for x in (v-m)/(q[1]-q[0])[:,None,None]])
    z=f('26fall'); return np.stack([np.sqrt(((f(t)-z)**2).mean(0)) for t in('18fall','20fall','22fall','24fall')])

def plain_change():
    """The same between plain reflectances (1e-4 units, bands matched by median): tells real changes
    from noise in the dark shadows of towers, which the log measure exaggerates."""
    f=lambda t:np.stack([nd.uniform_filter(d/np.median(d)*m,3) for d,m in zip(s2(t).values(),(500,650,650,1800,1500))]); z=f('26fall')
    return np.stack([np.abs(f(t)-z).mean(0) for t in('18fall','20fall','22fall')]).max(0)

def best(g,o,sel):
    """Covered share and best IoU of each g by the outlines o[sel], and that outline."""
    a,b=STRtree(o[sel]).query(g,predicate='intersects'); b=np.where(sel)[0][b]; A=shapely.area(g)
    ia=shapely.area(shapely.intersection(g[a],o[b])); iou=ia/(A[a]+shapely.area(o)[b]-ia)
    cov=np.bincount(a,ia,len(g))/np.maximum(A,1e-6); s=np.argsort(iou); bi=np.zeros(len(g)); bo=np.full(len(g),-1); bi[a[s]]=iou[s]; bo[a[s]]=b[s]
    return np.minimum(cov,1),bi,bo

def main():
    E=extent(); shapely.prepare(E)
    g,b,_=game(); og,O=ov('building'); lg,LU=ov('land_use'); n=len(g)
    A=shapely.area(g); c=shapely.centroid(g); x,y=shapely.get_x(c),shapely.get_y(c); h=np.array([t['h'] for t in b]); osm=np.array([r['sources'][0]['dataset']=='OpenStreetMap' for r in O])
    cO,iO,jO=best(g,og,osm); cC,iC,_=best(g,og,~osm)
    C=change(); q=px(x,y); v4=C[:,q[0],q[1]]; v=v4[:3].max(0)
    w=plain_change()[q]; print('plain change of all, percentiles 50 75 90 95 99',np.percentile(w,[50,75,90,95,99]).round())
    f26,s26=s2('26fall'),s2('26spring'); nv=np.minimum(*[(d['nir'][q]-d['red'][q])/(d['nir'][q]+d['red'][q]+1) for d in(f26,s26)])
    P=np.c_[x,y]; from scipy.spatial import cKDTree
    KD=cKDTree(P); nb=KD.query(P,k=9,distance_upper_bound=30)[1]
    low=h<16; match=(iO>=.35)
    def vote(fl,among):
        m=np.r_[fl&among,False]; k=np.r_[among,False]; s=m[nb].sum(1)/np.maximum(k[nb].sum(1),1); return among&((fl&(s>.25))|(s>=.7))
    gone=np.zeros(n,bool); src=['']*n; conf=['']*n; zones=[]
    CT=STRtree(c); OT=STRtree(shapely.centroid(og))
    def zone(kind,p,r,j,th,why,cf,wmin=0):
        nonlocal gone
        if not len(j) or any(math.hypot(p.centroid.x-a,p.centroid.y-e)<12 for a,e,_ in KEEP): return
        am=np.zeros(n,bool); am[j]=1; am&=~gone; fl=am.copy() if th<=0 else vote((v>=th)&(w>=wmin),am); k=np.where(fl)[0]
        zones.append(dict(kind=kind,id=rid(r) if r else '',date=upd(r) if r else '',x=round(p.centroid.x),z=round(p.centroid.y),area=round(p.area),inside=len(j),gone=int(len(k)),share=round(len(k)/max(1,am.sum()),2),chg=round(float(np.median(v[j])),2),osm_new=int(sum(O[t]['sources'][0]['dataset']=='OpenStreetMap' for t in OT.query(p,predicate='contains'))),clsm=int(sum(O[t]['sources'][0]['dataset']!='OpenStreetMap' for t in OT.query(p,predicate='contains'))),ring=[[round(a,1),round(e,1)] for a,e in max(getattr(p,'geoms',[p]),key=lambda t:t.area).exterior.coords]))
        gone[k]=1
        for t in k: src[t]=why; conf[t]=cf
    # 1 mapped construction sites: every old building whose ground changed (tall ones no older source knows are new)
    for p,r in zip(lg,LU):
        if r['class'] in('construction','brownfield','greenfield') and p.area>300 and E.intersects(p):
            j=CT.query(p,predicate='contains'); j=j[low[j]|(cC[j]>.3)|((cO[j]>.3)&(iO[j]<.35))]; j=j[~((iO[j]>.5)&(np.array([upd(O[t]) if t>=0 else '' for t in jO[j]],dtype='U10')>upd(r)[:4]))]
            zone('site',p,r,j,.38,f'OSM {r["class"]} {rid(r)} {upd(r)} + Sentinel-2 change','high')
    # 2 housing complexes mapped by OSM where the register still has the houses they replaced: the
    #   ground changed since 2018, or the houses lie under the mapped towers (older complexes)
    og_o=np.where(osm)[0]; a_,b_=STRtree(og[og_o]).query(g,predicate='intersects'); b_=og_o[b_]
    under=np.zeros(n); t=shapely.area(shapely.intersection(g[a_],og[b_])); ao=shapely.area(og)[b_]; k=(t/(A[a_]+ao-t)<.25)&(ao>1.5*A[a_]); np.maximum.at(under,a_[k],(t/np.maximum(A[a_],1e-6))[k])
    for p,r in sorted(((p,r) for p,r in zip(lg,LU) if r['class']=='residential' and 1500<p.area<4e5 and E.intersects(p)),key=lambda t:t[0].area):
        j=CT.query(p,predicate='contains'); j=j[low[j]&~match[j]&(h[j]<14)&~gone[j]]
        if len(j)<8: continue
        if (under[j]>.2).sum()>=max(5,.2*len(j)): zone('complex',p,r,j,0,f'OSM residential {rid(r)} {upd(r)}: under its mapped towers','high')
        elif ((v[j]>=.45)&(w[j]>=250)).sum()>=max(8,.35*len(j)): zone('complex',p,r,j,.45,f'OSM residential {rid(r)} {upd(r)} + Sentinel-2 change','high',250)
    # 3 clusters nobody has mapped
    m=np.where((v>=.7)&(w>=330)&~gone&low&(A>25)&~match)[0]; cl=fcluster(linkage(P[m],'single'),30,'distance'); k=np.bincount(cl)
    for i in np.where(k>=6)[0]:
        j=m[cl==i]; hull=shapely.convex_hull(shapely.multipoints(c[j])).buffer(14); al=CT.query(hull,predicate='contains'); al=al[low[al]&~match[al]&~gone[al]]
        if len(j)/max(1,len(al))>=.6: zone('cluster',hull,None,al,.5,'Sentinel-2 change only','medium',250)
    # 4 single old houses under a taller building OSM maps there
    tall=np.array([(r['height'] or (r['num_floors'] or 0)*3.0)>=20 for r in O]); k=tall[b_]&(t/(A[a_]+ao-t)<.25)&(ao>1.5*A[a_])&(t>.6*A[a_]); u=np.unique(a_[k]); u=u[~gone[u]&(h[u]<14)&~match[u]]
    for i in u: src[i]='under a taller building of OSM'; conf[i]='medium'
    gone[u]=1; print('single houses under towers',len(u))
    # classes
    cls=np.where(gone,'gone','unknown').astype('U12'); any_=np.maximum(cO,cC); bi=np.maximum(iO,iC)
    ok=~gone&(any_>=.5); dif=ok&(bi<.3)&(A>=100); cls[ok]='confirmed'; cls[dif]='different'; cls[~gone&~ok&(any_>=.15)]='different'
    for i in np.where(~gone)[0]:
        t=jO[i]
        if cls[i]!='unknown': src[i]=(f'OSM {rid(O[t])} {upd(O[t])}' if cO[i]>=cC[i] and t>=0 else 'CLSM (about 2020)'); conf[i]='high' if cls[i]=='confirmed' and v[i]<.5 and bi[i]>=.5 else 'medium'
        else: src[i]='register 2026-11-09 only'+('; ground changed since 2018-22' if v[i]>=.7 else '; block unchanged since 2018' if v4[0,i]<.35 else '')+('; green in both seasons' if nv[i]>.5 and A[i]>200 else ''); conf[i]='low'
    sh=lambda i:('%.2f'%i)
    with open(D+'out/buildings.csv','w',newline='') as f:
        w=csv.writer(f); w.writerow('tile index x z area height levels kind class confidence source osm_cover clsm_cover best_iou change ndvi osm_height osm_floors'.split())
        for i,t in enumerate(b):
            r=O[jO[i]] if jO[i]>=0 and iO[i]>.35 else {}
            w.writerow([t['f'],t['i'],round(x[i],1),round(y[i],1),round(A[i]),t['h'],t['lv'],t['k'],cls[i],conf[i],src[i],sh(cO[i]),sh(cC[i]),sh(bi[i]),sh(v[i]),sh(nv[i]),r.get('height') or '',r.get('num_floors') or ''])
    json.dump(zones,open(D+'out/zones.json','w'))
    np.savez_compressed(D+'out/bc.npz',gone=gone,v=v,cls=cls)
    o=open(D+'out/buildcheck.txt','w')
    def pr(*a): print(*a); print(*a,file=o)
    pr('buildings',n,'floor area m2',round(A.sum()))
    for k,m_ in collections.Counter(cls).most_common(): pr(k,m_,'%.1f %%'%(100*m_/n),'area %.1f %%'%(100*A[cls==k].sum()/A.sum()))
    u=cls=='unknown'; pr('of the unknown: block unchanged since 2018',int((u&(v4[0]<.35)).sum()),'changed',int((u&(v>=.7)).sum()),'green',int((u&(nv>.5)&(A>200)).sum()))
    hs=[(h[i],O[jO[i]]['height'] or O[jO[i]]['num_floors']*3.0) for i in np.where((iO>.5)&~gone)[0] if O[jO[i]]['height'] or O[jO[i]]['num_floors']]; hs=np.array(hs); e=hs[:,0]-hs[:,1]
    pr('heights: OSM has one for',len(hs),'median difference %.1f m'%np.median(e),'within 3 m %.0f %%'%(100*(abs(e)<=3).mean()),'off by over 10 m',int((abs(e)>10).sum()))
    for k in('site','complex','cluster'): z=[t for t in zones if t['kind']==k and t['gone']]; pr('zones',k,len(z),'gone',sum(t['gone'] for t in z))
if __name__=='__main__': main()
