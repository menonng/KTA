"""The land and the city beyond the drawn distance, for render/farview.ts.

Two open rasters over 52 km round Seoul are resampled to 100 m squares in the game's metres:
  - GEDTM30 v1.2 (OpenGeoHub, CC BY 4.0): the ground's height;
  - ESA WorldCover 2021 v200 (CC BY 4.0): how much of a square is built, wooded, water.
Written as an RGB picture: R*256+G = height above the game's zero in half metres + 100;
B = built (0..7) << 5 | trees (0..7) << 2 | water (0..3).

  <python with rasterio> -I tools/world/far_geo.py web/public/data/seoul.far.png
(the rasters are read where they stand, in windows; nothing of them is kept)
"""
import sys
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from PIL import Image

LAT0, LON0, MLAT, MLON = 37.5572933, 126.9254895, 110574.0, 88248.3
X0, Z0, STEP, N = -21000.0, -27000.0, 100.0, 520
BASE = 9.6  # the game's zero above the sea (tools/world/terrain_geo.py)
DTM = 'https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif'
COVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'

SUB = 5  # samples a side in a square


def window(url, step_m):
    """The raster over the area, at about step_m a pixel, and its place."""
    w, e = LON0 + X0 / MLON - 0.01, LON0 + (X0 + N * STEP) / MLON + 0.01
    n, s = LAT0 - Z0 / MLAT + 0.01, LAT0 - (Z0 + N * STEP) / MLAT - 0.01
    with rasterio.open('/vsicurl/' + url) as r:
        win = from_bounds(w, s, e, n, r.transform)
        shape = (int((n - s) * MLAT / step_m), int((e - w) * MLON / step_m))
        a = r.read(1, window=win, out_shape=shape, resampling=Resampling.nearest)
        print(url.rsplit('/', 1)[1], a.shape, a.dtype, a.min(), a.max(), r.scales, r.nodata)
    return a, (w, n, (e - w) / shape[1], (n - s) / shape[0])


def at(ras, x, z):
    a, (w, n, dx, dy) = ras
    j = np.clip(((n - (LAT0 - z / MLAT)) / dy).astype(int), 0, a.shape[0] - 1)
    i = np.clip(((LON0 + x / MLON - w) / dx).astype(int), 0, a.shape[1] - 1)
    return a[j, i]


def main(out):
    g = (np.arange(N * SUB) + 0.5) * STEP / SUB
    x, z = np.meshgrid(X0 + g, Z0 + g)
    h = at(window(DTM, 28), x, z).astype(float)
    if h.max() > 3000:
        h /= 10.0  # (stored in decimetres)
    h = np.where((h < -50) | (h > 1500), 0, h)
    c = at(window(COVER, 20), x, z)
    fold = lambda a: a.reshape(N, SUB, N, SUB)
    # (a ridge keeps its line: half the mean, half the highest of its square)
    H = fold(h).mean((1, 3)) * 0.5 + fold(h).max((1, 3)) * 0.5
    share = lambda k: fold((c == k).astype(float)).mean((1, 3))
    built, trees, water = share(50), share(10), share(80)
    v = np.clip(np.round((H - BASE) * 2 + 100), 0, 65535).astype(int)
    q = (np.round(built * 7).astype(int) << 5) | (np.round(trees * 7).astype(int) << 2) | np.round(water * 3).astype(int)
    Image.fromarray(np.dstack([v >> 8, v & 255, q]).astype(np.uint8), 'RGB').save(out, optimize=True)
    for name, la, lo in [('bukhansan', 37.6587, 126.9780), ('gwanaksan', 37.4451, 126.9640), ('bugaksan', 37.5930, 126.9737), ('inwangsan', 37.5850, 126.9583), ('namsan', 37.5512, 126.9882), ('dobongsan', 37.6988, 127.0154), ('suraksan', 37.6996, 127.0810)]:
        i, j = int(((lo - LON0) * MLON - X0) / STEP), int(((LAT0 - la) * MLAT - Z0) / STEP)
        print(name, H[max(0, j - 3):j + 4, max(0, i - 3):i + 4].max().round(1))
    print('built', built.mean().round(3), 'trees', trees.mean().round(3), 'water', water.mean().round(3))


main(sys.argv[1])
