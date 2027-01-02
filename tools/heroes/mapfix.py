"""Rows for crates/kta-core/src/massing_rows.rs from the tiles' numbers that a district's record gives.
python3 -I tools/heroes/mapfix.py <map.jsonl (examples/mapdump)> "<note>" 4_-1#1051=9 3_3#1022 … : `=height` a HEIGHTS row, none a GONE point. Edits the file."""
import json, os, re, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../crates/kta-core/src/massing_rows.rs')


def inside(p, q):
    c = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > q[1]) != (b[1] > q[1]) and q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


def point(p):
    """A point well inside: the grid point furthest from the walls."""
    xs, zs = [a[0] for a in p], [a[1] for a in p]; best = (-1, None)
    def off(q):
        m = 1e9
        for i in range(len(p)):
            a, b = p[i - 1], p[i]; dx, dz = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz or 1e-9)))
            m = min(m, (a[0] + dx * t - q[0]) ** 2 + (a[1] + dz * t - q[1]) ** 2)
        return m
    for i in range(1, 30):
        for j in range(1, 30):
            q = (round(min(xs) + (max(xs) - min(xs)) * i / 30, 1), round(min(zs) + (max(zs) - min(zs)) * j / 30, 1))
            if inside(p, q) and (d := off(q)) > best[0]: best = (d, q)
    return best[1]


dump, note, *want = sys.argv[1:]
W = {}
for w in want:
    m = re.match(r'((?:[a-z]+_)?-?\d+_-?\d+)#(\d+)(?:=([\d.]+))?$', w); W[(f'seoul_{m[1]}.bin', int(m[2]))] = float(m[3]) if m[3] else None
H, G = [], []
for l in open(dump):
    if '"t":"b"' not in l: continue
    b = json.loads(l); k = (b['f'], b['i'])
    if k not in W: continue
    h = W.pop(k); q = point(b['p'])
    if q is None: print('no point inside', k); continue
    if h is None: G.append('[%.1f, %.1f]' % q)
    else: H.append('([%.1f, %.1f], %.1f, %.1f, %d)' % (*q, b['h'], h, max(1, round(h / 3.6))))
print('not found:', list(W)) if W else None
s = open(P).read()
if H: s = re.sub(r'(pub const HEIGHTS: [^\n]*\n)', lambda m: m[1] + '    ' + ', '.join(H) + f', // {note}\n', s, count=1)
if G: s = re.sub(r'(pub const GONE: [^\n]*\n)', lambda m: m[1] + '    ' + ', '.join(G) + f', // {note}\n', s, count=1)
open(P, 'w').write(s); print(len(H), 'heights', len(G), 'gone')
