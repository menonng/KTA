"""Inputs for tools/world/streams_geo.py: 탄천 and 양재천 within the south-east, their steps."""
import os
import sys,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from osm import *
import shapely.geometry
o=Osm('data-src/osm/se.osm'); E=shapely.Polygon([xy(*p) for p in json.load(open('se_extent.json'))['polys'][0]['ring']]).buffer(-60).union(shapely.geometry.box(12400,6000,13400,7300))
def cutway(*ids):
    L=[]
    for i in ids:
        p=o.line(i); L=L+p[1:] if L else p
    g=shapely.LineString(L).intersection(E); g=max(g.geoms,key=lambda q:q.length) if g.geom_type!='LineString' else g; return list(g.coords)
T=cutway('768407483'); Y=cutway('26505520','929676175'); print('탄천',len(T),shapely.LineString(T).length,T[0],T[-1]); print('양재천',shapely.LineString(Y).length,Y[0],Y[-1])
n=1
with open('streams_water.osm','w') as f, open('stream_pts.txt','w') as q:
    f.write('<osm>'); ws=[]
    for wid,L in ((1,T),(2,Y)):
        r=[]
        for x,z in L: la,lo=ll(x,z); f.write(f'<node id="{n}" lat="{la:.7f}" lon="{lo:.7f}"/>'); r.append(n); n+=1
        ws.append(f'<way id="{wid}">'+''.join(f'<nd ref="{k}"/>' for k in r)+'</way>')
        g=shapely.LineString(L)
        for s in range(0,int(g.length),100): p=g.interpolate(s); q.write(f'{p.x:.1f} {p.y:.1f}\n')
    f.write(''.join(ws)+'</osm>')
el=[]; seen=set()
for i,(nd,t) in o.way.items():
    if t.get('highway')=='steps':
        el.append(dict(type='way',id=int(i),nodes=[int(a) for a in nd],tags=t))
        for a in nd:
            if a in o.node and a not in seen: seen.add(a); la,lo=ll(*o.node[a]); el.append(dict(type='node',id=int(a),lat=la,lon=lo))
json.dump(dict(elements=el),open('steps.json','w')); json.dump({},open('survey0.json','w')); print(len(el))
