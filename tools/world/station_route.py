#!/usr/bin/env python3
"""Per-line passenger route of every station box: the levels a passenger stands on from the street
down to the platform, with their depths. Usage (run with python3 -I):

    station_route.py <esc.xlsx> <station_depth.rs> <out.rs>

Inputs
  esc.xlsx          서울 열린데이터광장 OA-12514 '엘리베이터·에스컬레이터 길이·높이 정보' (서울교통공사,
                    2026-02): sheet 1 lists every elevator with its 운행구간 (stops) and 승강행정 (mm),
                    sheet 2 every escalator with its 운행구간, 설치높이 (m) and 운행길이. Raw download,
                    kept in data-src/station-lifts/ (gitignored, never committed).
  station_depth.rs  the generated platform depth table (station_depth.py; 역사심도정보): the platform's
                    floor and depth below the street, which every route keeps as its bottom level.

How a route is found, in order of trust
  1. OVERRIDES below: the 23 lines researched from the 서울교통공사 구내도 (station plans) together
     with the lift data (station_floors_a/b research, 2026-12). These win over the xlsx.
  2. The xlsx: depths come from the lift heights, platform depth minus the summed rises up the
     chain. A floor where no escalator or elevator stops is not a passenger level (long escalators
     pass skipped floors). The gate level is the floor where the inner elevator from the platform
     comes up and an outer elevator leaves for the street (the inner one ends in the paid area,
     the outer one starts outside the gates: the same floor); without one, the top of the inner
     chain. The street exits land on the shallowest passenger floor. Floor labels in the xlsx are
     sometimes one off: a sheet whose deepest floor is not the platform's is shifted to it.
  3. FALLBACK rule, fitted to the xlsx (see fit() and the printed summary): platform on B2 ->
     the gate level one storey up (platform - B2_RISE, the median B2->B1 rise), no intermediate
     level; on B3 -> a gate hall one storey up (platform - STOREY); deeper -> one long run plus at
     most one hall (a hall one storey above the platform, LONG_RUN up from it to the gates), or a
     single long run where that would put the gates shallower than MIN_GATE.

Output rows: (line, station, levels, transfer level index, source, confidence) where each level is
(basement floor or 0, depth below street in m, role, inferred). Roles: 0 entry (the street exits
land here, unpaid), 1 hall (a further unpaid hall), 2 gate (fare gates; when it is the top level it
is also where the exits land), 3 landing (an intermediate passenger hall below the gates, or a
transit landing on a long climb), 4 platform. The transfer index names the level transfer passages
attach to (0: the top level).
"""
import re, statistics, sys, zipfile
import xml.etree.ElementTree as ET

ENTRY, HALL, GATE, LANDING, PLATFORM = 0, 1, 2, 3, 4
ROLE = {"entry": ENTRY, "hall": HALL, "gate": GATE, "landing": LANDING, "platform": PLATFORM}
# The longest single escalator rise in the data (이대, 20 m): a climb longer than that gets
# inferred transit landings, as few as keep every run within it.
MAX_RUN = 20.0

# Researched lines. Levels top to bottom: (floor, depth m, role, inferred). The platform depth is
# the 역사심도정보 value (station_depth.rs) or RAIL_DEPTH's for the railway lines; it is filled in
# below where None. Depths are worked up from the platform by the escalator / elevator heights the
# research quotes; notes say which.
OVERRIDES = {
    # 6호선 상수: B1 entrance hall (partial, unpaid), B2 concourse with the gates, B3 island.
    # B2 = 21.53 - 5.4 (B2-B3 escalators), B1 = B2 - 5.6 (B1-B2 escalators).
    (6, "상수"): ([(1, 10.53, "entry"), (2, 16.13, "gate"), (3, None, "platform")], 0, "구내도+ES높이", "high"),
    # 6호선 광흥창: B1 entrance halls, B2 concourse. B2 = 21.22 - 5.75 (5.6 / 5.9), B1 = B2 - 5.7.
    (6, "광흥창"): ([(1, 9.77, "entry"), (2, 15.47, "gate"), (3, None, "platform")], 0, "구내도+ES높이", "high"),
    # 6호선 대흥: B1 entrance hall, B2 concourse at 14.03 (elevator B2-1F), B1 = B2 - 6.0 (B1-B2
    # escalator). The 1F-B1 escalator's 11.06 m disagrees (street level differs by exit).
    (6, "대흥"): ([(1, 8.03, "entry"), (2, 14.03, "gate"), (3, None, "platform")], 0, "구내도+EL높이", "medium"),
    # 5호선 애오개: B1 concourse, one escalator B1->B3 (10.8 m, B2 passed), B3 hall, B3->B4 4.65 m
    # (elevator), B4 side platforms. B3 = 24.50 - 4.65, B1 = B3 - 10.8.
    (5, "애오개"): ([(1, 9.05, "gate"), (3, 19.85, "landing"), (4, None, "platform")], 0, "구내도+ES높이", "high"),
    # 2호선 충정로: B1 entrance hall, B2 concourse (elevator B2-1F 11.318), B3 island. B2 = 15.31 -
    # 4.0, B1 = B2 - 4.4. The transfer to Line 5 runs at B2.
    (2, "충정로"): ([(1, 6.91, "entry"), (2, 11.31, "gate"), (3, None, "platform")], 1, "구내도+ES높이", "high"),
    # 5호선 충정로: B1 concourse (elevator B1-1F 6.815), B2 hall where the transfer passage from
    # Line 2 arrives (same height as Line 2's B2), escalator B2->B4 10.8 m (B3 passed), B4 hall,
    # B4->B5 to the island (8.83 m).
    (5, "충정로"): ([(1, 6.82, "gate"), (2, 11.31, "landing"), (4, 22.11, "landing"), (5, None, "platform")], 1, "구내도+ES높이", "medium"),
    # 5호선 서대문: B1 concourse, escalator B1->B3 10.5 m (B2 passed), B3 hall, B3->B4 4.6 m.
    # B3 = 24.43 - 4.6, B1 = B3 - 10.5 (elevator B4-B1 15.12 agrees).
    (5, "서대문"): ([(1, 9.33, "gate"), (3, 19.83, "landing"), (4, None, "platform")], 0, "구내도+ES높이", "high"),
    # 5호선 광화문 (west side, the one with the 고객안전실): B1 hall, B2 concourse, escalator B2->B4
    # 9.3 m in one run (B3 passed). B2 = 24.40 - 9.59 (elevator B4-B2), B1 = B2 - 9.3 (escalator).
    (5, "광화문"): ([(1, 5.51, "entry"), (2, 14.81, "gate"), (4, None, "platform")], 0, "구내도+EL/ES높이", "medium"),
    # 4호선 회현: B1 concourse, B2 hall, escalators B2->B4 9 m in one run (B3 passed). B2 = 22.09 -
    # 9.0, B1 = 22.09 - 13.43 (elevator B4-B2-B1).
    (4, "회현"): ([(1, 8.66, "gate"), (2, 13.09, "landing"), (4, None, "platform")], 0, "승강기자료+문헌", "medium"),
    # 4호선 명동: B1 concourse, B2 hall, escalator B2->B4 9 m. B2 = 18.47 - 9.0, B1 = 18.47 - 13.42.
    (4, "명동"): ([(1, 5.05, "gate"), (2, 9.47, "landing"), (4, None, "platform")], 0, "승강기자료+문헌", "medium"),
    # 2호선 시청: B1 concourse, B2 Line 1-2 passage level, B3 island. B2 = 19.89 - 8.5, B1 = B2 - 6.1
    # (elevator B3-B1 14.8 agrees).
    (2, "시청"): ([(1, 5.29, "gate"), (2, 11.39, "landing"), (3, None, "platform")], 0, "승강기자료+문헌", "medium"),
    # 1호선 시청: B1 concourse, B2 side platforms (elevator 4.55).
    (1, "시청"): ([(1, 5.50, "gate"), (2, None, "platform")], 0, "승강기자료+문헌", "high"),
    # 4호선 서울역: B1 concourse, B2 island (elevator 4.67).
    (4, "서울역"): ([(1, 9.28, "gate"), (2, None, "platform")], 0, "승강기자료+문헌", "high"),
    # 1호선 서울역: B1 concourse, B2 island (escalators 4.6).
    (1, "서울"): ([(1, 7.25, "gate"), (2, None, "platform")], 0, "승강기자료+문헌", "high"),
    # 2호선 홍대입구: B1 concourse, B2 island (escalators 4.6).
    (2, "홍대입구"): ([(1, 7.56, "gate"), (2, None, "platform")], 0, "승강기자료+문헌", "high"),
    # 2호선 이대: B1 concourse, one escalator of 20 m to the platform on B2, no landing.
    (2, "이대"): ([(1, 7.31, "gate"), (2, None, "platform")], 0, "구내도+ES높이", "high"),
    # 공항철도 서울역: B2 hall (direct-train gates, city air terminal), B3 gates of the all-stop trains
    # (transfer passage to Lines 1 and 4), B7 platform at 51.9 m. B2 and B3 depths are not
    # published: one storey each above the Line 1 platform's neighbourhood (INFERRED). The 37.4 m
    # from B3 down is a series of escalators whose landings are unknown: one transit landing
    # halfway keeps each run within MAX_RUN (INFERRED, added by the generator).
    (31, "서울역"): ([(2, 9.50, "entry", True), (3, 14.50, "gate", True), (7, None, "platform")], 1, "문헌(나무위키·위키백과); 층 깊이 추정", "low"),
    # 공항철도 홍대입구: B2 concourse shared with the Gyeongui-Jungang line, B4 side platforms; B3
    # stop not confirmed: one long run B2->B4 as at 광화문 (9.59 m): B2 = 24.29 - 9.59. Platform depth
    # estimated (median of the B4 stations).
    (31, "홍대입구"): ([(2, 14.70, "gate", True), (4, None, "platform")], 0, "문헌; 깊이 추정(B4 중앙값)", "low"),
    # 경의·중앙선 가좌: B1 맞이방, B4 platforms; floors between unknown. Deep fallback, flagged.
    (30, "가좌"): ([(1, None, "gate", True), (3, None, "landing", True), (4, None, "platform")], 0, "문헌; 깊이·중간층 추정", "low"),
    # 경의·중앙선 서강대: B1 concourse (assumed), B2 platforms. Fallback B2 rule.
    (30, "서강대"): ([(1, None, "gate", True), (2, None, "platform")], 0, "문헌; 깊이 추정", "low"),
    # 경의·중앙선 서울역 / 신촌: at grade in reality. The game builds a B2 box as a placeholder.
    (30, "서울역"): ([(1, None, "gate", True), (2, None, "platform")], 0, "실제는 지상역; B2 자리표시", "placeholder"),
    (30, "신촌"): ([(1, None, "gate", True), (2, None, "platform")], 0, "실제는 지상역; B2 자리표시", "placeholder"),
}
# Railway operators' platform depths (same as subway.rs RAIL_DEPTH): (depth, floors).
RAIL = {(31, "홍대입구"): (24.29, 4), (31, "서울역"): (51.90, 7), (30, "가좌"): (24.29, 4), (30, "서강대"): (12.96, 2), (30, "서울역"): (12.96, 2), (30, "신촌"): (12.96, 2)}
FIXES = {"애오게": "애오개"}


def key(name):
    """Station name as the depth tables spell it (subway.rs depth_key)."""
    n = name.strip()
    if "(" in n:
        n = n[: n.index("(")].strip()
    n = FIXES.get(n, n)
    if len(n) > 2 and n.endswith("역"):
        n = n[:-1]
    return {"을지로3가": "을지3가", "을지로4가": "을지4가"}.get(n, n)


def read_depths(path):
    out = {}
    pat = re.compile(r'\((\d+), "([^"]+)", (-?[\d.]+), (true|false), (\d+)\)')
    for m in pat.finditer(open(path, encoding="utf-8").read()):
        out[(int(m.group(1)), key(m.group(2)))] = (float(m.group(3)), int(m.group(5)))
    return out


def read_xlsx(path):
    """Rows of each sheet as lists of strings (columns in order)."""
    z = zipfile.ZipFile(path)
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
            ss.append("".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])))
    sheets = []
    for name in sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", n)):
        rows = []
        for row in ET.fromstring(z.read(name)).iter("{%s}row" % ns["m"]):
            vals = {}
            for c in row.findall("m:c", ns):
                col = re.match(r"[A-Z]+", c.get("r")).group()
                v = c.find("m:v", ns)
                if v is None:
                    isn = c.find("m:is", ns)
                    val = "".join(x.text or "" for x in isn.iter("{%s}t" % ns["m"])) if isn is not None else ""
                else:
                    val = ss[int(v.text)] if c.get("t") == "s" else v.text
                vals[col] = val
            rows.append([vals[k] for k in sorted(vals, key=lambda x: (len(x), x))])
        sheets.append(rows)
    return sheets


def floor_of(tok):
    """'B2' -> 2, '1F' -> 0 (street), anything else (BM1, 연결통로, A계단 ...) -> None."""
    t = re.sub(r"\(.*?\)", "", tok).strip()
    m = re.fullmatch(r"B(\d+)", t)
    if m:
        return int(m.group(1))
    if re.fullmatch(r"\d+F", t):
        return 0
    return None


def num(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def lifts(sheets):
    """Per (line, station): list of (kind, stops, height m). kind 'el' or 'es'."""
    out = {}
    el, es = sheets[0], sheets[1]
    for r in el:
        # 연번(정렬용), 연번, 호선, 역명, 호기, 승강기번호, 운행구간, 승강행정(mm)
        if len(r) < 8 or not r[2].strip().isdigit():
            continue
        h = num(r[7])
        stops = [floor_of(t) for t in r[6].split("-")]
        if h is None or h <= 0 or any(s is None for s in stops) or len(stops) < 2:
            continue
        out.setdefault((int(r[2]), key(r[3])), []).append(("el", stops, h / 1000.0))
    for r in es:
        # 연번(정렬용), 연번, 호선, 역명, 호기, 승강기번호, 운행구간, 운행방향, 설치높이(m), ...
        if len(r) < 9 or not r[2].strip().isdigit():
            continue
        h = num(r[8])
        stops = [floor_of(t) for t in r[6].split("-")]
        if h is None or h <= 0 or any(s is None for s in stops) or len(stops) != 2:
            continue
        out.setdefault((int(r[2]), key(r[3])), []).append(("es", stops, h))
    return out


def from_lifts(ls, pfloor, pdepth):
    """Levels from the lift data, or None where it says nothing usable."""
    inner = [(k, s, h) for k, s, h in ls if all(f > 0 for f in s)]
    if not inner:
        return None
    # a sheet whose deepest floor is not the platform's is labelled one off: shift it
    fixed = []
    for kind in ("el", "es"):
        part = [(k, s, h) for k, s, h in inner if k == kind]
        if not part:
            continue
        d = pfloor - max(max(s) for _, s, _ in part)
        if abs(d) == 1:
            part = [(k, [f + d for f in s], h) for k, s, h in part]
        fixed += [(k, s, h) for k, s, h in part if all(f > 0 for f in s)]
    inner = fixed
    depth = {pfloor: pdepth}
    for _ in range(8):
        cand = {}
        for k, s, h in inner:
            lo, hi = max(s), min(s)
            if lo in depth and hi not in depth:
                cand.setdefault(hi, []).append(depth[lo] - h)
            elif hi in depth and lo not in depth:
                cand.setdefault(lo, []).append(depth[hi] + h)
        if not cand:
            break
        for f, v in cand.items():
            depth[f] = round(statistics.median(v), 2)
    stops = {f for _, s, _ in inner for f in s}
    # (a floor shallower than 4 m, or shallower than its number allows at 3 m a storey, is a
    # mislabelled one)
    floors = sorted(f for f in stops if f in depth and f != pfloor and max(4.0, 3.0 * f - 0.5) <= depth[f] < pdepth - 2.5)
    # floors less than MIN_GAP apart (labels and heights that disagree): keep the deeper one,
    # working up from the platform, and only floors whose depth rises with the floor number
    kept, last = [], pdepth
    for f in reversed(floors):
        if depth[f] < last - MIN_GAP:
            kept.append(f)
            last = depth[f]
    floors = sorted(kept)
    if not floors:
        return None
    # gate: the floor an inner elevator from the platform reaches that an outer elevator also
    # serves; else the top of the inner elevators; else the shallowest floor
    outer = {f for k, s, _ in ls if k == "el" and 0 in s for f in s if f > 0}
    tops = [min(s) for k, s, _ in inner if k == "el" and max(s) == pfloor]
    gate = next((t for t in sorted(tops) if t in outer and t in floors), None)
    if gate is None:
        gate = next((t for t in sorted(tops) if t in floors), floors[0])
    levels = []
    for f in floors:
        role = "gate" if f == gate else ("entry" if f == floors[0] else ("hall" if f < gate else "landing"))
        levels.append((f, depth[f], role))
    return levels


def fit(all_lifts, depths):
    """Fallback constants from the stations whose lifts give their levels (printed)."""
    b2, b3, longs = [], [], []
    for (line, name), ls in all_lifts.items():
        rec = depths.get((line, name))
        if not rec or rec[0] <= 0:
            continue
        for k, s, h in ls:
            if all(f > 0 for f in s) and len(s) == 2:
                if rec[1] == 2 and sorted(s) == [1, 2]:
                    b2.append(h)
                if rec[1] == 3 and max(s) == 3 and max(s) - min(s) == 1:
                    b3.append(h)
                if k == "es" and h >= 8.5:
                    longs.append(h)
    return statistics.median(b2), statistics.median(b3), statistics.median(longs), len(b2), len(b3), len(longs)


def fallback(pfloor, pdepth, c):
    b2_rise, storey, long_run = c
    if pfloor <= 1:
        return [(0, round(max(pdepth - b2_rise, 3.6), 2), "gate")]
    if pfloor == 2:
        return [(1, round(pdepth - b2_rise, 2), "gate")]
    if pfloor == 3:
        return [(2, round(pdepth - storey, 2), "gate")]
    hall = pdepth - storey
    if hall - long_run >= MIN_GATE:
        return [(1, round(hall - long_run, 2), "gate"), (pfloor - 1, round(hall, 2), "landing")]
    return [(pfloor - 2, round(max(pdepth - long_run, MIN_GATE), 2), "gate")]


MIN_GATE = 5.0
# Least height between two passenger levels the lift data may give (a storey is 4.4 m or more)
MIN_GAP = 3.5


def transit(levels):
    """Splits climbs longer than MAX_RUN with evenly spaced inferred landings."""
    out = [levels[0]]
    for lv in levels[1:]:
        prev = out[-1]
        rise = lv[1] - prev[1]
        n = int(-(-rise // MAX_RUN))
        for i in range(1, n):
            out.append((0, round(prev[1] + rise * i / n, 2), LANDING, True))
        out.append(lv)
    return out


def main():
    depths = read_depths(sys.argv[2])
    all_lifts = lifts(read_xlsx(sys.argv[1]))
    b2_rise, storey, long_run, n2, n3, nl = fit(all_lifts, depths)
    c = (round(b2_rise, 2), round(storey, 2), round(long_run, 2))
    print(f"fallback: B2 rise {c[0]} m (n={n2}), B3 storey {c[1]} m (n={n3}), long run {c[2]} m (n={nl})")
    ov = {(l, key(n)): v for (l, n), v in OVERRIDES.items()}
    rail = {(l, key(n)): v for (l, n), v in RAIL.items()}
    rows = []
    counts = {"research": 0, "xlsx": 0, "fallback": 0}
    for k in list(depths) + [k for k in ov if k not in depths]:
        line, name = k
        pdepth, pfloor = depths.get(k) or rail[k]
        if pdepth < 7.0:
            continue  # at grade, elevated or barely below the street: no route (subway.rs: a placeholder box under ABOVE_GRADE_BELOW, else its fallback rule)
        if k in ov:
            lv, tr, src, conf = ov[k]
            fb = None
            levels = []
            for t in lv:
                f, d, role = t[0], t[1], t[2]
                inferred = len(t) > 3 and t[3]
                if role == "platform":
                    d = pdepth
                elif d is None:
                    # filled from the fallback rule (flagged)
                    fb = fb or fallback(pfloor, pdepth, c)
                    d = next((x[1] for x in fb if x[2] == role), None)
                    if d is None and role == "gate" and pfloor >= 4:
                        d = round(pdepth - 9.59, 2)  # one long run, as 광화문 B2->B4
                    inferred = True
                levels.append((f, d, ROLE[role], inferred))
            counts["research"] += 1
        else:
            lv = from_lifts(all_lifts.get(k, []), pfloor, pdepth)
            if lv:
                src, conf, tr = "OA-12514 승강기 높이", "medium", 0
                counts["xlsx"] += 1
                levels = [(f, d, ROLE[r], False) for f, d, r in lv]
            else:
                src, conf, tr = "대체 규칙", "low", 0
                counts["fallback"] += 1
                levels = [(f, d, ROLE[r], True) for f, d, r in fallback(pfloor, pdepth, c)]
            levels.append((pfloor, pdepth, PLATFORM, False))
        levels = transit(levels)
        for a, b in zip(levels, levels[1:]):
            assert b[1] > a[1] + 2.0, (k, levels)
        rows.append((line, name, levels, tr, src, conf))
    with open(sys.argv[3], "w", encoding="utf-8") as o:
        o.write("// Generated by tools/world/station_route.py from 서울교통공사 엘리베이터·에스컬레이터 길이·높이 정보\n")
        o.write("// (서울 열린데이터광장 OA-12514, 2026-02), the 구내도 research overrides in the generator and its\n")
        o.write(f"// fallback rule (B2: gate {c[0]} m above the platform; B3: gate hall {c[1]} m up; deeper: a hall\n")
        o.write(f"// {c[1]} m up and one long run of {c[2]} m to the gates). Do not edit by hand.\n")
        o.write("// (line, station, levels top to bottom, transfer level, source, confidence); a level is\n")
        o.write("// (basement floor or 0, depth below the street in m, role, inferred) with role 0 entry,\n")
        o.write("// 1 hall, 2 gate, 3 landing, 4 platform.\n")
        o.write("pub type RouteRow = (u8, &'static str, &'static [(u8, f32, u8, bool)], u8, &'static str, &'static str);\n")
        o.write("pub const STATION_ROUTE: &[RouteRow] = &[\n")
        for line, name, levels, tr, src, conf in rows:
            lv = ", ".join(f"({f}, {d:.2f}, {r}, {str(i).lower()})" for f, d, r, i in levels)
            o.write(f'    ({line}, "{name}", &[{lv}], {tr}, "{src}", "{conf}"),\n')
        o.write("];\n")
    print(len(rows), "routes", counts)


if __name__ == "__main__":
    main()
