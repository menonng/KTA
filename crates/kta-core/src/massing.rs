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
}

/// Everything within `depth` of wall `wall` ends at `above`.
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

/// Give the surveyed buildings their rows (once, as the map comes in).
pub fn attach(m: &mut crate::data::MapData) {
    for (k, r) in rows::ROWS.iter().enumerate() {
        let b = m.buildings.iter_mut().find(|b| (b.height - r.1).abs() < 1.5 && (b.pts[0][0] - r.0[0]).abs() < 120.0 && crate::geom::point_in_polygon(r.0, &b.pts));
        if let Some(b) = b {
            b.row = k as u16 + 1;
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
    if b.row > 0 {
        return parse(b, rows::ROWS[b.row as usize - 1].2).0.steps;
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

/// The make-up of a building: its row's, else one worked out.
pub fn plan(b: &Building, z: u8, seed: u16, st: Storeys) -> Mass {
    if b.row > 0 {
        return parse(b, rows::ROWS[b.row as usize - 1].2).0;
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
                m.zones.push(Zone { wall: i as u16, u0, u1, kind: k, tint, rise });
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
/// seen from outside; kind + 16 x tint; rise), the number of steps, then three each (facing, depth,
/// height), and the blocks on the roof, seven each (facing, start, end, from, to, rise, kind + 16 x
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
    for _ in 0..t[0] as usize {
        let r = &t[o..o + 5];
        o += 5;
        if let Some(i) = facing(r[0]) {
            let l = wall(b, i).2;
            // (outlines turn so that walls run from right to left as seen from outside)
            let (a, e) = (1.0 - r[2], 1.0 - r[1]);
            m.zones.push(Zone { wall: i as u16, u0: a * l, u1: e * l, kind: r[3] as u8 & 15, tint: r[3] as u8 >> 4, rise: r[4] });
        }
    }
    let n = t[o] as usize;
    o += 1;
    for _ in 0..n {
        let r = &t[o..o + 3];
        o += 3;
        if let Some(i) = facing(r[0]) {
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
}

/// The outline as corners.
pub fn outline(b: &Building) -> Vec<Corner> {
    (0..b.pts.len()).map(|i| Corner { p: b.pts[i], wall: i as u16, u: 0.0 }).collect()
}

/// `c` without the strip within `s.depth` of the wall.
pub fn cut(b: &Building, c: &[Corner], s: &Step, id: u16) -> Vec<Corner> {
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
                o.push(Corner { p: x, wall: id, u: 0.0 });
            } else {
                // back in: the rest of this wall
                o.push(Corner { p: x, wall: p.wall, u: p.u + l });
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

    /// For the client: the number of zones, six numbers each (wall, u0, u1, kind, tint, rise), the
    /// number of steps, three each (wall, depth, height).
    pub fn flatten(&self, o: &mut Vec<f32>) {
        o.push(self.zones.len() as f32);
        for z in &self.zones {
            o.extend_from_slice(&[z.wall as f32, z.u0, z.u1, z.kind as f32, z.tint as f32, z.rise]);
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
