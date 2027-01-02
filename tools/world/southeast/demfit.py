"""GEDTM30 (CC BY 4.0) made to agree with the contour model the map has: the satellites' ground stands too high among
buildings and is rough on the flats. Correction learnt where the map has both (west of x 9000), from the model at several
widths and the volume of buildings round each point; tried on the part of 강남 the contours reach, which it has not seen."""
import os,sys,struct,numpy as np,duckdb,shapely
from scipy.ndimage import percentile_filter,gaussian_filter,map_coordinates,uniform_filter
from sklearn.ensemble import HistGradientBoostingRegressor as R
LA,LO=37.5572933,126.9254895; KX,KZ=88248.3,110574.0
os.environ['GDAL_HTTP_USERAGENT']='station-reference-fetch/1.0'; os.environ['GDAL_DISABLE_READDIR_ON_OPEN']='EMPTY_DIR'
if not os.path.exists('gedtm_big.npz'):
    import rasterio; from rasterio.windows import from_bounds
    with rasterio.open('/vsicurl/https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif') as r:
        w=from_bounds(126.86,37.45,127.14,37.67,r.transform).round_offsets().round_lengths(); np.savez('gedtm_big.npz',a=r.read(1,window=w),t=np.array(r.window_transform(w))[:6])
b=open('terrain_old.bin','rb').read(); x0,z0,st,nx,nz,u,base=struct.unpack('<3f2I2f',b[8:36]); T=np.frombuffer(b,'<u2',nx*nz,36).reshape(nz,nx)*u
X0,Z0,X1,Z1=-4000,-11000,17000,9000
gx=np.arange(X0,X1+1,20.); gz=np.arange(Z0,Z1+1,20.); X,Z=np.meshgrid(gx,gz)
g=np.load('gedtm_big.npz'); a=g['a'].astype(float); t=g['t']
if np.abs(a).max()>2000: a*=.1
def ged(a): return map_coordinates(a,[((LA-Z/KZ)-t[5])/t[4]-.5,((LO+X/KX)-t[2])/t[0]-.5],order=1,mode='nearest')-base
c=duckdb.connect(); c.execute('load spatial'); V=np.zeros_like(X)
for f in ('glo/a/2423_126.25_37.5_127.5_38.75_KN_KS.shp','glo/b/2426_126.25_36.25_127.5_37.5_KS.shp'):
    for h,la,lo,ar in c.execute(f"select Height, st_y(st_centroid(geom)), st_x(st_centroid(geom)), st_area(geom) from st_read('{f}') where st_intersects(geom, st_makeenvelope(126.87,37.45,127.13,37.66))").fetchall():
        i=int(round((lo-LO)*KX/20-X0/20)); j=int(round(-(la-LA)*KZ/20-Z0/20))
        if 0<=i<V.shape[1] and 0<=j<V.shape[0]: V[j,i]+=h*ar*KX*KZ/400
g0=ged(a); F=[ged(gaussian_filter(a,s))-g0 for s in (1,2,4,8)]+[ged(percentile_filter(a,p,size=w))-g0 for p,w in ((10,5),(35,5),(10,11),(50,11),(90,5))]
gy,gxx=np.gradient(ged(gaussian_filter(a,2)),20); F+=[np.hypot(gy,gxx)]+[gaussian_filter(V,s) for s in (1.5,4,10)]+[g0]
F=np.stack([f.ravel() for f in F],1)
i=((X-x0)/st).astype(int); j=((Z-z0)/st).astype(int); ok=(i<nx)&(i>=0)&(X<8960); Tt=np.where(ok,T[j.clip(0,nz-1),i.clip(0,nx-1)],0)
m=(ok&(Tt>.5)).ravel(); y=(Tt-g0).ravel(); held=((X>6200)&(Z>5600)).ravel()
mk=lambda:R(max_iter=400,learning_rate=.07,max_leaf_nodes=40,min_samples_leaf=200,loss='absolute_error')
def score(p,n): e=np.abs(p[m&held]-Tt.ravel()[m&held]); print(n,'err 50/90/99',np.percentile(e,[50,90,99]).round(2))
k=np.median(y[m&held]); score(g0.ravel()+k,'plain, shifted')
r=mk().fit(F[m&~held],y[m&~held]); p=(g0.ravel()+r.predict(F)); score(p,'learnt elsewhere')
for s in (1,1.5,2.5): score(gaussian_filter(p.reshape(X.shape),s).ravel(),f'  smoothed {s}')
r=mk().fit(F[m],y[m]); q=gaussian_filter((g0.ravel()+r.predict(F)).reshape(X.shape),2.0); np.savez('dem_se.npz',q=q,x0=X0,z0=Z0)
import json
for n,x,z in (('강남역',9045,6552),('역삼',9837,6244),('선릉',10895,5840),('삼성',12148,5358),('종합운동장',13081,5112),('잠실',15413,4874),('석촌',16028,5750),('압구정',9091,3440),('청담',11136,4224),('대치',12152,6946)): print(n,q[int((z-Z0)/20),int((x-X0)/20)].round(1),end='; ')
