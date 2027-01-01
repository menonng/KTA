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
    /// Set in the cells of the second window (`StreetStyles`): a back street's paving. The two bits
    /// above the angle say which (`BACK_*`), the low five its block courses' angle (32 steps of a
    /// right angle, from +x towards +z).
    pub const BACK: u8 = 0x80;
    /// 레드로드 (어울마당로): red-brown blocks beside the red lane.
    pub const BACK_RED: u8 = 0;
    /// Its pedestrian stretch (홍대 축제거리): ochre 200 mm blocks with coloured discs.
    pub const BACK_OCHRE: u8 = 1;
    /// A lane laid in grey setts from wall to wall, carriageway and all (연남동 세모길).
    pub const BACK_SETT: u8 = 2;
    /// 명동 (`CAR_FREE`): small blocks from wall to wall. The lowest bit of the courses' angle says
    /// which: 0 the red-brown granite of 명동길 and 명동8길, 1 the near-black pavers of its lanes.
    pub const BACK_MYEONG: u8 = 3;
}

/// Streets and their styles (exact OSM names).
const STREETS: &[(&str, u8)] = &[("종로", style::JONGNO), ("세종대로", style::SEJONG), ("청계천로", style::CHEONGGYE), ("을지로", style::EULJI), ("덕수궁길", style::DEOKSU)];

/// Back streets with a paving of their own from wall to wall (exact OSM names): the lanes' style and
/// the pedestrian stretches'. Service lanes that carry the street's name keep the plain look.
/// 어울마당로: street photographs of 2024 and 2026 (see docs/implementation-plan.md, 홍대 바닥).
const BACK_STREETS: &[(&str, u8, u8)] = &[("어울마당로", style::BACK_RED, style::BACK_OCHRE)];
/// Lanes laid in setts from wall to wall by the city's alley projects. They keep the furniture of
/// any other lane (`back_street` does not name them). 연남동 세모길: 동교로51길 (financial news and
/// 경향신문, 2021-03, with their photographs).
const SETT_LANES: &[&str] = &["동교로51길"];
/// Their setts end at the walls: a narrower reach than the shopping streets'.
const SETT_REACH: f32 = 3.0;
/// How far from such a street's edge its paving reaches (the shops stand 3 to 6 m back,
/// round the square at 걷고싶은거리 up to 11).
const BACK_REACH: f32 = 11.0;
/// Streets closed to cars by day (명동 차없는거리, 10:00-23:00: the gate at 명동길 says so), which the
/// map has as lanes for cars: walked from wall to wall. Name; the box its lines must lie in (x0, z0,
/// x1, z1); dark pavers (or red-brown); its width between the shop fronts' forecourts (0: the map's);
/// how far east its middle lies of the map's line (the map runs 명동8길 along its western fronts).
/// Paving: Mapillary street photographs of 2023-2025, looked at only.
struct CarFree {
    name: &'static str,
    area: [f32; 4],
    dark: bool,
    width: f32,
    east: f32,
}
const MYEONG: [f32; 4] = [4990.0, -840.0, 5510.0, -380.0];
const CAR_FREE: &[CarFree] = &[
    CarFree { name: "명동길", area: MYEONG, dark: false, width: 12.0, east: 0.0 },
    CarFree { name: "명동8길", area: [5200.0, -720.0, 5262.0, -380.0], dark: false, width: 9.0, east: 4.4 },
    CarFree { name: "명동8길", area: MYEONG, dark: true, width: 0.0, east: 0.0 },
    CarFree { name: "명동2길", area: [5210.0, -670.0, 5285.0, -640.0], dark: true, width: 0.0, east: 0.0 },
    CarFree { name: "명동4길", area: MYEONG, dark: true, width: 0.0, east: 0.0 },
    CarFree { name: "명동6길", area: MYEONG, dark: true, width: 0.0, east: 0.0 },
    CarFree { name: "명동10길", area: MYEONG, dark: true, width: 0.0, east: 0.0 },
];
const CAR_FREE_REACH: f32 = 8.0;

fn car_free_row(m: &MapData, i: usize) -> Option<&'static CarFree> {
    let r = &m.roads[i];
    if r.name == 0 || !matches!(r.kind & !ONEWAY, road::RESIDENTIAL | road::PEDESTRIAN) {
        return None;
    }
    let name = m.name(r.name);
    if !name.starts_with("명동") {
        return None;
    }
    // (the wide street of a name is the one that runs one way in the map; its spurs do not)
    CAR_FREE.iter().find(|c| c.name == name && r.pts.iter().all(|p| p[0] >= c.area[0] && p[0] <= c.area[2] && p[1] >= c.area[1] && p[1] <= c.area[3]) && (c.width == 0.0 || r.width != 6.0))
}

/// Is road `i` a street of 명동 closed to cars?
pub fn car_free(m: &MapData, i: usize) -> bool {
    car_free_row(m, i).is_some()
}

/// Makes the car-free streets walks (`road::PEDESTRIAN`) of their real width, on their real middle.
/// A point other roads share moves with them. Returns how many.
fn close_to_cars(m: &mut MapData) -> usize {
    let rows: Vec<(usize, &CarFree)> = (0..m.roads.len()).filter_map(|i| car_free_row(m, i).map(|c| (i, c))).collect();
    for &(i, c) in &rows {
        m.roads[i].kind = road::PEDESTRIAN;
        if c.width > 0.0 {
            m.roads[i].width = c.width;
        }
        if c.east != 0.0 {
            let was = m.roads[i].pts.clone();
            let key = |p: &P2| (p[0].to_bits(), p[1].to_bits());
            let set: std::collections::HashSet<_> = was.iter().map(key).collect();
            for r in m.roads.iter_mut() {
                for p in r.pts.iter_mut().filter(|p| set.contains(&key(p))) {
                    p[0] += c.east;
                }
            }
        }
    }
    rows.len()
}

/// Its courses keep one angle until the street has turned this far from it (radians).
const BACK_TURN: f32 = 0.12;

/// Is road `i` a lane of a back street with its own paving (`BACK_STREETS`)?
pub fn back_street(m: &MapData, i: usize) -> Option<u8> {
    let r = &m.roads[i];
    let ped = match r.kind & !ONEWAY {
        road::PEDESTRIAN => true,
        road::RESIDENTIAL => false,
        _ => return None,
    };
    if car_free(m, i) {
        return Some(style::BACK_MYEONG);
    }
    let name = m.name(r.name);
    BACK_STREETS.iter().find(|s| s.0 == name).map(|s| if ped { s.2 } else { s.1 })
}

/// Is road `i` a closed ring of footway (a square's outline) that lies wholly on the paving of a
/// back street beside it?
pub fn square_beside(m: &MapData, i: usize) -> bool {
    let r = &m.roads[i];
    let n = r.pts.len();
    if n < 4 || crate::geom::dist2(r.pts[0], r.pts[n - 1]) > 0.01 {
        return false;
    }
    let on = |p: P2| {
        m.roads.iter().enumerate().any(|(j, s)| {
            let reach = BACK_REACH + s.width * 0.5; // (its middle line)
            j != i && back_street(m, j).is_some() && s.pts.windows(2).any(|w| crate::geom::dist2(p, crate::geom::closest_on_segment(p, w[0], w[1]).0) < reach * reach)
        })
    };
    r.pts.iter().all(|&p| on(p))
}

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

/// The two carriageways of one street, drawn apart by no more than this, are one roadway with a
/// yellow line for each direction: on street photographs nothing is raised between them where OSM
/// leaves so little (a planted or paved median is drawn wider). Metres between their edges.
pub const FACING_MAX: f32 = 3.2;
/// ... and on the streets known from photographs to have nothing but a rail there (lanes.rs).
pub const FACING_RAIL: f32 = 8.0;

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
    /// The street's opposite carriageway, where the gap is half of the one to it (`FACING_MAX`).
    pub facing: Vec<Option<u32>>,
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
    let mut out = MedianGap { pts: Vec::new(), cum: Vec::new(), seg: Vec::new(), gap: Vec::new(), facing: Vec::new() };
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
    // the other carriageway of the same street
    let own = !m.name(r.name).is_empty() && m.ext(i).flags & crate::data::ext::MOTORROAD == 0;
    let facing_max = if crate::lanes::RAIL_STREETS.contains(&m.name(r.name)) { FACING_RAIL } else { FACING_MAX };
    let other_of = |j: usize| {
        let o = &m.roads[j];
        j != i && own && o.name == r.name && o.kind == r.kind && o.pts.len() >= 2
    };
    let others: Vec<usize> = match near {
        Some(ids) => ids.iter().map(|&j| j as usize).filter(|&j| other_of(j)).collect(),
        None => (0..m.roads.len()).filter(|&j| other_of(j)).collect(),
    };
    if buses.is_empty() && others.is_empty() {
        return out;
    }
    let h = r.width * 0.5;
    let dir = |a: P2, b: P2| {
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
        [d[0] / l, d[1] / l]
    };
    let mut along0 = 0.0f32;
    for k in 0..n - 1 {
        let (a, b) = (r.pts[k], r.pts[k + 1]);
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
            for &j in &buses {
                let bus = &m.roads[j];
                for s in bus.pts.windows(2) {
                    let (c, _) = closest_on_segment(p, s[0], s[1]);
                    let d = [c[0] - p[0], c[1] - p[1]];
                    let across = d[0] * nv[0] + d[1] * nv[1];
                    let along = d[0] * t[0] + d[1] * t[1];
                    let bt = dir(s[0], s[1]);
                    let par = (bt[0] * t[0] + bt[1] * t[1]).abs();
                    if along.abs() > 2.5 || par < 0.94 || across <= 0.0 {
                        continue;
                    }
                    let gap = across - bus.width * 0.5 - h;
                    if (-0.5 * bus.width..=MEDIAN_FILL_MAX).contains(&gap) && best.map_or(true, |g| gap < g) {
                        best = Some(gap);
                    }
                }
            }
            let mut facing = None;
            if best.is_none() {
                for &j in &others {
                    let o = &m.roads[j];
                    for s in o.pts.windows(2) {
                        let (c, _) = closest_on_segment(p, s[0], s[1]);
                        let d = [c[0] - p[0], c[1] - p[1]];
                        let across = d[0] * nv[0] + d[1] * nv[1];
                        let bt = dir(s[0], s[1]);
                        if (d[0] * t[0] + d[1] * t[1]).abs() > 2.5 || bt[0] * t[0] + bt[1] * t[1] > -0.97 || across <= 0.0 {
                            continue;
                        }
                        let gap = across - o.width * 0.5 - h;
                        if (-1.0..=facing_max).contains(&gap) && best.map_or(true, |g| gap * 0.5 < g) {
                            best = Some(gap * 0.5);
                            facing = Some(j as u32);
                        }
                    }
                }
            }
            out.facing.push(facing);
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
/// Returns the number of lanes renamed. The streets of `CAR_FREE` become walks first.
pub fn settle(m: &mut MapData) -> usize {
    close_to_cars(m);
    transfer_centre(m);
    add_missing(m);
    crate::skywalk::widen(m);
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

/// The bus-only lanes of 서울역버스환승센터, which the tile builder left out (OSM highway=busway 331994920,
/// -925, -926, -927, 332004252, 333972426, 773066531, 1206220505; looked up 2027-01-01), each in its
/// direction of travel. Their middles are set by the platforms the hand-built station has there
/// (web/src/render/heroes/districts/seoulstn/square.ts): a bus stands half a metre from the kerb.
const TRANSFER: &[&[P2]] = &[
    // in from 통일로, as far as the fork
    &[[4141.6, 55.0], [4148.0, 79.0], [4153.5, 100.8]],
    // past platform 4, and on to 한강대로's median lanes
    &[[4153.5, 100.8], [4154.9, 125.0], [4155.9, 145.0], [4156.1, 160.0], [4156.8, 243.0], [4157.4, 266.0], [4158.0, 288.8], [4157.9, 315.6], [4159.6, 350.1], [4162.6, 380.0], [4166.0, 400.0]],
    // past platform 5, round to the north
    &[[4153.5, 100.8], [4160.6, 125.1], [4162.3, 142.0], [4162.9, 160.0], [4163.8, 243.0], [4163.9, 265.5], [4163.7, 298.6], [4164.3, 303.8], [4166.3, 308.9], [4169.5, 312.5], [4175.5, 315.3], [4182.2, 316.4], [4189.5, 315.2], [4194.5, 310.5], [4196.8, 303.0]],
    // past platform 6, round to the north
    &[[4144.4, 58.5], [4155.0, 82.0], [4163.3, 101.9], [4168.6, 125.0], [4171.2, 145.0], [4171.9, 160.0], [4172.9, 243.0], [4173.3, 262.0], [4172.8, 280.0], [4172.0, 290.0], [4172.6, 296.5], [4175.4, 301.0], [4180.0, 303.4], [4185.5, 303.2], [4190.5, 300.0], [4193.6, 294.0], [4195.4, 285.0]],
    // the other way, past platform 7, to 세종대로
    &[[4199.6, 297.0], [4191.5, 291.0], [4187.6, 285.6], [4186.4, 277.0], [4186.1, 258.0], [4185.4, 202.7], [4184.3, 172.0], [4182.3, 150.5], [4180.8, 140.2], [4177.4, 119.0], [4173.3, 102.6], [4166.9, 81.4], [4165.4, 72.0]],
    // past platform 3
    &[[4140.6, 133.4], [4134.5, 139.6], [4129.6, 147.5], [4128.9, 174.2], [4128.2, 232.0], [4128.1, 275.5], [4132.0, 303.0], [4136.5, 309.7], [4141.8, 315.0], [4147.0, 319.8]],
];
/// Where its buses stop, by platform (`stop::DRAWN`: the platforms and their roofs are hand-built).
const TRANSFER_STOPS: &[(P2, f32)] = &[([4153.3, 212.0], HALF_PI), ([4160.3, 205.0], HALF_PI), ([4168.9, 205.0], HALF_PI), ([4188.9, 214.0], -HALF_PI), ([4125.3, 255.0], HALF_PI)];
const HALF_PI: f32 = std::f32::consts::FRAC_PI_2;

/// Streets the tile builder left out (OSM ways named beside them), each a continuation of one the map has:
/// name, kind, width, lanes, points. Only where a road of the map begins or ends at the first point.
const MISSING: &[(&str, u8, f32, u8, &[P2])] = &[
    // 사직로8길 north of the 외교부, down to 광화문지하차도 (37399752), and the slip roads beside its mouth (495905371, 1084408271)
    ("사직로8길", road::TERTIARY, 14.0, 4, &[[4322.9, -1857.4], [4402.9, -1868.4]]),
    ("사직로8길", road::TERTIARY, 11.0, 2, &[[4402.9, -1868.4], [4482.3, -1876.4]]),
    ("", road::LINK | ONEWAY, 4.0, 1, &[[4487.5, -1881.3], [4428.6, -1877.2], [4402.9, -1868.4]]),
    ("", road::LINK | ONEWAY, 4.0, 1, &[[4402.9, -1868.4], [4420.2, -1865.0], [4445.9, -1867.3], [4481.1, -1865.8], [4488.7, -1871.5], [4487.5, -1881.3]]),
];

/// Footways that run through something hand-built: the point of one that moves, and where to.
const MOVED: &[(P2, P2)] = &[
    ([4813.0, -838.0], [4797.0, -838.5]), // 환구단: up the steps of the three-arched gate; it ends in the court before them
];

fn add_missing(m: &mut MapData) {
    for &(from, to) in MOVED {
        for r in m.roads.iter_mut().filter(|r| r.kind & !ONEWAY == road::FOOTWAY) {
            for p in r.pts.iter_mut().filter(|p| dist2(**p, from) < 1.0) {
                *p = to;
            }
        }
    }
    let near = |m: &MapData, p: P2| m.roads.iter().any(|r| r.pts.first().is_some_and(|q| dist2(*q, p) < 1.0) || r.pts.last().is_some_and(|q| dist2(*q, p) < 1.0));
    if !near(m, MISSING[0].4[0]) || near(m, MISSING[1].4[0]) {
        return;
    }
    for &(name, kind, width, lanes, pts) in MISSING {
        let name = m.names.iter().position(|n| n == name).unwrap_or(0) as u16;
        m.roads.push(crate::data::Road { pts: pts.to_vec(), kind, width, name });
        if !m.road_ext.is_empty() {
            use crate::data::ext;
            m.road_ext.push(crate::data::RoadExt { flags: ext::KNOWN | if kind & ONEWAY == 0 && width > 12.0 { ext::WALK_L | ext::WALK_R } else { 0 }, lanes, ..Default::default() });
        }
    }
}

/// Puts the transfer centre's lanes and stops on a map that has its streets. Returns how many lanes.
fn transfer_centre(m: &mut MapData) -> usize {
    let on = |m: &MapData, p: P2| m.roads.iter().any(|r| r.kind & !ONEWAY == road::PRIMARY && r.pts.iter().any(|q| dist2(p, *q) < 9.0));
    if !on(m, [4201.0, 298.0]) || m.roads.iter().any(|r| r.kind & !ONEWAY == road::BUS && r.pts.iter().any(|q| dist2(*q, [4185.0, 220.0]) < 30.0 * 30.0)) {
        return 0;
    }
    for l in TRANSFER {
        m.roads.push(crate::data::Road { pts: l.to_vec(), kind: road::BUS | ONEWAY, width: 3.5, name: 0 });
        if !m.road_ext.is_empty() {
            m.road_ext.push(Default::default());
        }
    }
    let name = m.names.len() as u16;
    m.names.push("서울역버스환승센터".into());
    m.stops.extend(TRANSFER_STOPS.iter().map(|&([x, z], yaw)| crate::data::Stop { x, z, yaw, kind: stop::DRAWN, name }));
    TRANSFER.len()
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
    /// The avenues' window, `w` x `h`, then the back streets' (`back`), rows of `w` cells too.
    cells: Vec<u8>,
    back: Window,
}

/// A second window of cells: far from the first (홍대 and 종로 are 5 km apart), so not one raster.
#[derive(Clone, Copy, Default)]
struct Window {
    x0: f32,
    z0: f32,
    w: usize,
    h: usize,
}

impl Window {
    /// The window round the roads `ids`, `pad` m wider on each side.
    fn round(m: &MapData, ids: impl Iterator<Item = usize>, pad: f32) -> Window {
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for i in ids {
            for p in &m.roads[i].pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
        }
        if lo[0] > hi[0] {
            return Window::default();
        }
        let x0 = ((lo[0] - pad) / CELL).floor() * CELL;
        let z0 = ((lo[1] - pad) / CELL).floor() * CELL;
        Window { x0, z0, w: ((hi[0] + pad - x0) / CELL).ceil() as usize, h: ((hi[1] + pad - z0) / CELL).ceil() as usize }
    }

    /// Every cell of the window within `reach` m of the line a-b: column, row, distance.
    fn cells(&self, a: P2, b: P2, reach: f32, f: &mut dyn FnMut(usize, usize, f32)) {
        let i0 = (((a[0].min(b[0]) - reach - self.x0) / CELL).floor().max(0.0)) as usize;
        let i1 = ((((a[0].max(b[0]) + reach - self.x0) / CELL).ceil()) as usize).min(self.w);
        let j0 = (((a[1].min(b[1]) - reach - self.z0) / CELL).floor().max(0.0)) as usize;
        let j1 = ((((a[1].max(b[1]) + reach - self.z0) / CELL).ceil()) as usize).min(self.h);
        for j in j0..j1 {
            for i in i0..i1 {
                let p = [self.x0 + (i as f32 + 0.5) * CELL, self.z0 + (j as f32 + 0.5) * CELL];
                f(i, j, dist2(p, closest_on_segment(p, a, b).0).sqrt());
            }
        }
    }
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
        let sett = |i: usize| {
            let r = &m.roads[i];
            (matches!(r.kind & !ONEWAY, road::RESIDENTIAL | road::SERVICE) && SETT_LANES.contains(&m.name(r.name))).then_some(style::BACK_SETT)
        };
        let backs: Vec<(usize, u8)> = (0..m.roads.len()).filter_map(|i| back_street(m, i).or_else(|| sett(i)).map(|st| (i, st))).collect();
        if styled.is_empty() && backs.is_empty() {
            return StreetStyles::default();
        }
        let win = Window::round(m, styled.iter().map(|s| s.0), REACH + 12.0);
        let back = Window::round(m, backs.iter().map(|s| s.0), BACK_REACH + 8.0);
        // (both windows in rows of the wider one's length)
        let w = win.w.max(back.w);
        let win = Window { w, ..win };
        let h = win.h;
        let mut cells = vec![style::NONE; w * (h + back.h)];
        // Distance (m, to the street's edge) of the style written so far.
        let mut best = vec![f32::MAX; w * (h + back.h)];
        for &(i, st) in &styled {
            let r = &m.roads[i];
            let half = r.width * 0.5;
            for s in r.pts.windows(2) {
                win.cells(s[0], s[1], half + REACH, &mut |i, j, d| {
                    let (d, k) = (d - half, j * w + i);
                    if d < REACH && d < best[k] {
                        best[k] = d;
                        cells[k] = st;
                    }
                });
            }
        }
        for &(i, st) in &backs {
            let r = &m.roads[i];
            let half = r.width * 0.5;
            let quarter = std::f32::consts::FRAC_PI_2;
            let mut held: Option<f32> = None;
            for s in r.pts.windows(2) {
                let d = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                if d[0] * d[0] + d[1] * d[1] < 0.01 {
                    continue;
                }
                let a = d[1].atan2(d[0]).rem_euclid(quarter);
                let off = |h: f32| ((a - h + quarter * 0.5).rem_euclid(quarter) - quarter * 0.5).abs();
                let a = held.filter(|&h| off(h) < BACK_TURN).unwrap_or(a);
                held = Some(a);
                let mut turn = (a / quarter * 32.0).round() as u8 & 31;
                if st == style::BACK_MYEONG {
                    turn = turn & 30 | car_free_row(m, i).is_some_and(|c| c.dark) as u8;
                }
                let byte = style::BACK | st << 5 | turn;
                let reach = match st {
                    style::BACK_SETT => SETT_REACH,
                    style::BACK_MYEONG => CAR_FREE_REACH,
                    _ => BACK_REACH,
                };
                back.cells(s[0], s[1], half + reach, &mut |i, j, d| {
                    let (d, k) = (d - half, (h + j) * w + i);
                    if d < reach && d < best[k] {
                        best[k] = d;
                        cells[k] = byte;
                    }
                });
            }
        }
        StreetStyles { x0: win.x0, z0: win.z0, w, h, cells, back }
    }

    /// The paving of a shopping street at p (`style::BACK_*`), if any (a sett lane is no such street).
    pub fn back_at(&self, p: P2) -> Option<u8> {
        let (i, j) = (((p[0] - self.back.x0) / CELL).floor(), ((p[1] - self.back.z0) / CELL).floor());
        if i < 0.0 || j < 0.0 || i as usize >= self.back.w || j as usize >= self.back.h {
            return None;
        }
        let c = self.cells[(self.h + j as usize) * self.w + i as usize];
        (c & style::BACK != 0 && c >> 5 & 3 != style::BACK_SETT).then_some(c >> 5 & 3)
    }

    /// Avenue style at p.
    pub fn at(&self, p: P2) -> u8 {
        let i = ((p[0] - self.x0) / CELL).floor();
        let j = ((p[1] - self.z0) / CELL).floor();
        if i < 0.0 || j < 0.0 || i as usize >= self.w || j as usize >= self.h {
            return style::NONE;
        }
        self.cells[j as usize * self.w + i as usize]
    }

    /// x0, z0, cell, width, height of the avenues' window, then x0, z0, width, height of the back
    /// streets' (its rows follow the first's, as long as they are).
    pub fn header(&self) -> [f32; 9] {
        let b = &self.back;
        [self.x0, self.z0, CELL, self.w as f32, self.h as f32, b.x0, b.z0, b.w as f32, b.h as f32]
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
    fn back_streets_have_their_own_window() {
        let mut m = MapData::default();
        street(&mut m, "종로", road::PRIMARY, vec![[5000.0, 0.0], [5100.0, 0.0]], 20.0);
        street(&mut m, "어울마당로", road::RESIDENTIAL | ONEWAY, vec![[0.0, 0.0], [40.0, 0.0], [80.0, 80.0]], 6.0);
        street(&mut m, "어울마당로", road::PEDESTRIAN, vec![[80.0, 80.0], [80.0, 160.0]], 8.0);
        street(&mut m, "어울마당로", road::SERVICE, vec![[0.0, 0.0], [0.0, 60.0]], 4.0);
        let s = StreetStyles::new(&m);
        assert_eq!(s.at([5050.0, 14.0]), style::JONGNO);
        assert_eq!(s.at([20.0, 6.0]), style::NONE);
        assert_eq!(s.back_at([20.0, 6.0]), Some(style::BACK_RED));
        assert_eq!(s.back_at([85.0, 130.0]), Some(style::BACK_OCHRE));
        assert_eq!(s.back_at([0.0, 40.0]), None);
        assert_eq!(s.back_at([5050.0, 14.0]), None);
        // the courses turn with the street
        let b = &s.back;
        let cell = |p: P2| s.cells[(s.h + ((p[1] - b.z0) / CELL) as usize) * s.w + ((p[0] - b.x0) / CELL) as usize] & 31;
        assert_eq!(cell([20.0, 6.0]), 0);
        assert!((22..=23).contains(&cell([62.0, 44.0])));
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
