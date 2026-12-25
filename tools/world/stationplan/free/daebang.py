"""대방: what a station at street level needs besides its floors ("open" and "surface", crates/kta-core/src/station_surface.rs), added to the traced plan of specs/daebang.py.

    python3 -I daebang.py <the traced json> <out.json>

From OpenStreetMap: line 1's tracks on both sides of platform 2-3, outlines of the platforms, the station building (1491725843) with its bridge over the main line.
By rule: roofs over the whole platforms (photographs show roofs, not where they end), heights of the building's parts.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import write

P = json.load(open(sys.argv[1])); assert P["lines"] == [0, 1] and "surface" not in P
F = {f["id"]: f for f in P["floors"]}
ccw = lambda q: [list(p) for p in (q if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) < 0 else q[::-1])]
canopy = []
for k in ("1-P1", "1-P2", "1-P4"):
    f = F[k]; f.update(open=True, clear=4.6, axis=[0.9999, -0.017])
    # the strip of platform 1 under the bridge's escalator (x 50 to 99, z over 4876) stays without a platform roof
    q = [p for p in f["outline"] if not (k == "1-P1" and 49 < p[0] < 99.4 and p[1] > 4875)]
    canopy.append({"floor": k, "poly": ccw(q), "y": round(f["y"] + 4.4, 3)})
n = next(i for i, p in enumerate(P["platforms"]) if p["line"] == 1)
low = [(48.5, 4897.4), (48.5, 4907.6), (7.5, 4907.3), (7.4, 4908.7), (12.9, 4911.0), (9.6, 4919.1), (4.1, 4916.9), (2.5, 4919.4), (-8.0, 4919.8), (-26.9, 4911.7), (-24.8, 4906.3), (-20.1, 4908.8), (-12.5, 4892.2), (-5.4, 4895.5)]
tower = [(48.5, 4897.6), (57.8, 4897.6), (57.8, 4907.6), (48.5, 4907.6)]
bridge = [(50.2, 4897.6), (50.2, 4876.2), (58.2, 4876.2), (58.2, 4881.0), (57.8, 4881.0), (57.8, 4897.6)]
P["surface"] = {
    "tracks": [{"line": 1, "platform": n, "map": [[57.0, 4853.3], [57.0, 4865.4]], "drop": []}],
    "building": {"at": [53.5, 4902.0], "parts": [{"poly": ccw(low), "under": 4.6, "top": 5.8, "hall": 1.0}, {"poly": ccw(tower), "under": 10.4, "top": 11.6, "hall": 1.0},
                                                 {"poly": ccw(bridge), "under": 10.4, "top": 11.6, "hall": 6.1}]},
    "canopy": canopy, "walls": [], "clear": [], "station": [57.0, 4859.5]}
P["guess"].append("line 1: the platforms lie at the height of the game's train doors (1.37 m); roofs over their whole length and the heights of the building's parts by rule; the hall, really level with the street under tracks on a bank, lies under the street")
write(P, sys.argv[2])
