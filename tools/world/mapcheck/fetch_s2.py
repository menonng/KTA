# Clear Sentinel-2 L2A scenes over the map: pick by scene cloud and by our own SCL window, save bands of the window.
import json,urllib.request,sys,os,numpy as np,rasterio
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_USERAGENT='station-reference-fetch/1.0',CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',AWS_NO_SIGN_REQUEST='YES')
BOX=(126.8655,37.4745,127.0290,37.6672)
def q(a,b):
    body={"collections":["sentinel-2-l2a"],"bbox":BOX,"datetime":f"{a}T00:00:00Z/{b}T23:59:59Z","limit":60,"query":{"eo:cloud_cover":{"lt":25}}}
    r=urllib.request.Request("https://earth-search.aws.element84.com/v1/search",json.dumps(body).encode(),{'Content-Type':'application/json','User-Agent':'station-reference-fetch/1.0'})
    return json.load(urllib.request.urlopen(r,timeout=60))['features']
def win(url,shape=None):
    with rasterio.open('/vsicurl/'+url) as d:
        b=transform_bounds('EPSG:4326',d.crs,*BOX)
        b=(np.floor(b[0]/20)*20,np.floor(b[1]/20)*20,np.ceil(b[2]/20)*20,np.ceil(b[3]/20)*20)
        w=from_bounds(*b,d.transform); return d.read(1,window=w,boundless=True,out_shape=shape),b,str(d.crs)
for tag,a,b in [x.split(',') for x in sys.argv[1:]]:
    best=None
    fs=sorted((f for f in q(a,b) if '52SCG' in f['id'] or f['properties'].get('grid:code')=='MGRS-52SCG'),key=lambda f:f['properties']['eo:cloud_cover'])
    print(tag,[(f['id'],round(f['properties']['eo:cloud_cover'],1)) for f in fs[:6]],flush=True)
    for f in fs[:5]:
        s,bb,crs=win(f['assets']['scl']['href']); bad=np.isin(s,[0,1,3,8,9,10]).mean()
        if best is None or bad<best[0]: best=(bad,f,bb,crs,s)
        if bad<0.01: break
    if best is None: continue
    bad,f,bb,crs,s=best; out={'scl':np.kron(s,np.ones((2,2),np.uint8)),'bounds':np.array(bb)}
    sh=out['scl'].shape
    for k in ['blue','green','red','nir','swir16']: out[k]=win(f['assets'][k]['href'],sh)[0]
    ofs=f['properties'].get('earthsearch:boa_offset_applied'); out['off']=np.array([1 if ofs else 0])
    np.savez_compressed(f'{os.environ['MAPCHECK']}/raw/s2/{tag}.npz',**out); print(tag,f['id'],'bad',round(float(bad),4),crs,bb,sh,'offset applied',ofs,flush=True)
