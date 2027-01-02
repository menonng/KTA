import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import sys,json; sys.path.insert(0,REPO+'/tools/world'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import public_names as P, shapely
from osm import xy
F=REPO+'/web/public/data/seoul.dongs.json'; d=json.load(open(F,encoding='utf8')); A=json.load(open('adm/admin.json'))['elements']
E=shapely.Polygon([xy(*p) for p in json.load(open('se_extent.json'))['polys'][0]['ring']])
pol=lambda r: max((shapely.Polygon(q).buffer(0) for q in P.rings(r) if len(q)>3),key=lambda p:p.area,default=None)
gus=[(r['tags']['name'],pol(r)) for r in A if r['tags']['admin_level']=='6']; have=[(q['n'],shapely.Polygon(list(zip(q['r'][::2],q['r'][1::2]))).buffer(0)) for q in d['dongs']]; new=[]
for r in A:
    if r['tags']['admin_level']!='8': continue
    g=pol(r)
    if g is None: print('no ring',r['tags']['name']); continue
    if g.intersection(E).area<2000: continue
    n=r['tags']['name'].replace('·','·')
    if any(h.intersection(g).area>.5*g.area for _,h in have): continue
    c=g.representative_point(); gu=next((a for a,q in gus if q is not None and q.contains(c)),None)
    o=max([g] if g.geom_type=='Polygon' else g.geoms,key=lambda p:p.area)
    new.append(dict(n=n,gu=gu,r=[round(v) for p in P.simplify([tuple(p) for p in o.exterior.coords][:-1]+[tuple(o.exterior.coords[0])],12)[:-1] for v in p]))
d['dongs']+=new; json.dump(d,open(F,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(new),[(q['n'],q['gu'],len(q['r'])//2) for q in new])
