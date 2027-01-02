import os
import xml.etree.ElementTree as ET, math, shapely
from shapely.ops import linemerge, polygonize, unary_union
LA,LO=37.5572933,126.9254895; KX,KZ=111320*math.cos(math.radians(LA)),110574.0
def xy(la,lo): return ((lo-LO)*KX,(LA-la)*KZ)
def ll(x,z): return (LA-z/KZ, LO+x/KX)
class Osm:
    def __init__(s,f):
        r=ET.parse(f).getroot(); tg=lambda e:{t.get('k'):t.get('v') for t in e.findall('tag')}
        s.node={};s.ntag={}
        for n in r.iter('node'):
            s.node[n.get('id')]=xy(float(n.get('lat')),float(n.get('lon'))); t=tg(n)
            if t: s.ntag[n.get('id')]=t
        s.way={w.get('id'):([d.get('ref') for d in w.findall('nd')],tg(w)) for w in r.iter('way')}
        s.rel={w.get('id'):([(m.get('type'),m.get('ref'),m.get('role')) for m in w.findall('member')],tg(w)) for w in r.iter('relation')}
    def line(s,i): return [s.node[a] for a in s.way[i][0] if a in s.node]
    def areas(s,want):
        out=[]; used=set()
        for i,(m,t) in s.rel.items():
            if not want(t): continue
            L={'outer':[],'inner':[]}
            for ty,ref,ro in m:
                if ty=='way' and ref in s.way:
                    used.add(ref); p=s.line(ref)
                    if len(p)>1: L['inner' if ro=='inner' else 'outer'].append(shapely.LineString(p))
            o=unary_union(list(polygonize(unary_union(L['outer'])))) if L['outer'] else None
            if o is None or o.is_empty: out.append((t,None,'r'+i)); continue
            if L['inner']: o=o.difference(unary_union(list(polygonize(unary_union(L['inner'])))))
            out.append((t,o,'r'+i))
        for i,(n,t) in s.way.items():
            if want(t) and i not in used and len(n)>3 and n[0]==n[-1]:
                p=s.line(i)
                if len(p)>3: g=shapely.Polygon(p); out.append((t,g if g.is_valid else g.buffer(0),'w'+i))
        return out
