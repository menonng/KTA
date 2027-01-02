"""Street trees for the south-east: where OpenStreetMap has a tree, else rows by rule along the larger streets (the city's
register may not be changed or sold, 공공누리 4유형, so it is not used here). Kinds by street: 은행나무 for 테헤란로, 가로수길,
올림픽로 as they are known for; the others by the city's shares. An estimate."""
import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
REPO=os.environ['REPO']
from osm import *
from shapely.strtree import STRtree
import hashlib,re
o=Osm('data-src/osm/se.osm'); num=lambda s:float(re.match(r'[\d.]+',s).group()) if s and re.match(r'[\d.]',s) else None
CAR={'motorway':24,'trunk':24,'primary':24,'secondary':16,'tertiary':11,'residential':6,'unclassified':6,'living_street':6,'service':4,'busway':5,'motorway_link':8,'trunk_link':8,'primary_link':8,'secondary_link':8,'tertiary_link':8}
L=[]
for i,(n,t) in o.way.items():
    h=t.get('highway')
    if h not in CAR or t.get('area')=='yes' or t.get('tunnel','no')!='no': continue
    p=o.line(i)
    if len(p)<2: continue
    ow=t.get('oneway') in('yes','1','-1'); w=num(t.get('width')) or (num(t.get('lanes')) and num(t['lanes'])*3.25+1) or (CAR[h]*.5+1 if ow else CAR[h])
    if t.get('oneway')=='-1': p=p[::-1]
    L.append((h,t,shapely.LineString(p),w/2,ow))
T=STRtree([l[2] for l in L])
B=[shapely.Polygon([xy(*map(float,a.split(','))) for a in l.rstrip().split('\t')[3].split(';')]) for l in open('se_buildings.tsv',encoding='utf8') if l[0]!='#']
BT=STRtree(B)
KIND=[('은행나무',34),('양버즘나무',20),('느티나무',14),('왕벚나무',12),('이팝나무',11),('회화나무',5),('단풍나무',4)]
KNOWN={'테헤란로':'은행나무','올림픽로':'은행나무','압구정로12길':'은행나무','가로수길':'은행나무','도산대로13길':'은행나무','강남대로':'양버즘나무','석촌호수로':'왕벚나무'}
def kind(s):
    if s in KNOWN: return KNOWN[s]
    v=int(hashlib.md5(s.encode()).hexdigest(),16)%100
    for k,w in KIND:
        v-=w
        if v<0: return k
# not on bridges, nor in the channels (tools/world/streams_geo.py)
DECK=[l[2].buffer(l[3]+3.5) for l in L if l[1].get('bridge','no')!='no']; DT=STRtree(DECK)
import json
F=json.load(open(REPO+'/web/public/data/seoul.streams.json'))['flat']; CH=[]; k=1
for _ in range(int(F[0])):
    m=int(F[k+1]); k+=2; r=[F[k+i*13:k+i*13+13] for i in range(m)]; k+=m*13
    CH+=[shapely.Polygon([(a[0]-a[2]*(a[4]+4),a[1]-a[3]*(a[4]+4)),(a[0]+a[2]*(a[5]+4),a[1]+a[3]*(a[5]+4)),(b[0]+b[2]*(b[5]+4),b[1]+b[3]*(b[5]+4)),(b[0]-b[2]*(b[4]+4),b[1]-b[3]*(b[4]+4))]).buffer(0) for a,b in zip(r,r[1:]) if a[0]>9000]
CT=STRtree(CH)
out=[]; have={}
def put(x,z,k,street):
    P=shapely.Point(x,z)
    if len(DT.query(P,predicate='intersects')) or len(CT.query(P,predicate='intersects')): return
    c=(round(x/6),round(z/6))
    if any((a-x)**2+(b-z)**2<36 for i in(-1,0,1) for j in(-1,0,1) for a,b in have.get((c[0]+i,c[1]+j),())): return
    have.setdefault(c,[]).append((x,z)); out.append((x,z,k,street))
for i,t in o.ntag.items():
    if t.get('natural')=='tree': put(*o.node[i],t.get('species:ko') or '느티나무','')
n0=len(out)
for h,t,g,hw,ow in L:
    nm=t.get('name','')
    if h not in('trunk','primary','secondary','tertiary') and nm not in KNOWN: continue
    if t.get('bridge','no')!='no' or t.get('motorroad')=='yes' or nm in('올림픽대로','강변북로','동부간선도로','경부고속도로') or num(t.get('layer') or '') : continue
    k=kind(nm or str(round(g.centroid.x)))
    for side in ((1,) if ow else (1,-1)):
        s=9.0
        while s<g.length-9:
            p=g.interpolate(s); q=g.interpolate(s+.5); dx,dz=(q.x-p.x)*2,(q.y-p.y)*2; s+=8
            x,z=p.x-dz*side*(hw+1.1),p.y+dx*side*(hw+1.1); P=shapely.Point(x,z)
            if any(L[j][2].distance(P)<L[j][3]+.7 for j in T.query(P.buffer(16))): continue
            if any(B[j].distance(P)<1.6 for j in BT.query(P.buffer(2))): continue
            put(x,z,k,nm)
with open('se_trees.tsv','w',encoding='utf8') as f:
    f.write('# lat\tlon\tspecies\troute\n')
    for x,z,k,s in out: la,lo=ll(x,z); f.write(f'{la:.7f}\t{lo:.7f}\t{k}\t{s}\t\t\n')
print(n0,'mapped',len(out),'in all')
