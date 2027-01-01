"""Takes out of web/public/data/<region>.plains.json the ground and the things that a hand-built ground lies on.
python3 -I tools/heroes/plainsclear.py : the rings are read from the districts' code (SITE below). Run it again after plainsjson.py."""
import base64, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
RINGS = [('web/src/render/heroes/districts/yongsan/yard.ts', 'SITE')]
LEN, N, CELL, BLOCK = 6, 126, 2, 250
def inside(r, x, z):
    c, j = False, len(r) - 1
    for i, (a, b) in enumerate(r):
        p, q = r[j]
        if (b > z) != (q > z) and x < (p - a) * (z - b) / (q - b) + a: c = not c
        j = i
    return c
def dec(s):
    b = base64.b64decode(s + '=' * (-len(s) % 4)); out = bytearray(N * N); o = v = sh = 0
    for q in b:
        v |= (q & 127) << sh; sh += 7
        if q < 128:
            n, c = v >> 4, v & 15
            for i in range(o, min(N * N, o + n)): out[i] = c
            o += n; v = sh = 0
    return out
def enc(g):
    out, i = bytearray(), 0
    while i < len(g):
        j = i
        while j < len(g) and g[j] == g[i]: j += 1
        v = (j - i) << 4 | g[i]; i = j
        while v > 127: out.append(v & 127 | 128); v >>= 7
        out.append(v)
    return base64.b64encode(bytes(out)).decode().rstrip('=')
path = os.path.join(ROOT, 'web/public/data/seoul.plains.json'); d = json.load(open(path)); cells = items = 0
for f, name in RINGS:
    ring = json.loads(re.search(r'const ' + name + r'[^=]*= (\[\[.*?\]\]);', open(os.path.join(ROOT, f)).read())[1])
    x0, x1, z0, z1 = min(p[0] for p in ring), max(p[0] for p in ring), min(p[1] for p in ring), max(p[1] for p in ring)
    for b in d['blocks']:
        X, Z = b['b'][0] * BLOCK, b['b'][1] * BLOCK
        if X > x1 or X + BLOCK < x0 or Z > z1 or Z + BLOCK < z0: continue
        g = dec(b['g']); k = 0
        for j in range(N):
            for i in range(N):
                if g[j * N + i] and inside(ring, X + (i + .5) * CELL, Z + (j + .5) * CELL): g[j * N + i] = 0; k += 1
        o, keep = b.get('o', []), []
        for i in range(0, len(o), LEN):
            if inside(ring, o[i + 1], o[i + 2]): items += 1
            else: keep += o[i:i + LEN]
        if k or len(keep) != len(o): b['g'], b['o'] = enc(g), keep; cells += k
d['blocks'] = [b for b in d['blocks'] if any(dec(b['g'])) or b.get('o')]
J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
head = J({k: v for k, v in d.items() if k != 'blocks'})[:-1]
open(path, 'w').write(head + ',"blocks":[\n' + ',\n'.join(map(J, d['blocks'])) + ']}'); print('cells', cells, 'items', items)
