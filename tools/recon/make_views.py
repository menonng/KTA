# Cut pinhole views from the downloaded panoramas and write attribution.json
import json, sys, math, os, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_pano import crop
from PIL import Image
meta, seq, panodir, outdir, spec = sys.argv[1:6]
a = [i for i in json.load(open(meta)) if i["sequence"] == seq]
a.sort(key=lambda i: i["captured_at"])
C = math.cos(math.radians(37.557293))
W, H = 560, 420
recs = []
for tok in spec.split(","):
    f4 = [int(v) for v in tok.split(":")]
    k, yaw = f4[0], f4[1]
    PITCH = f4[2] if len(f4) > 2 else 10
    FOV = f4[3] if len(f4) > 3 else 80
    i = a[k]
    im = Image.open(os.path.join(panodir, "eq_%s.jpg" % i["id"])).convert("RGB")
    fn = os.path.join(outdir, "v%02d_y%03d_p%02d_%s.jpg" % (k, yaw, PITCH, i["id"]))
    crop(im, yaw, PITCH, FOV, W, H).save(fn, quality=93)
    lon, lat = i.get("computed_geometry", i["geometry"])["coordinates"]
    lon0, lat0 = i["geometry"]["coordinates"]
    recs.append(dict(file=os.path.basename(fn), image_id=i["id"], sequence=seq,
                     creator=i["creator"]["username"],
                     captured_at=datetime.datetime.fromtimestamp(i["captured_at"] / 1000, datetime.timezone.utc).isoformat(),
                     lon=lon, lat=lat, gps_lon=lon0, gps_lat=lat0,
                     game_x=(lon - 126.925489) * 111320 * C, game_z=-(lat - 37.557293) * 110574,
                     computed_altitude=i.get("computed_altitude"),
                     pano_compass=i.get("computed_compass_angle"), crop_yaw=yaw, crop_pitch=PITCH, crop_fov=FOV,
                     url="https://www.mapillary.com/app/?pKey=%s" % i["id"],
                     license="CC BY-SA 4.0 (Mapillary)"))
json.dump(dict(source="Mapillary", license="CC BY-SA 4.0", note="reference only, not committed",
               views=recs), open(os.path.join(outdir, "attribution.json"), "w"), indent=1, ensure_ascii=False)
print(len(recs))
