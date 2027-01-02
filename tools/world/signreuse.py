#!/usr/bin/env python3
"""Signs for a part of the city built after the sign atlas: every design kta-datatool asks for is given the nearest
one the atlas has already (same kind, trade and brand, nearest in shape, its words naming no neighbourhood), so nothing
is added to what the game downloads. Writes one atlas number a line, -1 where there is none (the sign is left out);
examples/mapjoin.rs puts them in the tiles.
Usage: python3 -I tools/world/signreuse.py <atlas signreq.json> <signs.json> <new signreq.json> <out.txt>"""
import json, re, sys
import collections

R, A, N = (json.load(open(f, encoding='utf-8'))['signs'] for f in sys.argv[1:4])
src = open('tools/signgen/design.mjs', encoding='utf-8').read()
PLACE = set(re.findall(r"'([가-힣]{2,})'", ' '.join(re.findall(r'(?:const PLACE = |place: |branch: )\[([^\]]*)\]', src))))
pool = collections.defaultdict(list)
for i, (r, a) in enumerate(zip(R, A)):
    if r['k'] == 'exit' or r['t'] or not any(p in (a.get('t') or '') for p in PLACE):
        pool[r['k'], r['c'], r['t']].append((r['w'] / r['h'], i))
out, n = [], collections.Counter()
for r in N:
    c = pool.get((r['k'], r['c'], r['t'])) or pool.get((r['k'], r['c'], ''))
    if not c and r['k'] == 'sheet':
        c = pool.get(('upper', r['c'], ''))
    if not c:
        out.append(-1); n['none'] += 1; continue
    q = r['w'] / r['h']
    d = sorted(c, key=lambda e: abs(e[0] / q - 1) if e[0] > q else abs(q / e[0] - 1))
    near = [e for e in d if max(e[0] / q, q / e[0]) < 1.15][:400] or d[:6]
    out.append(near[r['s'] % len(near)][1]); n['found'] += 1
open(sys.argv[4], 'w').write('\n'.join(map(str, out)) + '\n')
print(len(PLACE), 'place names kept out;', dict(n), len(set(out)), 'designs used')
