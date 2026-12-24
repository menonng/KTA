"""Towers that the national register still holds as the lots they were built on. The build gave every one of
those old lots the tower's height, so the game drew a bundle of slivers. Each bundle is taken out and the
tower's own outline from OpenStreetMap ((c) OpenStreetMap contributors, ODbL 1.0) put in, as entries of
seoul.buildings.json (ids ending /t). Run once on tiles that still have them:
    slivers.py <folder of OSM tiles> <site_dump of the whole map> <seoul.buildings.json>"""
import sys,glob,json,math,collections,xml.etree.ElementTree as ET,numpy as np,shapely
from shapely import STRtree
ALSO={'w840120858'}  # (built on lots of other heights)
RAW,DUMP,LIST=sys.argv[1:4]; la0,lo0=37.5572933,126.9254895; KX,KZ=111320*math.cos(math.radians(la0)),110574
nd,wy,rl={},{},{}
for f in glob.glob(RAW+'/c_*.osm'):
    for e in ET.parse(f).getroot():
        if e.tag=='node': nd[e.get('id')]=((float(e.get('lon'))-lo0)*KX,(la0-float(e.get('lat')))*KZ); continue
        t={k.get('k'):k.get('v') for k in e.findall('tag')}
        if e.tag=='way': wy[e.get('id')]=([q.get('ref') for q in e.findall('nd')],t,e.get('version'),e.get('timestamp'))
        elif e.tag=='relation' and 'building' in t: rl[e.get('id')]=([m.get('ref') for m in e.findall('member') if m.get('role')=='outer'],t,e.get('version'),e.get('timestamp'))
B=[]
def add(i,q,t,v,ts):
    p=[nd[k] for k in q if k in nd]
    if len(p)>3 and q[0]==q[-1]:
        g=shapely.Polygon(p)
        if g.is_valid and g.area>300: B.append((i,g,t,v,ts))
for i,(q,t,v,ts) in wy.items():
    if 'building' in t: add('w'+i,q,t,v,ts)
for i,(o,t,v,ts) in rl.items():
    if len(o)==1 and o[0] in wy: add('r'+i,wy[o[0]][0],t,v,ts)
def num(s):
    try: return float(str(s).replace('m','').split(';')[0])
    except: return 0
G=json.load(open(DUMP))['buildings']; g=np.array([shapely.Polygon(b['pts']) if len(b['pts'])>2 else shapely.Point(0,0) for b in G],dtype=object); g=shapely.make_valid(g); T=STRtree(shapely.centroid(g)); STR=STRtree(g); H=np.array([b['h'] for b in G])
def yr(s):
    try: return int(str(s)[:4])
    except ValueError: return 0
rp=shapely.point_on_surface(g); add_,rem,seen=[],[],set()
for i,p,t,v,ts in B:
    lv,h=num(t.get('building:levels',0)),num(t.get('height',0)); ix=T.query(p,predicate='contains')
    if t.get('building')=='construction' or not(h or lv) or len(ix)<(1 if i in ALSO else 2): continue
    res=t.get('building') in('apartments','residential'); w=collections.Counter()
    for k in ix: w[G[k]['kind']]+=g[k].area
    kd=w.most_common(1)[0][0]; kd=5 if (res or kd==1) and lv>=5 else 6 if kd==1 or kd==0 and lv>=10 else kd
    h_=h or (2.8*lv+1 if kd==5 else 3.3*lv+.6)
    if h_<20: continue
    tw=[k for k in ix if min(abs(H[k]-h_),abs(H[k]-3.3*lv-.6))<max(1.5,.03*h_)]; cov=sum(g[k].area for k in ix)/p.area; mx=max(g[k].area for k in ix)/p.area
    if i not in ALSO and not(mx<.6 and (len(tw)>=4 or len(tw)>=2 and cov<.75 or cov<.6 and yr(t.get('start_date'))>=2005)): continue
    # what else stands in it: lots that reach out of its outline
    near=STR.query(p,predicate='intersects'); more=[k for k in near if k not in ix and (o:=g[k].intersection(p).area)>.35*g[k].area or k not in ix and k in near and abs(H[k]-h_)<1.5 and g[k].area<.5*p.area and g[k].intersection(p).area>.1*g[k].area]
    for k in list(ix)+more:
        if k not in seen: seen.add(k); rem.append([round(float(H[k]),1),round(rp[k].x,1),round(rp[k].y,1)])
    add_.append(dict(id=f'{i}@{v}/t',d=(ts or '')[:10],h=round(h_,1),k=kd,e=0 if h else 1,g=0,p=[round(c,2) for q in p.exterior.coords[:-1] for c in q])); print(i,t.get('name'),kd,round(h_,1),len(ix),len(more),round(p.area))
d=open(LIST).read(); J=json.loads(d); have={a['id'].split('@')[0]+a['id'].partition('/')[2] for a in J['add']}
new=[a for a in add_ if a['id'].split('@')[0]+'t' not in have]
J['add']+=new; J['remove']=rem+J['remove']; J['_doc']+=' add ids ending /t: towers drawn as the lots under them before (slivers.py).' if '/t:' not in J['_doc'] else ''
s=json.dumps(J,ensure_ascii=False,separators=(',',':')).replace('{"id"','\n{"id"').replace('"remove":[','\n"remove":['); open(LIST,'w').write(s); print(len(new),'towers in,',len(rem),'lots out')
