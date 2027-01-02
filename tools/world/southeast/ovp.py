"""se.osm as the Overpass answers the map's tools read (green, schools, inside, landuse, uses, markets)."""
import os
import json,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import xml.etree.ElementTree as ET
r=ET.parse('data-src/osm/se.osm').getroot(); tg=lambda e:{t.get('k'):t.get('v') for t in e.findall('tag')}
N={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
g=lambda w:[dict(lat=N[d.get('ref')][0],lon=N[d.get('ref')][1]) for d in w.findall('nd') if d.get('ref') in N]
W={w.get('id'):w for w in r.iter('way')}; E=[]
for n in r.iter('node'):
    t=tg(n)
    if t: E.append(dict(type='node',id=int(n.get('id')),lat=float(n.get('lat')),lon=float(n.get('lon')),tags=t))
for w in W.values():
    t=tg(w)
    if t: E.append(dict(type='way',id=int(w.get('id')),tags=t,geometry=g(w)))
for q in r.iter('relation'):
    t=tg(q); m=[dict(type=a.get('type'),role=a.get('role'),ref=int(a.get('ref')),geometry=g(W[a.get('ref')]) if a.get('type')=='way' and a.get('ref') in W else []) for a in q.findall('member')]
    if t and any(k['geometry'] for k in m): E.append(dict(type='relation',id=int(q.get('id')),tags=t,members=m))
def centre(e):
    if e['type']=='node': return e
    p=e.get('geometry') or [a for m in e['members'] for a in m['geometry']]
    if not p: return e
    return {**{k:v for k,v in e.items() if k not in('geometry','members')},'center':dict(lat=(min(a['lat'] for a in p)+max(a['lat'] for a in p))/2,lon=(min(a['lon'] for a in p)+max(a['lon'] for a in p))/2)}
import os; os.makedirs('ovp',exist_ok=True); T=lambda e,k:e['tags'].get(k,'')
def put(n,l): json.dump(dict(elements=l),open('ovp/'+n,'w'),ensure_ascii=False); print(n,len(l))
area=lambda e:e['type']!='node'
put('green.json',[e for e in E if area(e) and (T(e,'leisure') in('park','garden','playground','pitch','fitness_station','dog_park','nature_reserve') or T(e,'landuse') in('grass','meadow','village_green','flowerbed','recreation_ground','forest','cemetery') or T(e,'natural') in('wood','scrub','heath','grassland') or T(e,'amenity')=='grave_yard')])
put('schools.json',[e for e in E if area(e) and (T(e,'amenity') in('school','university','college','kindergarten') or T(e,'landuse')=='military')])
put('inside_0.json',[e for e in E if e['type']=='node' and (T(e,'amenity') in('bench','toilets','drinking_water','shelter') or T(e,'leisure') in('fitness_station','playground','picnic_table') or T(e,'natural')=='tree')])
put('landuse.json',[e for e in E if area(e) and T(e,'landuse')=='residential'])
put('uses.json',[centre(e) for e in E if T(e,'amenity') in('place_of_worship','hospital','clinic','fire_station','police','townhall','community_centre','post_office','library','fuel','marketplace','school','kindergarten') or T(e,'tourism') in('hotel','motel','guest_house','hostel') or T(e,'shop') in('supermarket','mall','department_store') or T(e,'building') in('apartments','church','cathedral','chapel','temple','hospital','school','kindergarten','fire_station','government','civic','public','hotel','supermarket','warehouse','industrial','office','retail','commercial') or T(e,'man_made') in('water_tower','storage_tank')])
put('markets.json',[e for e in E if T(e,'amenity')=='marketplace'])
