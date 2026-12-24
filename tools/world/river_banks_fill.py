"""A window of GEDTM30 v1.2 (30 m terrain model, OpenGeoHub, CC BY 4.0,
https://doi.org/10.5281/zenodo.14900180) for tools/world/river_banks.py --fill: read by range
requests from the model's cloud-optimised GeoTIFF, about 1 MB. Not committed.

Usage: python3 -I tools/world/river_banks_fill.py <out.npz>        (needs rasterio)
"""
import sys

import numpy as np
import rasterio
from rasterio.windows import from_bounds

URL = '/vsicurl/https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif'
BOX = (126.86, 37.48, 127.05, 37.60)  # west, south, east, north

with rasterio.Env(GDAL_HTTP_USERAGENT='station-reference-fetch/1.0', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(URL) as r:
    w = from_bounds(*BOX, r.transform).round_offsets().round_lengths()
    a = r.read(1, window=w)
    np.savez(sys.argv[1], a=a, t=np.array(r.window_transform(w))[:6])
    print(a.shape, float(a.min()), float(a.max()))
