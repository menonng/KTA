//! The named avenues of the city centre, each dressed as it is on the street (Mapillary street
//! photographs of 2017-2024, CC BY-SA 4.0, looked at for structure only; see docs/licenses.md):
//!
//! | street     | pavement                                            | kerb furniture            |
//! |------------|-----------------------------------------------------|---------------------------|
//! | 종로       | grey granite slabs 300 x 600, running bond          | black steel bollards      |
//! | 세종대로   | small grey blocks, dark grey bands, a cycle strip   | almost none               |
//! | 청계천로   | grey slabs in a dark grey 2.4 m grid                | black steel bollards      |
//! | 을지로     | small grey blocks with dark blocks dotted through   | low round granite posts   |
//! | 덕수궁길   | red clay blocks with a grey slab band (palace wall) | low round granite posts   |
//!
//! `StreetStyles` rasterises the style of the nearest such street (2 m cells) for the renderer's
//! pavement shader and answers the placement's questions (which bollard, if any).
//!
//! `settle` also corrects the map where the tile builder got these streets wrong: the median bus
//! lanes it drew down 세종대로 (kta-datatool `median_bus_corridor` took the street in because the
//! 새문안로-종로 busway pieces end at its carriageways). OSM maps no busway on 세종대로 (Overpass,
//! highway=busway between 숭례문 and 광화문: none), and the photographs between 세종로사거리 and
//! 시청 show five or six general lanes a side and kerbside stops (가로변 정류장). The lanes stay in
//! the map (the carriageways beside them were narrowed to make room), drawn as general lanes.
//! Only from 시청 to 광화문: south of 숭례문 the street has a real median busway (서울역), and
//! between 숭례문 and 시청 neither OSM nor the photographs looked at settle it, so it is left as
//! the tile builder drew it.
use crate::data::{road, stop, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, P2};

/// Style ids (also read by the renderer's pavement shader, web/src/render/streetstyle.ts).
pub mod style {
    pub const NONE: u8 = 0;
    pub const JONGNO: u8 = 1;
    pub const SEJONG: u8 = 2;
    pub const CHEONGGYE: u8 = 3;
    pub const EULJI: u8 = 4;
    /// Along the 덕수궁 wall (덕수궁길, and the 대한문 side of 세종대로 the renderer adds).
    pub const DEOKSU: u8 = 5;
    /// 광화문광장 (the renderer adds it from the plaza's outline).
    pub const GWANGHWAMUN: u8 = 6;
    /// Inside the 덕수궁 wall: decomposed granite (the renderer adds it).
    pub const PALACE: u8 = 7;
}

/// Streets and their styles (exact OSM names).
const STREETS: &[(&str, u8)] = &[("종로", style::JONGNO), ("세종대로", style::SEJONG), ("청계천로", style::CHEONGGYE), ("을지로", style::EULJI), ("덕수궁길", style::DEOKSU)];

/// Streets whose median bus lanes in the map are not on the street, between two latitudes
/// (see the module comment): 서울광장's south edge to 광화문.
pub const NO_MEDIAN_BUS: &[(&str, f64, f64)] = &[("세종대로", 37.5640, 37.5770)];

/// Raster cell (m) and how far from a street's edge its style reaches (pavement and forecourts).
pub const CELL: f32 = 2.0;
const REACH: f32 = 12.0;

pub fn style_of(name: &str) -> u8 {
    STREETS.iter().find(|s| s.0 == name).map_or(style::NONE, |s| s.1)
}

/// The named carriageway (primary to tertiary) nearest the middle of road `i`, within 10 m of its
/// edge: the street an unnamed overlay (a bus lane) belongs to.
pub fn street_of(m: &MapData, i: usize, near: Option<&[u32]>) -> Option<u16> {
    let r = &m.roads[i];
    if r.pts.len() < 2 {
        return None;
    }
    let k = r.pts.len() / 2;
    let mid = [(r.pts[k - 1][0] + r.pts[k][0]) * 0.5, (r.pts[k - 1][1] + r.pts[k][1]) * 0.5];
    let mut best: Option<(f32, u16)> = None;
    let mut look = |j: usize| {
        let o = &m.roads[j];
        if j == i || o.name == 0 || !matches!(o.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
            return;
        }
        for s in o.pts.windows(2) {
            let (c, _) = closest_on_segment(mid, s[0], s[1]);
            let d = dist2(mid, c).sqrt() - o.width * 0.5;
            if d < 10.0 && best.map_or(true, |b| d < b.0) {
                best = Some((d, o.name));
            }
        }
    };
    match near {
        Some(ids) => ids.iter().for_each(|&j| look(j as usize)),
        None => (0..m.roads.len()).for_each(&mut look),
    }
    best.map(|b| b.1)
}

/// Widest gap between a carriageway's median edge and a bus lane beside it that is filled with
/// asphalt (`median_gap`). OSM draws a divided street's carriageways at their centre lines with
/// a nominal width, and the median bus lanes between them often leave 3 to 6 m of nothing (up to
/// 10 m where one direction's bus lane ends first).
pub const MEDIAN_FILL_MAX: f32 = 10.5;

/// One-way carriageway `i` resampled every few metres along its centre line (its own points
/// kept), with the gap at each sample from its median (left, +normal) edge to the outer edge of
/// a median bus lane running beside it: None where none runs there (within `MEDIAN_FILL_MAX`,
/// parallel within 20 degrees); 0 where the lanes touch (or overlap). A bus lane often starts
/// or ends between two of the carriageway's points, tens of metres apart.
pub struct MedianGap {
    pub pts: Vec<P2>,
    /// Distance along the carriageway of each sample.
    pub cum: Vec<f32>,
    /// Index of the carriageway segment each sample starts (the last sample: the last segment).
    pub seg: Vec<usize>,
    pub gap: Vec<Option<f32>>,
}

impl MedianGap {
    pub fn any(&self) -> bool {
        self.gap.iter().any(|g| g.is_some())
    }
}

/// See `MedianGap`. `near`: the roads to look among (a streaming cell's list), or None for the
/// whole map.
pub fn median_gap(m: &MapData, i: usize, near: Option<&[u32]>) -> MedianGap {
    let r = &m.roads[i];
    let n = r.pts.len();
    let mut out = MedianGap { pts: Vec::new(), cum: Vec::new(), seg: Vec::new(), gap: Vec::new() };
    if r.kind & ONEWAY == 0 || !matches!(r.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY) || n < 2 {
        return out;
    }
    let bus_of = |j: usize| {
        let o = &m.roads[j];
        j != i && o.kind & !ONEWAY == road::BUS && !general_bus_lane(m, j) && o.pts.len() >= 2
    };
    let buses: Vec<usize> = match near {
        Some(ids) => ids.iter().map(|&j| j as usize).filter(|&j| bus_of(j)).collect(),
        None => (0..m.roads.len()).filter(|&j| bus_of(j)).collect(),
    };
    if buses.is_empty() {
        return out;
    }
    let h = r.width * 0.5;
    // Each bus lane segment: its ends, half its width, its direction, and how far past its box a
    // point can be for a gap to count (2.5 m along, the widest gap and both half widths across).
    struct BusSeg {
        a: P2,
        b: P2,
        half: f32,
        width: f32,
        t: P2,
        far: f32,
    }
    let dir = |a: P2, b: P2| {
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
        [d[0] / l, d[1] / l]
    };
    let segs: Vec<BusSeg> = buses
        .iter()
        .flat_map(|&j| {
            let bus = &m.roads[j];
            bus.pts.windows(2).map(move |s| BusSeg { a: s[0], b: s[1], half: bus.width * 0.5, width: bus.width, t: dir(s[0], s[1]), far: 2.5 + MEDIAN_FILL_MAX + bus.width * 0.5 + h + 0.1 })
        })
        .collect();
    let in_reach = |s: &BusSeg, lo: P2, hi: P2| (0..2).all(|q| s.a[q].min(s.b[q]) - s.far <= hi[q] && s.a[q].max(s.b[q]) + s.far >= lo[q]);
    let mut close: Vec<&BusSeg> = Vec::new();
    let mut along0 = 0.0f32;
    for k in 0..n - 1 {
        let (a, b) = (r.pts[k], r.pts[k + 1]);
        close.clear();
        close.extend(segs.iter().filter(|s| in_reach(s, [a[0].min(b[0]), a[1].min(b[1])], [a[0].max(b[0]), a[1].max(b[1])])));
        let len = dist2(a, b).sqrt();
        let t = dir(a, b);
        let steps = (len / 4.0).ceil().max(1.0) as usize;
        let last = k + 2 == n;
        for q in 0..steps + usize::from(last) {
            let f = q as f32 / steps as f32;
            let p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
            // left normal (as mesh::ribbon and kerb.rs): the median side of a one-way carriageway
            let nv = [t[1], -t[0]];
            let mut best: Option<f32> = None;
            for s in &close {
                if !in_reach(s, p, p) {
                    continue;
                }
                let (c, _) = closest_on_segment(p, s.a, s.b);
                let d = [c[0] - p[0], c[1] - p[1]];
                let across = d[0] * nv[0] + d[1] * nv[1];
                let along = d[0] * t[0] + d[1] * t[1];
                let bt = s.t;
                let par = (bt[0] * t[0] + bt[1] * t[1]).abs();
                if along.abs() > 2.5 || par < 0.94 || across <= 0.0 {
                    continue;
                }
                let gap = across - s.half - h;
                if (-0.5 * s.width..=MEDIAN_FILL_MAX).contains(&gap) && best.map_or(true, |g| gap < g) {
                    best = Some(gap);
                }
            }
            out.pts.push(p);
            out.cum.push(along0 + len * f);
            out.seg.push(k);
            out.gap.push(best.map(|g| g.max(0.0)));
        }
        along0 += len;
    }
    out
}

/// Corrections to the map on load (see the module comment): the median bus lanes of
/// `NO_MEDIAN_BUS` streets take the street's name (so they are drawn as its general lanes), and
/// the median stops the tile builder put on them lose their shelters: the platform stays as a
/// bare refuge island (`stop::ISLAND`), as the carriageway beside it was narrowed round it.
/// Returns the number of lanes renamed.
pub fn settle(m: &mut MapData) -> usize {
    // Map z of a latitude (kta-datatool's projection: 110,574 m a degree).
    let z_of = |lat: f64| (-(lat - m.origin_lat) * 110_574.0) as f32;
    let spans: Vec<(&str, f32, f32)> = NO_MEDIAN_BUS.iter().map(|&(n, s, nn)| (n, z_of(nn), z_of(s))).collect();
    // Named carriageways with their boxes (padded by half their width and 10 m), for street_of.
    let mut cands: Vec<u32> = Vec::new();
    let mut boxes: Vec<[f32; 4]> = Vec::new();
    for (j, o) in m.roads.iter().enumerate() {
        if o.name == 0 || !matches!(o.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
            continue;
        }
        let pad = o.width * 0.5 + 10.0;
        let mut b = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
        for p in &o.pts {
            b = [b[0].min(p[0] - pad), b[1].min(p[1] - pad), b[2].max(p[0] + pad), b[3].max(p[1] + pad)];
        }
        cands.push(j as u32);
        boxes.push(b);
    }
    let mut renamed = Vec::new();
    for i in 0..m.roads.len() {
        let r = &m.roads[i];
        if r.kind & !ONEWAY != road::BUS || r.name != 0 || r.pts.len() < 2 {
            continue;
        }
        let k = r.pts.len() / 2;
        let mid = [(r.pts[k - 1][0] + r.pts[k][0]) * 0.5, (r.pts[k - 1][1] + r.pts[k][1]) * 0.5];
        if !spans.iter().any(|s| mid[1] >= s.1 && mid[1] <= s.2) {
            continue;
        }
        let near: Vec<u32> = cands.iter().zip(&boxes).filter(|(_, b)| mid[0] >= b[0] && mid[0] <= b[2] && mid[1] >= b[1] && mid[1] <= b[3]).map(|(&j, _)| j).collect();
        if let Some(n) = street_of(m, i, Some(&near)) {
            let name = m.name(n);
            if spans.iter().any(|s| s.0 == name && mid[1] >= s.1 && mid[1] <= s.2) {
                renamed.push((i, n));
            }
        }
    }
    for &(i, n) in &renamed {
        m.roads[i].name = n;
    }
    // Median platforms beside a renamed lane: no shelter on them (the island itself stays, the
    // carriageway beside it was narrowed round it).
    for s in m.stops.iter_mut() {
        if s.kind != stop::MEDIAN && s.kind != stop::MEDIAN_SMART {
            continue;
        }
        let p = [s.x, s.z];
        let on = renamed.iter().any(|&(i, _)| m.roads[i].pts.windows(2).any(|w| dist2(p, closest_on_segment(p, w[0], w[1]).0) < 8.0 * 8.0));
        if on {
            s.kind = stop::ISLAND;
        }
    }
    renamed.len()
}

/// Is road `i` a median bus lane that `settle` gave back to its street's general traffic?
pub fn general_bus_lane(m: &MapData, i: usize) -> bool {
    let r = &m.roads[i];
    r.kind & !ONEWAY == road::BUS && r.name != 0 && NO_MEDIAN_BUS.iter().any(|s| s.0 == m.name(r.name))
}

/// The street style raster: style of the nearest styled street per 2 m cell, NONE beyond REACH
/// of its edge.
#[derive(Default)]
pub struct StreetStyles {
    x0: f32,
    z0: f32,
    w: usize,
    h: usize,
    cells: Vec<u8>,
}

impl StreetStyles {
    pub fn new(m: &MapData) -> StreetStyles {
        let styled: Vec<(usize, u8)> = m
            .roads
            .iter()
            .enumerate()
            .filter(|(_, r)| r.name != 0 && r.kind & !ONEWAY != road::FOOTWAY)
            .map(|(i, r)| (i, style_of(m.name(r.name))))
            .filter(|s| s.1 != style::NONE)
            .collect();
        if styled.is_empty() {
            return StreetStyles::default();
        }
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for &(i, _) in &styled {
            for p in &m.roads[i].pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
        }
        let pad = REACH + 12.0;
        let x0 = ((lo[0] - pad) / CELL).floor() * CELL;
        let z0 = ((lo[1] - pad) / CELL).floor() * CELL;
        let w = ((hi[0] + pad - x0) / CELL).ceil() as usize;
        let h = ((hi[1] + pad - z0) / CELL).ceil() as usize;
        let mut cells = vec![style::NONE; w * h];
        // Distance (m, to the street's edge) of the style written so far.
        let mut best = vec![f32::MAX; w * h];
        for &(i, st) in &styled {
            let r = &m.roads[i];
            let half = r.width * 0.5;
            let reach = half + REACH;
            for s in r.pts.windows(2) {
                let (a, b) = (s[0], s[1]);
                let i0 = (((a[0].min(b[0]) - reach - x0) / CELL).floor().max(0.0)) as usize;
                let i1 = ((((a[0].max(b[0]) + reach - x0) / CELL).ceil()) as usize).min(w);
                let j0 = (((a[1].min(b[1]) - reach - z0) / CELL).floor().max(0.0)) as usize;
                let j1 = ((((a[1].max(b[1]) + reach - z0) / CELL).ceil()) as usize).min(h);
                for j in j0..j1 {
                    for ii in i0..i1 {
                        let p = [x0 + (ii as f32 + 0.5) * CELL, z0 + (j as f32 + 0.5) * CELL];
                        let d = dist2(p, closest_on_segment(p, a, b).0).sqrt() - half;
                        let k = j * w + ii;
                        if d < REACH && d < best[k] {
                            best[k] = d;
                            cells[k] = st;
                        }
                    }
                }
            }
        }
        StreetStyles { x0, z0, w, h, cells }
    }

    /// Style at p.
    pub fn at(&self, p: P2) -> u8 {
        let i = ((p[0] - self.x0) / CELL).floor();
        let j = ((p[1] - self.z0) / CELL).floor();
        if i < 0.0 || j < 0.0 || i as usize >= self.w || j as usize >= self.h {
            return style::NONE;
        }
        self.cells[j as usize * self.w + i as usize]
    }

    /// x0, z0, cell, width, height of the raster.
    pub fn header(&self) -> [f32; 5] {
        [self.x0, self.z0, CELL, self.w as f32, self.h as f32]
    }

    pub fn cells(&self) -> &[u8] {
        &self.cells
    }

    pub fn bytes(&self) -> usize {
        self.cells.capacity()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, Stop};

    fn street(m: &mut MapData, name: &str, kind: u8, pts: Vec<P2>, width: f32) {
        if m.names.is_empty() {
            m.names.push(String::new());
        }
        let n = m.intern(name);
        m.roads.push(Road { pts, kind, width, name: n, ..Default::default() });
    }

    #[test]
    fn styles_follow_the_nearest_street() {
        let mut m = MapData::default();
        street(&mut m, "종로", road::PRIMARY, vec![[0.0, 0.0], [200.0, 0.0]], 20.0);
        street(&mut m, "세종대로", road::PRIMARY, vec![[-20.0, -200.0], [-20.0, 200.0]], 30.0);
        street(&mut m, "뒷골목", road::RESIDENTIAL, vec![[100.0, 0.0], [100.0, 100.0]], 6.0);
        let s = StreetStyles::new(&m);
        assert_eq!(s.at([100.0, 14.0]), style::JONGNO);
        assert_eq!(s.at([-38.0, 100.0]), style::SEJONG);
        assert_eq!(s.at([100.0, 60.0]), style::NONE);
        assert_eq!(s.at([5000.0, 0.0]), style::NONE);
    }

    #[test]
    fn sejong_median_lanes_become_general_lanes() {
        // origin at 37.570: z -200..300 is 37.5727..37.5682, inside the span
        let mut m = MapData { origin_lat: 37.570, ..Default::default() };
        street(&mut m, "세종대로", road::PRIMARY | ONEWAY, vec![[10.0, -200.0], [10.0, 200.0]], 14.0);
        street(&mut m, "세종대로", road::PRIMARY | ONEWAY, vec![[-10.0, 200.0], [-10.0, -200.0]], 14.0);
        street(&mut m, "종로", road::PRIMARY | ONEWAY, vec![[0.0, 300.0], [400.0, 300.0]], 14.0);
        m.roads.push(Road { pts: vec![[1.8, -150.0], [1.8, 150.0]], kind: road::BUS | ONEWAY, width: 3.5, ..Default::default() });
        m.roads.push(Road { pts: vec![[100.0, 296.0], [300.0, 296.0]], kind: road::BUS | ONEWAY, width: 3.5, ..Default::default() });
        m.stops.push(Stop { x: 1.8, z: 20.0, yaw: 0.0, kind: stop::MEDIAN, name: 0 });
        m.stops.push(Stop { x: 200.0, z: 296.0, yaw: 0.0, kind: stop::MEDIAN, name: 0 });
        assert_eq!(settle(&mut m), 1);
        assert!(general_bus_lane(&m, 3));
        assert!(!general_bus_lane(&m, 4));
        assert_eq!(m.stops[0].kind, stop::ISLAND);
        assert_eq!(m.stops[1].kind, stop::MEDIAN);
    }
}
