"""Writes web/public/data/seoul.plains.json for web/src/render/plains.ts from ground.py's raster: the
ground of the plains in 250 m blocks (2 m cells, 126 x 126 with one cell of the next block), the
hoardings round construction sites, the bays of car parks and the pitches' lines. What the city
already shows rightly (plain paving) and what the streams layer builds are left out.
Usage: MAPCHECK=... python3 -I plainsjson.py <out.json> [<boxes.txt for lanecheck PARKOBS>]
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ground import *
def runs(q):
    out=bytearray(); q=q.ravel(); cut=np.flatnonzero(np.diff(q))+1; at=np.r_[0,cut]; ln=np.diff(np.r_[at,len(q)])
    for a,n in zip(at,ln):
        v=(int(n)<<4)|int(q[a])
        while v>127: out.append(v&127|128); v>>=7
        out.append(v)
    return base64.b64encode(bytes(out)).decode().rstrip('=')
def obb(p):
    r=shapely.minimum_rotated_rectangle(p); c=np.array(r.exterior.coords)[:4]; e=[c[1]-c[0],c[2]-c[1]]; l=[np.hypot(*t) for t in e]; k=int(l[1]>l[0]); return c.mean(0),e[k]/max(l[k],1e-6),l[k],l[1-k]  # centre, long direction, length, width
def polys(m,least):
    return [shapely.Polygon(g['coordinates'][0],g['coordinates'][1:]) for g,v in features.shapes(m.astype(np.uint8),mask=m,transform=TF) if shapely.Polygon(g['coordinates'][0]).area>least]
def main():
    z=np.load(D+'out/ground.npz'); A=z['a'].copy(); C=np.load(D+'out/cover.npz')['a']; A[z['saet']>0]=0; A[(A==STREAM)|(A==PAVE)]=0
    for k in(LAWN,SOIL,WOODS,BED,YARD,GRAVEL,LOT,TURF):  # crumbs under 40 m2 go
        l,n=nd.label(A==k); s=np.bincount(l.ravel()); s[0]=99; A[(s<10)[l]]=0
    items=[]; solid=[]; h=lambda *a: (int(abs(math.sin(a[0]*12.9898+a[1]*78.233)*43758.5453)*1e6)%1000)/1000
    # hoardings: the outline of each site, its own lanes closed over, open where a road crosses it
    st=nd.binary_closing(np.pad(A==SITE,8),iterations=5)[8:-8,8:-8]; road=(C==ROAD); st&=~nd.binary_opening(road,iterations=4); nh=0; ng=0
    for p in polys(st,1400):
        for ring in [p.exterior]:
            q=np.array(shapely.simplify(shapely.LineString(ring.coords),1.6).coords)
            for a,b in zip(q,q[1:]):
                L_=math.dist(a,b); u=(b-a)/max(L_,1e-6); n=max(1,int(L_/2.0)); on=[]
                nin=np.array([u[1],-u[0]]) # inside of the ring is to one side: test it
                mid=(a+b)/2; 
                if not p.contains(shapely.Point(*(mid+nin*1.0))): nin=-nin
                for i in range(n):
                    c=a+(b-a)*(i+.5)/n+nin*.8; w=[a+(b-a)*(i+.5)/n+nin*t for t in(-1,.8,2.5)]
                    cell=lambda t:(min(H-1,max(0,int((t[1]-Z0)/R))),min(W-1,max(0,int((t[0]-X0)/R))))
                    on.append(not any(C[cell(t)] in(ROAD,BLD,RAIL,RIVER) for t in w))
                i=0
                while i<n:
                    if not on[i]: i+=1; continue
                    j=i
                    while j<n and on[j]: j+=1
                    s,e=a+(b-a)*i/n+nin*.8,a+(b-a)*j/n+nin*.8
                    if math.dist(s,e)>1.5: items.append([1,*s,*e,3.0]); nh+=1; m=(s+e)/2; solid.append([*m,math.atan2(e[0]-s[0],e[1]-s[1]),.12,math.dist(s,e)/2,3.0])
                    i=j
        # a site office by the longest side and heaps of soil, by size
        c,u,l,w=obb(p); inn=p.buffer(-9)
        if inn.is_empty: continue
        t=shapely.points(*np.array(shapely.shortest_line(shapely.boundary(inn),shapely.Point(*(c+u*l))).coords)[0]); items.append([2,t.x,t.y,math.atan2(u[0],u[1]),min(4,1+int(p.area/6000)),0]); ng+=1; solid.append([t.x,t.y,math.atan2(u[0],u[1]),1.3*1,3.1*1,2.7])
        deep=p.buffer(-14); g=int(min(14,p.area/5000)); k=0; x0,y0,x1,y1=p.bounds
        for i in range(400):
            if k>=g: break
            q=shapely.Point(x0+(x1-x0)*h(x0,i),y0+(y1-y0)*h(i,y1)); cl=A[min(H-1,int((q.y-Z0)/R)),min(W-1,int((q.x-X0)/R))]
            if deep.contains(q) and cl==SITE and all(C[int((q.y+dy-Z0)/R),int((q.x+dx-X0)/R)] in(0,BLD) for dx in(-8,0,8) for dy in(-8,0,8)): items.append([3,q.x,q.y,h(i,3)*6.28,3+h(i,5)*4,1.2+h(i,7)*1.6]); k+=1
    # car parks: rows of 2.5 x 5 m bays along the long side, 6 m aisles
    nb=0
    for p in polys(A==LOT,220):
        c,u,l,w=obb(p); v=np.array([-u[1],u[0]]); room=p.buffer(-.4); off=-w/2+.3; rows=[]; k=0
        while off+5<=w/2: rows.append((off+2.5,k)); off+=5 if k%2==1 else 11; k+=1
        for o,k in rows:
            for i in range(int(l/2.5)):
                q=c+u*(-l/2+1.25+2.5*i)+v*o; bay=shapely.Polygon([q+u*a+v*b for a,b in((-1.2,-2.4),(1.2,-2.4),(1.2,2.4),(-1.2,2.4))])
                if not room.contains(bay): continue
                f=v if k%2==0 else -v; r=h(q[0],q[1]); items.append([4,*q,math.atan2(-f[0],-f[1]),round(r,3),1 if r<.55 else 0]); nb+=1
    # pitches: the mapped outline's box, touch lines and goals
    lg,LU=ov('land_use'); np_=0
    for p,r in zip(lg,LU):
        if r['class']!='pitch' or p.area<250: continue
        c,u,l,w=obb(p); cell=(int((c[1]-Z0)/R),int((c[0]-X0)/R))
        if not(0<=cell[0]<H and 0<=cell[1]<W) or A[cell] not in(TURF,SOIL): continue
        items.append([5,*c,math.atan2(u[0],u[1]),l-1.5,w-1.5]); np_+=1
    B={}; nn=125
    for bj in range(-48,36):
        for bi in range(-20,36):
            y,x=(bj*250-Z0)//2,(bi*250-X0)//2
            if y<0 or x<0 or y+126>H or x+126>W: continue
            q=A[y:y+126,x:x+126]
            if q[:125,:125].any(): B[bi,bj]=[q,[]]
    for it in items:
        key=(math.floor(it[1]/250),math.floor(it[2]/250))
        if key not in B: B[key]=[np.zeros((126,126),np.uint8),[]]
        B[key][1].append([round(float(v),2) for v in it])
    blocks=[]
    for (bi,bj),(q,o) in sorted(B.items()): blocks.append('{"b":[%d,%d],"g":"%s","o":[%s]}'%(bi,bj,runs(q),','.join('%g'%v for t in o for v in t)))
    doc='{"v":1,"_doc":"Ground of the open areas the map left empty (tools/world/mapcheck/ground.py, plainsjson.py): classes from OpenStreetMap ((c) OpenStreetMap contributors, ODbL 1.0) and Sentinel-2 (contains modified Copernicus Sentinel data 2026)",\n"blocks":[\n'+',\n'.join(blocks)+'\n]}\n'
    open(sys.argv[1],'w').write(doc); json.loads(doc)
    if len(sys.argv)>2: open(sys.argv[2],'w').write('\n'.join(' '.join('%.3f'%v for v in s) for s in solid)+'\n')
    a_=np.bincount(A.ravel(),minlength=13)*R*R; print(len(blocks),'blocks',len(doc)//1024,'KB; hoarding runs',nh,'offices',ng,'bays',nb,'pitches',np_,{CN[k]:int(a_[k]) for k in range(1,13) if a_[k]})
if __name__=='__main__': main()
