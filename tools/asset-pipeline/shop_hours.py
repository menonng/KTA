#!/usr/bin/env python3
"""Opening hours per business category from OpenStreetMap `opening_hours` tags.

Usage: shop_hours.py <area.osm> <out.json>

Of the ~1,700 shops and amenities mapped in the Hongdae extract, about 120 carry an
`opening_hours` tag. Each tagged place is parsed into its intervals for a weekday (Wednesday)
and a weekend day (Saturday) and filed under the game's sign category (the same keys as
kta-datatool's sign requests). The game gives each shop the hours of one sampled place of its
category (empirical distribution, a few minutes of jitter); categories with too few tagged
places fall back to their parent group, then to typical hours noted in DEFAULTS.

Output (aggregated facts only; the OSM data itself is ODbL, attributed in the game):
  { "samples": { cat: [ { "wd": [[open, close], ...], "we": [...] }, ... ] },
    "defaults": { cat: { "wd": [...], "we": [...] } },
    "parent": { cat: group }, "metro": {...} }
Minutes from midnight; a close past midnight is > 1440 (e.g. 02:00 next day = 1560).
"""
import json
import re
import sys
import xml.etree.ElementTree as ET

DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

# OSM tags -> game sign category (kta-datatool classify() keys).
def category(t):
    a, s, c = t.get('amenity', ''), t.get('shop', ''), t.get('cuisine', '')
    if s == 'convenience':
        return 'convenience'
    if a == 'cafe':
        return 'dessert' if 'dessert' in c or 'cake' in c else 'cafe'
    if a in ('bar', 'pub', 'biergarten'):
        return 'hof' if 'beer' in c or a == 'pub' else 'bar'
    if a == 'nightclub':
        return 'club'
    if a == 'fast_food':
        return 'burger' if 'burger' in c else 'chicken' if 'chicken' in c else 'snack'
    if a == 'restaurant':
        for k, v in (('korean', 'restaurant'), ('japanese', 'sushi'), ('sushi', 'sushi'), ('chinese', 'chinese'), ('pizza', 'pizza'), ('italian', 'western'),
                     ('western', 'western'), ('barbecue', 'bbq'), ('ramen', 'ramen'), ('vietnamese', 'vietnamese'), ('thai', 'thai'), ('chicken', 'chicken')):
            if k in c:
                return v
        return 'restaurant'
    if a == 'karaoke_box':
        return 'karaoke'
    if a in ('pharmacy',):
        return 'pharmacy'
    if a in ('bank',):
        return 'bank'
    if a in ('dentist',):
        return 'dentist'
    if a in ('clinic', 'doctors', 'hospital'):
        return 'clinic'
    if a == 'internet_cafe':
        return 'pc'
    if a == 'ice_cream':
        return 'icecream'
    if s in ('hairdresser',):
        return 'hair'
    if s in ('beauty', 'nails'):
        return 'nail'
    if s in ('clothes', 'fashion', 'boutique'):
        return 'clothes'
    if s in ('second_hand',):
        return 'vintage'
    if s in ('shoes',):
        return 'shoes'
    if s in ('cosmetics', 'chemist', 'perfumery'):
        return 'cosmetics'
    if s in ('bakery', 'pastry', 'confectionery'):
        return 'bakery'
    if s in ('books',):
        return 'books'
    if s in ('gift', 'variety_store', 'toys'):
        return 'gift'
    if s in ('supermarket',):
        return 'mart'
    if s in ('mobile_phone', 'electronics'):
        return 'phone'
    if s in ('optician',):
        return 'optician'
    if s in ('alcohol', 'wine'):
        return 'liquor'
    if s in ('laundry', 'dry_cleaning'):
        return 'laundry'
    if s:
        return 'retail'
    return None


# Category -> broader group (used when a category has fewer than MIN tagged samples).
PARENT = {
    'cafe': 'cafe', 'dessert': 'cafe', 'bakery': 'cafe', 'icecream': 'cafe', 'roomcafe': 'cafe',
    'restaurant': 'food', 'baekban': 'food', 'korean': 'food', 'western': 'food', 'sushi': 'food', 'chinese': 'food', 'pizza': 'food', 'bbq': 'food',
    'ramen': 'food', 'mala': 'food', 'vietnamese': 'food', 'thai': 'food', 'mexican': 'food', 'japanese': 'food', 'gukbap': 'food', 'tteokbokki': 'food',
    'snack': 'food', 'food': 'food', 'burger': 'food', 'chicken': 'night_food', 'pocha': 'night_food', 'izakaya': 'night_food',
    'bar': 'nightlife', 'hof': 'nightlife', 'club': 'nightlife',
    'hair': 'beauty', 'nail': 'beauty', 'massage': 'beauty', 'cosmetics': 'shop', 'clothes': 'shop', 'vintage': 'shop', 'shoes': 'shop', 'gift': 'shop',
    'retail': 'shop', 'books': 'shop', 'phone': 'shop', 'optician': 'shop', 'stationery': 'shop', 'manga': 'shop', 'music': 'shop', 'liquor': 'shop',
    'clinic': 'medical', 'dentist': 'medical', 'pharmacy': 'medical',
    'karaoke': 'amusement', 'coinkaraoke': 'amusement', 'pc': 'amusement', 'arcade': 'amusement', 'billiards': 'amusement',
}

H = lambda h, m=0: h * 60 + m
# Typical hours where OSM has too few samples (Korean street-level norms; marked as such in
# the output). Convenience stores: about 80 % run 24 h (Korea Association of Convenience
# Stores' surveys put the share of 24-hour stores near that); the rest close 00:00-01:00.
DEFAULTS = {
    'convenience': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},
    'cafe': {'wd': [[H(8), H(22)]], 'we': [[H(9), H(22, 30)]]},
    'food': {'wd': [[H(11), H(21, 30)]], 'we': [[H(11), H(22)]]},
    'night_food': {'wd': [[H(16), H(26)]], 'we': [[H(15), H(28)]]},
    'nightlife': {'wd': [[H(18), H(27)]], 'we': [[H(18), H(29)]]},
    'club': {'wd': [], 'we': [[H(22), H(30)]]},
    'beauty': {'wd': [[H(10), H(21)]], 'we': [[H(10), H(20)]]},
    'shop': {'wd': [[H(11), H(22)]], 'we': [[H(11), H(22)]]},
    'medical': {'wd': [[H(9), H(19)]], 'we': [[H(9), H(13)]]},
    'pharmacy': {'wd': [[H(9), H(21)]], 'we': [[H(10), H(18)]]},
    'bank': {'wd': [[H(9), H(16)]], 'we': []},
    'amusement': {'wd': [[H(12), H(29)]], 'we': [[H(11), H(30)]]},
    'pc': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},
    'coinkaraoke': {'wd': [[H(10), H(29)]], 'we': [[H(10), H(30)]]},
    'mart': {'wd': [[H(9), H(23)]], 'we': [[H(9), H(23)]]},
    'realestate': {'wd': [[H(9, 30), H(19)]], 'we': [[H(10), H(17)]]},
    'academy': {'wd': [[H(13), H(22)]], 'we': [[H(10), H(18)]]},
    'studio': {'wd': [[H(11), H(21)]], 'we': [[H(10), H(20)]]},
    'photo': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},  # 셀프 사진관: mostly unattended, 24 h
    'guesthouse': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},
    'hotel': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},
    'laundry': {'wd': [[0, H(24)]], 'we': [[0, H(24)]]},  # 코인빨래방
    'pilates': {'wd': [[H(7), H(22)]], 'we': [[H(9), H(15)]]},
    'service': {'wd': [[H(10), H(19)]], 'we': [[H(10), H(17)]]},
    'church': {'wd': [], 'we': []},
    'rent': {'wd': [], 'we': []},  # 임대: empty unit
}

TIME = re.compile(r'(\d{1,2}):(\d{2})\s*(AM|PM)?\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)?', re.I)


def day_set(spec):
    out = set()
    for part in spec.split(','):
        part = part.strip()
        if '-' in part:
            a, b = part.split('-')
            if a in DAYS and b in DAYS:
                i, j = DAYS.index(a), DAYS.index(b)
                k = i
                while True:
                    out.add(DAYS[k])
                    if k == j:
                        break
                    k = (k + 1) % 7
        elif part in DAYS:
            out.add(part)
    return out


def parse(oh):
    """-> {day: [[open, close], ...]} or None if the syntax is beyond this subset."""
    oh = oh.strip()
    if oh == '24/7':
        return {d: [[0, 1440]] for d in DAYS}
    res = {}
    for rule in oh.split(';'):
        rule = rule.strip()
        if not rule:
            continue
        m = re.match(r'^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?\s*)+)(.*)$', rule)
        days, rest = (day_set(m.group(1)), m.group(2).strip()) if m else (set(DAYS), rule)
        if rest.lower() in ('off', 'closed'):
            for d in days:
                res[d] = []
            continue
        ivs = []
        for t in TIME.finditer(rest):
            h1, m1, p1, h2, m2, p2 = t.groups()
            h1, h2 = int(h1), int(h2)
            if p1 and p1.upper() == 'PM' and h1 < 12:
                h1 += 12
            if p2 and p2.upper() == 'PM' and h2 < 12:
                h2 += 12
            o, c = h1 * 60 + int(m1), h2 * 60 + int(m2)
            if c <= o:
                c += 1440  # past midnight
            ivs.append([o, c])
        if not ivs:
            return None
        for d in days:
            res[d] = ivs
    return res or None


def main(src, out):
    root = ET.parse(src).getroot()
    samples, n_tagged, n_bad = {}, 0, 0
    for el in root:
        if el.tag not in ('node', 'way'):
            continue
        t = {k.get('k'): k.get('v') for k in el.findall('tag')}
        if 'opening_hours' not in t:
            continue
        cat = category(t)
        if not cat:
            continue
        n_tagged += 1
        p = parse(t['opening_hours'])
        if not p:
            n_bad += 1
            continue
        wd, we = p.get('We'), p.get('Sa')
        if wd is None and we is None:
            continue
        samples.setdefault(cat, []).append({'wd': wd if wd is not None else we, 'we': we if we is not None else wd})
    # Hongik Univ. station (Line 2, Seoul Metro): first trains about 05:30; last trains about
    # 00:50 on weekdays and 24:00 on weekends and holidays (Seoul Metro service hours since the
    # 2022 late-night restoration; station entrances open ~05:15 and shut after the last train).
    metro = {'line2_hongik': {'open': H(5, 15), 'first': H(5, 32), 'last': {'wd': H(24, 50), 'we': H(24)}, 'close': {'wd': H(25, 10), 'we': H(24, 20)}}}
    json.dump({'source': 'OpenStreetMap contributors (ODbL), opening_hours tags; typical hours where untagged', 'samples': samples,
               'defaults': DEFAULTS, 'parent': PARENT, 'metro': metro}, open(out, 'w'), ensure_ascii=False, indent=1)
    print(f'{n_tagged} tagged places, {n_bad} unparsed; categories: ' + ', '.join(f'{k} {len(v)}' for k, v in sorted(samples.items(), key=lambda kv: -len(kv[1]))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
