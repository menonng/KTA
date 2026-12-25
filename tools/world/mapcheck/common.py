import json,math,numpy as np,shapely,pyarrow.parquet as pq,collections,datetime,pyproj,os
from shapely import STRtree
D=os.path.join(os.environ['MAPCHECK'],'')  # work folder: raw/ (downloads, never committed), out/, pics/
la0,lo0=37.5572933,126.9254895; KX,KZ=111320*math.cos(math.radians(la0)),110574
loc=lambda g: shapely.transform(g,lambda c:(c-[lo0,la0])*[KX,-KZ])
WT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','')
_tf=pyproj.Transformer.from_crs(4326,32652,always_xy=True)
def utm(x,z): return _tf.transform(lo0+np.asarray(x)/KX,la0-np.asarray(z)/KZ)
_ti=pyproj.Transformer.from_crs(32652,4326,always_xy=True)
def loc_of_utm(e,n):
    lo,la=_ti.transform(e,n); return (lo-lo0)*KX,(la0-la)*KZ
B0=(311240.0,4149320.0,326180.0,4171040.0)
def px(x,z):
    e,n=utm(x,z); return ((B0[3]-n)//10).astype(int),((e-B0[0])//10).astype(int)
BANDS=('blue','green','red','nir','swir16')
def s2(tag):
    d=np.load(D+f'raw/s2/{tag}.npz'); return {k:d[k].astype(np.float32) for k in BANDS}
def extent():
    w=json.load(open(WT+'web/public/data/world.json'))['regions'][0]
    p=lambda la,lo:((lo-lo0)*KX,(la0-la)*KZ); L=1400
    g=[shapely.box(*(np.array(p(*a))-L),*(np.array(p(*a))+L)) for a in ((37.5572933,126.9254895),(37.5585,126.95075),(37.5644035,126.9759626))]  # kta-datatool AREAS
    e=json.load(open(WT+'tools/world/extent.json'))
    g+=[shapely.make_valid(shapely.Polygon([p(*q) for q in r['ring']])).buffer(e['buffer']) for r in e['polys']]
    return shapely.union_all(g)
def ov(n,cols=None):
    t=pq.read_table(D+f'raw/overture/{n}.parquet'); g=shapely.make_valid(loc(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))); return g,t.drop(['geometry']).to_pylist()
def game():
    G=[json.loads(l) for l in open(D+os.environ.get('KTAGAME','raw/game.jsonl'))]
    b=[q for q in G if q['t']=='b']
    g=shapely.make_valid(np.array([shapely.Polygon(q['p']) if len(q['p'])>2 else shapely.Polygon() for q in b]))
    return g,b,[q for q in G if q['t']!='b']
