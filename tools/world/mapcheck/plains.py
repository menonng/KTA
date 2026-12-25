"""Every connected area over 1,500 m2 the game leaves empty, with what the sources say is there:
out/plains_raw.json (ranked) and out/plains_lab.npz. Run cover.py first.
Usage: MAPCHECK=<work folder> [KTADATA=<data folder>] python3 -I plains.py
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cover import *; from scipy import ndimage as nd
a=np.load(D+'out/cover.npz')['a']; free=a==0
dt=nd.distance_transform_edt(free)*R
lab,n=nd.label(dt>5); print('cores',n)
# grow the cores back over the free ground they stand in
d2,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True); L=np.where(free&(d2*R<=6),lab[iy,ix],0)
ar=np.bincount(L.ravel())*R*R; ar[0]=0; k=np.where(ar>=1500)[0]; print('plains',len(k),ar[k].sum()/1e6)
g,b,o=game(); st=np.array([q['p'][0] for q in o if q['t'] in 'se']); mn=[shapely.LineString(q['p']) for q in o if q['t']=='r' and q['k'] in(1,2,3)]
T=STRtree(mn); lg,LU=ov('land_use'); ig,IN=ov('infrastructure'); wg,WA=ov('water'); dg,LA=ov('land')
names=lambda r:(r['names'] or {}).get('primary')
S=[(p,r['subtype']+'/'+r['class'],names(r),r) for q in((lg,LU),(ig,IN),(wg,WA),(dg,LA)) for p,r in zip(*q) if p.geom_type in('Polygon','MultiPolygon') and p.area>200 and r['class'] not in('peninsula',)]
ST=STRtree([s[0] for s in S]); og,O=ov('building'); OT=STRtree(og); osm=np.array([r['sources'][0]['dataset']=='OpenStreetMap' for r in O])
f=s2('26fall'); s=s2('26spring'); out=[]
sl=nd.find_objects(L)
for i in k:
    y,x=sl[i-1]; m=L[y,x]==i; yy,xx=np.nonzero(m); X=X0+(xx+x.start+.5)*R; Z=Z0+(yy+y.start+.5)*R
    j=np.argmax(dt[y,x][m]); cx,cz=X[j],Z[j]; ds=np.hypot(st[:,0]-cx,st[:,1]-cz).min(); dm=T.geometries[T.nearest(shapely.Point(cx,cz))].distance(shapely.Point(cx,cz))
    q=px(X,Z); nv=lambda d:float(np.median((d['nir'][q]-d['red'][q])/(d['nir'][q]+d['red'][q]+1)))
    pts=shapely.points(X[::7],Z[::7]); u=collections.Counter()
    for a_,b_ in zip(*ST.query(pts,predicate='intersects')): u[(S[b_][1],S[b_][2],S[b_][3]['sources'][0]['record_id'])]+=1
    oc=OT.query(pts,predicate='intersects')[1]; bo=np.unique(oc)
    out.append(dict(id=int(i),area=float(ar[i]),x=round(float(cx),1),z=round(float(cz),1),r=round(float(dt[y,x][m].max()),1),ds=round(float(ds)),dm=round(float(dm)),ndvi=[round(nv(s),2),round(nv(f),2)],rb=round(float(np.median(f['red'][q]/f['blue'][q])),2),bright=int(np.median(f['red'][q])),use=[(*a_,round(c/len(pts),2)) for a_,c in u.most_common(4)],bld=round(len(oc)/len(pts),2),nosm=int(osm[bo].sum()),nclsm=int((~osm[bo]).sum())))
for q in out: q['score']=q['area']*math.exp(-q['dm']/150)*(.3+math.exp(-q['ds']/400))
out.sort(key=lambda q:-q['score']); json.dump(out,open(D+'out/plains_raw.json','w'),ensure_ascii=False); np.savez_compressed(D+'out/plains_lab.npz',L=L)
print(np.histogram([q['area'] for q in out],[1500,3000,1e4,3e4,1e5,1e6,1e7]))
for n_,q in enumerate(out[:90]): print(n_,q['id'],round(q['area']),q['x'],q['z'],'r',q['r'],'st',q['ds'],'mr',q['dm'],q['ndvi'],q['rb'],q['bright'],'b',q['bld'],q['nosm'],q['nclsm'],[(u[0].split('/')[1],u[1],u[3]) for u in q['use'][:3]])
