//! Facade types: what each building is clad in and how its windows are laid out.
//!
//! Chosen per building from its district (`mesh::zone`), register use, height, footprint and
//! whether it fronts an avenue, in the proportions street photographs of Seoul show: glass curtain
//! walls on the tall newer office towers only; granite slab with punched windows, vertical stone
//! or metal fins and ribbon windows over tiled spandrels on the older office blocks downtown;
//! small tile, painted render (드라이비트), brown brick and metal panel on the 4-8 storey
//! 근린생활시설 of the shopping streets; red brick villas (다세대) and painted houses in the
//! housing alleys; bare concrete and steel sheet round the workshops.
//!
//! The type goes to the facade shader (render/world.ts FACADE) in bits 8-12 of the vertex seed,
//! between the random low byte and the zone in the top three bits (see `pack`).

use crate::data::{kind, road, Building, MapData, ONEWAY};
use crate::mesh::zone;

/// Cladding material (bits 0-2 of the type). For curtain walls the same bits pick the glass tint.
pub mod mat {
    /// Painted render / EIFS (드라이비트).
    pub const RENDER: u8 = 0;
    pub const RED_BRICK: u8 = 1;
    /// Dark brown, grey or buff brick.
    pub const DARK_BRICK: u8 = 2;
    /// Glazed facade tile (about 60 x 230 mm, 자기질 타일).
    pub const TILE: u8 = 3;
    /// Small mosaic tile of the 1970s-90s office and shop blocks.
    pub const MOSAIC: u8 = 4;
    pub const CONCRETE: u8 = 5;
    /// Aluminium composite / steel panel.
    pub const METAL: u8 = 6;
    /// Granite slabs on a dry-hung frame.
    pub const GRANITE: u8 = 7;
}

/// Window layout (bits 3-4 of the type).
pub mod fen {
    /// Punched windows in a solid wall.
    pub const PUNCH: u8 = 0;
    /// Continuous horizontal bands of glazing between solid spandrel bands.
    pub const RIBBON: u8 = 1;
    /// Vertical piers or fins with deep-set glazing strips between them.
    pub const FINS: u8 = 2;
    /// Glass curtain wall (the material bits pick the tint).
    pub const CURTAIN: u8 = 3;
}

/// Curtain-wall glass tints (material bits of a curtain wall).
pub mod tint {
    pub const BLUE_GREEN: u8 = 0;
    pub const GREY: u8 = 1;
    pub const SILVER: u8 = 2;
    pub const BRONZE: u8 = 3;
    pub const GREEN: u8 = 4;
    pub const DARK_BLUE: u8 = 5;
    pub const CLEAR: u8 = 6;
    pub const GOLD: u8 = 7;
}

pub const fn ty(m: u8, f: u8) -> u8 {
    m | (f << 3)
}

/// The vertex seed of a building: random low byte, facade type, zone in the top three bits.
pub fn pack(b: &Building, zone: u8, style: u8) -> u16 {
    pack_low((b.seed & 0xff) as u8, zone, style)
}

/// `pack` with the low byte given (apartment blocks: their complex's era and paint, see
/// crate::complex::complex_low).
pub fn pack_low(low: u8, zone: u8, style: u8) -> u16 {
    low as u16 | ((style as u16 & 31) << 8) | ((zone as u16) << 13)
}

fn hash(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^= x >> 16;
    x
}

/// Uniform 0..1 from the building seed and a salt.
pub(crate) fn rnd(b: &Building, salt: u32) -> f32 {
    (hash(b.seed as u32 ^ salt.wrapping_mul(0x9e37_79b9)) >> 8) as f32 / (1u32 << 24) as f32
}

/// Weighted pick: `r` in 0..1 over (type, weight) pairs.
pub(crate) fn pick(r: f32, w: &[(u8, f32)]) -> u8 {
    let total: f32 = w.iter().map(|p| p.1).sum();
    let mut acc = 0.0;
    for &(t, k) in w {
        acc += k / total;
        if r < acc {
            return t;
        }
    }
    w.last().map(|p| p.0).unwrap_or(0)
}

/// 40 m cells crossed by an avenue (primary / secondary road or a carriageway 16 m wide), as a
/// dense bitmap over the roads' bounds.
struct Avenues {
    x0: f32,
    z0: f32,
    w: i32,
    h: i32,
    bits: Vec<bool>,
}
const AV_CELL: f32 = 40.0;
impl Avenues {
    fn new(m: &MapData) -> Avenues {
        let wide = |r: &crate::data::Road| {
            let k = r.kind & !ONEWAY;
            k == road::PRIMARY || k == road::SECONDARY || k == road::BUS || r.width >= 16.0
        };
        let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
        for r in m.roads.iter().filter(|r| wide(r)) {
            for p in &r.pts {
                x0 = x0.min(p[0]);
                z0 = z0.min(p[1]);
                x1 = x1.max(p[0]);
                z1 = z1.max(p[1]);
            }
        }
        if x0 > x1 {
            return Avenues { x0: 0.0, z0: 0.0, w: 0, h: 0, bits: Vec::new() };
        }
        let w = ((x1 - x0) / AV_CELL).floor() as i32 + 1;
        let h = ((z1 - z0) / AV_CELL).floor() as i32 + 1;
        let mut bits = vec![false; (w * h) as usize];
        for r in m.roads.iter().filter(|r| wide(r)) {
            for s in r.pts.windows(2) {
                let (a, b) = (s[0], s[1]);
                let n = ((b[0] - a[0]).hypot(b[1] - a[1]) / 10.0).ceil().max(1.0) as i32;
                for i in 0..=n {
                    let t = i as f32 / n as f32;
                    let cx = ((a[0] + (b[0] - a[0]) * t - x0) / AV_CELL) as i32;
                    let cz = ((a[1] + (b[1] - a[1]) * t - z0) / AV_CELL) as i32;
                    bits[(cz.clamp(0, h - 1) * w + cx.clamp(0, w - 1)) as usize] = true;
                }
            }
        }
        Avenues { x0, z0, w, h, bits }
    }
    /// Is an avenue within a cell of the point?
    fn near(&self, p: crate::geom::P2) -> bool {
        let cx = ((p[0] - self.x0) / AV_CELL).floor() as i32;
        let cz = ((p[1] - self.z0) / AV_CELL).floor() as i32;
        for z in (cz - 1).max(0)..=(cz + 1).min(self.h - 1) {
            for x in (cx - 1).max(0)..=(cx + 1).min(self.w - 1) {
                if self.bits[(z * self.w + x) as usize] {
                    return true;
                }
            }
        }
        false
    }
}

/// The facade type of every building (same order as `m.buildings`); `zs` from `mesh::zones`.
pub fn styles(m: &MapData, zs: &[u8]) -> Vec<u8> {
    let av = Avenues::new(m);
    m.buildings
        .iter()
        .zip(zs)
        .map(|(b, &z)| {
            if b.pts.len() < 3 {
                return ty(mat::RENDER, fen::PUNCH);
            }
            let on_avenue = av.near(b.pts[0]);
            let area = crate::geom::signed_area(&b.pts).abs();
            style_of(b, z, on_avenue, area)
        })
        .collect()
}

/// One building's facade type.
pub fn style_of(b: &Building, z: u8, on_avenue: bool, area: f32) -> u8 {
    use fen::*;
    use mat::*;
    let h = b.height.max(3.0);
    let r = rnd(b, 1);
    let rt = rnd(b, 2);
    // Curtain-wall glass: blue-green and grey most often, then silver, dark blue, bronze.
    let glass = pick(rt, &[(tint::BLUE_GREEN, 3.0), (tint::GREY, 2.5), (tint::SILVER, 1.6), (tint::DARK_BLUE, 1.4), (tint::BRONZE, 1.2), (tint::GREEN, 0.8), (tint::CLEAR, 0.6), (tint::GOLD, 0.3)]);
    let cw = ty(glass, CURTAIN);
    // Villas (다세대) in red-brown and dark brown brick, painted houses, the small white tile of the
    // newer 원룸 blocks.
    const VILLAS: [(u8, f32); 8] = [(ty(RED_BRICK, PUNCH), 3.4), (ty(DARK_BRICK, PUNCH), 1.8), (ty(RENDER, PUNCH), 2.0), (ty(TILE, PUNCH), 1.6), (ty(MOSAIC, PUNCH), 0.3), (ty(GRANITE, PUNCH), 0.4), (ty(CONCRETE, PUNCH), 0.2), (ty(METAL, PUNCH), 0.3)];
    let big = area > 900.0;
    // houses, villas and the homes over the shops: brick, tile or render with single windows, never
    // the glass bands, fins and glass walls of the office blocks round them (storey::home)
    if crate::storey::homely(b, z) {
        return match z {
            zone::RESIDENTIAL => pick(r, &VILLAS),
            zone::MIXED => pick(r, &[(ty(TILE, PUNCH), 2.6), (ty(RED_BRICK, PUNCH), 2.2), (ty(RENDER, PUNCH), 2.0), (ty(DARK_BRICK, PUNCH), 1.2), (ty(MOSAIC, PUNCH), 0.4), (ty(GRANITE, PUNCH), 0.4), (ty(METAL, PUNCH), 0.3), (ty(CONCRETE, PUNCH), 0.3)]),
            _ => pick(r, &[(ty(TILE, PUNCH), 2.6), (ty(RENDER, PUNCH), 2.2), (ty(RED_BRICK, PUNCH), 2.0), (ty(DARK_BRICK, PUNCH), 1.2), (ty(MOSAIC, PUNCH), 0.6), (ty(GRANITE, PUNCH), 0.5), (ty(CONCRETE, PUNCH), 0.5)]),
        };
    }
    if let Some(w) = crate::realuse::style(b.real, h, area) {
        return pick(r, w);
    }
    match z {
        zone::SCHOOL => pick(r, &[(ty(RENDER, PUNCH), 7.0), (ty(RED_BRICK, PUNCH), 2.5), (ty(TILE, PUNCH), 0.5)]),
        zone::CAMPUS => {
            if h > 34.0 && rnd(b, 3) < 0.3 {
                return cw;
            }
            pick(r, &[(ty(RENDER, RIBBON), 6.5), (ty(GRANITE, PUNCH), 0.8), (ty(CONCRETE, RIBBON), 1.0), (ty(METAL, RIBBON), 0.7), (ty(RED_BRICK, PUNCH), 0.6), (ty(TILE, PUNCH), 0.4)])
        }
        _ if b.kind == kind::APARTMENT => ty(RENDER, PUNCH),
        _ if b.kind == kind::INDUSTRIAL => pick(r, &[(ty(CONCRETE, PUNCH), 4.0), (ty(METAL, PUNCH), 3.5), (ty(RENDER, PUNCH), 1.5), (ty(RED_BRICK, PUNCH), 1.0)]),
        _ => {
            let office = z == zone::OFFICE || b.kind == kind::OFFICE;
            if (office || z == zone::COMMERCIAL) && h >= 30.0 {
                // Towers: glass mostly on the tall and newer; the 70s-90s blocks downtown in
                // granite, stone or metal fins, ribbon windows over tile spandrels.
                let tall = h >= 60.0;
                let mut w: Vec<(u8, f32)> = if tall {
                    vec![(cw, 3.6), (ty(GRANITE, FINS), 1.8), (ty(METAL, FINS), 1.0), (ty(GRANITE, PUNCH), 1.0), (ty(METAL, RIBBON), 0.8), (ty(GRANITE, RIBBON), 0.8), (ty(CONCRETE, PUNCH), 0.3)]
                } else {
                    vec![(cw, 2.0), (ty(GRANITE, PUNCH), 1.9), (ty(GRANITE, FINS), 1.6), (ty(METAL, FINS), 0.7), (ty(MOSAIC, RIBBON), 1.0), (ty(TILE, RIBBON), 0.7), (ty(METAL, RIBBON), 0.8), (ty(GRANITE, RIBBON), 0.6), (ty(TILE, PUNCH), 0.6), (ty(MOSAIC, PUNCH), 0.5), (ty(CONCRETE, RIBBON), 0.3), (ty(DARK_BRICK, PUNCH), 0.3)]
                };
                if on_avenue {
                    // The avenue fronts: the representative stone (glass is common enough).
                    for p in w.iter_mut() {
                        if p.0 >> 3 != CURTAIN && p.0 & 7 == GRANITE {
                            p.1 *= 1.35;
                        }
                    }
                }
                return pick(r, &w);
            }
            if (office || z == zone::COMMERCIAL) && h >= 12.0 {
                // Mid-rise office and shop blocks (근린생활시설 4-9 storeys).
                let mut w = vec![
                    (ty(TILE, PUNCH), 2.0),
                    (ty(GRANITE, PUNCH), if office { 2.4 } else { 1.4 }),
                    (ty(RENDER, PUNCH), 1.4),
                    // avenue blocks of the 80s-90s: painted, glass bands, black fins
                    (ty(RENDER, RIBBON), if on_avenue { 1.0 } else { 0.5 }),
                    (ty(METAL, RIBBON), 1.0),
                    (ty(METAL, PUNCH), 0.6),
                    (cw, if h >= 20.0 { 1.4 } else { 0.8 }),
                    (ty(DARK_BRICK, PUNCH), 0.9),
                    (ty(RED_BRICK, PUNCH), 0.4),
                    (ty(MOSAIC, PUNCH), 0.7),
                    (ty(MOSAIC, RIBBON), 0.5),
                    (ty(TILE, RIBBON), 0.6),
                    (ty(CONCRETE, PUNCH), 0.4),
                    (ty(GRANITE, FINS), if h >= 20.0 { 0.5 } else { 0.2 }),
                ];
                if on_avenue || big {
                    for p in w.iter_mut() {
                        if p.0 >> 3 == CURTAIN || p.0 & 7 == GRANITE {
                            p.1 *= 1.4;
                        }
                    }
                }
                return pick(r, &w);
            }
            match z {
                zone::RESIDENTIAL => pick(r, &VILLAS),
                zone::MIXED => {
                    if h >= 20.0 && rnd(b, 4) < 0.35 {
                        // Officetels: ribbon windows over tile or panel.
                        return pick(r, &[(ty(TILE, RIBBON), 1.0), (ty(METAL, RIBBON), 0.8), (ty(RENDER, RIBBON), 0.6), (cw, 0.5)]);
                    }
                    // 근린생활시설 with 원룸 over the shops (small white or beige tile), villas,
                    // painted blocks, 2010s cafes in metal panel and big glass.
                    pick(r, &[(ty(TILE, PUNCH), 2.6), (ty(RED_BRICK, PUNCH), 2.2), (ty(RENDER, PUNCH), 2.0), (ty(DARK_BRICK, PUNCH), 1.2), (ty(MOSAIC, PUNCH), 0.4), (ty(GRANITE, PUNCH), 0.4), (ty(METAL, PUNCH), 0.5), (ty(METAL, RIBBON), 0.2), (ty(CONCRETE, PUNCH), 0.3)])
                }
                zone::COMMERCIAL => pick(r, &[(ty(TILE, PUNCH), 2.4), (ty(RENDER, PUNCH), 2.2), (ty(RED_BRICK, PUNCH), 1.4), (ty(DARK_BRICK, PUNCH), 1.0), (ty(MOSAIC, PUNCH), 0.6), (ty(CONCRETE, PUNCH), 0.6), (ty(METAL, PUNCH), 0.6), (ty(METAL, RIBBON), 0.4), (ty(RENDER, RIBBON), if h >= 9.0 { 0.4 } else { 0.0 }), (ty(GRANITE, PUNCH), 0.5)]),
                zone::OFFICE => pick(r, &[(ty(GRANITE, PUNCH), 2.0), (ty(TILE, PUNCH), 2.0), (ty(RENDER, PUNCH), 1.5), (ty(MOSAIC, PUNCH), 1.0), (ty(DARK_BRICK, PUNCH), 1.0), (ty(METAL, PUNCH), 0.7), (ty(CONCRETE, PUNCH), 0.5)]),
                zone::WORKSHOP => pick(r, &[(ty(CONCRETE, PUNCH), 2.5), (ty(RENDER, PUNCH), 2.5), (ty(TILE, PUNCH), 1.5), (ty(RED_BRICK, PUNCH), 1.2), (ty(METAL, PUNCH), 1.5), (ty(MOSAIC, PUNCH), 0.8)]),
                zone::PUBLIC => {
                    if h >= 25.0 && rnd(b, 5) < 0.12 {
                        return cw;
                    }
                    pick(r, &[(ty(GRANITE, PUNCH), 3.0), (ty(GRANITE, FINS), 1.5), (ty(RENDER, PUNCH), 1.5), (ty(RED_BRICK, PUNCH), 1.5), (ty(TILE, PUNCH), 1.0), (ty(CONCRETE, PUNCH), 1.0), (ty(METAL, RIBBON), 0.5)])
                }
                _ => ty(RENDER, PUNCH),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn bld(kind: u8, h: f32, seed: u16) -> Building {
        let pts = vec![[0.0, 0.0], [20.0, 0.0], [20.0, 20.0], [0.0, 20.0]];
        Building { pts, height: h, levels: (h / 3.3) as u8, kind, seed, ..Default::default() }
    }

    #[test]
    fn curtain_walls_are_a_minority_downtown_and_absent_in_alleys() {
        let mut cw_low = 0;
        let mut cw_tall = 0;
        let mut alley = 0;
        for s in 0..2000u16 {
            if style_of(&bld(kind::OFFICE, 40.0, s), zone::OFFICE, false, 400.0) >> 3 == fen::CURTAIN {
                cw_low += 1;
            }
            if style_of(&bld(kind::OFFICE, 90.0, s), zone::OFFICE, true, 2000.0) >> 3 == fen::CURTAIN {
                cw_tall += 1;
            }
            if style_of(&bld(kind::RESIDENTIAL, 10.0, s), zone::RESIDENTIAL, false, 150.0) >> 3 != fen::PUNCH {
                alley += 1;
            }
        }
        assert!(cw_low > 200 && cw_low < 700, "mid-rise office curtain walls {cw_low}");
        assert!(cw_tall > cw_low, "towers take more glass ({cw_tall} vs {cw_low})");
        assert_eq!(alley, 0);
    }

    #[test]
    fn homes_never_wear_an_office_front() {
        for z in [zone::RESIDENTIAL, zone::MIXED, zone::COMMERCIAL, zone::OFFICE, zone::WORKSHOP] {
            for s in 0..500u16 {
                for h in [6.0, 12.0, 20.0] {
                    for (avenue, area) in [(false, 150.0), (true, 1200.0)] {
                        assert_eq!(style_of(&bld(kind::RESIDENTIAL, h, s), z, avenue, area) >> 3, fen::PUNCH);
                    }
                }
            }
        }
    }

    #[test]
    fn pack_keeps_zone_and_type() {
        let b = bld(kind::COMMERCIAL, 12.0, 0xabcd);
        let p = pack(&b, zone::COMMERCIAL, ty(mat::GRANITE, fen::FINS));
        assert_eq!(p >> 13, zone::COMMERCIAL as u16);
        assert_eq!((p >> 8) & 31, ty(mat::GRANITE, fen::FINS) as u16);
        assert_eq!(p & 0xff, 0xcd);
    }
}
