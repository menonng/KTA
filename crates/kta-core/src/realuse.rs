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
use crate::geom::{point_in_polygon, FastMap, P2};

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
    n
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

/// The façades a use is known by (material, windows: crate::facade), as weights; none: by the
/// neighbourhood. Seen in street photographs: courts and prosecution (pale stone, punched windows and
/// fins), a police headquarters (granite base, glass over it), museums (large pale slabs), department
/// stores (stone, hardly a window), hotels (tile grids over a plain podium). The rest is assumed.
pub fn style(c: u8, h: f32, area: f32) -> Option<&'static [(u8, f32)]> {
    use crate::facade::{fen::*, mat::*, tint, ty};
    const CIVIC: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 3.0), (ty(GRANITE, FINS), 1.6), (ty(TILE, PUNCH), 1.0), (ty(RED_BRICK, PUNCH), 0.8), (ty(GRANITE, RIBBON), 0.8), (ty(METAL, RIBBON), 0.5)];
    // (the big offices of state and museums are pale stone: no brick)
    const STATE: &[(u8, f32)] = &[(ty(GRANITE, PUNCH), 3.0), (ty(GRANITE, FINS), 2.4), (ty(GRANITE, RIBBON), 0.8)];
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
        class::CIVIC | class::COURT | class::EMBASSY | class::LIBRARY if h < 45.0 => CIVIC,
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
    fn a_station_has_no_shop_and_a_market_has() {
        let b = |x: f32, k: u8, shop: bool| Building { pts: vec![[x, 0.0], [x + 20.0, 0.0], [x + 20.0, 20.0], [x, 20.0]], height: 9.0, levels: 3, kind: k, shop, street: vec![true, false, false, false], ..Default::default() };
        let mut m = MapData { buildings: vec![b(0.0, kind::COMMERCIAL, true), b(50.0, kind::OTHER, false), b(100.0, kind::COMMERCIAL, true)], ..Default::default() };
        assert_eq!(apply(&mut m, &[10.0, 10.0, class::STATION as f32, 60.0, 10.0, class::MARKET as f32]), 2);
        assert!(!m.buildings[0].shop && m.buildings[0].kind == kind::TRANSPORT);
        assert!(m.buildings[1].shop && m.buildings[1].kind == kind::COMMERCIAL);
        assert!(m.buildings[2].shop && m.buildings[2].real == class::NONE);
    }
}
