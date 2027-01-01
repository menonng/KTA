//! What a building of some height is made of, beyond its outline pulled up to its height: the
//! stretches of each wall that look unlike the rest (a glazed stair up the front, a blank slab of
//! panels, a side wall with a few small windows, a bay of curtain wall) and the top storeys set
//! back behind a terrace. One answer for each building: worked out from its seed, or read off
//! photographs for the ones listed in web/public/data/<region>.facades.json (`parse`). The mesh
//! (crate::mesh) cuts the walls along it and gives every piece its kind for the façade shader
//! (web/src/render/world.ts fComp); the façade kit and the signs read it too (`flatten`).
use crate::data::{kind, Building};
use crate::geom::{signed_area, P2};
use crate::mesh::zone;
use crate::storey::{khs, Storeys};

/// Kinds of a stretch of wall.
pub mod part {
    /// The building's own windows.
    pub const PLAIN: u8 = 0;
    /// Blank panels, a groove at every storey.
    pub const SLAB: u8 = 1;
    /// A stair or lift hall behind a narrow strip of glass.
    pub const STAIR: u8 = 2;
    /// Mostly wall, a small window here and there (stairs, bathrooms, kitchens).
    pub const SMALL: u8 = 3;
    /// Curtain wall.
    pub const GLASS: u8 = 4;
    /// Wall with nothing on it (parapets, the sides of a stair head).
    pub const CAP: u8 = 5;
    /// Curtain wall behind rows of horizontal blades (tint + 8: few and dark).
    pub const BLADES: u8 = 6;
    /// An open steel frame up the wall that carries the signs.
    pub const LATTICE: u8 = 7;
    /// Room by room a deep box of metal panels round its window, leaning one way or the other
    /// (tint + 8: white piers that swell and thin from floor to floor over strips of dark glass).
    pub const FOLD: u8 = 8;
    /// Curtain wall behind tall upright fins.
    pub const FINS: u8 = 9;
    /// Louvres: the plant storeys at the top of a tower.
    pub const LOUVER: u8 = 10;
    /// The shop floors of a tower's base: clear glass from slab to slab, lit, with posters.
    pub const SHOW: u8 = 11;
}

/// A stretch of wall over the ground floor, `u0`..`u1` metres along it from its first corner.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Zone {
    pub wall: u16,
    pub u0: f32,
    pub u1: f32,
    pub kind: u8,
    /// Glass tint (crate::facade::tint), of the glazed kinds.
    pub tint: u8,
    /// How far it goes on over the roof (a stair head), metres.
    pub rise: f32,
    /// Which block from the ground up (Mass::tiers, 1 the lowest), 0 all of them.
    pub tier: u8,
}

/// Everything within `depth` of wall `wall` ends at `above`. With no depth nothing is taken off:
/// the walls only change there (Zone::tier).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Step {
    pub wall: u16,
    pub depth: f32,
    pub above: f32,
}

/// Buildings put together after photographs: a point inside, the height the map gives it (a guard
/// against another map), then the numbers `parse` reads.
pub mod rows {
    include!("massing_rows.rs");
}

/// `Building::row` of those in `rows::OWN`.
const OWN: u16 = u16::MAX;
/// The same of those in `rows::WHOLE`.
const WHOLE: u16 = u16::MAX - 1;

/// Give the surveyed buildings their rows (once, as the map comes in).
pub fn attach(m: &mut crate::data::MapData) {
    // (with their signs, awnings and shutters, or those hang on in the air)
    let gone: Vec<u32> = (0..m.buildings.len() as u32)
        .filter(|&i| {
            let b = &m.buildings[i as usize];
            rows::GONE.iter().any(|p| (b.pts[0][0] - p[0]).abs() < 60.0 && crate::geom::point_in_polygon(*p, &b.pts))
        })
        .collect();
    if !gone.is_empty() {
        crate::shopsense::clear(m, &gone);
        let mut i = 0;
        m.buildings.retain(|_| {
            i += 1;
            gone.binary_search(&(i - 1)).is_err()
        });
    }
    m.trees.retain(|t| !rows::TREELESS.iter().any(|b| t.x > b[0] && t.x < b[2] && t.z > b[1] && t.z < b[3]));
    for (k, r) in rows::ROWS.iter().enumerate() {
        let b = m.buildings.iter_mut().find(|b| (b.height - r.1).abs() < 1.5 && (b.pts[0][0] - r.0[0]).abs() < 120.0 && crate::geom::point_in_polygon(r.0, &b.pts));
        if let Some(b) = b {
            b.row = k as u16 + 1;
        }
    }
    for (p, row) in rows::OWN.iter().map(|p| (p, OWN)).chain(rows::WHOLE.iter().map(|p| (p, WHOLE))) {
        // (the tower, where its outline lies over that of its shops)
        let b = m.buildings.iter_mut().filter(|b| b.row == 0 && (b.pts[0][0] - p[0]).abs() < 120.0 && crate::geom::point_in_polygon(*p, &b.pts)).max_by(|a, b| a.height.total_cmp(&b.height));
        if let Some(b) = b {
            b.row = row;
        }
    }
    for (p, was, h, levels) in rows::HEIGHTS {
        let b = m.buildings.iter_mut().find(|b| (b.height - was).abs() < 1.5 && (b.pts[0][0] - p[0]).abs() < 120.0 && crate::geom::point_in_polygon(*p, &b.pts));
        if let Some(b) = b {
            b.height = *h;
            b.levels = *levels;
        }
    }
    for (p, h, pts) in rows::SHAPES {
        let b = m.buildings.iter_mut().find(|b| (b.height - h).abs() < 1.5 && (b.pts[0][0] - p[0]).abs() < 120.0 && crate::geom::point_in_polygon(*p, &b.pts));
        if let Some(b) = b {
            b.pts = pts.to_vec();
            b.street = vec![false; pts.len()];
        }
    }
}

/// A block standing on the roof (a stair head, a plant room, a penthouse): along wall `wall` from
/// `u0` to `u1`, from `d0` to `d1` metres behind it, `rise` over the building's height.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Head {
    pub wall: u16,
    pub u0: f32,
    pub u1: f32,
    pub d0: f32,
    pub d1: f32,
    pub rise: f32,
    /// Kind of its walls (`part`), + 16 x tint.
    pub kind: u16,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Mass {
    pub zones: Vec<Zone>,
    pub steps: Vec<Step>,
    pub heads: Vec<Head>,
}

/// Depth of a step that takes nothing off.
pub const SPLIT: f32 = -0.05;

/// Metres a stair head stands back into the roof.
pub const HEAD_DEEP: f32 = 3.4;

fn wall(b: &Building, i: usize) -> (P2, P2, f32) {
    let (a, c) = (b.pts[i], b.pts[(i + 1) % b.pts.len()]);
    let d = [c[0] - a[0], c[1] - a[1]];
    let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-4);
    (a, [d[0] / l, d[1] / l], l)
}

/// Which buildings are put together so: offices and shop blocks of four storeys and more (homes,
/// apartment blocks, schools and public buildings have rules of their own).
fn eligible(b: &Building, z: u8) -> bool {
    b.pts.len() >= 4 && b.pts.len() <= 24 && b.height >= 12.0 && !kind::housing(b.kind) && b.kind != kind::PUBLIC && b.kind != kind::TRANSPORT && b.kind != kind::INDUSTRIAL && z >= zone::MIXED && z <= zone::OFFICE
}

/// The storeys set back at the top, from the building alone (its roof's things are placed before
/// the walls are styled, crate::props).
pub fn steps(b: &Building) -> Vec<Step> {
    if b.row > 0 && b.row < WHOLE {
        return parse(b, rows::ROWS[b.row as usize - 1].2).0.steps;
    }
    if tall(b) {
        return tower(b).steps;
    }
    let area = signed_area(&b.pts).abs();
    if b.pts.len() < 4 || b.pts.len() > 24 || b.height < 16.0 || b.height > 70.0 || area < 150.0 || kind::housing(b.kind) || matches!(b.kind, kind::PUBLIC | kind::TRANSPORT | kind::INDUSTRIAL) {
        return Vec::new();
    }
    let s = b.seed as u32;
    if khs(s, 901) > 0.42 {
        return Vec::new();
    }
    // The wall away from the street that looks furthest north (정북일조: the storeys over nine
    // metres keep away from the plot to the north), else any that is not a street wall.
    let mut best: Option<(f32, usize)> = None;
    for i in 0..b.pts.len() {
        let (_, d, l) = wall(b, i);
        if l < 6.0 || b.street.get(i).copied().unwrap_or(false) {
            continue;
        }
        let north = d[0]; // outward normal (d.z, -d.x): -z is north
        let v = north * 6.0 + l * 0.2;
        if best.map_or(true, |x| v > x.0) {
            best = Some((v, i));
        }
    }
    let Some((_, w)) = best else { return Vec::new() };
    // how deep the building is behind that wall
    let (a, d, _) = wall(b, w);
    let n = [d[1], -d[0]];
    let deep = b.pts.iter().map(|p| -((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1])).fold(0.0f32, f32::max);
    if deep < 9.0 {
        return Vec::new();
    }
    let fl = if b.levels >= 4 { b.height / b.levels as f32 } else { 3.6 };
    let d1 = (2.4 + 2.2 * khs(s, 903)).min(deep * 0.3);
    let mut o = vec![Step { wall: w as u16, depth: d1, above: b.height - fl * (1.0 + (khs(s, 905) * 1.8).floor()) }];
    if b.height > 24.0 && deep > 15.0 && khs(s, 907) < 0.45 {
        // a second terrace, lower and nearer the edge
        let first = o[0];
        o[0].depth = d1 + 2.6;
        o.push(Step { wall: w as u16, depth: d1, above: first.above - fl * 2.0 });
    }
    o.retain(|t| t.above > 9.0);
    o
}

/// Offices, hotels and shop towers of some ten storeys and more: put together by `tower`.
fn tall(b: &Building) -> bool {
    b.pts.len() >= 4 && b.pts.len() <= 32 && b.height >= 34.0 && b.height < 260.0 && b.grounds == 0 && !kind::housing(b.kind) && !matches!(b.kind, kind::PUBLIC | kind::TRANSPORT | kind::INDUSTRIAL) && signed_area(&b.pts).abs() > 180.0
}

/// A tower: a base of shop floors in clear glass, now and then wider than what stands on it; the
/// shaft in one of a few ways of building (boxes of panels room by room, swelling white piers,
/// upright fins, plain curtain wall, or the building's own windows), a blank strip up a side wall
/// where the lifts are; the top storeys in fins, louvres or an open frame, a plant room on the roof.
/// From the building alone, like `steps`. After the towers on 양화로 (docs (126)); which building
/// gets what is drawn, not known.
fn tower(b: &Building) -> Mass {
    let s = b.seed as u32 ^ 0x7a31;
    let h = |q: u32| khs(s, 1500 + q);
    let n = b.pts.len();
    let mut m = Mass::default();
    let fl = if b.levels >= 6 { (b.height / b.levels as f32).clamp(3.2, 4.6) } else { 3.8 };
    let street = |i: usize| b.street.get(i).copied().unwrap_or(false);
    // how deep the building is behind a wall, all along it
    let deep = |i: usize| {
        let (a, d, _) = wall(b, i);
        b.pts.iter().map(|p| -((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0])).fold(0.0f32, f32::max)
    };
    let way = h(0);
    // (offices and hotels unlike shop blocks: more of the plain curtain wall)
    let (shaft, tint) = if way < 0.08 {
        (part::FOLD, 0u8)
    } else if way < 0.13 {
        (part::FOLD, 8)
    } else if way < 0.34 {
        (part::FINS, [0u8, 1, 4, 5][(h(1) * 4.0) as usize % 4])
    } else if way < 0.64 {
        (part::GLASS, [0u8, 1, 2, 4, 5, 3][(h(1) * 6.0) as usize % 6])
    } else {
        (part::PLAIN, 0)
    };
    // the base
    let floors = 2.0 + (h(2) * 3.0).floor();
    let base = if b.shop && h(3) < 0.78 { floors * fl + 1.4 } else { 0.0 };
    let crown = b.height - fl * (1.0 + (h(4) * 1.9).floor()) - 0.4;
    let mut tier = 1u8;
    if base > 0.0 {
        let set = 1.4 + 1.8 * h(5);
        let mut any = false;
        if h(6) < 0.55 {
            for i in 0..n {
                if street(i) && wall(b, i).2 > 12.0 && deep(i) > 17.0 {
                    m.steps.push(Step { wall: i as u16, depth: set, above: base });
                    any = true;
                }
            }
        }
        if !any {
            m.steps.push(Step { wall: 0, depth: SPLIT, above: base });
        }
        tier = 2;
    }
    let top = h(7) < 0.8;
    if top {
        m.steps.push(Step { wall: 0, depth: SPLIT, above: crown });
    }
    let head = [part::FINS, part::LOUVER, part::LATTICE, part::LOUVER][(h(8) * 4.0) as usize % 4];
    let mut long = (0.0f32, 0usize);
    for i in 0..n {
        let l = wall(b, i).2;
        if l > long.0 {
            long = (l, i);
        }
        if l < 1.2 {
            continue;
        }
        let q = |k: u32| khs(s ^ (i as u32 + 1).wrapping_mul(0x9e37), 1540 + k);
        let mut put = |u0: f32, u1: f32, kind: u8, tint: u8, tier: u8| {
            if u1 - u0 > 0.6 {
                m.zones.push(Zone { wall: i as u16, u0, u1, kind, tint, rise: 0.0, tier });
            }
        };
        if base > 0.0 {
            put(0.0, l, if street(i) { part::SHOW } else if q(0) < 0.6 { part::SLAB } else { part::SMALL }, if street(i) { 6 } else { 0 }, 1);
        }
        // the lifts and stairs behind a blank strip, on a wall that is not the front
        let core = !street(i) && l > 9.0 && q(1) < 0.7;
        let c = l * (0.24 + 0.14 * q(2));
        let left = q(3) < 0.5;
        for t in tier..=tier + u8::from(top) {
            let last = top && t == tier + 1;
            let (k, g) = if last { (head, if head == part::FINS { if shaft == part::FINS { tint } else { 5 } } else { 0 }) } else { (shaft, tint) };
            let (a, e) = if !core { (0.0, l) } else if left { (c, l) } else { (0.0, l - c) };
            if core {
                let (x, y) = if left { (0.0, c) } else { (l - c, l) };
                put(x, y, part::SLAB, 0, t);
            }
            if k != part::PLAIN {
                if k == part::LATTICE && !street(i) {
                    put(a, e, part::LOUVER, 0, t);
                } else if k == part::FOLD && !street(i) && q(4) < 0.35 {
                    put(a, e, part::SMALL, 0, t);
                } else {
                    put(a, e, k, g, t);
                }
            } else if !street(i) && q(5) < 0.4 {
                put(a, e, part::SMALL, 0, t);
            }
        }
    }
    // the plant room, a little off the middle
    let d = deep(long.1);
    if long.0 > 12.0 && d > 11.0 {
        let (a, w) = (0.22 + 0.2 * h(9), 0.32 + 0.16 * h(10));
        m.heads.push(Head { wall: long.1 as u16, u0: long.0 * a, u1: long.0 * (a + w).min(0.86), d0: d * 0.28, d1: d * (0.6 + 0.14 * h(11)), rise: 3.4 + 2.6 * h(12), kind: if h(13) < 0.6 { part::LOUVER as u16 } else { part::SLAB as u16 } });
    }
    m
}

/// Landing decks on roofs (web/src/sim/helipads.ts, `roof`): centre, and the radius kept clear of
/// plant rooms, cooling towers and tanks.
pub const ROOF_PADS: [[f32; 3]; 4] = [[1353.5, -527.5, 11.5], [4366.5, -479.0, 12.5], [4182.5, 2213.6, 11.0], [4424.0, -564.0, 12.5]];

/// A landing deck stands on this building.
pub fn has_pad(b: &Building) -> bool {
    ROOF_PADS.iter().any(|p| (b.pts[0][0] - p[0]).abs() < 160.0 && crate::geom::point_in_polygon([p[0], p[1]], &b.pts))
}

/// The make-up of a building: its row's, else one worked out.
pub fn plan(b: &Building, z: u8, seed: u16, st: Storeys) -> Mass {
    let mut m = plan_of(b, z, seed, st);
    if !m.heads.is_empty() && has_pad(b) {
        m.heads.clear();
    }
    if b.row == WHOLE {
        m.zones.clear();
    }
    if b.row == OWN {
        m.zones.retain(|q| !matches!(q.kind, part::GLASS | part::BLADES | part::FINS | part::FOLD | part::SHOW));
    }
    m
}

fn plan_of(b: &Building, z: u8, seed: u16, st: Storeys) -> Mass {
    if b.row > 0 && b.row < WHOLE {
        return parse(b, rows::ROWS[b.row as usize - 1].2).0;
    }
    if tall(b) {
        return tower(b);
    }
    if !eligible(b, z) {
        return Mass::default();
    }
    let mut m = Mass { zones: Vec::new(), steps: steps(b), heads: Vec::new() };
    let s = seed as u32 ^ ((b.seed as u32) << 5);
    let fen = (seed >> 8 & 31) / 8;
    let g = st[0] as f32 * 0.001;
    if b.height < g + 6.0 {
        return m;
    }
    let tint = [4u8, 4, 1, 0, 5][(khs(s, 911) * 5.0) as usize % 5];
    // the longest street wall: the front
    let mut front: Option<(f32, usize)> = None;
    for i in 0..b.pts.len() {
        if b.street.get(i).copied().unwrap_or(false) {
            let l = wall(b, i).2;
            if front.map_or(true, |f| l > f.0) {
                front = Some((l, i));
            }
        }
    }
    let fi = front.map(|f| f.1);
    for i in 0..b.pts.len() {
        let l = wall(b, i).2;
        let h = |q: u32| khs(s ^ (i as u32).wrapping_mul(0x9e37), 920 + q);
        let push = |m: &mut Mass, u0: f32, u1: f32, k: u8, rise: f32| {
            if u1 - u0 > 0.6 {
                m.zones.push(Zone { wall: i as u16, u0, u1, kind: k, tint, rise, tier: 0 });
            }
        };
        if b.street.get(i).copied().unwrap_or(false) {
            if l < 8.0 || fen == 3 {
                continue;
            }
            // the stair at one end of the front, now and then with a blank pier beside it
            let left = h(0) < 0.5;
            let mut used = 0.0;
            if Some(i) == fi && h(1) < 0.5 {
                let w = 2.5 + 0.9 * h(2);
                let rise = if b.height > 14.0 && h(3) < 0.75 { 2.6 + 1.2 * h(4) } else { 0.0 };
                if left { push(&mut m, 0.0, w, part::STAIR, rise) } else { push(&mut m, l - w, l, part::STAIR, rise) }
                used = w;
                if l > 13.0 && h(5) < 0.45 {
                    let p = 1.6 + 1.4 * h(6);
                    if left { push(&mut m, w, w + p, part::SLAB, 0.0) } else { push(&mut m, l - w - p, l - w, part::SLAB, 0.0) }
                    used += p;
                }
            }
            // a bay of curtain wall on the long fronts
            if l - used > 11.0 && h(7) < 0.42 {
                let w = (l - used) * (0.35 + 0.3 * h(8));
                let k = if h(9) < 0.35 { part::BLADES } else { part::GLASS };
                let (a, e) = if left { (l - w, l) } else { (0.0, w) };
                push(&mut m, a, e, k, 0.0);
            }
        } else if l >= 3.0 {
            // Side and back walls: hardly ever the front's rows of windows.
            let r = h(10);
            if fen == 3 && r > 0.5 {
                continue;
            }
            if r < 0.34 {
                push(&mut m, 0.0, l, part::SLAB, 0.0);
            } else if r < 0.78 {
                if l > 9.0 && h(11) < 0.4 {
                    let c = l * (0.3 + 0.4 * h(12));
                    push(&mut m, 0.0, c, part::SLAB, 0.0);
                    push(&mut m, c, l, part::SMALL, 0.0);
                } else {
                    push(&mut m, 0.0, l, part::SMALL, 0.0);
                }
            }
        }
    }
    m
}

/// A listed building's make-up. `t`: the number of zones, then five numbers each (the way the wall
/// faces, in degrees from north clockwise; start and end as shares of its length from the left as
/// seen from outside; kind + 16 x tint + 256 x tier; rise), the number of steps, then three each
/// (facing, or below 0 for a change of walls alone; depth; height), and the blocks on the roof, seven each (facing, start, end, from, to, rise, kind + 16 x
/// tint; these are optional). Returns how many numbers it took.
pub fn parse(b: &Building, t: &[f32]) -> (Mass, usize) {
    let mut m = Mass::default();
    let mut o = 1;
    let facing = |deg: f32| -> Option<usize> {
        let (sn, cs) = deg.to_radians().sin_cos();
        (0..b.pts.len())
            .filter_map(|i| {
                let (_, d, l) = wall(b, i);
                let k = d[1] * sn + d[0] * cs; // normal (d.z, -d.x) against (sin, -cos)
                (k > 0.8).then_some((l * k, i))
            })
            .max_by(|a, c| a.0.total_cmp(&c.0))
            .map(|x| x.1)
    };
    let along = |deg: f32| -> Vec<usize> {
        let (sn, cs) = deg.to_radians().sin_cos();
        (0..b.pts.len()).filter(|&i| { let (_, d, l) = wall(b, i); l > 0.6 && d[1] * sn + d[0] * cs > 0.8 }).collect()
    };
    for _ in 0..t[0] as usize {
        let r = &t[o..o + 5];
        o += 5;
        // (a stretch of the whole wall: every wall that looks that way, not the longest alone)
        let walls: Vec<usize> = if r[1] <= 0.0 && r[2] >= 1.0 { along(r[0]) } else { facing(r[0]).into_iter().collect() };
        for i in walls {
            let l = wall(b, i).2;
            // (outlines turn so that walls run from right to left as seen from outside)
            let (a, e) = (1.0 - r[2], 1.0 - r[1]);
            let c = r[3] as u32;
            m.zones.push(Zone { wall: i as u16, u0: a * l, u1: e * l, kind: (c & 15) as u8, tint: (c >> 4 & 15) as u8, rise: r[4], tier: (c >> 8) as u8 });
        }
    }
    let n = t[o] as usize;
    o += 1;
    for _ in 0..n {
        let r = &t[o..o + 3];
        o += 3;
        if r[0] < 0.0 {
            m.steps.push(Step { wall: 0, depth: SPLIT, above: r[2] });
        } else if let Some(i) = facing(r[0]) {
            m.steps.push(Step { wall: i as u16, depth: r[1], above: r[2] });
        }
    }
    if o < t.len() {
        let n = t[o] as usize;
        o += 1;
        for _ in 0..n {
            let r = &t[o..o + 7];
            o += 7;
            if let Some(i) = facing(r[0]) {
                let l = wall(b, i).2;
                m.heads.push(Head { wall: i as u16, u0: (1.0 - r[2]) * l, u1: (1.0 - r[1]) * l, d0: r[3], d1: r[4], rise: r[5], kind: r[6] as u16 });
            }
        }
    }
    (m, o)
}

/// An outline kept to the side of a line, each corner with where it came from: the wall it starts
/// (from the number of corners on: the new wall along a cut) and how far along that wall.
#[derive(Clone, Copy, Debug)]
pub struct Corner {
    pub p: P2,
    pub wall: u16,
    pub u: f32,
    /// The wall of the outline it stands for: itself, or the one a cut runs along.
    pub of: u16,
}

/// The outline as corners.
pub fn outline(b: &Building) -> Vec<Corner> {
    (0..b.pts.len()).map(|i| Corner { p: b.pts[i], wall: i as u16, u: 0.0, of: i as u16 }).collect()
}

/// `c` without the strip within `s.depth` of the wall.
pub fn cut(b: &Building, c: &[Corner], s: &Step, id: u16) -> Vec<Corner> {
    if s.depth < 0.0 {
        return c.to_vec();
    }
    let (a, d, _) = wall(b, s.wall as usize);
    let n = [d[1], -d[0]];
    let side = |p: P2| -((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]) - s.depth;
    let mut o: Vec<Corner> = Vec::with_capacity(c.len() + 2);
    for i in 0..c.len() {
        let (p, q) = (c[i], c[(i + 1) % c.len()]);
        let (sp, sq) = (side(p.p), side(q.p));
        if sp >= 0.0 {
            o.push(p);
        }
        if (sp >= 0.0) != (sq >= 0.0) {
            let t = sp / (sp - sq);
            let x = [p.p[0] + (q.p[0] - p.p[0]) * t, p.p[1] + (q.p[1] - p.p[1]) * t];
            let l = ((x[0] - p.p[0]).powi(2) + (x[1] - p.p[1]).powi(2)).sqrt();
            if sp >= 0.0 {
                // out over the line: from here along the cut
                o.push(Corner { p: x, wall: id, u: ((x[0] - a[0]) * d[0] + (x[1] - a[1]) * d[1]).max(0.0), of: s.wall });
            } else {
                // back in: the rest of this wall
                o.push(Corner { p: x, wall: p.wall, u: p.u + l, of: p.of });
            }
        }
    }
    o
}

/// A storey block between two heights: its outline and where it ends.
pub struct Tier {
    pub from: f32,
    pub to: f32,
    pub c: Vec<Corner>,
}

impl Mass {
    /// The building's blocks from the ground up.
    pub fn tiers(&self, b: &Building, h: f32) -> Vec<Tier> {
        let mut st = self.steps.clone();
        st.retain(|s| s.above < h - 1.0);
        st.sort_by(|a, c| a.above.total_cmp(&c.above));
        let mut o = vec![Tier { from: 0.0, to: h, c: outline(b) }];
        for (k, s) in st.iter().enumerate() {
            let l = o.last_mut().unwrap();
            let c = cut(b, &l.c, s, (b.pts.len() + k) as u16);
            if c.len() < 3 {
                break;
            }
            if s.above - l.from < 0.3 {
                l.c = c; // (two strips ending at one height)
            } else {
                l.to = s.above;
                o.push(Tier { from: s.above, to: h, c });
            }
        }
        o
    }

    pub fn is_empty(&self) -> bool {
        self.zones.is_empty() && self.steps.is_empty() && self.heads.is_empty()
    }

    /// The height the building ends at over `p` (its own height `h` where nothing is cut away).
    pub fn top_at(&self, b: &Building, p: P2, h: f32) -> f32 {
        let mut t = h;
        for s in &self.steps {
            let (a, d, _) = wall(b, s.wall as usize);
            if -((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) < s.depth {
                t = t.min(s.above);
            }
        }
        t
    }

    /// For the client: the number of zones, seven numbers each (wall, u0, u1, kind, tint, rise, tier), the
    /// number of steps, three each (wall, depth, height).
    pub fn flatten(&self, o: &mut Vec<f32>) {
        o.push(self.zones.len() as f32);
        for z in &self.zones {
            o.extend_from_slice(&[z.wall as f32, z.u0, z.u1, z.kind as f32, z.tint as f32, z.rise, z.tier as f32]);
        }
        o.push(self.steps.len() as f32);
        for s in &self.steps {
            o.extend_from_slice(&[s.wall as f32, s.depth, s.above]);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn block() -> Building {
        // 20 x 16 m, a street on the first side
        let pts = vec![[0.0, 0.0], [20.0, 0.0], [20.0, 16.0], [0.0, 16.0]];
        Building { pts, height: 30.0, levels: 9, kind: kind::COMMERCIAL, seed: 7, shop: true, street: vec![true, false, false, false], ..Default::default() }
    }

    #[test]
    fn a_step_takes_its_strip_off_the_outline() {
        let b = block();
        let c = cut(&b, &outline(&b), &Step { wall: 2, depth: 5.0, above: 20.0 }, 4);
        let p: Vec<P2> = c.iter().map(|x| x.p).collect();
        assert!((signed_area(&p).abs() - 20.0 * 11.0).abs() < 1e-3, "{p:?}");
        // what is left of the walls beside it keeps its place along them
        for k in &c {
            if k.wall < 4 {
                let (a, d, _) = wall(&b, k.wall as usize);
                let q = [a[0] + d[0] * k.u, a[1] + d[1] * k.u];
                assert!((q[0] - k.p[0]).abs() + (q[1] - k.p[1]).abs() < 1e-3);
            }
        }
        assert_eq!(c.iter().filter(|x| x.wall == 4).count(), 1);
        let m = Mass { zones: vec![], steps: vec![Step { wall: 2, depth: 5.0, above: 20.0 }], heads: vec![] };
        assert_eq!(m.top_at(&b, [10.0, 14.0], 30.0), 20.0);
        assert_eq!(m.top_at(&b, [10.0, 8.0], 30.0), 30.0);
    }

    #[test]
    fn zones_lie_in_their_walls_and_apart() {
        for seed in 0..4000u32 {
            let mut b = block();
            b.seed = (seed * 37 % 65536) as u16;
            let m = plan(&b, zone::COMMERCIAL, crate::facade::pack_low(seed as u8, zone::COMMERCIAL, (seed / 256) as u8 & 31), [4000, 3200]);
            for (i, z) in m.zones.iter().enumerate() {
                let l = wall(&b, z.wall as usize).2;
                assert!(z.u0 >= -1e-3 && z.u1 <= l + 1e-3 && z.u1 > z.u0, "{z:?}");
                for y in &m.zones[i + 1..] {
                    assert!(y.wall != z.wall || y.u0 >= z.u1 - 1e-3 || y.u1 <= z.u0 + 1e-3, "{z:?} {y:?}");
                }
            }
            for s in &m.steps {
                assert!(s.above > 9.0 && s.above < b.height && !b.street[s.wall as usize]);
            }
        }
    }

    #[test]
    fn a_tower_has_every_wall_of_every_block_once() {
        for seed in 0..3000u32 {
            let mut b = block();
            for p in b.pts.iter_mut() {
                *p = [p[0] * 1.4, p[1] * 1.7];
            }
            (b.seed, b.height, b.levels, b.shop, b.kind) = ((seed * 21 % 65536) as u16, 40.0 + (seed % 50) as f32, 12 + (seed % 9) as u8, seed % 3 > 0, kind::OFFICE);
            assert!(tall(&b));
            let m = tower(&b);
            assert_eq!(m.steps, steps(&b));
            let t = m.tiers(&b, b.height);
            assert!(!t.is_empty() && t.len() <= 3 && t.iter().all(|t| t.to > t.from + 1.0 && t.c.len() >= 3), "seed {seed}");
            for (i, z) in m.zones.iter().enumerate() {
                assert!(z.tier >= 1 && z.tier as usize <= t.len(), "seed {seed}: {z:?} of {}", t.len());
                assert!(z.u0 >= -1e-3 && z.u1 <= wall(&b, z.wall as usize).2 + 1e-3);
                for y in &m.zones[i + 1..] {
                    assert!(y.wall != z.wall || y.tier != z.tier || y.u0 >= z.u1 - 1e-3 || y.u1 <= z.u0 + 1e-3, "{z:?} {y:?}");
                }
            }
        }
    }

    #[test]
    fn a_listed_wall_is_the_one_facing_that_way() {
        let b = block();
        // the south wall (z = 16) with a stair on its left (west) fifth, as seen from outside
        let (m, n) = parse(&b, &[1.0, 180.0, 0.0, 0.2, 2.0, 3.0, 1.0, 180.0, 4.0, 20.0]);
        assert_eq!(n, 10);
        let z = m.zones[0];
        let (a, d, _) = wall(&b, z.wall as usize);
        let mid = [a[0] + d[0] * (z.u0 + z.u1) * 0.5, a[1] + d[1] * (z.u0 + z.u1) * 0.5];
        assert!((mid[1] - 16.0).abs() < 1e-3 && (mid[0] - 2.0).abs() < 1e-3, "{mid:?}");
        assert_eq!(m.steps[0].wall, z.wall);
    }
}
