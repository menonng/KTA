#!/usr/bin/env python3
"""Names of public places, one to a place: writes <data>/<region>.names.json and
<data>/<region>.dongs.json; gives places.json one station to a name.

  python3 -I tools/world/public_names.py <raw dir> <web dir> [region]

<raw dir> holds Overpass answers (OpenStreetMap, ODbL; not committed), `out center tags` but the
last: *.json with amenity=community_centre|townhall|public_building|library|post_office,
office=government; admin.json (`out geom`): boundary=administrative, admin_level 6 and 8.

  dongs.json      : the administrative 동 with their outlines (simplified to 12 m), so that a
                    place is named after the 동 it lies in rather than after the nearest centre.
  names.json      : for each 구청·주민센터·우체국·도서관 of uses.json, by position, its name.
                    Real offices keep the public name of their 동; a second office of the same 동
                    and halls that only looked like one get a name of their own.
"""
import glob
import json
import math
import os
import sys

LAT0, LON0 = 37.5572933, 126.9254895  # 홍대입구역: the world's origin


def ll(lat, lon):
    return (lon - LON0) * 111320 * math.cos(math.radians(LAT0)), -(lat - LAT0) * 110574


def inside(x, z, ring):
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        (xi, zi), (xj, zj) = ring[i], ring[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi:
            c = not c
        j = i
    return c


def simplify(p, tol):
    """Douglas-Peucker, without recursion."""
    keep = {0, len(p) - 1}
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (ax, az), (bx, bz) = p[a], p[b]
        L = math.hypot(bx - ax, bz - az)
        best, at = tol, -1
        for i in range(a + 1, b):
            x, z = p[i]
            if L < 1e-6:
                d = math.hypot(x - ax, z - az)
            else:
                t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L)))
                d = math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))
            if d > best:
                best, at = d, i
        if at >= 0:
            keep.add(at)
            todo += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]


def rings(rel):
    """The closed outer rings of a boundary relation."""
    ways = [[ll(q['lat'], q['lon']) for q in m['geometry']] for m in rel['members']
            if m['type'] == 'way' and m.get('role', 'outer') in ('outer', '') and m.get('geometry')]
    out = []
    near = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1]) < 0.05
    while ways:
        r = ways.pop()
        go = True
        while go and not near(r[0], r[-1]):
            go = False
            for i, w in enumerate(ways):
                if near(w[0], r[-1]):
                    r = r + w[1:]
                elif near(w[-1], r[-1]):
                    r = r + w[-2::-1]
                else:
                    continue
                ways.pop(i)
                go = True
                break
        if near(r[0], r[-1]) and len(r) > 3:
            out.append(r)
    return out


def places(path, at):
    """One name to a police or fire station and a school: the record with the outline keeps it. A
    second outline of the same grounds is marked as a wing of it; of the lone points a school's
    goes (its old site) and a police station's is one of its boxes, named after its 동."""
    d = json.load(open(path))
    all_ = d['places']
    taken = {p['n'] for p in all_ if p.get('n')}
    first, log = {}, []
    for p in sorted(all_, key=lambda p: -len(p.get('poly') or [])):
        n = p.get('n')
        if n and not p.get('wing') and p['k'] in ('police', 'fire', 'school', 'hospital'):
            if (p['k'], n) in first:
                if p.get('poly'):
                    p['wing'] = 1
                elif p['k'] == 'police':
                    dong = at(p['x'], p['z'])
                    p['n'] = next(t for t in [f'{dong}파출소', f'{dong}치안센터', f'{dong} 자율방범대'] if t not in taken)
                    taken.add(p['n'])
                else:
                    log.append(f'{n} -')
                    p['drop'] = True
                    continue
                log.append(f"{n} > {'(wing)' if p.get('wing') else p['n']}")
            else:
                first[(p['k'], n)] = p
    d['places'] = [p for p in all_ if not p.get('drop')]
    if log:
        json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('places', len(all_), '->', len(d['places']), '|', ' | '.join(log))


def main():
    raw, web = sys.argv[1], sys.argv[2]
    region = sys.argv[3] if len(sys.argv) > 3 else 'seoul'
    data = os.path.join(web, 'public/data')
    uses = json.load(open(os.path.join(data, f'{region}.uses.json')))['sites']
    sites = [(uses[k], uses[k + 2], uses[k + 3]) for k in range(0, len(uses), 9)]
    admin = json.load(open(os.path.join(raw, 'admin.json')))['elements']
    x0, x1 = min(s[1] for s in sites) - 1500, max(s[1] for s in sites) + 1500
    z0, z1 = min(s[2] for s in sites) - 1500, max(s[2] for s in sites) + 1500
    gus = [(e['tags']['name'], r) for e in admin if e['tags']['admin_level'] == '6' for r in rings(e)]
    dongs, open_ = [], []
    for e in admin:
        if e['tags']['admin_level'] != '8':
            continue
        rs = rings(e)
        if not rs:
            open_.append(e['tags'].get('name'))
        for r in rs:
            if max(p[0] for p in r) < x0 or min(p[0] for p in r) > x1 or max(p[1] for p in r) < z0 or min(p[1] for p in r) > z1:
                continue
            half = len(r) // 2
            s = simplify(r[:half + 1], 12)[:-1] + simplify(r[half:], 12)
            cx, cz = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)
            gu = next((n for n, g in gus if inside(cx, cz, g)), '')
            dongs.append({'n': e['tags']['name'], 'gu': gu, 'r': [round(v) for p in s[:-1] for v in p]})
    dongs.sort(key=lambda d: (d['gu'], d['n']))
    ring = [[(d['r'][k], d['r'][k + 1]) for k in range(0, len(d['r']), 2)] for d in dongs]
    at = lambda x, z: next((d['n'] for d, r in zip(dongs, ring) if inside(x, z, r)), '')
    gu_at = lambda x, z: next((n for n, g in gus if inside(x, z, g)), '')

    osm = []
    for f in sorted(glob.glob(os.path.join(raw, '*.json'))):
        if os.path.basename(f) == 'admin.json':
            continue
        for e in json.load(open(f))['elements']:
            c = e if e['type'] == 'node' else e.get('center')
            n = e['tags'].get('name', '')
            if c and n:
                osm.append((*ll(c['lat'], c['lon']), n, e['tags'].get('amenity', '')))
    hall = lambda n: any(w in n for w in ('주민센', '행정복지센터', '동사무소'))
    # what each of the game's offices stands for on the map
    out, used, stat = [], set(), {}
    cand = []
    for i, (code, x, z) in enumerate(sites):
        if code not in (6, 7, 8, 9):
            continue
        near = sorted((math.hypot(x - o[0], z - o[1]), o) for o in osm)[:12]
        ok = {6: lambda o: '구청' in o[2], 7: lambda o: hall(o[2]), 8: lambda o: '우' in o[2] and o[3] == 'post_office', 9: lambda o: o[3] == 'library'}[code]
        m = next((q for q in near if ok(q[1]) and q[0] < 90), None)
        o = next((q for q in near if q[0] < 60), None)
        cand.append((0 if m else 1, m[0] if m else 1e3, i, code, x, z, m[1][2] if m else '', o[1][2] if o else ''))
    for miss, d, i, code, x, z, real, other in sorted(cand):
        dong = at(x, z)
        gu = gu_at(x, z)
        if code == 6:
            tries = [f'{gu} 종합청사', f'{gu} 별관', f'{gu} 제2별관'] if real or not other else [f'{gu} 별관', f'{dong} 민원분소']
        elif code == 7:
            if real:
                # the office's own 동 (an office may stand just across its border)
                own = real.split('주민센')[0].split('행정복지')[0].replace('제', '').strip()
                tries = [f'{own} 주민센터', f'{own} 자치회관', f'{own} 마을활력소']
            else:
                elder = any(w in other for w in ('경로', '노인', '어르신', '사랑방'))
                youth = any(w in other for w in ('청소년', '청년', '키움', '아동'))
                kind = ['경로당', '어르신사랑방'] if elder else ['청소년센터', '청소년누리터'] if youth else ['문화센터', '커뮤니티센터', '마을회관', '자치회관']
                tries = [f'{dong} {k}' for k in kind]
        elif code == 8:
            tries = [f'{dong} 우편센터', f'{dong} 우편취급소']
        else:
            tries = [f'{dong} 책마루도서관', f'{dong} 글샘도서관', f'{dong} 작은도서관', f'{dong} 새김도서관', f'{dong} 책둥지도서관']
        k, base = 2, tries[-1]
        name = next((t for t in tries if t not in used), None)
        while name is None:
            t = f'{base.replace(" ", f" 제{k}", 1)}'
            name = t if t not in used else None
            k += 1
        used.add(name)
        stat[(code, bool(real))] = stat.get((code, bool(real)), 0) + 1
        out.append([round(x), round(z), name])
    json.dump({'_doc': 'tools/world/public_names.py (OpenStreetMap, ODbL)', 'names': out},
              open(os.path.join(data, f'{region}.names.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'_doc': 'tools/world/public_names.py: 행정동 경계, OpenStreetMap (ODbL)', 'dongs': dongs},
              open(os.path.join(data, f'{region}.dongs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    places(os.path.join(data, f'{region}.places.json'), at)
    print('dongs', len(dongs), 'without a ring', open_, 'points', sum(len(r) for r in ring))
    print('offices', len(out), 'names', len({o[2] for o in out}), stat)
    print(' | '.join(o[2] for o in out))


if __name__ == '__main__':
    main()
