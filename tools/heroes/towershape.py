#!/usr/bin/env python3
"""The 잠실 tower's outlines storey by storey, from the building parts of an OpenStreetMap extract (© OpenStreetMap contributors, ODbL),
as a table for web/src/render/heroes/districts/jamsil/towershape.ts: the outer line at eight heights every 5 degrees about the middle,
the two prongs' heads, the lantern between them, the crescent hall at the foot.
Usage: python3 -I tools/heroes/towershape.py <a.osm> > web/src/render/heroes/districts/jamsil/towershape.ts"""
import sys, math, xml.etree.ElementTree as ET
LA, LO, KX, KZ = 37.5572933, 126.9254895, 88250.0, 110574.0
r = ET.parse(sys.argv[1]).getroot()
N = {n.get('id'): ((float(n.get('lon')) - LO) * KX, (LA - float(n.get('lat'))) * KZ) for n in r.iter('node')}
C0 = (15635.5, 4948.3); parts = []
for w in r.iter('way'):
    t = {x.get('k'): x.get('v') for x in w.findall('tag')}
    if 'building' not in t and 'building:part' not in t: continue
    p = [N[d.get('ref')] for d in w.findall('nd') if d.get('ref') in N]
    if p and math.hypot(sum(a for a, _ in p) / len(p) - C0[0], sum(b for _, b in p) / len(p) - C0[1]) < 60: parts.append((t, p))
body = [(t, p) for t, p in parts if t.get('building:part') != 'roof' and len(p) > 60]
big = max(body, key=lambda x: len(x[1]))[1]
d, p, q = max(((math.hypot(p[0] - q[0], p[1] - q[1]), p, q) for p in big for q in big), key=lambda x: x[0])
c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); a = ((q[0] - p[0]) / d, (q[1] - p[1]) / d)
if a[0] < 0: a = (-a[0], -a[1])
b = (-a[1], a[0])
ab = lambda pt: ((pt[0] - c[0]) * a[0] + (pt[1] - c[1]) * a[1], (pt[0] - c[0]) * b[0] + (pt[1] - c[1]) * b[1])


def hull(P):
    P = sorted(set(P))
    def half(pts):
        h = []
        for p in pts:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        return h
    lo, up = half(P), half(P[::-1]); return lo[:-1] + up[:-1]


def ray(P, th):
    best = 0; dx, dy = math.cos(th), math.sin(th)
    for i in range(len(P)):
        (x1, y1), (x2, y2) = P[i], P[(i + 1) % len(P)]
        den = dx * (y2 - y1) - dy * (x2 - x1)
        if abs(den) < 1e-9: continue
        tt = (x1 * (y2 - y1) - y1 * (x2 - x1)) / den; s = (x1 * dy - y1 * dx) / den
        if tt > 0 and -1e-6 <= s <= 1 + 1e-6: best = max(best, tt)
    return best

# storeys to metres (50 storeys are 199.7 m in the data): each part's outline stands at the top of its block of storeys, which gives
# a wall whose lean grows steadily with height; the block of the 107th to 118th a little under its top, or the wall has a knee there
LV = {None: 0.0, '42': 170.0, '50': 202.0, '79': 320.0, '85': 344.0, '107': 433.0, '118': 470.0, '120': 487.0}
rows = {}
for t, p in body:
    k = t.get('building:levels')
    if k == '123': k = None
    if k in LV: rows[LV[k]] = hull([ab(q) for q in p])
out = ["// The tower's outlines by height. Made by tools/heroes/towershape.py from the building parts of OpenStreetMap",
       "// (© OpenStreetMap contributors, ODbL): do not edit by hand.",
       "/** The middle (map x, z), the unit along the seam (towards the east-south-east corner), the unit across it. */",
       f"export const MID: [number, number] = [{c[0]:.2f}, {c[1]:.2f}], AX: [number, number] = [{a[0]:.4f}, {a[1]:.4f}], BX: [number, number] = [{b[0]:.4f}, {b[1]:.4f}];",
       "/** Heights (m), and at each the distance of the outer line from the middle every 5 degrees from the seam's axis. */",
       f"export const YS = [{', '.join('%g' % y for y in sorted(rows))}];", "export const RS: number[][] = ["]
table = {y: [ray(rows[y], math.radians(i * 5)) for i in range(72)] for y in rows}
# (the block of the deck's storeys is mapped with a round bay closing the seam, which stands further out than the slit corners
# above and below it: the corners there go by their neighbours, or the tower has a collar no photograph shows)
for i in list(range(0, 4)) + list(range(69, 72)) + list(range(33, 40)):
    table[470.0][i] = table[433.0][i] + (table[487.0][i] - table[433.0][i]) * (470 - 433) / (487 - 433)
for y in sorted(rows): out.append('  [' + ', '.join('%.2f' % v for v in table[y]) + '],')
out.append('];')
tops = sorted([hull([ab(q) for q in p]) for t, p in parts if t.get('height') == '554.5' and t.get('building:part') != 'roof' and len(p) < 20], key=lambda P: sum(y for _, y in P))
fmt = lambda P: '[' + ', '.join('[%.2f, %.2f]' % q for q in P) + ']'
out.append("/** The heads of the two prongs at 554.5 m (along, across), the one on the north first. */")
out.append(f"export const HEADS: [number, number][][] = [{fmt(tops[0])}, {fmt(tops[1])}];")
lan = [hull([ab(q) for q in p]) for t, p in parts if t.get('height') == '520' and t.get('building:part') != 'roof'][0]
out.append("/** The lantern between them, to 520 m. */"); out.append(f"export const LANTERN: [number, number][] = {fmt(lan)};")
hall = [[ab(q) for q in p[:-1]] for t, p in parts if len(p) == 45 and 'height' not in t][0]
out.append("/** The crescent hall at the foot (its outline as mapped). */"); out.append(f"export const HALL: [number, number][] = {fmt([hall[i] for i in range(0, len(hall), 2)])};")
print('\n'.join(out))
