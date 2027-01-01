"""The map's big buildings that no hand-built one stands in for, by 구: python3 -I tools/heroes/gaps.py <map.jsonl> (examples/mapdump). Columns: volume (1000 m3), height, footprint m2, kind (data.rs), x, z, 동."""
import os,sys,json,re,glob,math,collections
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
D=json.load(open(R+'web/public/data/seoul.dongs.json'))['dongs']
def inp(x,z,r):
    c=False;n=len(r)//2;j=n-1
    for i in range(n):
        xi,zi,xj,zj=r[2*i],r[2*i+1],r[2*j],r[2*j+1]
        if (zi>z)!=(zj>z) and x<(xj-xi)*(z-zi)/(zj-zi)+xi: c=not c
        j=i
    return c
def dong(x,z):
    for d in D:
        if inp(x,z,d['r']): return d['gu'],d['n']
    return ('?','?')
H=[]
for f in glob.glob(R+'web/src/render/heroes/**/*.ts',recursive=True):
    if f.endswith('places.ts') or f.endswith('hongdae.ts'):
        for m in re.finditer(r"at: \[((?:\[[-\d., ]+\](?:, )?)+)\]",open(f).read()):
            for a,b in re.findall(r"\[([-\d.]+), ([-\d.]+)\]",m[1]): H.append((float(a),float(b)))
B=[]
for l in open(sys.argv[1]):
    if '"t":"b"' not in l: continue
    r=json.loads(l);p=r['p']
    if len(p)<3: continue
    a=abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
    cx=sum(q[0] for q in p)/len(p);cz=sum(q[1] for q in p)/len(p)
    B.append((cx,cz,r['h'],a,r['k'],p))
C=collections.defaultdict(list)
for h in H: C[(int(h[0]//150),int(h[1]//150))].append(h)
def hero(cx,cz,p):
    fl=[v for q in p for v in q]
    for i in range(-2,3):
        for j in range(-2,3):
            for h in C.get((int(cx//150)+i,int(cz//150)+j),[]):
                if inp(h[0],h[1],fl) or math.hypot(h[0]-cx,h[1]-cz)<14: return True
    return False
gu=collections.defaultdict(lambda:dict(n=0,hero=0,top=[]))
dg=collections.defaultdict(lambda:[0,0,0.0])
for cx,cz,h,a,k,p in B:
    if h<12 and a<1500: continue
    g,d=dong(cx,cz); q=gu[g]; q['n']+=1; hs=hero(cx,cz,p); q['hero']+=hs
    w=h*a if k!=5 else 0
    dg[(g,d)][0]+=1; dg[(g,d)][1]+=hs; dg[(g,d)][2]+=0 if hs else w
    if not hs and k not in (5,): q['top'].append((round(h*a/1000),round(h),round(a),k,round(cx),round(cz),d))
for g,q in sorted(gu.items(),key=lambda t:-t[1]['n']):
    if q['n']<60: continue
    print('==',g,'큰 건물',q['n'],'손으로',q['hero'])
    for t in sorted(q['top'],reverse=True)[:14]: print('   ',t)
