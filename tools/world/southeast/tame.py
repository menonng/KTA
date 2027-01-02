"""After fuse.py: estimated storeys brought down where a tower cannot be: school grounds, temples, gyms, parks, and footprints
too slim for their height. Known ones stay. (Rewrites se_buildings.tsv and se_buildings.jsonl.)"""
import os,sys,json,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from osm import *
from shapely.strtree import STRtree
o=Osm('data-src/osm/se.osm')
Z=[]
for want,cap in ((lambda t:t.get('amenity') in('school','kindergarten'),5),(lambda t:t.get('amenity') in('university','college'),12),(lambda t:t.get('amenity')=='place_of_worship' and t.get('religion')=='buddhist' or t.get('landuse')=='religious' or t.get('historic'),2),(lambda t:t.get('leisure') in('park','pitch','garden','golf_course') or t.get('landuse') in('forest','cemetery'),3)):
    Z+=[(g,cap) for t,g,i in o.areas(want) if g is not None and g.area>300]
T=STRtree([g for g,_ in Z])
# looked up, or measured against their neighbours in photographs: storeys, metres
SURE={'올림픽 주경기장':(3,35.0),'잠실야구장':(4,30.0),'서울특별시 학생체육관':(3,20.0),'잠실체육관':(3,27.0),'국기원':(3,15.0),'대법원':(16,80.0),'서울법원종합청사':(19,90.0),'신세계백화점':(11,60.0),'센트럴시티터미널':(6,34.0),'갤러리아백화점 이스트':(5,26.0),'갤러리아백화점 웨스트':(6,30.0),'한국도심공항터미널(KCAT)':(5,24.0),'포스코센터빌딩 본동':(20,98.0),'세븐럭 카지노 강남코엑스점':(5,28.0),'메종 에르메스 도산 파크':(3,15.0)}
L=open('se_buildings.tsv',encoding='utf8').read().split('\n'); J=[json.loads(l) for l in open('se_buildings.jsonl',encoding='utf8')]; n={'zone':0,'slim':0,'sure':0}
for i,j in enumerate(J):
    f=j['f']; h=None
    if j['name'] in SURE: f,h=SURE[j['name']]; n['sure']+=1
    elif j['src'] in('model','near'):
        P=shapely.Point(j['x'],j['z']); c=[Z[k][1] for k in T.query(P,predicate='intersects')]
        if c and min(c)<f: f=min(c); n['zone']+=1
        if re.search(r'체육관|강당|Gym|다목적',j['name']): f=min(f,3)
        m=int(4+j['area']/40)
        if f>m: f=m; n['slim']+=1
    if f==j['f'] and h is None: continue
    per=3.0 if j['k']==5 else 3.9 if f>8 and j['k'] in(2,6,0) else 3.3
    if re.search(r'체육관|강당',j['name']): per=4.4
    j['f'],j['h']=f,round(h or f*per+.8,1)
    if h: j['src']='sure'
    r=L[i+1].split('\t'); r[0],r[1]=f"{j['h']:.1f}",str(f); L[i+1]='\t'.join(r)
open('se_buildings.tsv','w',encoding='utf8').write('\n'.join(L)); open('se_buildings.jsonl','w',encoding='utf8').write(''.join(json.dumps(j,ensure_ascii=False)+'\n' for j in J)); print(n)
import collections; C=collections.Counter(min(j['f'],30)//3*3 for j in J); print(sorted(C.items()))
