#!/usr/bin/env python3
"""Coverage of the announcement clips: for every station on every line the game rides
(sim/stations.ts LINE_SEQ, stations built on the map) the clips audio/announce.ts asks for, and which are missing.
  python3 tools/voice/announce_cover.py
"""
import json, os, re, sys

root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, root)
import announce_lines as AL

web = os.path.join(root, '..', '..', 'web')
idx = json.load(open(os.path.join(web, 'public', 'audio', 'announce', 'index.json'), encoding='utf8'))
have = set(idx['clips'])
src = open(os.path.join(web, 'src', 'sim', 'stations.ts'), encoding='utf8').read()
seq_txt = src[src.index('export const LINE_SEQ'):]
seq_txt = seq_txt[: seq_txt.index('};')]
SEQ = {int(m.group(1)): re.findall(r"'([^']+)'", m.group(2)) for m in re.finditer(r'(\d+): \[([^\]]*)\]', seq_txt)}
key = {ko: k for k, ko, *_ in AL.STATIONS}
lines_of = {k: l for k, _, _, _, _, l in AL.STATIONS}

need, miss = 0, []
for line, seq in SEQ.items():
    for st in seq:
        k = key.get(st)
        if not k:
            miss.append(f'L{line} {st}: no station entry')
            continue
        if k in AL.NOT_BUILT:
            continue
        other = [n for n in AL.order(lines_of[k], k) if n != line]
        want = [f'ko_xarr_{k}_{line}' if other else f'ko_arr_{k}', f'en_arr_{k}']
        if other:
            want.append('en_xfer_' + '-'.join(map(str, other)))
        if line == 30 and k in AL.KORAIL_NO:
            want.append(f'en_no_{k}')
        if len(lines_of[k]) > 1 or k in AL.MAJOR or 31 in lines_of[k]:
            if any(c[0] == f'zh_arr_{k}' for c in AL.clips()):
                want.append(f'zh_arr_{k}')
            want.append(f'ja_arr_{k}')
        for w in want:
            need += 1
            if w not in have:
                miss.append(f'L{line} {st}: {w}')
generic = ['ko_door_l', 'ko_door_r', 'en_door_l', 'en_door_r', 'ko_close', 'en_close', 'ko_arex_close', 'en_arex_close', 'ko_korail_close',
           'ko_inner', 'ko_outer', 'en_inner', 'en_outer', 'ko_p_inner', 'ko_p_outer', 'en_p_inner', 'en_p_outer', 'ko_p_board', 'ko_psd_open', 'ko_psd_close',
           'ko_last', 'en_last', 'ko_arex_hello']
for g in generic:
    need += 1
    if g not in have:
        miss.append(f'generic: {g}')
print(f'{need - len(miss)}/{need} clips present for the lines ridden today')
for m in miss:
    print('  missing', m)
