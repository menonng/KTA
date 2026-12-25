//! What a building really is, where the map knows it (docs (114)): the parliament, a court, a
//! station, a school, a market, a hotel. The tiles only have a rough kind (GIS건물통합정보, a third
//! of it "unknown"), and the data tool gave made-up shops to whatever was not marked public.
//!
//! tools/world/realuse.py joins the open map's uses (building, amenity, office, railway ... and
//! the grounds they stand in) to the buildings and writes one row for each: a point inside it and
//! its class. `apply` runs at boot before anything reads the kinds or the shops, so the façades,
//! the ground floors, the signs, the walk-in shops, the street clutter and the back doors all
//! follow the same answer.

use crate::data::{grounds, kind, Building, MapData};
use crate::facade::{mat, pack_low};
use crate::geom::{dist2, point_in_polygon, signed_area, FastMap, P2};
use crate::storey::khs;

/// Classes (the numbers of tools/world/realuse.py `CLASS`).
pub mod class {
    pub const NONE: u8 = 0;
    pub const CIVIC: u8 = 1;
    pub const COURT: u8 = 2;
    pub const POLICE: u8 = 3;
    pub const FIRE: u8 = 4;
    pub const MILITARY: u8 = 5;
    pub const EMBASSY: u8 = 6;
    pub const STATION: u8 = 7;
    pub const CULTURE: u8 = 8;
    pub const LIBRARY: u8 = 9;
    pub const SCHOOL: u8 = 10;
    pub const UNIVERSITY: u8 = 11;
    pub const HOSPITAL: u8 = 12;
    pub const RELIGIOUS: u8 = 13;
    pub const HISTORIC: u8 = 14;
    pub const SPORTS: u8 = 15;
    pub const UTILITY: u8 = 16;
    pub const INDUSTRY: u8 = 17;
    pub const PARKING: u8 = 18;
    pub const HOMES: u8 = 19;
    /// Park buildings, welfare centres, toilets, cemeteries ..
    pub const OTHER: u8 = 20;
    /// From here on: places of trade.
    pub const MARKET: u8 = 30;
    pub const STORE: u8 = 31;
    pub const HOTEL: u8 = 32;
    pub const OFFICE: u8 = 33;
    pub const SHOPS: u8 = 34;

    pub const NAMES: [(u8, &str); 25] = [
        (CIVIC, "parliament, government"), (COURT, "court, prosecution"), (POLICE, "police"), (FIRE, "fire station"), (MILITARY, "military"),
        (EMBASSY, "embassy"), (STATION, "station, railway"), (CULTURE, "museum, theatre"), (LIBRARY, "library"), (SCHOOL, "school, kindergarten"),
        (UNIVERSITY, "university"), (HOSPITAL, "hospital"), (RELIGIOUS, "religious"), (HISTORIC, "palace, historic"), (SPORTS, "stadium, sports"),
        (UTILITY, "power, water"), (INDUSTRY, "warehouse, factory"), (PARKING, "car park"), (HOMES, "flats"), (OTHER, "park, welfare, other"),
        (MARKET, "market"), (STORE, "department store, mall"), (HOTEL, "hotel"), (OFFICE, "offices"), (SHOPS, "shops"),
    ];
}

/// A place of trade: made-up shops may stand in it.
pub fn trade(c: u8) -> bool {
    c >= class::MARKET
}

/// No shop at all on the street, whatever the register has inside (a post office's snack counter
/// or a station's kiosk opens to the hall, not to the pavement).
pub fn shut(c: u8) -> bool {
    matches!(c, class::CIVIC..=class::STATION | class::SCHOOL | class::RELIGIOUS | class::HISTORIC | class::UTILITY | class::INDUSTRY | class::HOMES)
}

fn set(b: &mut Building, c: u8) {
    b.real = c;
    let street = b.street.iter().any(|&s| s);
    match c {
        class::STATION => b.kind = kind::TRANSPORT,
        class::UTILITY | class::INDUSTRY | class::PARKING => b.kind = kind::INDUSTRIAL,
        class::HOMES => {
            if b.kind != kind::APARTMENT {
                b.kind = if b.levels >= 7 { kind::APARTMENT } else { kind::RESIDENTIAL };
            }
        }
        class::OFFICE => b.kind = kind::OFFICE,
        class::MARKET | class::STORE => {
            b.kind = kind::COMMERCIAL;
            b.shop = street;
        }
        class::HOTEL | class::SHOPS => b.kind = kind::COMMERCIAL,
        _ => {
            b.kind = kind::PUBLIC;
            b.grounds = match c {
                class::SCHOOL => grounds::SCHOOL,
                class::UNIVERSITY => grounds::CAMPUS,
                _ => b.grounds,
            };
        }
    }
    if shut(c) {
        b.shop = false;
    }
}

/// Give the buildings their real uses (`flat`: rows of x, z, class). Returns how many rows found
/// their building.
pub fn apply(m: &mut MapData, flat: &[f32]) -> usize {
    const C: f32 = 64.0;
    let key = |x: f32, z: f32| ((x / C).floor() as i32, (z / C).floor() as i32);
    let mut at: FastMap<(i32, i32), Vec<(P2, u8)>> = FastMap::default();
    for r in flat.chunks_exact(3) {
        at.entry(key(r[0], r[1])).or_default().push(([r[0], r[1]], r[2] as u8));
    }
    let mut n = 0;
    for b in m.buildings.iter_mut().filter(|b| b.pts.len() >= 3) {
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for p in &b.pts {
            lo = [lo[0].min(p[0]), lo[1].min(p[1])];
            hi = [hi[0].max(p[0]), hi[1].max(p[1])];
        }
        let (a, z) = (key(lo[0], lo[1]), key(hi[0], hi[1]));
        let mut got = None;
        'cells: for cz in a.1..=z.1 {
            for cx in a.0..=z.0 {
                for &(p, c) in at.get(&(cx, cz)).map_or(&[][..], |v| v) {
                    if p[0] >= lo[0] && p[0] <= hi[0] && p[1] >= lo[1] && p[1] <= hi[1] && point_in_polygon(p, &b.pts) {
                        got = Some(c);
                        break 'cells;
                    }
                }
            }
        }
        if let Some(c) = got {
            set(b, c);
            n += 1;
        }
    }
    if n > 0 {
        fronts(m);
    }
    n
}

/// A public building back from the street has no wall marked as facing one: the long wall towards
/// the nearest road is its front (the entrance goes there, crate::groundfloor).
fn fronts(m: &mut MapData) {
    const C: f32 = 48.0;
    const REACH: f32 = 120.0;
    let key = |v: f32| (v / C).floor() as i32;
    let mut at: FastMap<(i32, i32), Vec<P2>> = FastMap::default();
    for w in m.roads.iter().flat_map(|r| r.pts.windows(2)) {
        let len = dist2(w[0], w[1]).sqrt();
        let k = (len / 12.0).ceil().max(1.0) as usize;
        for i in 0..=k {
            let t = i as f32 / k as f32;
            let p = [w[0][0] + (w[1][0] - w[0][0]) * t, w[0][1] + (w[1][1] - w[0][1]) * t];
            at.entry((key(p[0]), key(p[1]))).or_default().push(p);
        }
    }
    for b in m.buildings.iter_mut().filter(|b| matches!(b.kind, kind::PUBLIC | kind::TRANSPORT) && b.pts.len() >= 3) {
        let n = b.pts.len();
        // (the ground floor keeps the streets of 24 walls)
        if (0..n.min(24)).any(|i| b.street.get(i).copied().unwrap_or(false) && dist2(b.pts[i], b.pts[(i + 1) % n]) >= 16.0) {
            continue;
        }
        let out = if signed_area(&b.pts) > 0.0 { 1.0 } else { -1.0 };
        let mut best: Option<(f32, usize)> = None;
        for i in 0..n.min(24) {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let len = dist2(p, q).sqrt();
            if len < 4.0 {
                continue;
            }
            let mid = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
            let nrm = [(q[1] - p[1]) / len * out, -(q[0] - p[0]) / len * out];
            let r = (REACH / C) as i32 + 1;
            let mut near = REACH;
            for cx in key(mid[0]) - r..=key(mid[0]) + r {
                for cz in key(mid[1]) - r..=key(mid[1]) + r {
                    for g in at.get(&(cx, cz)).map_or(&[][..], |v| v) {
                        let d = [g[0] - mid[0], g[1] - mid[1]];
                        let l = d[0].hypot(d[1]);
                        // (in front of the wall, not along it)
                        if l < near && d[0] * nrm[0] + d[1] * nrm[1] > 0.5 * l {
                            near = l;
                        }
                    }
                }
            }
            let score = len.min(60.0) - near;
            if near < REACH && best.is_none_or(|b| score > b.0) {
                best = Some((score, i));
            }
        }
        if let Some((_, i)) = best {
            b.street.resize(n, false);
            b.street[i] = true;
        }
    }
}

/// Outlines from a flat list: a corner count, then x, z of each corner, one after the other.
pub fn outlines(flat: &[f32]) -> Vec<Vec<P2>> {
    let (mut out, mut i) = (Vec::new(), 0);
    while i < flat.len() {
        let n = flat[i] as usize;
        let Some(v) = flat.get(i + 1..i + 1 + n * 2) else { break };
        if n >= 3 {
            out.push(v.chunks_exact(2).map(|p| [p[0], p[1]]).collect());
        }
        i += 1 + n * 2;
    }
    out
}

/// Which of a set of outlines hold a point, by 64 m cell.
#[derive(Default)]
pub struct Areas {
    list: Vec<Vec<P2>>,
    cells: FastMap<(i32, i32), Vec<u32>>,
}

impl Areas {
    pub fn new(list: &[Vec<P2>]) -> Areas {
        let c = |v: f32| (v / 64.0).floor() as i32;
        let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (i, g) in list.iter().enumerate() {
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for p in g {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
            for x in c(lo[0])..=c(hi[0]) {
                for z in c(lo[1])..=c(hi[1]) {
                    cells.entry((x, z)).or_default().push(i as u32);
                }
            }
        }
        Areas { list: list.to_vec(), cells }
    }

    pub fn holds(&self, p: P2) -> bool {
        self.cells.get(&((p[0] / 64.0).floor() as i32, (p[1] / 64.0).floor() as i32)).is_some_and(|v| v.iter().any(|&i| point_in_polygon(p, &self.list[i as usize])))
    }
}

/// The rows for the check programs in examples/: <region>.realuse.json beside the tiles directory.
pub fn for_check(tiles_dir: &str, region: &str) -> Vec<f32> {
    read_check(tiles_dir, region, "flat")
}

/// Its grounds without utility poles (`outlines`).
pub fn grounds_for_check(tiles_dir: &str, region: &str) -> Vec<f32> {
    read_check(tiles_dir, region, "grounds")
}

fn read_check(tiles_dir: &str, region: &str, key: &str) -> Vec<f32> {
    let p = std::path::Path::new(tiles_dir.trim_end_matches('/')).parent().unwrap_or(std::path::Path::new("")).join(format!("{region}.realuse.json"));
    let Ok(s) = std::fs::read_to_string(&p) else { return Vec::new() };
    let Some(i) = s.find(&format!("\"{key}\"")) else { return Vec::new() };
    let (Some(a), Some(b)) = (s[i..].find('['), s[i..].find(']')) else { return Vec::new() };
    s[i + a + 1..i + b].split(',').filter_map(|v| v.trim().parse().ok()).collect()
}

/// The windows of a public building with punched ones (world.ts fForm, kit look().form): 0 wide
/// ones, 1 near-continuous between thin piers, 2 glazed strips up the wall, 3 large blank slabs
/// with such a strip here and there. The seed's own hash, so every reader has it without being told.
pub fn form(seed: u16) -> u8 {
    (khs(seed as u32, 837) * 4.0) as u8
}

/// The forms a use has, as bits. Seen in street photographs: 정부서울청사 별관 (a grid of wide deep
/// windows), courts and prosecution (regular windows, tall ones between fins), fire and police
/// headquarters (bands between piers), hospitals (windows in metal panels), museums and
/// 세종문화회관 (blank slabs). The slabs are for halls alone.
fn forms(c: u8, h: f32) -> u8 {
    // (a high block with a plain grid of windows would be taken for flats)
    let high = h >= 20.0 && !matches!(c, class::CULTURE | class::SPORTS);
    let f = match c {
        class::COURT => 0b0101,
        class::POLICE | class::FIRE | class::HOSPITAL | class::STATION => 0b0011,
        class::MILITARY => 0b0001,
        class::CULTURE => 0b1100,
        class::RELIGIOUS | class::HISTORIC => 0b0100,
        class::SPORTS => 0b1010,
        _ => 0b0111,
    };
    if high { f & 0b0110 | if f & 0b0110 == 0 { 0b0100 } else { 0 } } else { f }
}

/// Are the windows of public building `b` those of its use (`forms`)?
pub fn fits(b: &Building, seed: u16) -> bool {
    forms(b.real, b.height) >> form(seed) & 1 == 1
}

/// The façade shader's paint pick (world.ts `pr`): an integer hash of the seed in 0..1.
pub fn paint_pick(seed: u16) -> f32 {
    let mut u = (seed as u32).wrapping_mul(0x9E37_79B1);
    u ^= u >> 15;
    u = u.wrapping_mul(0x85EB_CA77);
    u ^= u >> 13;
    (u >> 8) as f32 / 16_777_216.0
}

/// Public buildings are clad in light stone, tile and metal in the photographs: the picks of the
/// shader's paint tables (world.ts `fTarget`) that are not brown, copper or near black.
fn pale(m: u8, pr: f32) -> bool {
    match m {
        mat::GRANITE => pr < 0.84,
        mat::METAL => !(0.24..0.42).contains(&pr) && !(0.68..0.78).contains(&pr) && !(0.88..0.94).contains(&pr),
        mat::TILE => !(0.68..0.84).contains(&pr),
        _ => true,
    }
}

/// The low seed byte nearest after `low` with which the building shows windows of its use; with
/// `paint`, among those that keep its colour. `low` itself where the windows are no matter.
pub fn low_for(b: &Building, z: u8, style: u8, low: u8, paint: bool) -> u8 {
    if z != crate::mesh::zone::PUBLIC || b.kind == kind::APARTMENT || (paint && style >> 3 != 0) {
        return low;
    }
    let ok = if style >> 3 == 0 { forms(b.real, b.height) } else { 0b1111 };
    let was = paint_pick(pack_low(low, z, style));
    (0..=255u8).map(|k| low.wrapping_add(k)).find(|&l| {
        let s = pack_low(l, z, style);
        ok >> form(s) & 1 == 1 && if paint { (paint_pick(s) - was).abs() < 0.05 } else { pale(style & 7, paint_pick(s)) }
    }).unwrap_or(low)
}

/// The façades a use is known by (material, windows: crate::facade), as weights; none: by the
/// neighbourhood. Seen in street photographs: courts and prosecution (pale stone, punched windows and
/// fins), a police headquarters (granite base, glass over it), museums (large pale slabs), department
/// stores (stone, hardly a window), hotels (tile grids over a plain podium). The rest is assumed.
pub fn style(c: u8, h: f32, area: f32) -> Option<&'static [(u8, f32)]> {
    use crate::facade::{fen::*, mat::*, tint, ty};
    const CIVIC: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 3.0), (ty(GRANITE, FINS), 1.6), (ty(TILE, PUNCH), 1.0), (ty(RED_BRICK, PUNCH), 0.8), (ty(GRANITE, RIBBON), 0.8), (ty(METAL, RIBBON), 0.5)];
    // (the big offices of state and museums are pale stone: no brick)
    const STATE: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 3.0), (ty(GRANITE, FINS), 2.4), (ty(GRANITE, RIBBON), 0.8)];
    const HQ: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 2.4), (ty(GRANITE, RIBBON), 1.4), (ty(GRANITE, FINS), 1.0), (ty(METAL, RIBBON), 0.6)];
    const POLICE: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 2.0), (ty(TILE, PUNCH), 1.6), (ty(RENDER, PUNCH), 1.0), (ty(METAL, PUNCH), 1.0), (ty(RED_BRICK, PUNCH), 0.6), (ty(tint::BLUE_GREEN, CURTAIN), 0.5)];
    const FIRE: &[(u8, f32)] = &[(ty(RED_BRICK, PUNCH), 2.0), (ty(TILE, PUNCH), 1.2), (ty(GRANITE, PUNCH), 1.0), (ty(METAL, PUNCH), 0.8)];
    const ARMY: &[(u8, f32)] = &[(ty(RENDER, PUNCH), 3.0), (ty(RED_BRICK, PUNCH), 2.0), (ty(CONCRETE, PUNCH), 1.0)];
    const STATION: &[(u8, f32)] = &[(ty(METAL, RIBBON), 2.0), (ty(GRANITE, PUNCH), 1.2), (ty(TILE, PUNCH), 1.0), (ty(METAL, PUNCH), 1.0)];
    const CULTURE: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 2.4), (ty(CONCRETE, PUNCH), 1.2), (ty(RED_BRICK, PUNCH), 1.2), (ty(GRANITE, FINS), 1.0), (ty(METAL, PUNCH), 0.6)];
    const HOSPITAL: &[(u8, f32)] = &[(ty(TILE, RIBBON), 1.6), (ty(RENDER, RIBBON), 1.2), (ty(GRANITE, PUNCH), 1.2), (ty(METAL, RIBBON), 1.0), (ty(TILE, PUNCH), 1.0)];
    const CHURCH: &[(u8, f32)] = &[(ty(RED_BRICK, PUNCH), 3.0), (ty(GRANITE, PUNCH), 2.0), (ty(RENDER, PUNCH), 0.8), (ty(TILE, PUNCH), 0.6)];
    const OLD: &[(u8, f32)] = &[(ty(RED_BRICK, PUNCH), 1.0), (ty(GRANITE, PUNCH), 1.0), (ty(RENDER, PUNCH), 1.0)];
    const DECKS: &[(u8, f32)] = &[(ty(CONCRETE, RIBBON), 2.0), (ty(METAL, RIBBON), 1.0)];
    const STORE: &[(u8, f32)] = &[(ty(GRANITE, FINS), 3.0), (ty(METAL, FINS), 1.0), (ty(GRANITE, PUNCH), 1.2), (ty(METAL, RIBBON), 0.4)];
    const HOTEL: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 1.6), (ty(TILE, PUNCH), 1.6), (ty(RENDER, PUNCH), 1.0), (ty(METAL, PUNCH), 0.8), (ty(GRANITE, RIBBON), 0.6)];
    Some(match c {
        class::CIVIC | class::COURT | class::LIBRARY | class::CULTURE if h < 60.0 && area > 1200.0 => STATE,
        class::CIVIC | class::COURT | class::LIBRARY if h >= 10.0 && h < 60.0 => HQ,
        class::CIVIC | class::COURT | class::EMBASSY | class::LIBRARY if h < 45.0 => CIVIC,
        class::POLICE | class::HOSPITAL if h >= 24.0 => HQ,
        class::POLICE => POLICE,
        class::FIRE => FIRE,
        class::MILITARY => ARMY,
        class::STATION => STATION,
        class::CULTURE | class::SPORTS => CULTURE,
        class::HOSPITAL => HOSPITAL,
        class::RELIGIOUS => CHURCH,
        class::HISTORIC => OLD,
        class::PARKING => DECKS,
        class::STORE if h >= 12.0 => STORE,
        class::HOTEL if h < 70.0 => HOTEL,
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_public_building_has_the_windows_of_its_use() {
        use crate::facade::ty;
        let z = crate::mesh::zone::PUBLIC;
        for low in 0..=255u8 {
            for (c, ok) in [(class::CIVIC, 0b0111), (class::COURT, 0b0101), (class::CULTURE, 0b1100), (class::NONE, 0b0111)] {
                let b = Building { kind: kind::PUBLIC, real: c, ..Default::default() };
                let st = ty(mat::GRANITE, 0);
                assert!(ok >> form(pack_low(low_for(&b, z, st, low, false), z, st)) & 1 == 1);
                // (light cladding, behind fins too; a house keeps its seed)
                for st in [st, ty(mat::GRANITE, 2), ty(mat::METAL, 0), ty(mat::TILE, 0)] {
                    assert!(pale(st & 7, paint_pick(pack_low(low_for(&b, z, st, low, false), z, st))));
                }
                assert_eq!(low_for(&b, crate::mesh::zone::RESIDENTIAL, st, low, false), low);
            }
        }
    }

    #[test]
    fn a_building_back_from_the_street_fronts_the_road() {
        for turn in [false, true] {
            let mut pts = vec![[0.0, 0.0], [40.0, 0.0], [40.0, 20.0], [0.0, 20.0]];
            if turn {
                pts.reverse();
            }
            let b = Building { pts, kind: kind::PUBLIC, height: 30.0, ..Default::default() };
            let road = crate::data::Road { pts: vec![[-100.0, 60.0], [140.0, 60.0]], ..Default::default() };
            let mut m = MapData { buildings: vec![b], roads: vec![road], ..Default::default() };
            fronts(&mut m);
            let b = &m.buildings[0];
            let i = b.street.iter().position(|&s| s).unwrap();
            assert!(b.pts[i][1] == 20.0 && b.pts[(i + 1) % 4][1] == 20.0);
        }
    }

    #[test]
    fn a_station_has_no_shop_and_a_market_has() {
        let b = |x: f32, k: u8, shop: bool| Building { pts: vec![[x, 0.0], [x + 20.0, 0.0], [x + 20.0, 20.0], [x, 20.0]], height: 9.0, levels: 3, kind: k, shop, street: vec![true, false, false, false], ..Default::default() };
        let mut m = MapData { buildings: vec![b(0.0, kind::COMMERCIAL, true), b(50.0, kind::OTHER, false), b(100.0, kind::COMMERCIAL, true)], ..Default::default() };
        assert_eq!(apply(&mut m, &[10.0, 10.0, class::STATION as f32, 60.0, 10.0, class::MARKET as f32]), 2);
        assert!(!m.buildings[0].shop && m.buildings[0].kind == kind::TRANSPORT);
        assert!(m.buildings[1].shop && m.buildings[1].kind == kind::COMMERCIAL);
        assert!(m.buildings[2].shop && m.buildings[2].real == class::NONE);
    }
}
