"""Towers that stand in the tiles as a bundle of the demolished plots under them.

The national register keeps the small plots a redevelopment cleared (no storeys, no height), and
the build gave each of them the height OpenStreetMap has for the tower that took their place: one
block became a dozen thin ones, with old houses left on its forecourt. Found by comparing the
tiles with OpenStreetMap's outlines: an outline that no building of the tiles matches, filled by
three or more much smaller ones. The plots go out, the outline goes in, and so do the parts of a
block that OSM maps with heights of their own; the plots without any record that are left round it
go out where OSM knows the block well and has nothing there. Adds to seoul.buildings.json (run
after buildpatch.py, before kta-datatool --patch-buildings), which stays as it is for the rest.
Usage: MAPCHECK=<work folder> KTAGAME=raw/<mapdump of the tiles>.jsonl python3 -I stalelots.py [--dry]
"""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from buildcheck import name,upd,rid
from buildpatch import KIND,SUB,simple,ON_STREET,OWN_MODEL,metres
# outlines not used: one roof over several houses, or not certain on the photographs
LEAVE={'w239346929','w1510791750'}
# looked at on street photographs (을지로, June 2025): two towers and a low link, one outline in OSM
SPLIT={'w404201567':[(shapely.box(5510,-960,5555.2,-880),103),(shapely.box(5555.2,-940,5568.9,-920),28),(shapely.box(5568.9,-970,5605,-900),103)]}
ALSO={'w404201567','w1216922187'}
R=2

def main():
    F=WT+'tools/world/mapcheck/seoul.buildings.json'; doc=json.load(open(F)); have={a['id'].split('@')[0] for a in doc['add']}
    g,b,_=game(); gA=shapely.area(g); gh=np.array([q['h'] for q in b]); og,O=ov('building'); oA=shapely.area(og)
    osm=np.array([r['sources'][0]['dataset']=='OpenStreetMap' for r in O]); hh=np.array([(r['height'] or 0) or (r['num_floors'] or 0)*3.3 for r in O])
    E=extent(); shapely.prepare(E); L=json.load(open(WT+'web/public/data/seoul.landmarks.json'))['landmarks']; lm=shapely.union_all([shapely.Point(l['x'],l['z']).buffer(60) for l in L])
    # the register's plots without storeys and height
    z=[]
    for l in open(WT+'data-src/gis/seoul_buildings.tsv'):
        if l[0]=='#': continue
        f=l.rstrip('\n').split('\t')
        P=[((float(v)-lo0)*KX,(la0-float(u))*KZ) for u,v in (q.split(',')[:2] for q in f[-1].split(';'))]
        if len(P)>3 and float(f[0])==0 and f[1]=='0': z.append(shapely.Polygon(P))
    zt=STRtree(shapely.make_valid(np.array(z)))
    blank=np.array([any(shapely.intersection(p,zt.geometries[t]).area>.7*max(p.area,1) for t in zt.query(p,predicate='intersects')) if a<900 else False for p,a in zip(g,gA)])
    kg=shapely.centroid(g); gt=STRtree(g); ot=STRtree(og[osm]); cov=np.zeros(len(g)); a,k=ot.query(g,predicate='intersects'); np.add.at(cov,a,shapely.area(shapely.intersection(g[a],og[osm][k]))); cov/=np.maximum(gA,1e-6)
    K=np.where(osm&(oA>250))[0]; a,k=gt.query(og[K],predicate='intersects'); ia=shapely.area(shapely.intersection(og[K[a]],g[k])); order=np.argsort(a,kind='stable'); a,k,ia=a[order],k[order],ia[order]
    gone=set(); add=[]; near=[]; pg,P=ov('building_part'); PT=STRtree(pg); took=[]
    for n in range(len(K)):
        s,e=np.searchsorted(a,[n,n+1]); q=K[n]; r=O[q]; i=rid(r).split('@')[0]
        if e-s<3 or i in LEAVE or i in ON_STREET or i in OWN_MODEL or i in have or not E.contains(og[q].centroid) or lm.intersects(og[q]): continue
        bb,t=k[s:e],ia[s:e]
        if i not in ALSO:
            if hh[q]<16 or (t/(oA[q]+gA[bb]-t)).max()>.3: continue
            sm=(t>.3*gA[bb])&(gA[bb]<.5*oA[q])
            if sm.sum()<3 or t[sm].sum()<.3*oA[q] or t[~sm].sum()>.3*oA[q]: continue
        out=bb[(t>.3*gA[bb])|((t>.1*gA[bb])&blank[bb])]; gone|=set(out.tolist()); near.append(og[q]); took.append((i,name(r),round(og[q].centroid.x),round(og[q].centroid.y),round(oA[q]),hh[q],len(out)))
        cl=r['class'] or ''; kd=5 if cl in('apartments','residential') else KIND.get(cl,SUB.get(r['subtype'] or '',0)) or 6
        h=hh[q]; top=[(og[q],h)]
        pt=[(pg[w],P[w]['height'] or (P[w]['num_floors'] or 0)*3.3) for w in PT.query(og[q],predicate='intersects') if not P[w]['min_height'] and pg[w].intersection(og[q]).area>.7*pg[w].area and (P[w]['height'] or P[w]['num_floors'])]
        if i in SPLIT: top=[(shapely.intersection(og[q],m),v) for m,v in SPLIT[i]]
        elif len({v for _,v in pt})>1:
            whole=shapely.union_all([p for p,_ in pt]).area; m=max(v for _,v in pt)
            # side by side (a block that steps down), or towers on a podium
            if whole>.85*oA[q]: top=[(p,v if abs(m-h)<8 or sum(p.area for p,_ in pt)>1.2*whole else h*v/m) for p,v in pt]
        c=0
        for p,v in top:
            for u in simple(shapely.set_precision(p,.01)):
                xy=np.round(np.array(u.simplify(.12).exterior.coords)[:-1],R)
                if 3<=len(xy)<=250: add.append(dict(id=rid(r)+(f'/{c}' if c else ''),d=upd(r),h=round(float(min(250,v)),1),k=kd,e=0,g=0,p=[float(v) for v in xy.ravel()])); c+=1
    # what is left of the cleared plots round them
    left=0
    for p in near:
        ring=gt.query(p.buffer(120),predicate='intersects'); known=[t for t in ring if not blank[t]]
        if len(known)<4 or np.mean(cov[known]>.4)<.7: continue
        for t in gt.query(p.buffer(45),predicate='intersects'):
            if t not in gone and blank[t] and cov[t]<.2: gone.add(int(t)); left+=1
    # built complexes with the old quarter still between their blocks: more than a fifth of the
    # grounds under low houses OSM does not have (guard posts and the like take 0 to 0.1)
    lg,LU=ov('land_use'); oT=STRtree(shapely.point_on_surface(og)); pt=STRtree(shapely.point_on_surface(g))
    for p,r in zip(lg,LU):
        if r['class']!='residential' or p.area>4e5 or not E.contains(p.centroid): continue
        o=oT.query(p,predicate='contains'); o=o[osm[o]]; ap=o[[hh[i]>=20 or (O[i]['class']=='apartments' and oA[i]>250) for i in o]] if len(o) else o
        if len(ap)<2 or oA[ap].sum()<.6*oA[o].sum(): continue
        s=pt.query(p,predicate='contains'); w=s[(cov[s]<.2)&(gh[s]<16)]
        if gA[w].sum()<.2*p.area or len(w)<20: continue
        # (all the low ones there that are no outline of OSM's, also those half under its blocks)
        def alike(t): return max((shapely.intersection(g[t],og[i]).area/shapely.union(g[t],og[i]).area for i in o if og[i].intersects(g[t])),default=0)
        s=np.array([t for t in s if gh[t]<16 and alike(t)<.3])
        new=set(s.tolist())-gone; gone|=new; print('complex',name(r),len(s),'old houses,',len(new),'new')
    rem=[]
    for t in sorted(gone):
        p=g[t]; c0=p.representative_point(); rem.append([b[t]['h'],round(c0.x,1),round(c0.y,1)])
    for q in took: print(*q)
    print(len(took),'towers,',len(add),'outlines in,',len(rem),'plots out, of them',left,'round about')
    if '--dry' in sys.argv: return
    doc['add']+=add; doc['remove']+=rem
    s=json.dumps(doc,ensure_ascii=False,separators=(',',':')).replace('{"id"','\n{"id"').replace('"remove":[','\n"remove":['); open(F,'w').write(s)
if __name__=='__main__': main()
