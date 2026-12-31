"""The map's buildings near a point, and between map metres and latitude/longitude.
  python3 -I near.py <map.jsonl> <x> <z> <r> [min height]     (map.jsonl: cargo run … --example mapdump)
  python3 -I near.py ll <lat> <lon>        -> x z
  python3 -I near.py xz <x> <z>            -> lat lon
Each: tile#index, middle x z, height, storeys, area, distance, then its corners in order.
"""
import json, math, sys
LA, LO = 37.5572933, 126.9254895
K = 111320 * math.cos(math.radians(LA))
a = sys.argv[1:]
if a[0] == "ll":
    print(round((float(a[2]) - LO) * K, 2), round(-(float(a[1]) - LA) * 110574, 2)); sys.exit()
if a[0] == "xz":
    print(round(LA - float(a[2]) / 110574, 7), round(LO + float(a[1]) / K, 7)); sys.exit()
x, z, r = map(float, a[1:4]); lo = float(a[4]) if len(a) > 4 else 0
out = []
for l in open(a[0]):
    if not l.startswith('{"t":"b"'): continue
    b = json.loads(l); p = b["p"]
    if abs(p[0][0] - x) > r + 200 or abs(p[0][1] - z) > r + 200 or b["h"] < lo: continue
    cx = sum(q[0] for q in p) / len(p); cz = sum(q[1] for q in p) / len(p); d = math.hypot(cx - x, cz - z)
    if d > r: continue
    A = abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2
    out.append((d, f'{b["f"]}#{b["i"]} mid {cx:.1f},{cz:.1f} h {b["h"]} lv {b["lv"]} area {A:.0f} dist {d:.0f} {json.dumps(p)}'))
for d, s in sorted(out): print(s)
