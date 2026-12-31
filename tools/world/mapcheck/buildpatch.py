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
# One storey by OSM and the photographs, where the estimate made it four: the restaurant by the museum's pond.
PUBLISHED['w382079395']=1

# Outlines a street of the map runs through: --patch-setback or --patch-roadclear takes them out again, so they never go in (listed by --patch-buildings --dry after a full run).
ON_STREET={'w711239221','w357314806','w1233757246','w777471564','w777471565','w1421988193','w1275790942','w1275790939','w1275790941'}
# Outlines inside the open channels of seoul.streams.json (most of their area): they would stand in the water. Whether they stand on a deck is not known.
IN_CHANNEL={'w1566778289','w1534254537','w586055802','w946002861','w1461530278','w1461530277','w1456843145','w1133136533'}
# Buildings with a landmark model of their own (tools/asset-pipeline/blender/landmarks.py): 국회소통관.
OWN_MODEL={'r11978833'}
# Set by hand: what stood in the tiles where the model of 광화문 goes (near a landmark nothing is taken out or put in by rule), and the halls, gates and booths of the palace behind (render/palace.ts and landmark models stand there).
OWN_REMOVE=[[19.5,4540.0,-2073.0],[6.6,4509.0,-2072.9],[6.6,4570.5,-2074.0],[13.8,4530.0,-2060.0],[13.9,4364.0,-2133.0],[6.6,4572.8,-2111.3],[6.6,4573.9,-2117.8],[6.6,4574.4,-2123.9],[6.6,4512.3,-2112.2],[6.6,4623.3,-2093.8],[6.6,4575.1,-2129.3],[9.9,4758.2,-2081.2],[7.2,4535.3,-2174.1],[10.5,4586.2,-2103.6],[10.5,4476.7,-2127.2],[7.2,4500.2,-2080.6],[7.2,4605.7,-2067.4],[7.2,4619.2,-2067.6],[5.0,4591.6,-2123.6],[3.9,4685.6,-2162.1],[7.2,4560.8,-2074.2],
  [28.0,-1001.2,2808.6],[9.9,-1051.3,2742.9],[23.0,-1134.5,3005.6],[23.0,-1085.0,2981.9],[23.7,-733.2,2882.0],[32.0,-1068.8,3113.6],[40.0,-992.1,3068.6],[12.0,-1005.0,3094.2],[9.9,-1015.1,3027.0],[12.0,-1018.5,3121.6],[9.9,-969.5,3066.4],[9.9,-961.8,3060.3],[16.1,-565.3,2812.8],[13.8,4473.1,-1607.9],[13.8,4433.7,-1614.0],[45.0,4447.2,-1696.9],[97.2,4621.6,-1510.9],[87.1,4643.8,-1531.5],[133.5,5131.0,-1490.2]]  # 국회의사당 and its porch
# The national museum at 이촌 (render/museum.ts draws it from OSM's building parts: two wings, the open court between them, the drum): the register's one block of 43 m that filled the court, blocks of 43 and 30 m standing inside its low part and on the one-storey restaurant (none in the photographs), the ramp and the pavilion in the pond drawn as buildings.
OWN_REMOVE+=[[43.1,4700.0,3680.0],[43.0,4680.0,3736.0],[30.3,4847.0,3790.0],[30.3,4841.0,3783.0],[30.3,4831.0,3791.0],[9.9,4838.0,3611.0],[7.2,4767.5,3850.0],[13.8,4840.0,3787.0]]
OWN_ADD=[]

def metres(kd,n):
    """Height of n storeys. Housing by the register's own measured blocks (median: villas of 3-6 storeys 2.9-3.2 m a storey, flats of 7-25 storeys 2.8-2.9 m); the build's 3.3 m a storey made a 15-storey block 7 m too tall. Same rule as `storey` below."""
    return 2.6*n+1.6 if kd==1 and n>2 else 2.8*n+1 if kd==5 and 2<n<26 else 3.3*n+.6

def swollen(g,b,gone,og,O,osm,A,c,rs,RT,ways):
    """Register outlines of a whole podium or plot that the game draws at the tower's height: OSM has the towers on it, as tall as the register says and much smaller. Returns {building: podium storeys, 0 where the rest of the outline is open ground of a complex}."""
    ix=np.where(osm&(A>100)&np.array([bool(r['height'] or r['num_floors']) for r in O]))[0]; Ag=shapely.area(g); out={}; by=collections.defaultdict(list)
    a_,b_=STRtree(g).query(og[ix],predicate='intersects'); t=shapely.area(shapely.intersection(og[ix[a_]],g[b_])); s=t>.75*A[ix[a_]]
    for i,w,v in zip(ix[a_[s]],b_[s],t[s]): by[w].append((i,v))
    # (one a street runs under stays whole: its passage belongs to one outline, --patch-passages)
    T=STRtree(g); under=set()
    for l in ways:
        for w in T.query(l,predicate='intersects'):
            if l.intersection(g[w]).length>5: under.add(w)
    for w,L in by.items():
        q=b[w]
        if gone[w] or w in under or q['lv']<7 or Ag[w]<250: continue
        L=[(i,v) for i,v in L if (O[i]['height'] or O[i]['num_floors']*2.9)>.5*q['h']]
        if not any((O[i]['height'] and abs(O[i]['height']-min(q['h'],O[i]['height'] if q['h']>249 else 999))<.12*q['h']) or (O[i]['num_floors'] and abs(O[i]['num_floors']-q['lv'])<=2) for i,_ in L): continue
        rest=Ag[w]-sum(v for _,v in L)
        if rest<.28*Ag[w] or rest<120: continue
        flats=any(O[i]['class'] in('apartments','residential') for i,_ in L); lot=0
        for t_ in RT.query(g[w].representative_point(),predicate='within'): lot=max(lot,sum(1 for i in ix if A[i]>200 and O[i]['class']=='apartments' and rs[t_][0].contains(c[i])))
        out[w]=(0 if flats and lot>=3 and q['lv']<30 else 3 if Ag[w]<1500 else 4,[i for i,_ in L])
    return out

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
    g,b,oth=game(); og,O=ov('building'); pg,P=ov('building_part'); PT=STRtree(pg); lg,LU=ov('land_use'); osm=np.array([r['sources'][0]['dataset']=='OpenStreetMap' for r in O])
    tiles={(t['ix'],t['iz']) for t in json.load(open(WT+'web/public/data/seoul.tiles.json'))['tiles']}
    c=shapely.centroid(og); ox,oy=shapely.get_x(c),shapely.get_y(c); A=shapely.area(og)
    rs=[(p,r) for p,r in zip(lg,LU) if r['class']=='residential' and p.area<6e5]; RT=STRtree([p for p,_ in rs])
    ways=[shapely.LineString([((lo-lo0)*KX,(la0-la)*KZ) for la,lo in e['p']]) for e in json.load(open(WT+'data-src/osm/seoul_passages.json'))['tagged'] if len(e['p'])>1]
    sw=swollen(g,b,gone,og,O,osm,A,c,rs,RT,ways); real=gone.copy(); gone=gone.copy(); gone[list(sw)]=True; towers={i for _,L in sw.values() for i in L}; pod=STRtree([g[w] for w,(n,_) in sw.items() if n]); podg=[g[w] for w,(n,_) in sw.items() if n]
    kg=g[~gone]; a_,b_=STRtree(kg).query(og,predicate='intersects'); cov=np.bincount(a_,shapely.area(shapely.intersection(og[a_],kg[b_])),len(og))/np.maximum(A,1e-6)
    inn=np.array([(math.floor(p/1000),math.floor(q/1000)) in tiles for p,q in zip(ox,oy)])&shapely.contains(E,c)
    U=lambda f: (lambda u:(shapely.prepare(u),u)[1])(shapely.union_all([p for p,r in zip(lg,LU) if f(r)]))
    mil=U(lambda r:r['subtype']=='military'); stad=U(lambda r:r['class'] in('stadium',)); con=U(lambda r:r['class'] in('construction','brownfield','greenfield'))
    J=lambda n: json.load(open(WT+'web/public/data/seoul.'+n+'.json'))
    lm=[shapely.Point(l['x'],l['z']).buffer(60) for l in J('landmarks')['landmarks']]+[shapely.box(60,-95,190,60),shapely.Polygon(J('palace')['park'])]  # models; aqtower.ts; palace.ts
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
        elif rid(r).split('@')[0] in ON_STREET: why='a street of the map runs through it: left out'
        elif rid(r).split('@')[0] in IN_CHANNEL: why='in the open channel of a stream: left out'
        elif rid(r).split('@')[0] in OWN_MODEL: why='has a landmark model: left out'
        elif cl in('roof','shelter','carport','ger','tent','bridge') or r['is_underground'] or (r['level'] or 0)<0: why='a roof or underground: not added'
        elif mil.contains(c[k]): why='on military land: left out'
        elif lm.intersects(p): why='drawn by a landmark layer'
        elif stad.contains(c[k]) or cl in('stadium','grandstand'): why='a stadium: left to whoever builds the particular buildings'
        elif tr.intersects(p) or cl=='train_station' or (ST.contains(c[k]) and r['subtype']=='transportation'): why='over tracks or a station: left to the station layers'
        elif con.contains(c[k]) and upd(r)<'2025': why='on a construction site, mapped before the work: gone'
        elif k in towers: pass
        elif any(podg[t].intersection(p).area>.5*A[k] for t in pod.query(p,predicate='intersects')): why='part of a podium already drawn'
        elif A[k]>200 and nv[k]>.55 and not (name(r) and uni.contains(c[k])): why='green in spring and autumn 2026: doubtful, not added'
        elif A[k]<30: why='under 30 m2: left out'
        if not why:
            near=[done[t] for t in np.where(shapely.intersects(np.array(done),p))[0]] if done else []
            if sum(shapely.area(shapely.intersection(np.array(near),p)))/A[k]>.3 if near else False: why='overlaps a larger outline of OSM'
        if not why:
            done.append(p); pub=PUBLISHED.get(rid(r).split('@')[0]); h=pub*3.3+.6 if pub else hgt(r); est=0; nf=0 if pub or r['height'] else r['num_floors'] or 0; rr=RT.query(c[k],predicate='within'); apt=cl=='apartments' or (len(rr) and h>=20 and cl in(None,'residential','yes'))
            kd=KIND.get(cl or '',SUB.get(r['subtype'] or '',0))
            if apt: kd=5
            if not h:
                est=1; tw=[v for t in rr for v in ref[t]]
                if tw and A[k]>250 and (cl in('apartments',None) ): h=float(np.median(tw)); kd=5
                elif cl=='apartments': nf=15 if A[k]>450 else 5
                else: nf=1 if A[k]<60 and kd not in(1,2) else 2 if A[k]<120 else 3 if A[k]<300 else 4 if A[k]<900 else 5
            if nf: h=metres(kd,nf)
            n=0; top=[(p,h)]; pt=[(pg[t],P[t]['num_floors']) for t in PT.query(p,predicate='intersects') if P[t]['num_floors'] and pg[t].intersection(p).area>.7*pg[t].area]
            # a block that steps down: its parts, each as tall as its share of the storeys
            if h>15 and len({v for _,v in pt})>1 and shapely.union_all([q for q,_ in pt]).area>.85*A[k]: top=[(q,h*v/max(v for _,v in pt)) for q,v in pt]
            for s,h in [(s,v) for q,v in top for s in simple(shapely.set_precision(q,.01))]:
                s=s.simplify(.12); xy=np.round(np.array(s.exterior.coords)[:-1],R)
                if len(xy)<3 or len(xy)>250: continue
                add.append(dict(id=rid(r)+(f'/{n}' if n else ''),d=upd(r),h=round(min(250,max(3,h)),1),k=kd,e=est,g=1 if sch.contains(c[k]) else 2 if uni.contains(c[k]) else 0,p=[float(v) for v in xy.ravel()])); n+=1
            why='added'+(' (height estimated)' if est else '') if n else 'outline not usable'
        cnt[why]+=1; rows.append([rid(r),r['sources'][0]['dataset'][:13],upd(r),round(ox[k],1),round(oy[k],1),round(A[k]),cl or r['subtype'] or '',r['height'] or '',r['num_floors'] or '',why])
    hw=[]
    for w,(n,L) in sw.items():
        x0,z0=g[w].representative_point().coords[0]; hw.append([round(x0),round(z0),round(shapely.area(g[w])),b[w]['h'],b[w]['lv'],b[w]['k'],round(sum(A[i] for i in L)),n,' '.join(rid(O[i]) for i in L)])
        for t,s in enumerate(simple(shapely.set_precision(g[w],.01)) if n else []):
            xy=np.round(np.array(s.simplify(.12).exterior.coords)[:-1],R)
            if 3<=len(xy)<=250: add.append(dict(id=rid(O[L[0]])+f'/p{t}',d='',h=round(n*3.3+.6,1),k=2,e=1,g=0,p=[float(v) for v in xy.ravel()]))
    print('towers drawn as wide as their podium or plot:',len(sw),'with podium',sum(1 for n,_ in sw.values() if n))
    with open(D+'out/swollen.csv','w',newline='') as fo: w=csv.writer(fo); w.writerow('x z outline_m2 height storeys kind towers_m2 podium_storeys osm'.split()); w.writerows(sorted(hw,key=lambda r:-(r[2]-r[6])*r[4]))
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
    # housing whose height is a slip of the register (4 storeys, 40.5 m): by its storeys
    for k in np.where(~gone)[0]:
        q=b[k]; m_=metres(q['k'],q['lv'])
        if q['k'] in(1,5) and q['h']-m_>6 and q['h']>1.6*m_: c0=g[k].representative_point(); hts=[t for t in hts if t[:2]!=[round(c0.x,1),round(c0.y,1)]]+[[round(c0.x,1),round(c0.y,1),q['h'],round(m_,1)]]
    # the same outline twice in the register's clips
    x,y=STRtree(g).query(g,predicate='intersects'); s=(x<y)&~gone[x]&~gone[y]; x,y=x[s],y[s]; t=shapely.area(shapely.intersection(g[x],g[y])); Ag=shapely.area(g); s=t>.8*(Ag[x]+Ag[y]-t); twice=[]
    for v,w in zip(x[s],y[s]): c0=shapely.intersection(g[v],g[w]).representative_point(); twice.append([round(c0.x,1),round(c0.y,1),round(float(Ag[v]),1)])
    # housing in the tiles that OSM names or classes as shops, a church, a kindergarten or a public building
    ho=np.where(osm&np.array([(r['class'] in('religious','church','kindergarten','public','retail','office') or (name(r) or '').endswith('상가')) for r in O]))[0]; a_,b_=STRtree(g).query(og[ho],predicate='intersects'); t=shapely.area(shapely.intersection(og[ho[a_]],g[b_])); s=t>.6*np.maximum(A[ho[a_]],Ag[b_]); kinds=[]
    for i,k in zip(ho[a_[s]],b_[s]):
        if b[k]['k']!=1 or gone[k]: continue
        c0=g[k].representative_point(); r=O[i]; kinds.append([round(c0.x,1),round(c0.y,1),1,3 if r['class'] in('religious','church','kindergarten','public') else 6 if r['class']=='office' else 2])
    print(len(twice),'drawn twice;',len(kinds),'not housing')
    doc=dict(_doc='Building changes for the tiles (kta-datatool --patch-buildings), written by tools/world/mapcheck/buildpatch.py. add: buildings the national register lacks, from OpenStreetMap ((c) OpenStreetMap contributors, ODbL 1.0; id: way/relation@version, d: last edit, h: height, e: 1 where the height is an estimate, k: kind, g: 1 in a school 2 on a campus, p: outline x z ... in game metres). height: [x, z, height in the tiles, height by OSM or by the storeys]. storey: housing kind: [from, to, metres a storey, more], for the blocks whose height the build made from storeys at 3.3 m. twice: [x, z, area], the same outline two times. kind: [x, z, old, new]. add ids ending /p: podium of towers the register gives as one outline. remove: [height, x, z, ...]: register buildings that no longer stand, found from OpenStreetMap construction and housing areas and Sentinel-2 images (contains modified Copernicus Sentinel data 2018-2026).',storey={'1':[3,9,2.6,1.6],'5':[3,25,2.8,1.0]},twice=twice,kind=kinds,height=hts,add=[a for a in add if a['id'] not in {o['id'] for o in OWN_ADD}]+OWN_ADD,remove=OWN_REMOVE+rem)
    s=json.dumps(doc,ensure_ascii=False,separators=(',',':')).replace('{"id"','\n{"id"').replace('"remove":[','\n"remove":['); open(WT+'tools/world/mapcheck/seoul.buildings.json','w').write(s)
    print(len(add),'to add,',sum(t['e'] for t in add),'with an estimated height;',len(rem),'to remove;',len(hts),'heights raised;',len(s)//1024,'KB'); [print(v,k) for k,v in cnt.most_common()]
if __name__=='__main__': main()
