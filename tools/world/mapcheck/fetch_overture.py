# Overture rows inside our box, over plain anonymous HTTPS range requests.
import sys, re, io, urllib.request, ssl, json, concurrent.futures as cf, threading
import pyarrow as pa, pyarrow.parquet as pq
BASE='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
REL='release/2026-12-16.0/'
BOX=(126.8655,37.4745,127.0290,37.6672)
UA={'User-Agent':'station-reference-fetch/1.0'}
def get(url,rng=None):
    h=dict(UA)
    if rng: h['Range']='bytes=%d-%d'%rng
    for k in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers=h),timeout=90) as r: return r.read()
        except Exception as e:
            err=e
    raise err
class F(io.RawIOBase):
    def __init__(s,url,size): s.u,s.n,s.p=url,size,0; s.tail=None
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def size(s): return s.n
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        if n==0: return b''
        a,b=s.p,min(s.p+n,s.n)
        T=1<<20
        if a>=s.n-T:
            if s.tail is None: s.t0=max(0,s.n-T); s.tail=get(s.u,(s.t0,s.n-1))
            d=s.tail[a-s.t0:b-s.t0]
        else: d=get(s.u,(a,b-1))
        s.p=b; return d
    def readinto(s,buf):
        d=s.read(len(buf)); buf[:len(d)]=d; return len(d)
def keys(prefix):
    out=[];tok=None
    while 1:
        u=BASE+'?list-type=2&prefix='+REL+prefix+('&continuation-token='+urllib.parse.quote(tok) if tok else '')
        x=get(u).decode()
        out+=[(a,int(b)) for a,b in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x)]
        m=re.search(r'<NextContinuationToken>([^<]*)<',x)
        if not m: return out
        tok=m.group(1)
def scan(ks):
    k,n=ks
    f=pq.ParquetFile(pa.PythonFile(F(BASE+k,n),mode='r'))
    md=f.metadata; ix={}
    for c in range(md.num_columns):
        p=md.schema.column(c).path
        if p.startswith('bbox.'): ix[p[5:]]=c
    hit=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g); s={q:rg.column(c).statistics for q,c in ix.items()}
        if any(v is None for v in s.values()): hit.append(g); continue
        if s['xmin'].min<=BOX[2] and s['xmax'].max>=BOX[0] and s['ymin'].min<=BOX[3] and s['ymax'].max>=BOX[1]: hit.append(g)
    if not hit: return None
    t=f.read_row_groups(hit)
    b=t['bbox'].combine_chunks()
    import pyarrow.compute as pc
    fl=lambda q: pc.struct_field(b,q)
    m=pc.and_(pc.and_(pc.less_equal(fl('xmin'),BOX[2]),pc.greater_equal(fl('xmax'),BOX[0])),pc.and_(pc.less_equal(fl('ymin'),BOX[3]),pc.greater_equal(fl('ymax'),BOX[1])))
    r=t.filter(m); return r if len(r) else None
import urllib.parse
for th in sys.argv[2:]:
    ks=keys(th+'/')
    with cf.ThreadPoolExecutor(12) as ex: rs=[r for r in ex.map(scan,ks) if r is not None]
    t=pa.concat_tables(rs,promote_options='default') if rs else None
    print(th,len(ks),'files',len(rs),'hit',len(t) if t else 0,flush=True)
    if t: pq.write_table(t,sys.argv[1]+'/'+th.split('type=')[1]+'.parquet')
