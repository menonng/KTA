import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import sys,json,pickle; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from osm import *
from shapely.geometry import box,Polygon
g=pickle.load(open('river/g.pkl','rb'))
old=json.loads(__import__('subprocess').check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/seoul.river.json'])); new=json.load(open('river/r18000.json'))
P=lambda r:Polygon(r).buffer(0)
w=unary_union([P(old['water']).intersection(box(-9000,-9000,8980,9000)), P(new['water']).intersection(box(8979,-9000,20000,9000)), g['up'].buffer(1)]).intersection(box(-5000,-12000,17000,9000))
if w.geom_type!='Polygon': w=max(w.geoms,key=lambda p:p.area)
ring=[(round(x*2)/2,round(z*2)/2) for x,z in w.exterior.coords[:-1]]
# (as river.py: 3 m apart, the old points kept)
s=set(map(tuple,old['water'])); out=[ring[0]]
for p in ring[1:]:
    if p in s or math.hypot(p[0]-out[-1][0],p[1]-out[-1][1])>=3: out.append(p)
i=[k for k,p in enumerate(out) if p==tuple(old['water'][0])]; out=out[i[0]:]+out[:i[0]] if i else out
A=lambda r:0.5*sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))
if (A(out)>0)!=(A(old['water'])>0): out=[out[0]]+out[:0:-1]
print('old points kept',sum(p in s for p in out),'of',len(s),'total',len(out),'holes',len(w.interiors))
json.dump(dict(_doc=old['_doc'].replace('relation 152336','relations 152336 and 3769500'),box=[-5000.0,-12000.0,17000.0,9000.0],water=[list(p) for p in out],islands=old['islands']),open('river/seoul.river.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
# what is built
south=Polygon([xy(*p) for p in [(37.4860,126.9985),(37.4860,127.0695),(37.4955,127.0735),(37.4985,127.0800),(37.4985,127.1142),(37.5225,127.1142),(37.5300,127.1080),(37.520,127.060),(37.530,127.030),(37.522,127.005),(37.5125,126.985),(37.5035,126.985),(37.4985,126.9985)]])
W=Polygon(out)
riv=W.intersection(Polygon([xy(*p) for p in [(37.49,126.985),(37.515,126.985),(37.521,126.992),(37.55,127.0),(37.55,127.1100),(37.49,127.1142)]]))
north=riv.buffer(150).intersection(box(6900,-500,xy(37.5,127.1095)[0],9000))
E=unary_union([south,riv,north]).buffer(40).buffer(-40); E=max(E.geoms,key=lambda p:p.area) if E.geom_type!='Polygon' else E
E=Polygon(E.exterior).simplify(8)
old_land=unary_union([Polygon([xy(*p) for p in q['ring']]).buffer(0) for q in json.load(open(REPO+'/tools/world/extent.json'))['polys']])
E=E.difference(old_land).buffer(-1); E=Polygon(max(E.geoms,key=lambda p:p.area).exterior) if E.geom_type!='Polygon' else E
polys=[dict(id='southeast',gu='',g=E)]
def gu(n):
    j=json.load(open(f'boundary/nom_{n}.json',encoding='utf8'))[0]['geojson']; r=j['coordinates'] if j['type']=='Polygon' else max(j['coordinates'],key=lambda p:len(p[0])); return Polygon([xy(la,lo) for lo,la in r[0]]).buffer(0)
for n in ('강남구','서초구','송파구'):
    a=gu(n).intersection(E); a=max(a.geoms,key=lambda p:p.area) if a.geom_type!='Polygon' else a; polys.append(dict(id=n,gu=n,g=Polygon(a.exterior).simplify(10)))
print('extent km2',E.area/1e6,'land',(E.area-E.intersection(W).area)/1e6,[round(v) for v in E.bounds])
json.dump({'_doc':'the south-east (docs/notes/southeast.md): outlines OpenStreetMap via Nominatim, ODbL','buffer':1,'polys':[dict(id=p['id'],gu=p['gu'],ring=[[round(a,6),round(b,6)] for a,b in (ll(*q) for q in p['g'].exterior.coords)]) for p in polys]},open('se_extent.json','w'),ensure_ascii=False)
print([(p['id'],round(p['g'].area/1e6,2),len(p['g'].exterior.coords)) for p in polys])
from PIL import Image,ImageDraw
im=Image.new('RGB',(1200,700),'white'); d=ImageDraw.Draw(im); q=lambda p:((p[0]-5000)/10,(p[1]-500)/10)
d.polygon([q(p) for p in E.exterior.coords],fill=(200,230,200)); d.polygon([q(p) for p in out],outline='blue')
im.save('se_extent.png')
