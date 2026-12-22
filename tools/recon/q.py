# Query Mapillary images in a grid of small bboxes around Hongik Univ. station
import json, os, subprocess, sys, time
# Mapillary access token (never in the repository or a chat): the MAPILLARY_TOKEN variable. The
# cloud container needs none, its proxy adds one.
AUTH = ['-H', 'Authorization: OAuth ' + os.environ['MAPILLARY_TOKEN']] if os.environ.get('MAPILLARY_TOKEN') else []
out = sys.argv[1]
lo0, la0, lo1, la1 = 126.9215, 37.5545, 126.9300, 37.5600
step = 0.0012
allm = {}
lo = lo0
while lo < lo1:
    la = la0
    while la < la1:
        b = '%.5f,%.5f,%.5f,%.5f' % (lo, la, lo + step, la + step)
        u = ('https://graph.mapillary.com/images?fields=id,captured_at,compass_angle,'
             'computed_compass_angle,geometry,computed_geometry,camera_type,creator,sequence,'
             'height,width,altitude,computed_altitude,camera_parameters&bbox=%s&limit=2000' % b)
        r = subprocess.run(['curl', '-s', '-A', 'station-reference-fetch/1.0', *AUTH, u],
                           capture_output=True, text=True).stdout
        try:
            d = json.loads(r).get('data', [])
        except Exception:
            d = []
            print('bad', b, r[:200])
        for i in d:
            allm[i['id']] = i
        print(b, len(d), flush=True)
        la += step
    lo += step
json.dump(list(allm.values()), open(out, 'w'))
print('total', len(allm))
