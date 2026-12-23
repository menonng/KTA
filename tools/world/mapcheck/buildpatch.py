"""Writes seoul.buildings.json, the building changes `kta-datatool --patch-buildings` applies to the
tiles, from buildcheck.py's result: the register's demolished houses out, the buildings only
OpenStreetMap has in. Also out/missing.csv (every building a source has and the game lacks, with what
was done with it). Usage: MAPCHECK=<work folder> python3 -I buildpatch.py
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from buildcheck import name,upd,rid
import csv
R=2 # decimals
KIND=dict(apartments=5,office=6,industrial=7,warehouse=7,manufacture=7,factory=7,house=1,detached=1,residential=1,semidetached_house=1,dormitory=1,terrace=1,commercial=2,retail=2,hotel=2,supermarket=2,kiosk=2,parking=2,school=3,university=3,college=3,church=3,cathedral=3,chapel=3,temple=3,shrine=3,mosque=3,public=3,civic=3,hospital=3,government=3,library=3,kindergarten=3,museum=3,theatre=3,fire_station=3,train_station=4,transportation=4)
SUB=dict(residential=1,commercial=2,education=3,civic=3,medical=3,religious=3,entertainment=3,industrial=7,transportation=4)
# Storeys above ground that the owner or the city publishes, before OSM's and before any estimate (facts only, no text or drawing is copied):
# Yonsei building list (yonsei.ac.kr/sc/243), Seoul notice 2025-653 (Ewha; the "new dormitory" A-E, all 2/5), Seoul Office of Education move (press, 2026-04).
PUBLISHED={'w429077773':5,'w429077772':6,'w429077776':5,'w429077777':5,'w880321355':4,'w472965035':7,'w854301299':5,'w854301300':5,'w854301301':5,'w854301303':5,'w854301298':5,'w854301302':5,'w854301305':5,'w854301304':5,'w937271364':6}

def simple(p):
    """Outlines without holes: a building round a courtyard is cut in two through its hole."""
    out=[]
    for q in getattr(p,'geoms',[p]):
        if q.geom_type!='Polygon' or q.area<12: continue
        hs=[h for h in q.interiors if shapely.Polygon(h).area>.06*q.area and shapely.Polygon(h).area>20]
        if not hs: out.append(shapely.Polygon(q.exterior)); continue
        c=shapely.Polygon(hs[0]).representative_point(); a,b,d,e=q.bounds
        cut=[shapely.box(a-1,b-1,c.x,e+1),shapely.box(c.x,b-1,d+1,e+1)] if d-a>e-b else [shapely.box(a-1,b-1,d+1,c.y),shapely.box(a-1,c.y,d+1,e+1)]
        for k in cut: out+=simple(q.intersection(k))
    return out
def main():
    E=extent(); shapely.prepare(E); z=np.load(D+'out/bc.npz'); gone=z['gone']
    g,b,oth=game(); og,O=ov('building'); lg,LU=ov('land_use'); osm=np.array([r['sources'][0]['dataset']=='OpenStreetMap' for r in O])
    tiles={(t['ix'],t['iz']) for t in json.load(open(WT+'web/public/data/seoul.tiles.json'))['tiles']}
    c=shapely.centroid(og); ox,oy=shapely.get_x(c),shapely.get_y(c); A=shapely.area(og)
    kg=g[~gone]; a_,b_=STRtree(kg).query(og,predicate='intersects'); cov=np.bincount(a_,shapely.area(shapely.intersection(og[a_],kg[b_])),len(og))/np.maximum(A,1e-6)
    inn=np.array([(math.floor(p/1000),math.floor(q/1000)) in tiles for p,q in zip(ox,oy)])&shapely.contains(E,c)
    U=lambda f: (lambda u:(shapely.prepare(u),u)[1])(shapely.union_all([p for p,r in zip(lg,LU) if f(r)]))
    mil=U(lambda r:r['subtype']=='military'); stad=U(lambda r:r['class'] in('stadium',)); con=U(lambda r:r['class'] in('construction','brownfield','greenfield'))
    J=lambda n: json.load(open(WT+'web/public/data/seoul.'+n+'.json'))
    lm=[shapely.Point(l['x'],l['z']).buffer(60) for l in J('landmarks')['landmarks']]+[shapely.box(60,-95,190,60)]  # models; aqtower.ts
    f=J('campus')['flat']; i=1
    for _ in range(int(f[0])): i+=2+2*int(f[i+1])
    lm+=[shapely.Point(f[i+1+2*k],f[i+2+2*k]).buffer(18) for k in range(int(f[i]))]
    for s in J('campus')['sites']:
        for h in s.get('halls',[]):
            lm.append(shapely.make_valid(shapely.Polygon(np.array(h['pts']).reshape(-1,2))))
        if 'valley' in s: v=s['valley']; a,u=v['a'],v['u']; lm.append(shapely.LineString([a,(a[0]+u[0]*v['len'],a[1]+u[1]*v['len'])]).buffer(v['vw']))
        if 'sail' in s: lm.append(shapely.Point(s['sail']['x'],s['sail']['z']).buffer(20))
    lm=shapely.union_all(lm); st=[shapely.Point(q['p'][0]).buffer(45) for q in oth if q['t']=='s']; ST=shapely.union_all(st); tr=shapely.union_all([shapely.LineString(q['p']).buffer(q['w']/2+.5) for q in oth if q['t']=='k'])
    for u in(lm,ST,tr): shapely.prepare(u)
    f26,s26=s2('26fall'),s2('26spring'); q=px(ox,oy); q=(np.clip(q[0],0,2171),np.clip(q[1],0,1493)); nv=np.minimum(*[(d['nir'][q]-d['red'][q])/(d['nir'][q]+d['red'][q]+1) for d in(f26,s26)])
    sch=U(lambda r:r['class']=='school'); uni=U(lambda r:r['class'] in('university','college'))
    rs=[(p,r) for p,r in zip(lg,LU) if r['class']=='residential' and p.area<6e5]; RT=STRtree([p for p,_ in rs])
    m=np.where(inn&(cov<.15)&(A>20))[0]; m=m[np.argsort(-A[m])]; done=[]; add=[]; rows=[]; cnt=collections.Counter()
    # heights of the towers already known, for those of the same complex that have none
    ref=collections.defaultdict(list)
    hgt=lambda r: r['height'] or ((r['num_floors']*3.3+.6) if r['num_floors'] else 0)
    for k in np.where(osm&(A>150))[0]:
        if hgt(O[k])>18:
            for t in RT.query(c[k],predicate='within'): ref[t].append(hgt(O[k]))
    for k in m:
        r=O[k]; cl=r['class']; why=''; p=og[k]
        if not osm[k]: why='only in imagery of about 2020 (CLSM): not added'
        elif cl in('roof','shelter','carport','ger','tent','bridge') or r['is_underground'] or (r['level'] or 0)<0: why='a roof or underground: not added'
        elif mil.contains(c[k]): why='on military land: left out'
        elif lm.intersects(p): why='drawn by a landmark layer'
        elif stad.contains(c[k]) or cl in('stadium','grandstand'): why='a stadium: left to whoever builds the particular buildings'
        elif tr.intersects(p) or cl=='train_station' or (ST.contains(c[k]) and r['subtype']=='transportation'): why='over tracks or a station: left to the station layers'
        elif con.contains(c[k]) and upd(r)<'2025': why='on a construction site, mapped before the work: gone'
        elif A[k]>200 and nv[k]>.55 and not (name(r) and uni.contains(c[k])): why='green in spring and autumn 2026: doubtful, not added'
        elif A[k]<30: why='under 30 m2: left out'
        if not why:
            near=[done[t] for t in np.where(shapely.intersects(np.array(done),p))[0]] if done else []
            if sum(shapely.area(shapely.intersection(np.array(near),p)))/A[k]>.3 if near else False: why='overlaps a larger outline of OSM'
        if not why:
            done.append(p); pub=PUBLISHED.get(rid(r).split('@')[0]); h=pub*3.3+.6 if pub else hgt(r); est=0; rr=RT.query(c[k],predicate='within'); apt=cl=='apartments' or (len(rr) and h>=20)
            kd=KIND.get(cl or '',SUB.get(r['subtype'] or '',0))
            if apt: kd=5
            if not h:
                est=1; tw=[v for t in rr for v in ref[t]]
                if tw and A[k]>250 and (cl in('apartments',None) ): h=float(np.median(tw)); kd=5
                elif cl=='apartments': h=15*3.3+.6 if A[k]>450 else 5*3.3+.6
                else: h=(1 if A[k]<60 and kd not in(1,2) else 2 if A[k]<120 else 3 if A[k]<300 else 4 if A[k]<900 else 5)*3.3+.6
            n=0
            for s in simple(shapely.set_precision(p,.01)):
                s=s.simplify(.12); xy=np.round(np.array(s.exterior.coords)[:-1],R)
                if len(xy)<3 or len(xy)>250: continue
                add.append(dict(id=rid(r)+(f'/{n}' if n else ''),d=upd(r),h=round(min(250,max(3,h)),1),k=kd,e=est,g=1 if sch.contains(c[k]) else 2 if uni.contains(c[k]) else 0,p=[float(v) for v in xy.ravel()])); n+=1
            why='added'+(' (height estimated)' if est else '') if n else 'outline not usable'
        cnt[why]+=1; rows.append([rid(r),r['sources'][0]['dataset'][:13],upd(r),round(ox[k],1),round(oy[k],1),round(A[k]),cl or r['subtype'] or '',r['height'] or '',r['num_floors'] or '',why])
    with open(D+'out/missing.csv','w',newline='') as fo: w=csv.writer(fo); w.writerow('id dataset edited x z area class height floors result'.split()); w.writerows(rows)
    rem=[]
    for k in np.where(gone)[0]:
        p=g[k]
        if p.is_empty: continue
        c0=p.representative_point(); a,b0,d,e=p.bounds; pts=[c0]
        if p.area>150: pts+=[t for t in(shapely.Point(a+(d-a)*u,b0+(e-b0)*v) for u in(.25,.75) for v in(.25,.75)) if p.buffer(-1).contains(t)]
        rem.append([b[k]['h']]+[round(v,1) for t in pts for v in(t.x,t.y)])
    # heights: the register has a fallback or a podium's height where OSM gives the storeys of the same outline
    ho=np.where(osm&np.array([bool(hgt(r)) for r in O]))[0]; a_,b_=STRtree(g).query(og[ho],predicate='intersects'); t=shapely.area(shapely.intersection(og[ho[a_]],g[b_])); iou=t/(A[ho[a_]]+shapely.area(g[b_])-t); hts=[]
    for i,k in zip(a_[iou>.55],b_[iou>.55]):
        h=hgt(O[ho[i]])
        if not gone[k] and min(250,h)-b[k]["h"]>6: c0=g[k].representative_point(); hts.append([round(c0.x,1),round(c0.y,1),b[k]['h'],round(min(250,h),1)]); print('raise',name(O[ho[i]]),rid(O[ho[i]]),hts[-1]) if h-b[k]['h']>25 else 0
    doc=dict(_doc='Building changes for the tiles (kta-datatool --patch-buildings), written by tools/world/mapcheck/buildpatch.py. add: buildings the national register lacks, from OpenStreetMap ((c) OpenStreetMap contributors, ODbL 1.0; id: way/relation@version, d: last edit, h: height, e: 1 where the height is an estimate, k: kind, g: 1 in a school 2 on a campus, p: outline x z ... in game metres). height: [x, z, height in the tiles, height by OSM]. remove: [height, x, z, ...]: register buildings that no longer stand, found from OpenStreetMap construction and housing areas and Sentinel-2 images (contains modified Copernicus Sentinel data 2018-2026).',height=hts,add=add,remove=rem)
    s=json.dumps(doc,ensure_ascii=False,separators=(',',':')).replace('{"id"','\n{"id"').replace('"remove":[','\n"remove":['); open(WT+'tools/world/mapcheck/seoul.buildings.json','w').write(s)
    print(len(add),'to add,',sum(t['e'] for t in add),'with an estimated height;',len(rem),'to remove;',len(hts),'heights raised;',len(s)//1024,'KB'); [print(v,k) for k,v in cnt.most_common()]
if __name__=='__main__': main()
