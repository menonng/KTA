import os
import sys,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import xml.etree.ElementTree as ET, os
r=ET.parse('data-src/osm/se.osm').getroot(); N={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
w=[]; x=[]
for e in r.iter('way'):
    t={a.get('k'):a.get('v') for a in e.findall('tag')}
    if 'highway' in t or 'railway' in t: w.append(dict(id=int(e.get('id')),tags=t,geom=[N[d.get('ref')] for d in e.findall('nd') if d.get('ref') in N]))
for e in r.iter('node'):
    t={a.get('k'):a.get('v') for a in e.findall('tag')}
    if t.get('railway') in('level_crossing','crossing'): x.append(dict(id=int(e.get('id')),lat=float(e.get('lat')),lon=float(e.get('lon')),tags=t))
os.makedirs('ways',exist_ok=True); json.dump(dict(ways=w,xnodes=x),open('ways/se.json','w'),ensure_ascii=False); print(len(w),len(x))
