"""City-centre extras the map tiles were made without: 청계천's channel and 덕수궁's wall.

Writes web/public/data/seoul.downtown.json (derived from OpenStreetMap, ODbL 1.0; the client
shows the OSM credit):

  cheonggye.centre  [x, z, left, right] every 4 m down the stream (waterway=river 청계천), with
                    the channel's half widths to its upper walls on either side (left = left of
                    the flow, which runs east). The walls are not mapped as such: each side is the
                    nearest of the retaining wall (barrier=retaining_wall), the street-level
                    footway along the railing (its centre 1.5 m beyond the wall) or the 청계천로
                    carriageway (half its width and a 3.5 m pavement beyond), then smoothed.
  cheonggye.bridges [x0, z0, x1, z1, width] for each bridge=yes highway crossing the stream
                    (man_made=bridge outlines widen the road bridges to their full deck).
  cheonggye.stones  [x0, z0, x1, z1] stepping-stone paths (surface=stepping_stones).
  cheonggye.steps   [x0, z0, x1, z1] the stairs down from the street (highway=steps).
  deoksu.wall       [[x, z], ...] the palace wall (way 26658458, barrier=wall), open at 대한문.

Run tools/world/palace_wall.py on the result again: it adds 경복궁's wall (key gyeongbok).

Inputs (Overpass API JSON, `out geom tags`; not committed):
  1. features within 30 m of the 청계천 centreline (highway, barrier, man_made, natural, leisure)
  2. 덕수궁 and 대한문 (historic=castle / city_gate)

Usage: python3 -I tools/world/downtown_extras.py <stream.json> <palace.json> <out.json> [xmax]
`xmax`: drop the stream east of this (the map's east edge, 6100 m on the Seoul map).
"""
import json
import math
import sys

ORIGIN = (37.5572933, 126.9254895)  # 홍대입구역: the world's origin
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def xz(p):
    return ((p['lon'] - ORIGIN[1]) * KX, -(p['lat'] - ORIGIN[0]) * KZ)


def ways(path):
    out = []
    for e in json.load(open(path))['elements']:
        if e['type'] == 'way' and 'geometry' in e:
            out.append((e['id'], e.get('tags', {}), [xz(p) for p in e['geometry']]))
    return out


def resample(pts, step):
    out = [pts[0]]
    carry = 0.0
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b)
        t = step - carry
        while t <= L:
            out.append((a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L))
            t += step
        carry = L - (t - step)
    return out


def ray_hit(p, d, a, b, smax):
    """Distance along p + s d to segment ab (0 < s < smax), or None."""
    ex, ez = b[0] - a[0], b[1] - a[1]
    den = d[0] * ez - d[1] * ex
    if abs(den) < 1e-9:
        return None
    wx, wz = a[0] - p[0], a[1] - p[1]
    s = (wx * ez - wz * ex) / den
    u = (wx * d[1] - wz * d[0]) / den
    if 0 < s < smax and 0 <= u <= 1:
        return s
    return None


def chain(segs):
    """Join the river ways end to end into one polyline running east."""
    segs = [list(s) for s in segs]
    line = segs.pop(0)
    while segs:
        for i, s in enumerate(segs):
            if math.dist(s[0], line[-1]) < 1:
                line += s[1:]
            elif math.dist(s[-1], line[-1]) < 1:
                line += s[::-1][1:]
            elif math.dist(s[-1], line[0]) < 1:
                line = s + line[1:]
            elif math.dist(s[0], line[0]) < 1:
                line = s[::-1] + line[1:]
            else:
                continue
            segs.pop(i)
            break
        else:
            break
    return line if line[-1][0] > line[0][0] else line[::-1]


def main():
    stream, palace, out_path = sys.argv[1:4]
    xmax = float(sys.argv[4]) if len(sys.argv) > 4 else 1e9
    W = ways(stream)
    river = chain([g for _, t, g in W if t.get('waterway') == 'river' and t.get('name') == '청계천'])
    centre = [p for p in resample(river, 4.0) if p[0] <= xmax]
    # Edge features: (segments, how far the wall stands before the feature's line)
    edges = []
    for _, t, g in W:
        hw = t.get('highway')
        if t.get('barrier') == 'retaining_wall':
            edges.append((g, 0.0))
        elif hw == 'footway' and t.get('bridge') != 'yes' and t.get('layer') in (None, '0') and t.get('tunnel') != 'yes':
            edges.append((g, 1.5))
        elif t.get('name') == '청계천로' and hw in ('secondary', 'tertiary') and t.get('bridge') != 'yes':
            lanes = float(t.get('lanes', '2'))
            edges.append((g, lanes * 3.25 * 0.5 + 3.5))
    rows = []
    for i, p in enumerate(centre):
        a = centre[max(0, i - 1)]
        b = centre[min(len(centre) - 1, i + 1)]
        tx, tz = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, tz) or 1
        tx, tz = tx / L, tz / L
        # Left of the flow (heading east, +x): -z is north, the left normal is (tz, -tx).
        side = []
        for n in ((tz, -tx), (-tz, tx)):
            best = None
            for g, back in edges:
                for s0, s1 in zip(g, g[1:]):
                    s = ray_hit(p, n, s0, s1, 40.0)
                    if s is not None and s - back > 4.0:
                        best = s - back if best is None else min(best, s - back)
            side.append(best)
        rows.append([p[0], p[1], side[0], side[1]])
    # Fill gaps from the neighbours, clamp, smooth (+-3 samples).
    for k in (2, 3):
        vals = [r[k] for r in rows]
        known = [i for i, v in enumerate(vals) if v is not None]
        for i, v in enumerate(vals):
            if v is None:
                j = min(known, key=lambda j: abs(j - i))
                vals[i] = vals[j]
        vals = [min(22.0, max(7.0, v)) for v in vals]
        sm = []
        for i in range(len(vals)):
            w = vals[max(0, i - 3):i + 4]
            sm.append(sum(w) / len(w))
        for i, r in enumerate(rows):
            r[k] = round(sm[i], 2)
    for r in rows:
        r[0] = round(r[0], 2)
        r[1] = round(r[1], 2)

    def crosses(g):
        for s0, s1 in zip(g, g[1:]):
            for c0, c1 in zip(centre, centre[1:]):
                d = (s1[0] - s0[0], s1[1] - s0[1])
                L = math.hypot(*d)
                if L < 1e-6:
                    continue
                if ray_hit(s0, (d[0] / L, d[1] / L), c0, c1, L) is not None:
                    return True
        return False

    decks = [g for _, t, g in W if t.get('man_made') == 'bridge']
    bridges = []
    for _, t, g in W:
        if t.get('bridge') != 'yes' or 'highway' not in t or not crosses(g):
            continue
        hw = t['highway']
        lanes = float(t.get('lanes', '2'))
        w = {'footway': 3.0, 'path': 2.5, 'pedestrian': 4.0}.get(hw, lanes * 3.25 + 7.0)
        a, b = g[0], g[-1]
        # A man_made=bridge outline around the road: its width across the road's line.
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        for d in decks:
            xs = [q[0] for q in d]
            zs = [q[1] for q in d]
            if min(xs) <= mx <= max(xs) and min(zs) <= mz <= max(zs):
                L = math.dist(a, b) or 1
                nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
                offs = [(q[0] - mx) * nx + (q[1] - mz) * nz for q in d]
                w = max(w, max(offs) - min(offs))
        bridges.append([round(a[0], 2), round(a[1], 2), round(b[0], 2), round(b[1], 2), round(w, 1)])
    stones = [[round(c, 2) for c in (g[0][0], g[0][1], g[-1][0], g[-1][1])] for _, t, g in W if t.get('surface') == 'stepping_stones' and g[0][0] <= xmax]
    steps = [[round(c, 2) for c in (g[0][0], g[0][1], g[-1][0], g[-1][1])] for _, t, g in W if t.get('highway') == 'steps' and g[0][0] <= xmax and crosses_near(g, centre)]
    P = ways(palace)
    wall = next(g for i, t, g in P if i == 26658458)
    gate = next(g for i, t, g in P if i == 377289797)
    out = {
        '_source': '© OpenStreetMap contributors, ODbL 1.0 (tools/world/downtown_extras.py)',
        'cheonggye': {'centre': rows, 'bridges': [b for b in bridges if min(b[0], b[2]) <= xmax], 'stones': stones, 'steps': steps},
        'deoksu': {'wall': [[round(x, 2), round(z, 2)] for x, z in wall], 'gate': [[round(x, 2), round(z, 2)] for x, z in gate]},
    }
    json.dump(out, open(out_path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'centre {len(rows)} samples, bridges {len(out["cheonggye"]["bridges"])}, stones {len(stones)}, steps {len(steps)}, wall {len(wall)}')


def crosses_near(g, centre):
    """Is the stair within 25 m of the stream (its top or foot)?"""
    return any(math.dist(q, c) < 25 for q in (g[0], g[-1]) for c in centre)


if __name__ == '__main__':
    main()
