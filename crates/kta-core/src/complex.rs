//! Apartment complexes (아파트 단지): which apartment blocks stand together on one fenced site,
//! the site's outline and gates, the age of its blocks, and what is laid out inside it.
//!
//! The complexes are found once, offline (examples/complex_geo.rs, `detect`): first the
//! OpenStreetMap `landuse=residential` outlines that hold three apartment blocks or more, then
//! clusters of apartment blocks standing close together with no through road between them (the
//! cluster's hull widened by 12 m). Each outline is cut back from the carriageways and pavements
//! of the through roads and from the buildings that are not the complex's, on a 1.5 m raster.
//! They ship beside the tiles (web/public/data/<region>.complexes.json); the game hands them to
//! the core after the first frames (`World::set_complexes`): the blocks then take their
//! complex's era and paint, the fence becomes solid (open at every road and path through it), and
//! `layout` lays out a site near the player (drives, parking, playground, trees, the gate).
//!
//! Era (5.2 of the survey, docs/implementation-plan.md (46)): the year from OSM `start_date`,
//! otherwise the blocks' shape: 5-15 storey slabs are the 1970s-80s (`SLAB`, the narrow ones
//! partly corridor-access `CORRIDOR`), 16-25 storey blocks the 1990s-2000s (`PANEL`), towers of
//! 26 storeys and more or square plans the 2010s (`TOWER`).

use crate::data::{kind, road, Building, MapData, ONEWAY};
use crate::geom::{self, FastMap, P2};

pub mod era {
    /// 1970s-80s slabs: cream and beige paint, one colour band along the top, balconies.
    pub const SLAB: u8 = 0;
    /// 1990s-2000s plate blocks: white and pale grey, a colour band and an end graphic.
    pub const PANEL: u8 = 1;
    /// 2010s towers: white over a stone base, a stone crown, glass balcony fronts.
    pub const TOWER: u8 = 2;
    /// Corridor-access (복도식) blocks of the 1980s-90s: grey concrete, an open corridor on
    /// every floor of the north face.
    pub const CORRIDOR: u8 = 3;
}

/// What a small building inside a complex is.
pub mod role {
    pub const NONE: u8 = 0;
    /// 경비실: the guard's hut by a gate or a block entrance.
    pub const GUARD: u8 = 1;
    /// 분리수거장: the screened bin store.
    pub const RECYCLE: u8 = 2;
    /// 경로당: the seniors' room.
    pub const SENIOR: u8 = 3;
    /// 단지 상가: the complex's row of shops (the only building in a complex with shop fronts).
    pub const SHOPS: u8 = 4;
    /// 어린이집: the day nursery.
    pub const NURSERY: u8 = 5;
    /// 관리사무소: the management office.
    pub const OFFICE: u8 = 6;
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Gate {
    /// Where the fence opens (on the outline).
    pub p: P2,
    /// Unit direction into the complex.
    pub n: P2,
    /// Width of the opening (m).
    pub w: f32,
    /// Cars come in here (else a footpath).
    pub car: bool,
    /// The main gate: guard booth, barrier, name pillars.
    pub main: bool,
}

#[derive(Clone, Debug, Default)]
pub struct Complex {
    /// Site outline, counter-clockwise (positive signed area).
    pub outline: Vec<P2>,
    pub era: u8,
    /// Paint, numbering and layout seed (the same for every block of the complex).
    pub seed: u16,
    /// Index into the fictional names (docs/brand-bible.md 'Apartment complexes') and the phase
    /// (N단지), 0 for none.
    pub name: u16,
    pub phase: u8,
    /// Completion year (0 unknown).
    pub year: u16,
    pub gates: Vec<Gate>,
    /// Block centroids and their numbers (101, 102 ..).
    pub dongs: Vec<(P2, u16)>,
    /// Small buildings of the complex: centroid and `role`.
    pub annex: Vec<(P2, u8)>,
}

pub fn hash(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^= x >> 16;
    x
}

/// Storeys of a building (its tag, else its height over 2.8 m).
pub fn levels(b: &Building) -> f32 {
    if b.levels > 0 {
        b.levels as f32
    } else {
        (b.height / 2.8).round().max(1.0)
    }
}

/// Smallest box round a footprint: long side, short side, unit direction of the long side.
pub fn obb(p: &[P2]) -> (f32, f32, P2) {
    let n = p.len();
    let mut best = (f32::MAX, 0.0f32, 0.0f32, [1.0f32, 0.0f32]);
    for i in 0..n {
        let (a, b) = (p[i], p[(i + 1) % n]);
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
        if l < 0.5 {
            continue;
        }
        let u = [d[0] / l, d[1] / l];
        let (mut u0, mut u1, mut v0, mut v1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
        for q in p {
            let s = q[0] * u[0] + q[1] * u[1];
            let t = -q[0] * u[1] + q[1] * u[0];
            u0 = u0.min(s);
            u1 = u1.max(s);
            v0 = v0.min(t);
            v1 = v1.max(t);
        }
        let a = (u1 - u0) * (v1 - v0);
        if a < best.0 {
            best = (a, u1 - u0, v1 - v0, u);
        }
    }
    if best.0 == f32::MAX {
        return (0.0, 0.0, [1.0, 0.0]);
    }
    if best.1 >= best.2 {
        (best.1, best.2, best.3)
    } else {
        (best.2, best.1, [-best.3[1], best.3[0]])
    }
}

/// An apartment block (as opposed to a 다세대 villa tagged apartments): six storeys or more, or a
/// footprint of 400 m² and more.
pub fn is_block(b: &Building) -> bool {
    b.kind == kind::APARTMENT && b.pts.len() >= 3 && (levels(b) >= 6.0 || geom::signed_area(&b.pts).abs() >= 400.0)
}

/// The era a block's shape suggests (no year known).
pub fn shape_era(b: &Building) -> u8 {
    let lv = levels(b);
    let (l, w, _) = obb(&b.pts);
    let aspect = l / w.max(1.0);
    let r = hash(b.seed as u32 ^ 0x51ab) & 0xff;
    if lv >= 26.0 || (aspect < 1.7 && lv >= 15.0) {
        era::TOWER
    } else if lv <= 15.0 && aspect >= 2.4 {
        if w <= 11.5 && lv >= 6.0 && r < 100 {
            era::CORRIDOR
        } else {
            era::SLAB
        }
    } else if lv <= 6.0 {
        era::SLAB
    } else {
        era::PANEL
    }
}

/// The era of a completion year; `narrow`: the blocks are 11.5 m deep or less (corridor access
/// is likely before 1990), `r` a 0..255 draw.
pub fn year_era(y: u16, narrow: bool, r: u32) -> u8 {
    if y < 1990 {
        if narrow && r < 110 {
            era::CORRIDOR
        } else {
            era::SLAB
        }
    } else if y < 2008 {
        era::PANEL
    } else {
        era::TOWER
    }
}

/// The low byte of an apartment block's facade seed (`facade::pack`): era in the top two bits,
/// a paint draw in the low six. Before the complexes are in, the draw comes from the 160 m
/// square the block stands in, so the blocks of one site mostly agree.
pub fn boot_low(b: &Building) -> u8 {
    let c = geom::centroid(&b.pts);
    let k = hash(((c[0] / 160.0).floor() as i32 as u32).wrapping_mul(73_856_093) ^ ((c[1] / 160.0).floor() as i32 as u32).wrapping_mul(19_349_663));
    (shape_era(b) << 6) | (k & 63) as u8
}

/// The low byte of a block's seed in complex `c`.
pub fn complex_low(c: &Complex) -> u8 {
    (c.era << 6) | (c.seed & 63) as u8
}

/// The facade type of an apartment block of an era (`facade::ty`); the shader draws the era's
/// paint and balconies from the era bits of the seed.
pub fn apt_style(e: u8) -> u8 {
    use crate::facade::{fen, mat, ty};
    match e {
        era::CORRIDOR => ty(mat::CONCRETE, fen::PUNCH),
        _ => ty(mat::RENDER, fen::PUNCH),
    }
}

/// The facade type of a complex's small building.
pub fn annex_style(r: u8, e: u8) -> u8 {
    use crate::facade::{fen, mat, ty};
    match r {
        role::RECYCLE => ty(mat::METAL, fen::PUNCH),
        role::SHOPS => ty(mat::TILE, fen::PUNCH),
        role::SENIOR | role::OFFICE if e == era::SLAB || e == era::CORRIDOR => ty(mat::RED_BRICK, fen::PUNCH),
        role::SENIOR | role::OFFICE => ty(mat::TILE, fen::PUNCH),
        _ => ty(mat::RENDER, fen::PUNCH),
    }
}

/// The walls of an apartment block that are its gable ends (no windows; the number is painted
/// on them): edges under half the longest edge and under 20 m, on blocks clearly longer than deep.
pub fn gable_walls(b: &Building) -> Vec<bool> {
    let n = b.pts.len();
    let len: Vec<f32> = (0..n).map(|i| geom::dist2(b.pts[i], b.pts[(i + 1) % n]).sqrt()).collect();
    let (l, w, _) = obb(&b.pts);
    if n < 3 || l < w * 1.6 {
        return vec![false; n];
    }
    let mx = len.iter().copied().fold(0.0, f32::max);
    len.iter().map(|&e| e > 2.0 && e < mx * 0.5 && e < 20.0).collect()
}

// ---------------------------------------------------------------------------------------- flat

/// Complexes as the flat list the client hands over: per complex [era, seed, name, phase, year,
/// outline n, x z .., gates n, (x z nx nz w flags) .., dongs n, (x z number) .., annex n,
/// (x z role) ..]; flags 1 car, 2 main.
// ------------------------------------------------------------------------------- gas stations

/// A gas station placed off an OSM fuel point: the canopy's centre and turn (local +z runs along
/// the street, local +x away from it), its length along the street and depth back from it, and
/// the brand (0 SQ에너지, 1 an unbranded self-service station).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Fuel {
    pub c: P2,
    pub yaw: f32,
    pub len: f32,
    pub dep: f32,
    pub brand: u8,
}

/// Put a forecourt canopy beside the street nearest an OSM fuel point: back from the pavement,
/// clear of every building and of every road band (with half a metre to spare), within 30 m of
/// the point. Tries smaller canopies and shifts along the street; None if nothing fits.
pub fn place_fuel(m: &MapData, ix: &Index, p: P2, seed: u32) -> Option<Fuel> {
    // the street it fronts: the nearest public carriageway within 45 m of the point
    let mut best: Option<(f32, P2, P2, f32)> = None;
    for (ri, si) in ix.segments([p[0] - 45.0, p[1] - 45.0], [p[0] + 45.0, p[1] + 45.0]) {
        let r = &m.roads[ri as usize];
        if !public(r.kind) {
            continue;
        }
        let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
        let l = geom::dist2(a, b).sqrt();
        if l < 4.0 {
            continue;
        }
        let f = geom::closest_on_segment(p, a, b).0;
        let edge = r.width * 0.5 + crate::kerb::pavement_width(r.kind);
        let d = geom::dist2(p, f).sqrt() - edge;
        if d < 45.0 && best.map_or(true, |b| d < b.0) {
            best = Some((d, f, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], edge));
        }
    }
    let (_, f, d, edge) = best?;
    let side = [p[0] - f[0], p[1] - f[1]];
    let mut n = [-d[1], d[0]];
    if n[0] * side[0] + n[1] * side[1] < 0.0 {
        n = [-n[0], -n[1]];
    }
    let blds = ix.buildings([p[0] - 60.0, p[1] - 60.0], [p[0] + 60.0, p[1] + 60.0]);
    let segs = ix.segments([p[0] - 60.0, p[1] - 60.0], [p[0] + 60.0, p[1] + 60.0]);
    let clear = |c: P2, len: f32, dep: f32| -> bool {
        let (hl, hd) = (len * 0.5 + 0.3, dep * 0.5 + 0.3);
        let (nu, nv) = ((hl / 1.0).ceil() as i32, (hd / 1.0).ceil() as i32);
        for iu in -nu..=nu {
            for iv in -nv..=nv {
                let (u, v) = (iu as f32 * hl / nu as f32, iv as f32 * hd / nv as f32);
                let q = [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v];
                if blds.iter().any(|&bi| geom::point_in_polygon(q, &m.buildings[bi as usize].pts)) {
                    return false;
                }
                if segs.iter().any(|&(ri, si)| {
                    let r = &m.roads[ri as usize];
                    let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
                    let hw = r.width * 0.5 + 0.4;
                    geom::dist2(geom::closest_on_segment(q, a, b).0, q) < hw * hw
                }) {
                    return false;
                }
            }
        }
        true
    };
    let along = (p[0] - f[0]) * d[0] + (p[1] - f[1]) * d[1];
    for &(len, dep) in &[(16.0f32, 9.0f32), (13.0, 8.0), (10.0, 7.0), (8.0, 6.0)] {
        for &shift in &[0.0f32, -3.0, 3.0, -6.0, 6.0, -9.0, 9.0] {
            for &back in &[1.0f32, 2.0, 3.5, 5.0, 8.0] {
                let o = edge + back + dep * 0.5;
                let c = [f[0] + d[0] * (along + shift) + n[0] * o, f[1] + d[1] * (along + shift) + n[1] * o];
                if geom::dist2(c, p) < 35.0 * 35.0 && clear(c, len, dep) {
                    // turned so that local +x points away from the street (local +x = (cos, -sin))
                    let y = d[0].atan2(d[1]);
                    let yaw = if n[0] * y.cos() - n[1] * y.sin() < 0.0 { y + std::f32::consts::PI } else { y };
                    return Some(Fuel { c, yaw, len, dep, brand: (hash(seed) % 3 == 0) as u8 });
                }
            }
        }
    }
    None
}

/// The `flat` list of a `<region>.complexes.json` (for the check tools; the browser parses it itself).
pub fn flat_from_json(s: &str) -> Vec<f32> {
    let Some(at) = s.find("\"flat\"") else { return Vec::new() };
    let rest = &s[at..];
    let (Some(a), Some(b)) = (rest.find('['), rest.find(']')) else { return Vec::new() };
    rest[a + 1..b].split(',').filter_map(|v| v.trim().parse().ok()).collect()
}

/// Hand the complexes of `path` to the world and lay every one out (check tools: COMPLEXES=path).
pub fn load_all(w: &mut crate::World, path: &str) -> usize {
    let flat = flat_from_json(&std::fs::read_to_string(path).unwrap_or_default());
    w.set_complexes(&flat);
    for i in 0..w.complexes.len() {
        w.complex_layout(i);
    }
    w.complexes.len()
}

pub fn parse_flat(f: &[f32]) -> Vec<Complex> {
    let mut out = Vec::new();
    let mut i = 0;
    let get = |i: &mut usize| -> f32 {
        let v = f.get(*i).copied().unwrap_or(0.0);
        *i += 1;
        v
    };
    while i + 6 <= f.len() {
        let mut c = Complex { era: get(&mut i) as u8 & 3, seed: get(&mut i) as u16, name: get(&mut i) as u16, phase: get(&mut i) as u8, year: get(&mut i) as u16, ..Default::default() };
        let n = get(&mut i) as usize;
        for _ in 0..n {
            c.outline.push([get(&mut i), get(&mut i)]);
        }
        let n = get(&mut i) as usize;
        for _ in 0..n {
            let (p, nn, w, fl) = ([get(&mut i), get(&mut i)], [get(&mut i), get(&mut i)], get(&mut i), get(&mut i) as u32);
            c.gates.push(Gate { p, n: nn, w, car: fl & 1 != 0, main: fl & 2 != 0 });
        }
        let n = get(&mut i) as usize;
        for _ in 0..n {
            c.dongs.push(([get(&mut i), get(&mut i)], get(&mut i) as u16));
        }
        let n = get(&mut i) as usize;
        for _ in 0..n {
            c.annex.push(([get(&mut i), get(&mut i)], get(&mut i) as u8));
        }
        if c.outline.len() >= 3 {
            if geom::signed_area(&c.outline) < 0.0 {
                c.outline.reverse();
            }
            out.push(c);
        }
    }
    out
}

pub fn to_flat(list: &[Complex]) -> Vec<f32> {
    let mut f = Vec::new();
    for c in list {
        f.extend_from_slice(&[c.era as f32, c.seed as f32, c.name as f32, c.phase as f32, c.year as f32, c.outline.len() as f32]);
        for p in &c.outline {
            f.extend_from_slice(p);
        }
        f.push(c.gates.len() as f32);
        for g in &c.gates {
            f.extend_from_slice(&[g.p[0], g.p[1], g.n[0], g.n[1], g.w, (g.car as u32 | (g.main as u32) << 1) as f32]);
        }
        f.push(c.dongs.len() as f32);
        for d in &c.dongs {
            f.extend_from_slice(&[d.0[0], d.0[1], d.1 as f32]);
        }
        f.push(c.annex.len() as f32);
        for a in &c.annex {
            f.extend_from_slice(&[a.0[0], a.0[1], a.1 as f32]);
        }
    }
    f
}

// ------------------------------------------------------------------------------ spatial index

/// Buildings and road segments by 32 m cell, over the areas asked for.
pub struct Index {
    bld: FastMap<(i32, i32), Vec<u32>>,
    seg: FastMap<(i32, i32), Vec<(u32, u32)>>,
}

const IX: f32 = 32.0;

fn ixk(p: P2) -> (i32, i32) {
    ((p[0] / IX).floor() as i32, (p[1] / IX).floor() as i32)
}

impl Index {
    /// The whole map (offline tool).
    pub fn new(m: &MapData) -> Index {
        Index::within(m, None)
    }

    /// Only the cells within the boxes (lo, hi) (the game: round the complexes).
    pub fn within(m: &MapData, boxes: Option<&[(P2, P2)]>) -> Index {
        let keep: Option<std::collections::HashSet<(i32, i32)>> = boxes.map(|bs| {
            let mut s = std::collections::HashSet::new();
            for (lo, hi) in bs {
                let (a, b) = (ixk(*lo), ixk(*hi));
                for z in a.1..=b.1 {
                    for x in a.0..=b.0 {
                        s.insert((x, z));
                    }
                }
            }
            s
        });
        let ok = |k: &(i32, i32)| keep.as_ref().map_or(true, |s| s.contains(k));
        let mut bld: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (i, b) in m.buildings.iter().enumerate() {
            if b.pts.len() < 3 {
                continue;
            }
            let (lo, hi) = bounds(&b.pts);
            let (a, c) = (ixk(lo), ixk(hi));
            for z in a.1..=c.1 {
                for x in a.0..=c.0 {
                    if ok(&(x, z)) {
                        bld.entry((x, z)).or_default().push(i as u32);
                    }
                }
            }
        }
        let mut seg: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
        for (ri, r) in m.roads.iter().enumerate() {
            let h = r.width * 0.5 + crate::kerb::pavement_width(r.kind) + 1.0;
            for (si, s) in r.pts.windows(2).enumerate() {
                let lo = [s[0][0].min(s[1][0]) - h, s[0][1].min(s[1][1]) - h];
                let hi = [s[0][0].max(s[1][0]) + h, s[0][1].max(s[1][1]) + h];
                let (a, c) = (ixk(lo), ixk(hi));
                if (c.0 - a.0 + 1) * (c.1 - a.1 + 1) > 4096 {
                    continue;
                }
                for z in a.1..=c.1 {
                    for x in a.0..=c.0 {
                        if ok(&(x, z)) {
                            seg.entry((x, z)).or_default().push((ri as u32, si as u32));
                        }
                    }
                }
            }
        }
        Index { bld, seg }
    }

    /// Buildings whose bounds may meet the box.
    pub fn buildings(&self, lo: P2, hi: P2) -> Vec<u32> {
        let (a, b) = (ixk(lo), ixk(hi));
        let mut v = Vec::new();
        for z in a.1..=b.1 {
            for x in a.0..=b.0 {
                if let Some(l) = self.bld.get(&(x, z)) {
                    v.extend_from_slice(l);
                }
            }
        }
        v.sort_unstable();
        v.dedup();
        v
    }

    /// Road segments (road, first point) that may come within their reach of the box.
    pub fn segments(&self, lo: P2, hi: P2) -> Vec<(u32, u32)> {
        let (a, b) = (ixk(lo), ixk(hi));
        let mut v = Vec::new();
        for z in a.1..=b.1 {
            for x in a.0..=b.0 {
                if let Some(l) = self.seg.get(&(x, z)) {
                    v.extend_from_slice(l);
                }
            }
        }
        v.sort_unstable();
        v.dedup();
        v
    }
}

pub fn bounds(p: &[P2]) -> (P2, P2) {
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for q in p {
        lo = [lo[0].min(q[0]), lo[1].min(q[1])];
        hi = [hi[0].max(q[0]), hi[1].max(q[1])];
    }
    (lo, hi)
}

/// Distance from p to a polygon's edges (0 inside).
pub fn poly_dist(p: P2, poly: &[P2]) -> f32 {
    if geom::point_in_polygon(p, poly) {
        return 0.0;
    }
    edge_dist(p, poly)
}

/// Distance from p to a polygon's edges.
pub fn edge_dist(p: P2, poly: &[P2]) -> f32 {
    let n = poly.len();
    let mut d = f32::MAX;
    for i in 0..n {
        let q = geom::closest_on_segment(p, poly[i], poly[(i + 1) % n]).0;
        d = d.min(geom::dist2(p, q));
    }
    d.sqrt()
}

/// A through road: the fence of a complex stands back from its carriageway and pavement, and no
/// complex spans one.
pub fn through(kind: u8) -> bool {
    matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::BUS)
}

fn public(kind: u8) -> bool {
    through(kind) || kind & !ONEWAY == road::RESIDENTIAL
}

fn seg_cross(a: P2, b: P2, c: P2, d: P2) -> Option<f32> {
    let r = [b[0] - a[0], b[1] - a[1]];
    let s = [d[0] - c[0], d[1] - c[1]];
    let den = r[0] * s[1] - r[1] * s[0];
    if den.abs() < 1e-9 {
        return None;
    }
    let t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
    let u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    if (0.0..=1.0).contains(&t) && (0.0..=1.0).contains(&u) {
        Some(t)
    } else {
        None
    }
}

// --------------------------------------------------------------------------------- detection

/// A `landuse=residential` outline from OpenStreetMap.
#[derive(Clone, Debug, Default)]
pub struct LandPoly {
    pub pts: Vec<P2>,
    pub named: bool,
    pub year: u16,
    /// Tagged or named as apartments.
    pub apt: bool,
    /// The phase in its name (N단지, N차), 0 for none.
    pub phase: u8,
}

/// What the offline tool knows besides the tiles.
#[derive(Default)]
pub struct Inputs {
    pub polys: Vec<LandPoly>,
    /// OSM building=apartments: centre, completion year (0 unknown), storeys (0 unknown).
    pub apts: Vec<(P2, u16, u8)>,
}

/// Counts for the report.
#[derive(Default, Debug, Clone, Copy)]
pub struct Stats {
    pub blocks: usize,
    pub from_osm: usize,
    pub from_cluster: usize,
    pub dongs: usize,
    pub annex: usize,
    pub dated: usize,
}

/// How many fictional complex names there are (docs/brand-bible.md; web/src/render/complexes.ts).
pub const NAMES: u16 = 24;

/// First name of the era's set of eight.
pub fn name_set(e: u8) -> u16 {
    match e {
        era::SLAB | era::CORRIDOR => 0,
        era::PANEL => 8,
        _ => 16,
    }
}

/// Find the complexes of a map (offline).
pub fn detect(m: &MapData, inp: &Inputs) -> (Vec<Complex>, Stats) {
    let ix = Index::new(m);
    let mut st = Stats::default();
    let n = m.buildings.len();
    let cen: Vec<P2> = m.buildings.iter().map(|b| if b.pts.len() >= 3 { geom::centroid(&b.pts) } else { [f32::MAX; 2] }).collect();
    let area: Vec<f32> = m.buildings.iter().map(|b| if b.pts.len() >= 3 { geom::signed_area(&b.pts).abs() } else { 0.0 }).collect();
    // OSM apartments evidence and years per building (the OSM centre inside, or within 6 m).
    let mut year = vec![0u16; n];
    let mut osm_apt = vec![false; n];
    for &(p, y, _) in &inp.apts {
        let lo = [p[0] - 6.0, p[1] - 6.0];
        let hi = [p[0] + 6.0, p[1] + 6.0];
        for bi in ix.buildings(lo, hi) {
            let b = &m.buildings[bi as usize];
            if poly_dist(p, &b.pts) < 6.0 {
                osm_apt[bi as usize] = true;
                if y > 0 {
                    year[bi as usize] = y;
                }
            }
        }
    }
    // Blocks: apartment kind, or OSM apartments of six storeys and more without shops.
    let block: Vec<bool> = m
        .buildings
        .iter()
        .enumerate()
        .map(|(i, b)| is_block(b) || (osm_apt[i] && b.pts.len() >= 3 && !b.shop && (b.kind == kind::RESIDENTIAL || b.kind == kind::OTHER) && levels(b) >= 6.0))
        .collect();
    st.blocks = block.iter().filter(|&&b| b).count();
    let mut taken = vec![false; n];
    let mut out: Vec<Complex> = Vec::new();
    let mut outlines: Vec<Vec<P2>> = Vec::new();

    // 1. OSM outlines, smallest first (a 1단지 inside a whole estate's outline goes first).
    let mut order: Vec<usize> = (0..inp.polys.len()).collect();
    let pa: Vec<f32> = inp.polys.iter().map(|p| geom::signed_area(&p.pts).abs()).collect();
    order.sort_by(|&a, &b| pa[a].partial_cmp(&pa[b]).unwrap());
    for pi in order {
        let lp = &inp.polys[pi];
        if lp.pts.len() < 3 || pa[pi] < 2000.0 || pa[pi] > 400_000.0 {
            continue;
        }
        let (lo, hi) = bounds(&lp.pts);
        let inside: Vec<u32> = ix.buildings(lo, hi).into_iter().filter(|&bi| !taken[bi as usize] && cen[bi as usize][0] < f32::MAX && geom::point_in_polygon(cen[bi as usize], &lp.pts)).collect();
        let members: Vec<u32> = inside.iter().copied().filter(|&bi| block[bi as usize]).collect();
        if members.len() < if lp.named || lp.apt { 2 } else { 3 } {
            continue;
        }
        // A neighbourhood outline round villas and houses is not a complex.
        let low = inside.iter().filter(|&&bi| !block[bi as usize] && area[bi as usize] >= 150.0 && levels(&m.buildings[bi as usize]) <= 5.0).count();
        if low > (members.len() / 2).max(3) {
            continue;
        }
        let fp: f32 = members.iter().map(|&bi| area[bi as usize]).sum();
        if fp / pa[pi] < 0.035 {
            continue;
        }
        let Some(c) = build(m, &ix, &lp.pts, &members, &block, &taken, &outlines, false, &cen, &area) else { continue };
        let mut c = c;
        c.year = if lp.year > 0 { lp.year } else { median_year(&c, m, &ix, &year) };
        c.phase = lp.phase;
        finish(&mut c, m, &ix);
        mark(&c, m, &ix, &mut taken);
        outlines.push(c.outline.clone());
        st.from_osm += 1;
        out.push(c);
    }

    // 2. Clusters of the blocks left: linked within 35 m edge to edge, no through or residential
    // road between them; three blocks and more.
    let free: Vec<u32> = (0..n as u32).filter(|&i| block[i as usize] && !taken[i as usize]).collect();
    let mut parent: Vec<usize> = (0..free.len()).collect();
    fn find(p: &mut [usize], i: usize) -> usize {
        let mut r = i;
        while p[r] != r {
            r = p[r];
        }
        let mut k = i;
        while p[k] != r {
            let nx = p[k];
            p[k] = r;
            k = nx;
        }
        r
    }
    let pos: FastMap<u32, usize> = free.iter().enumerate().map(|(k, &bi)| (bi, k)).collect();
    for (k, &bi) in free.iter().enumerate() {
        let b = &m.buildings[bi as usize];
        let (lo, hi) = bounds(&b.pts);
        for bj in ix.buildings([lo[0] - 36.0, lo[1] - 36.0], [hi[0] + 36.0, hi[1] + 36.0]) {
            let Some(&kj) = pos.get(&bj) else { continue };
            if kj <= k {
                continue;
            }
            let o = &m.buildings[bj as usize];
            let (la, lb) = (levels(b), levels(o));
            if la.max(lb) > la.min(lb) * 2.6 {
                continue;
            }
            let (d, pa_, pb_) = poly_gap(&b.pts, &o.pts);
            if d > 35.0 {
                continue;
            }
            if crosses_road(m, &ix, pa_, pb_, public) {
                continue;
            }
            let (ra, rb) = (find(&mut parent, k), find(&mut parent, kj));
            if ra != rb {
                parent[ra] = rb;
            }
        }
    }
    let mut groups: FastMap<usize, Vec<u32>> = FastMap::default();
    for k in 0..free.len() {
        let r = find(&mut parent, k);
        groups.entry(r).or_default().push(free[k]);
    }
    let mut gl: Vec<Vec<u32>> = groups.into_values().filter(|g| g.len() >= 3).collect();
    for g in gl.iter_mut() {
        g.sort_unstable();
    }
    gl.sort();
    for g in gl {
        // the hull of the blocks widened by 12 m
        let mut pts = Vec::new();
        for &bi in &g {
            for p in &m.buildings[bi as usize].pts {
                for k in 0..8 {
                    let a = k as f32 * std::f32::consts::FRAC_PI_4;
                    pts.push([p[0] + a.cos() * 12.0, p[1] + a.sin() * 12.0]);
                }
            }
        }
        let hull = convex_hull(&pts);
        let Some(mut c) = build(m, &ix, &hull, &g, &block, &taken, &outlines, true, &cen, &area) else { continue };
        if c.dongs.len() < 3 {
            continue;
        }
        c.year = median_year(&c, m, &ix, &year);
        finish(&mut c, m, &ix);
        mark(&c, m, &ix, &mut taken);
        outlines.push(c.outline.clone());
        st.from_cluster += 1;
        out.push(c);
    }

    // Names: a draw per complex; two complexes within 700 m never share a name unless the
    // OSM names give them phases.
    // The names come in three sets of eight, by era: plain words for the old slabs, 'town' and
    // 'park' names for the 1990s-2000s, coined foreign-sounding brands for the new towers.
    for i in 0..out.len() {
        let ci = geom::centroid(&out[i].outline);
        let set = name_set(out[i].era);
        let mut k = (hash(out[i].seed as u32 ^ 0x6e61) % 8) as u16;
        for _ in 0..8 {
            let clash = out[..i].iter().any(|o| o.name == set + k && o.phase == 0 && out[i].phase == 0 && geom::dist2(geom::centroid(&o.outline), ci) < 700.0 * 700.0);
            if !clash {
                break;
            }
            k = (k + 1) % 8;
        }
        out[i].name = set + k;
    }
    for c in &out {
        st.dongs += c.dongs.len();
        st.annex += c.annex.len();
        st.dated += (c.year > 0) as usize;
    }
    (out, st)
}

fn median_year(c: &Complex, m: &MapData, ix: &Index, year: &[u16]) -> u16 {
    let mut ys: Vec<u16> = c.dongs.iter().filter_map(|d| match_at(m, ix, d.0).map(|bi| year[bi as usize])).filter(|&y| y > 0).collect();
    if ys.is_empty() {
        return 0;
    }
    ys.sort_unstable();
    ys[ys.len() / 2]
}

/// The building whose centroid is within 4 m of p (nearest).
pub fn match_at(m: &MapData, ix: &Index, p: P2) -> Option<u32> {
    let mut best = None;
    let mut bd = 16.0;
    for bi in ix.buildings([p[0] - 4.0, p[1] - 4.0], [p[0] + 4.0, p[1] + 4.0]) {
        let b = &m.buildings[bi as usize];
        let d = geom::dist2(geom::centroid(&b.pts), p);
        if d < bd {
            bd = d;
            best = Some(bi);
        }
    }
    best
}

fn mark(c: &Complex, m: &MapData, ix: &Index, taken: &mut [bool]) {
    for d in &c.dongs {
        if let Some(bi) = match_at(m, ix, d.0) {
            taken[bi as usize] = true;
        }
    }
    for a in &c.annex {
        if let Some(bi) = match_at(m, ix, a.0) {
            taken[bi as usize] = true;
        }
    }
}

/// Nearest points of two polygons and their distance (0 if they overlap at a vertex).
fn poly_gap(a: &[P2], b: &[P2]) -> (f32, P2, P2) {
    let mut best = (f32::MAX, a[0], b[0]);
    for (p, q) in [(a, b), (b, a)] {
        for &v in p {
            for i in 0..q.len() {
                let c = geom::closest_on_segment(v, q[i], q[(i + 1) % q.len()]).0;
                let d = geom::dist2(v, c);
                if d < best.0 {
                    best = if std::ptr::eq(p, a) { (d, v, c) } else { (d, c, v) };
                }
            }
        }
    }
    (best.0.sqrt(), best.1, best.2)
}

fn crosses_road(m: &MapData, ix: &Index, a: P2, b: P2, which: fn(u8) -> bool) -> bool {
    let lo = [a[0].min(b[0]), a[1].min(b[1])];
    let hi = [a[0].max(b[0]), a[1].max(b[1])];
    for (ri, si) in ix.segments(lo, hi) {
        let r = &m.roads[ri as usize];
        if !which(r.kind) || r.width < 4.0 {
            continue;
        }
        let s = si as usize;
        if seg_cross(a, b, r.pts[s], r.pts[s + 1]).is_some() {
            return true;
        }
    }
    false
}

pub fn convex_hull(pts: &[P2]) -> Vec<P2> {
    let mut p: Vec<P2> = pts.to_vec();
    p.sort_by(|a, b| a[0].partial_cmp(&b[0]).unwrap().then(a[1].partial_cmp(&b[1]).unwrap()));
    p.dedup();
    if p.len() < 3 {
        return p;
    }
    let cross = |o: P2, a: P2, b: P2| (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    let mut lower: Vec<P2> = Vec::new();
    for &q in &p {
        while lower.len() >= 2 && cross(lower[lower.len() - 2], lower[lower.len() - 1], q) <= 0.0 {
            lower.pop();
        }
        lower.push(q);
    }
    let mut upper: Vec<P2> = Vec::new();
    for &q in p.iter().rev() {
        while upper.len() >= 2 && cross(upper[upper.len() - 2], upper[upper.len() - 1], q) <= 0.0 {
            upper.pop();
        }
        upper.push(q);
    }
    lower.pop();
    upper.pop();
    lower.extend(upper);
    lower
}

/// Raster of a site (cell `CARVE` m).
pub struct Grid {
    pub x0: f32,
    pub z0: f32,
    pub w: usize,
    pub h: usize,
    pub cell: f32,
    pub v: Vec<u8>,
}

impl Grid {
    pub fn new(lo: P2, hi: P2, cell: f32, pad: f32) -> Grid {
        let x0 = lo[0] - pad;
        let z0 = lo[1] - pad;
        let w = ((hi[0] + pad - x0) / cell).ceil().max(1.0) as usize;
        let h = ((hi[1] + pad - z0) / cell).ceil().max(1.0) as usize;
        Grid { x0, z0, w, h, cell, v: vec![0; w * h] }
    }
    pub fn centre(&self, i: usize, j: usize) -> P2 {
        [self.x0 + (i as f32 + 0.5) * self.cell, self.z0 + (j as f32 + 0.5) * self.cell]
    }
    pub fn at(&self, p: P2) -> Option<usize> {
        let i = ((p[0] - self.x0) / self.cell).floor();
        let j = ((p[1] - self.z0) / self.cell).floor();
        if i < 0.0 || j < 0.0 || i >= self.w as f32 || j >= self.h as f32 {
            return None;
        }
        Some(j as usize * self.w + i as usize)
    }
    /// Cells within the box (inclusive index ranges).
    pub fn range(&self, lo: P2, hi: P2) -> (usize, usize, usize, usize) {
        let i0 = (((lo[0] - self.x0) / self.cell).floor().max(0.0) as usize).min(self.w - 1);
        let i1 = (((hi[0] - self.x0) / self.cell).floor().max(0.0) as usize).min(self.w - 1);
        let j0 = (((lo[1] - self.z0) / self.cell).floor().max(0.0) as usize).min(self.h - 1);
        let j1 = (((hi[1] - self.z0) / self.cell).floor().max(0.0) as usize).min(self.h - 1);
        (i0, i1, j0, j1)
    }
    /// Mark with `val` every cell whose centre is within `r` of segment a-b.
    pub fn stroke(&mut self, a: P2, b: P2, r: f32, val: u8) {
        let lo = [a[0].min(b[0]) - r, a[1].min(b[1]) - r];
        let hi = [a[0].max(b[0]) + r, a[1].max(b[1]) + r];
        let (i0, i1, j0, j1) = self.range(lo, hi);
        for j in j0..=j1 {
            for i in i0..=i1 {
                let c = self.centre(i, j);
                if geom::dist2(geom::closest_on_segment(c, a, b).0, c) <= r * r {
                    self.v[j * self.w + i] = val;
                }
            }
        }
    }
    /// Mark with `val` every cell whose centre is inside the polygon or within `r` of it.
    pub fn fill(&mut self, poly: &[P2], r: f32, val: u8) {
        let (lo, hi) = bounds(poly);
        let (i0, i1, j0, j1) = self.range([lo[0] - r, lo[1] - r], [hi[0] + r, hi[1] + r]);
        for j in j0..=j1 {
            for i in i0..=i1 {
                let c = self.centre(i, j);
                if geom::point_in_polygon(c, poly) || (r > 0.0 && edge_dist(c, poly) <= r) {
                    self.v[j * self.w + i] = val;
                }
            }
        }
    }
}

const CARVE: f32 = 1.5;

/// The site of a complex from a starting outline: cut back from the through roads (and from the
/// residential ones too when `cluster`), from buildings that are not its own and from complexes
/// found before; the piece holding most of its blocks, traced and simplified.
#[allow(clippy::too_many_arguments)]
fn build(m: &MapData, ix: &Index, region: &[P2], members: &[u32], block: &[bool], taken: &[bool], before: &[Vec<P2>], cluster: bool, cen: &[P2], area: &[f32]) -> Option<Complex> {
    let (lo, hi) = bounds(region);
    if (hi[0] - lo[0]) * (hi[1] - lo[1]) > 2.5e6 {
        return None;
    }
    let mut g = Grid::new(lo, hi, CARVE, 3.0);
    g.fill(region, 0.0, 1);
    // through roads (and residential streets for clusters): carriageway, pavement and a margin
    for (ri, si) in ix.segments(lo, hi) {
        let r = &m.roads[ri as usize];
        let k = r.kind & !ONEWAY;
        let cut = through(k) || (cluster && k == road::RESIDENTIAL && r.width >= 5.0);
        if !cut {
            continue;
        }
        let s = si as usize;
        g.stroke(r.pts[s], r.pts[s + 1], r.width * 0.5 + crate::kerb::pavement_width(r.kind) + 0.8, 0);
    }
    // complexes found before
    for o in before {
        let (a, b) = bounds(o);
        if a[0] > hi[0] || b[0] < lo[0] || a[1] > hi[1] || b[1] < lo[1] {
            continue;
        }
        g.fill(o, 1.0, 0);
    }
    // other buildings: small low ones inside are the complex's (annex), the rest are cut out
    let is_member: std::collections::HashSet<u32> = members.iter().copied().collect();
    let mut annex = Vec::new();
    for bi in ix.buildings(lo, hi) {
        if is_member.contains(&bi) {
            continue;
        }
        let b = &m.buildings[bi as usize];
        let c = cen[bi as usize];
        if c[0] == f32::MAX {
            continue;
        }
        let a = area[bi as usize];
        let lv = levels(b);
        let small = !block[bi as usize] && !taken[bi as usize] && a < 700.0 && lv <= 3.0 && b.kind != kind::INDUSTRIAL;
        if small && geom::point_in_polygon(c, region) {
            annex.push(bi);
            continue;
        }
        g.fill(&b.pts, 1.0, 0);
    }
    // keep the members' footprints in
    for &bi in members {
        g.fill(&m.buildings[bi as usize].pts, 0.0, 1);
    }
    // the connected piece with most member centroids
    let comp = components(&g);
    let mut score: FastMap<u32, (usize, usize)> = FastMap::default();
    for (k, &c) in comp.iter().enumerate() {
        if c > 0 {
            score.entry(c).or_default().1 += 1;
        }
        let _ = k;
    }
    for &bi in members {
        if let Some(k) = g.at(cen[bi as usize]) {
            if comp[k] > 0 {
                score.entry(comp[k]).or_default().0 += 1;
            }
        }
    }
    let best = score.iter().max_by_key(|(_, v)| (v.0, v.1))?.0;
    let best = *best;
    for k in 0..g.v.len() {
        g.v[k] = (comp[k] == best) as u8;
    }
    let mut outline = trace(&g)?;
    outline = simplify_closed(&outline, 1.6);
    if outline.len() < 3 {
        return None;
    }
    if geom::signed_area(&outline) < 0.0 {
        outline.reverse();
    }
    let site = geom::signed_area(&outline);
    if site < 1500.0 {
        return None;
    }
    let mut c = Complex { outline, ..Default::default() };
    for &bi in members {
        let p = cen[bi as usize];
        if geom::point_in_polygon(p, &c.outline) {
            c.dongs.push((p, 0));
        }
    }
    if c.dongs.len() < 2 {
        return None;
    }
    for bi in annex {
        let p = cen[bi as usize];
        if geom::point_in_polygon(p, &c.outline) {
            c.annex.push((p, role::NONE));
        }
    }
    let cc = geom::centroid(&c.outline);
    c.seed = (hash((cc[0].round() as i32 as u32).wrapping_mul(2_654_435_761) ^ (cc[1].round() as i32 as u32)) & 0xffff) as u16;
    Some(c)
}

/// 4-connected components of the set cells (0 = unset).
fn components(g: &Grid) -> Vec<u32> {
    let mut comp = vec![0u32; g.v.len()];
    let mut next = 0;
    let mut stack = Vec::new();
    for s in 0..g.v.len() {
        if g.v[s] == 0 || comp[s] != 0 {
            continue;
        }
        next += 1;
        comp[s] = next;
        stack.push(s);
        while let Some(k) = stack.pop() {
            let (i, j) = (k % g.w, k / g.w);
            let mut go = |q: usize| {
                if g.v[q] != 0 && comp[q] == 0 {
                    comp[q] = next;
                    stack.push(q);
                }
            };
            if i > 0 {
                go(k - 1);
            }
            if i + 1 < g.w {
                go(k + 1);
            }
            if j > 0 {
                go(k - g.w);
            }
            if j + 1 < g.h {
                go(k + g.w);
            }
        }
    }
    comp
}

/// The outer boundary of the set cells along cell edges (the longest loop).
fn trace(g: &Grid) -> Option<Vec<P2>> {
    // directed edges between lattice points (i, j), set cells on the left
    let set = |i: i64, j: i64| i >= 0 && j >= 0 && (i as usize) < g.w && (j as usize) < g.h && g.v[j as usize * g.w + i as usize] != 0;
    let mut next: FastMap<(i64, i64), Vec<(i64, i64)>> = FastMap::default();
    for j in 0..g.h as i64 {
        for i in 0..g.w as i64 {
            if !set(i, j) {
                continue;
            }
            // (z grows "up" in the CCW convention: left of a->b is the cell)
            if !set(i, j - 1) {
                next.entry((i, j)).or_default().push((i + 1, j));
            }
            if !set(i + 1, j) {
                next.entry((i + 1, j)).or_default().push((i + 1, j + 1));
            }
            if !set(i, j + 1) {
                next.entry((i + 1, j + 1)).or_default().push((i, j + 1));
            }
            if !set(i - 1, j) {
                next.entry((i, j + 1)).or_default().push((i, j));
            }
        }
    }
    let mut best: Vec<(i64, i64)> = Vec::new();
    let mut keys: Vec<(i64, i64)> = next.keys().copied().collect();
    keys.sort_unstable();
    for k in keys {
        while let Some(first) = next.get_mut(&k).and_then(|v| v.pop()) {
            let mut lp = vec![k];
            let mut cur = first;
            let mut guard = 0;
            while cur != k && guard < 2_000_000 {
                lp.push(cur);
                cur = match next.get_mut(&cur).and_then(|v| v.pop()) {
                    Some(c) => c,
                    None => break,
                };
                guard += 1;
            }
            if cur == k && lp.len() > best.len() {
                best = lp;
            }
        }
    }
    if best.len() < 4 {
        return None;
    }
    Some(best.iter().map(|&(i, j)| [g.x0 + i as f32 * g.cell, g.z0 + j as f32 * g.cell]).collect())
}

/// Douglas-Peucker on a closed ring.
pub fn simplify_closed(p: &[P2], tol: f32) -> Vec<P2> {
    let n = p.len();
    if n < 4 {
        return p.to_vec();
    }
    // split at the two points farthest apart
    let a = 0;
    let mut b = 0;
    let mut bd = 0.0;
    for (i, q) in p.iter().enumerate() {
        let d = geom::dist2(p[a], *q);
        if d > bd {
            bd = d;
            b = i;
        }
    }
    let mut keep = vec![false; n];
    keep[a] = true;
    keep[b] = true;
    fn dp(p: &[P2], idx: &[usize], tol: f32, keep: &mut [bool]) {
        if idx.len() < 3 {
            return;
        }
        let (s, e) = (p[idx[0]], p[*idx.last().unwrap()]);
        let mut far = 0;
        let mut fd = 0.0;
        for (k, &i) in idx.iter().enumerate().skip(1).take(idx.len() - 2) {
            let d = geom::dist2(geom::closest_on_segment(p[i], s, e).0, p[i]);
            if d > fd {
                fd = d;
                far = k;
            }
        }
        if fd > tol * tol {
            keep[idx[far]] = true;
            dp(p, &idx[..=far], tol, keep);
            dp(p, &idx[far..], tol, keep);
        }
    }
    let first: Vec<usize> = (a..=b).collect();
    let second: Vec<usize> = (b..n).chain(std::iter::once(0)).collect();
    dp(p, &first, tol, &mut keep);
    dp(p, &second, tol, &mut keep);
    (0..n).filter(|&i| keep[i]).map(|i| p[i]).collect()
}

/// Gates, era, numbers and the roles of the small buildings, once the outline is known.
fn finish(c: &mut Complex, m: &MapData, ix: &Index) {
    let (lo, hi) = bounds(&c.outline);
    let n = c.outline.len();
    // Where roads and paths cross the outline.
    let mut gates: Vec<(Gate, f32)> = Vec::new();
    for (ri, si) in ix.segments([lo[0] - 2.0, lo[1] - 2.0], [hi[0] + 2.0, hi[1] + 2.0]) {
        let r = &m.roads[ri as usize];
        let k = r.kind & !ONEWAY;
        if through(k) {
            continue;
        }
        let s = si as usize;
        let (a, b) = (r.pts[s], r.pts[s + 1]);
        for e in 0..n {
            let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
            if let Some(t) = seg_cross(a, b, p, q) {
                let x = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                let l = geom::dist2(a, b).sqrt().max(1e-3);
                let mut d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                if !geom::point_in_polygon([x[0] + d[0] * 1.5, x[1] + d[1] * 1.5], &c.outline) {
                    d = [-d[0], -d[1]];
                }
                let car = matches!(k, road::RESIDENTIAL | road::SERVICE);
                let w = (r.width + 1.5).max(if car { 6.0 } else { 3.0 });
                // a car gate scores by width and by a street close outside it
                let outside = [x[0] - d[0] * 12.0, x[1] - d[1] * 12.0];
                let near_street = street_dist(m, ix, outside) < 14.0;
                let score = if car { 10.0 + r.width + if near_street { 20.0 } else { 0.0 } } else { r.width };
                if gates.iter().any(|(g, _)| geom::dist2(g.p, x) < 36.0) {
                    continue;
                }
                gates.push((Gate { p: x, n: d, w, car, main: false }, score));
            }
        }
    }
    // No road in: the main gate where the outline comes nearest a street.
    if !gates.iter().any(|(g, _)| g.car) {
        let mut best: Option<(f32, P2, P2)> = None;
        for e in 0..n {
            let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
            let l = geom::dist2(p, q).sqrt();
            if l < 9.0 {
                continue;
            }
            let steps = (l / 3.0) as usize;
            for k in 1..steps {
                let t = k as f32 / steps as f32;
                let x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
                if (t * l) < 4.0 || ((1.0 - t) * l) < 4.0 {
                    continue;
                }
                let d = street_dist(m, ix, x);
                if best.map_or(true, |b| d < b.0) {
                    // inward normal of a CCW ring: (-dz, dx)
                    let nn = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
                    best = Some((d, x, nn));
                }
            }
        }
        if let Some((d, x, nn)) = best {
            if d < 60.0 {
                gates.push((Gate { p: x, n: nn, w: 7.0, car: true, main: false }, 0.0));
            }
        }
    }
    gates.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    if let Some(gm) = gates.iter_mut().find(|g| g.0.car) {
        gm.0.main = true;
    }
    // A footpath gate or two towards other streets, 60 m from the others.
    let mut extra = 0;
    for e in 0..n {
        if gates.len() >= 4 || extra >= 2 {
            break;
        }
        let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
        let l = geom::dist2(p, q).sqrt();
        if l < 12.0 {
            continue;
        }
        let x = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
        if street_dist(m, ix, x) > 9.0 || gates.iter().any(|g| geom::dist2(g.0.p, x) < 60.0 * 60.0) {
            continue;
        }
        let nn = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
        gates.push((Gate { p: x, n: nn, w: 3.0, car: false, main: false }, 0.0));
        extra += 1;
    }
    c.gates = gates.into_iter().map(|g| g.0).collect();

    // Era: the year, else the blocks' shapes (majority).
    let blds: Vec<u32> = c.dongs.iter().filter_map(|d| match_at(m, ix, d.0)).collect();
    let depth: Vec<f32> = blds.iter().map(|&bi| obb(&m.buildings[bi as usize].pts).1).collect();
    let mut ds = depth.clone();
    ds.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let narrow = ds.get(ds.len() / 2).copied().unwrap_or(14.0) <= 11.5;
    let r = hash(c.seed as u32 ^ 0xe7a) & 0xff;
    c.era = if c.year > 0 {
        year_era(c.year, narrow, r)
    } else {
        let mut votes = [0usize; 4];
        for &bi in &blds {
            votes[shape_era(&m.buildings[bi as usize]) as usize] += 1;
        }
        // corridor blocks count as slabs, the complex's draw decides
        votes[era::SLAB as usize] += votes[era::CORRIDOR as usize];
        votes[era::CORRIDOR as usize] = 0;
        let e = (0..4).max_by_key(|&k| (votes[k], 3 - k)).unwrap() as u8;
        if e == era::SLAB && narrow && r < 110 {
            era::CORRIDOR
        } else {
            e
        }
    };

    // Numbers: 101 nearest the main gate, then on by distance.
    let g0 = c.gates.iter().find(|g| g.main).map(|g| g.p).unwrap_or_else(|| geom::centroid(&c.outline));
    let mut ord: Vec<usize> = (0..c.dongs.len()).collect();
    ord.sort_by(|&a, &b| geom::dist2(c.dongs[a].0, g0).partial_cmp(&geom::dist2(c.dongs[b].0, g0)).unwrap());
    for (k, &i) in ord.iter().enumerate() {
        c.dongs[i].1 = 101 + k as u16;
    }
    c.dongs.sort_by_key(|d| d.1);

    // Roles of the small buildings: huts by the gates are the guards', the biggest low ones the
    // shops (by the main gate or a street) and the nursery, then the office and the seniors' room.
    let mut ann: Vec<(usize, f32, f32, u32)> = c
        .annex
        .iter()
        .enumerate()
        .filter_map(|(k, a)| match_at(m, ix, a.0).map(|bi| (k, geom::signed_area(&m.buildings[bi as usize].pts).abs(), geom::dist2(a.0, g0).sqrt(), bi)))
        .collect();
    ann.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    let mut office = false;
    let mut nursery = false;
    for &(k, a, dg, bi) in &ann {
        let p = c.annex[k].0;
        let near_gate = c.gates.iter().any(|g| geom::dist2(g.p, p) < 18.0 * 18.0);
        let rr = hash(bi ^ c.seed as u32) & 0xff;
        let role = if a < 40.0 {
            if near_gate || rr < 140 { role::GUARD } else { role::RECYCLE }
        } else if a < 150.0 {
            if !office {
                office = true;
                role::OFFICE
            } else {
                role::SENIOR
            }
        } else if dg < 60.0 || street_dist(m, ix, p) < 20.0 {
            role::SHOPS
        } else if !nursery {
            nursery = true;
            role::NURSERY
        } else if !office {
            office = true;
            role::OFFICE
        } else {
            role::SHOPS
        };
        c.annex[k].1 = role;
    }
    c.annex.retain(|a| a.1 != role::NONE);
}

/// Distance to the nearest street edge (through or residential carriageway).
fn street_dist(m: &MapData, ix: &Index, p: P2) -> f32 {
    let mut best = f32::MAX;
    for (ri, si) in ix.segments([p[0] - 64.0, p[1] - 64.0], [p[0] + 64.0, p[1] + 64.0]) {
        let r = &m.roads[ri as usize];
        if !public(r.kind) {
            continue;
        }
        let s = si as usize;
        let q = geom::closest_on_segment(p, r.pts[s], r.pts[s + 1]).0;
        best = best.min(geom::dist2(p, q).sqrt() - r.width * 0.5);
    }
    best
}

// ------------------------------------------------------------------------------------ fences

/// One straight stretch of fence.
#[derive(Clone, Copy, Debug)]
pub struct Fence {
    pub a: P2,
    pub b: P2,
}

/// The fence of a complex: the outline, open at the gates, wherever a road or path crosses it
/// (its width and a metre each side), and where a building wall stands on the line (the wall is
/// the boundary there). Pieces under 1.2 m are dropped.
pub fn fences(m: &MapData, ix: &Index, c: &Complex) -> Vec<Fence> {
    let n = c.outline.len();
    let (lo, hi) = bounds(&c.outline);
    let segs = ix.segments([lo[0] - 2.0, lo[1] - 2.0], [hi[0] + 2.0, hi[1] + 2.0]);
    let blds = ix.buildings([lo[0] - 2.0, lo[1] - 2.0], [hi[0] + 2.0, hi[1] + 2.0]);
    let mut out = Vec::new();
    for e in 0..n {
        let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
        let l = geom::dist2(p, q).sqrt();
        if l < 0.5 {
            continue;
        }
        let d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        // open intervals along the edge (t in metres)
        let mut open: Vec<(f32, f32)> = Vec::new();
        for g in &c.gates {
            let rel = [g.p[0] - p[0], g.p[1] - p[1]];
            let t = rel[0] * d[0] + rel[1] * d[1];
            let off = (rel[0] * d[1] - rel[1] * d[0]).abs();
            if off < 2.0 && t > -g.w && t < l + g.w {
                open.push((t - g.w * 0.5, t + g.w * 0.5));
            }
        }
        for &(ri, si) in &segs {
            let r = &m.roads[ri as usize];
            let s = si as usize;
            let (a, b) = (r.pts[s], r.pts[s + 1]);
            let hw = r.width * 0.5 + crate::kerb::pavement_width(r.kind) + 1.0;
            // where the road's band covers the edge
            if let Some(t) = seg_cross(p, q, a, b) {
                let rl = geom::dist2(a, b).sqrt().max(1e-3);
                let rd = [(b[0] - a[0]) / rl, (b[1] - a[1]) / rl];
                let sin = (d[0] * rd[1] - d[1] * rd[0]).abs().max(0.25);
                let half = hw / sin;
                open.push((t * l - half, t * l + half));
            } else {
                // a road running along the edge, its band over the line
                for (k, x) in [p, q].iter().enumerate() {
                    if geom::dist2(geom::closest_on_segment(*x, a, b).0, *x) < hw * hw {
                        let t = if k == 0 { 0.0 } else { l };
                        open.push((t - 1.0, t + 1.0));
                    }
                }
                let mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
                let (cp, t) = geom::closest_on_segment(mid, p, q);
                if geom::dist2(cp, mid) < hw * hw {
                    let rl = geom::dist2(a, b).sqrt();
                    open.push((t * l - rl * 0.5 - hw, t * l + rl * 0.5 + hw));
                }
            }
        }
        // any carriageway band over the line, crossing it at a shallow angle or running along it:
        // sample every half metre against the roads whose band reaches the edge
        let (elo, ehi) = ([p[0].min(q[0]), p[1].min(q[1])], [p[0].max(q[0]), p[1].max(q[1])]);
        let near: Vec<(P2, P2, f32)> = segs
            .iter()
            .filter_map(|&(ri, si)| {
                let r = &m.roads[ri as usize];
                let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
                let hw = r.width * 0.5 + crate::kerb::pavement_width(r.kind) + 0.6;
                let hit = a[0].min(b[0]) - hw <= ehi[0] && a[0].max(b[0]) + hw >= elo[0] && a[1].min(b[1]) - hw <= ehi[1] && a[1].max(b[1]) + hw >= elo[1];
                hit.then_some((a, b, hw))
            })
            .collect();
        if !near.is_empty() {
            let steps = (l / 0.5).ceil().max(1.0) as usize;
            let mut from: Option<f32> = None;
            for k in 0..=steps {
                let t = l * k as f32 / steps as f32;
                let x = [p[0] + d[0] * t, p[1] + d[1] * t];
                let on = near.iter().any(|&(a, b, hw)| geom::dist2(geom::closest_on_segment(x, a, b).0, x) < hw * hw);
                match (on, from) {
                    (true, None) => from = Some(t),
                    (false, Some(t0)) => {
                        open.push((t0 - 0.5, t + 0.5));
                        from = None;
                    }
                    _ => {}
                }
            }
            if let Some(t0) = from {
                open.push((t0 - 0.5, l + 1.0));
            }
        }
        // building walls on the line: sample every metre
        let steps = (l / 1.0).ceil().max(1.0) as usize;
        let mut wall_from: Option<f32> = None;
        for k in 0..=steps {
            let t = l * k as f32 / steps as f32;
            let x = [p[0] + d[0] * t, p[1] + d[1] * t];
            let on = blds.iter().any(|&bi| {
                let b = &m.buildings[bi as usize];
                b.pts.len() >= 3 && poly_dist(x, &b.pts) < 0.9
            });
            match (on, wall_from) {
                (true, None) => wall_from = Some(t),
                (false, Some(t0)) => {
                    open.push((t0 - 0.3, t + 0.3));
                    wall_from = None;
                }
                _ => {}
            }
        }
        if let Some(t0) = wall_from {
            open.push((t0 - 0.3, l + 1.0));
        }
        open.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
        let mut t = 0.0;
        for (a, b) in open {
            if a > t + 1.2 {
                out.push(Fence { a: [p[0] + d[0] * t, p[1] + d[1] * t], b: [p[0] + d[0] * a.min(l), p[1] + d[1] * a.min(l)] });
            }
            t = t.max(b);
            if t >= l {
                break;
            }
        }
        if l > t + 1.2 {
            out.push(Fence { a: [p[0] + d[0] * t, p[1] + d[1] * t], b: q });
        }
    }
    out
}

/// Collision boxes of the fences (one per stretch: they are straight already), as obstacles.
pub fn fence_boxes(f: &[Fence], height: f32) -> Vec<([P2; 4], f32)> {
    f.iter().filter_map(|s| geom::seg_box(s.a, s.b, 0.12).map(|q| (q, height))).collect()
}

/// Fence height and style of an era: 0 a low wall with mesh over it (1.6 m, the old complexes),
/// 1 a steel railing (1.5 m), 2 a steel railing in front of a clipped hedge (1.3 m, the newest).
pub fn fence_style(e: u8) -> (f32, u8) {
    match e {
        era::SLAB | era::CORRIDOR => (1.6, 0),
        era::PANEL => (1.5, 1),
        _ => (1.3, 2),
    }
}

// ------------------------------------------------------------------------------------ layout

/// Ground classes of a laid-out site (`Layout::grid`, 1 m cells).
pub mod ground {
    pub const OUT: u8 = 0;
    pub const GRASS: u8 = 1;
    /// Concrete block paving (보도블록) round the blocks and along the paths.
    pub const PAVE: u8 = 2;
    /// Asphalt drives and parking.
    pub const ASPHALT: u8 = 3;
    /// Rubber safety surface of a playground.
    pub const RUBBER: u8 = 4;
    /// Under a building (not drawn).
    pub const BUILDING: u8 = 5;
    /// A mapped road or path (the street layer draws it).
    pub const ROAD: u8 = 6;
    /// Planting strip by the fence and round the trees (earth and low shrubs).
    pub const BED: u8 = 7;
}

/// What stands on a site (`Layout::items`, 8 floats each: kind, x, z, yaw, a, b, c, d).
pub mod item {
    /// A fence stretch: x z → a b, c height, d style (`fence_style`).
    pub const FENCE: u8 = 1;
    /// A parking bay (2.5 x 5 m) centred at x z, the car facing yaw: a occupied, b car draw.
    pub const STALL: u8 = 2;
    /// A tree: a species (render/models.ts tree index), b scale.
    pub const TREE: u8 = 3;
    /// A playground a x b m.
    pub const PLAY: u8 = 4;
    /// A pavilion (정자).
    pub const PAVILION: u8 = 5;
    pub const BENCH: u8 = 6;
    /// The guard booth at the main gate.
    pub const BOOTH: u8 = 7;
    /// The barrier arm across the main gate, a long.
    pub const BARRIER: u8 = 8;
    /// A speed bump across the drive, a long.
    pub const BUMP: u8 = 9;
    /// A name pillar (문주) at the main gate: a side (0 / 1).
    pub const PILLAR: u8 = 10;
    /// A block number painted high on a wall: a height of its middle, b number, c letter height.
    pub const LABEL: u8 = 11;
    /// The covered ramp down to the underground car park.
    pub const RAMP: u8 = 12;
    /// A bin store (분리수거장) shelter.
    pub const RECYCLE: u8 = 13;
    /// On a block's roof: a top (m), b kind (0 water tank, 1 crown frame, 2 lift machine room),
    /// c and d size.
    pub const ROOF: u8 = 14;
}

/// A laid-out site: the ground raster and what stands on it.
pub struct Layout {
    pub grid: Grid,
    pub items: Vec<f32>,
    /// Solid things (booth, pillars, playground frames, ramp walls, bin stores), as obstacles.
    pub solid: Vec<([P2; 4], f32)>,
    /// The parked cars of the taken bays (tagged apart: a car hitting one hits a parked car).
    pub cars: Vec<([P2; 4], f32)>,
}

fn put(items: &mut Vec<f32>, k: u8, x: f32, z: f32, yaw: f32, a: f32, b: f32, c: f32, d: f32) {
    items.extend_from_slice(&[k as f32, x, z, yaw, a, b, c, d]);
}

/// A box (centre, yaw, half extents) as an obstacle quad (`yaw` turns +z towards +x).
pub fn box_quad(c: P2, yaw: f32, hx: f32, hz: f32) -> [P2; 4] {
    let (s, co) = yaw.sin_cos();
    let ax = [co, -s];
    let az = [s, co];
    let k = |i: f32, j: f32| [c[0] + ax[0] * hx * i + az[0] * hz * j, c[1] + ax[1] * hx * i + az[1] * hz * j];
    [k(-1.0, -1.0), k(1.0, -1.0), k(1.0, 1.0), k(-1.0, 1.0)]
}

/// Chamfer distance (m) from the cells `src` says are sources.
fn dist_field(g: &Grid, src: impl Fn(u8) -> bool) -> Vec<f32> {
    let (w, h) = (g.w, g.h);
    let big = 1e6;
    let mut d: Vec<f32> = g.v.iter().map(|&v| if src(v) { 0.0 } else { big }).collect();
    let (a, b) = (g.cell, g.cell * std::f32::consts::SQRT_2);
    for j in 0..h {
        for i in 0..w {
            let k = j * w + i;
            let mut v = d[k];
            if i > 0 {
                v = v.min(d[k - 1] + a);
            }
            if j > 0 {
                v = v.min(d[k - w] + a);
                if i > 0 {
                    v = v.min(d[k - w - 1] + b);
                }
                if i + 1 < w {
                    v = v.min(d[k - w + 1] + b);
                }
            }
            d[k] = v;
        }
    }
    for j in (0..h).rev() {
        for i in (0..w).rev() {
            let k = j * w + i;
            let mut v = d[k];
            if i + 1 < w {
                v = v.min(d[k + 1] + a);
            }
            if j + 1 < h {
                v = v.min(d[k + w] + a);
                if i + 1 < w {
                    v = v.min(d[k + w + 1] + b);
                }
                if i > 0 {
                    v = v.min(d[k + w - 1] + b);
                }
            }
            d[k] = v;
        }
    }
    d
}

/// Species of tree (render/models.ts, after M_TREE): 0 generic, 1 plane, 2 zelkova, 3 fringe,
/// 4 cherry, 5 pagoda, 6 pine, 7 maple, 8 other.
fn tree_pick(e: u8, r: u32) -> (f32, f32) {
    let r = r & 0xff;
    let s = |lo: f32, hi: f32| lo + (hi - lo) * ((r * 7 % 256) as f32 / 255.0);
    match e {
        // the old estates: zelkova and plane trees grown 15-20 m
        era::SLAB | era::CORRIDOR => (if r < 120 { 2.0 } else if r < 180 { 1.0 } else if r < 220 { 4.0 } else { 6.0 }, s(1.15, 1.5)),
        era::PANEL => (if r < 90 { 2.0 } else if r < 150 { 4.0 } else if r < 200 { 7.0 } else { 6.0 }, s(0.95, 1.2)),
        // the new: pines, maples and cherries in the gardens, smaller
        _ => (if r < 80 { 6.0 } else if r < 140 { 7.0 } else if r < 190 { 4.0 } else if r < 230 { 2.0 } else { 3.0 }, s(0.8, 1.05)),
    }
}

/// Lay out a site: ground classes, fences, drives and parking, playgrounds, trees, the gate, the
/// numbers and roof plant of its blocks.
pub fn layout(m: &MapData, ix: &Index, c: &Complex) -> Layout {
    use ground::*;
    let (lo, hi) = bounds(&c.outline);
    let mut g = Grid::new(lo, hi, 1.0, 2.0);
    let mut items = Vec::new();
    let mut solid = Vec::new();
    let mut cars = Vec::new();
    let rng = |k: u32| hash(c.seed as u32 ^ k.wrapping_mul(0x9e37_79b9));
    g.fill(&c.outline, 0.0, GRASS);
    let inside = |p: P2| geom::point_in_polygon(p, &c.outline);

    // Buildings standing on the site.
    let blds: Vec<u32> = ix.buildings(lo, hi).into_iter().filter(|&bi| {
        let b = &m.buildings[bi as usize];
        b.pts.len() >= 3 && b.pts.iter().any(|&p| inside(p))
    }).collect();
    for &bi in &blds {
        g.fill(&m.buildings[bi as usize].pts, 0.0, BUILDING);
    }
    // Mapped roads and paths through it (drawn by the street layer).
    let segs = ix.segments(lo, hi);
    let mut service_len = 0.0;
    for &(ri, si) in &segs {
        let r = &m.roads[ri as usize];
        let s = si as usize;
        let (a, b) = (r.pts[s], r.pts[s + 1]);
        let k = r.kind & !ONEWAY;
        if inside(a) || inside(b) {
            if matches!(k, road::SERVICE | road::RESIDENTIAL) {
                service_len += geom::dist2(a, b).sqrt();
            }
        }
        g.stroke(a, b, r.width * 0.5 + crate::kerb::pavement_width(r.kind), ROAD);
    }
    // keep the outside outside
    for k in 0..g.v.len() {
        let (i, j) = (k % g.w, k / g.w);
        if !inside(g.centre(i, j)) {
            g.v[k] = OUT;
        }
    }
    let db = dist_field(&g, |v| v == BUILDING);
    let de = dist_field(&g, |v| v == OUT);
    let dr = dist_field(&g, |v| v == ROAD);
    let free = |g: &Grid, k: usize| g.v[k] == GRASS || g.v[k] == BED;
    // Planting strip along the fence.
    for k in 0..g.v.len() {
        if g.v[k] == GRASS && de[k] < 2.2 {
            g.v[k] = BED;
        }
    }
    // Paving round the blocks (wider round the new towers).
    let apron = if c.era == era::TOWER { 4.0 } else { 2.6 };
    for k in 0..g.v.len() {
        if free(&g, k) && db[k] < apron {
            g.v[k] = PAVE;
        }
    }

    // The main gate: an asphalt mouth in, booth, barrier, bump, name pillars.
    let gm = c.gates.iter().find(|q| q.main).copied();
    for q in &c.gates {
        let depth = if q.car { 10.0 } else { 6.0 };
        let half = if q.car { q.w * 0.5 } else { 1.4 };
        let to = [q.p[0] + q.n[0] * depth, q.p[1] + q.n[1] * depth];
        let from = [q.p[0] - q.n[0] * 1.5, q.p[1] - q.n[1] * 1.5];
        let (i0, i1, j0, j1) = g.range([from[0].min(to[0]) - half, from[1].min(to[1]) - half], [from[0].max(to[0]) + half, from[1].max(to[1]) + half]);
        for j in j0..=j1 {
            for i in i0..=i1 {
                let k = j * g.w + i;
                let cc = g.centre(i, j);
                if (free(&g, k) || g.v[k] == PAVE) && geom::dist2(geom::closest_on_segment(cc, from, to).0, cc) <= half * half {
                    g.v[k] = if q.car { ASPHALT } else { PAVE };
                }
            }
        }
    }
    if let Some(q) = gm {
        let t = [q.n[1], -q.n[0]];
        let yaw_t = t[0].atan2(t[1]);
        let yaw_n = q.n[0].atan2(q.n[1]);
        let at = |a: f32, b: f32| [q.p[0] + q.n[0] * a + t[0] * b, q.p[1] + q.n[1] * a + t[1] * b];
        // nothing solid on a carriageway or its pavement (a road can meet the gate askew)
        let clear = |p: P2, r: f32| {
            segs.iter().all(|&(ri, si)| {
                let rd = &m.roads[ri as usize];
                let (a, b) = (rd.pts[si as usize], rd.pts[si as usize + 1]);
                let hw = rd.width * 0.5 + crate::kerb::pavement_width(rd.kind) * 0.5 + r;
                geom::dist2(geom::closest_on_segment(p, a, b).0, p) >= hw * hw
            })
        };
        for (side, s) in [(0.0, -1.0f32), (1.0, 1.0)] {
            let p = at(-0.2, s * (q.w * 0.5 + 0.9));
            if !clear(p, 1.0) {
                continue;
            }
            put(&mut items, item::PILLAR, p[0], p[1], yaw_n, side, c.name as f32 + c.phase as f32 * 64.0, 0.0, 0.0);
            solid.push((box_quad(p, yaw_n, 0.7, 0.7), 3.6));
        }
        // booth inside, beside the drive, on whichever side is clear
        for s in [1.0f32, -1.0] {
            let p = at(4.5, s * (q.w * 0.5 + 1.9));
            let ok = clear(p, 1.6) && g.at(p).map_or(false, |k| g.v[k] != BUILDING && g.v[k] != ROAD && g.v[k] != OUT && db[k] > 1.8);
            if ok {
                put(&mut items, item::BOOTH, p[0], p[1], yaw_n, 0.0, 0.0, 0.0, 0.0);
                solid.push((box_quad(p, yaw_n, 1.15, 1.15), 2.8));
                let bp = at(3.0, s * (q.w * 0.5 - 0.3));
                put(&mut items, item::BARRIER, bp[0], bp[1], yaw_t + if s > 0.0 { std::f32::consts::PI } else { 0.0 }, (q.w - 1.2).max(2.5), 0.0, 0.0, 0.0);
                if let Some(k) = g.at(p) {
                    let (i, j) = (k % g.w, k / g.w);
                    for dj in -2i32..=2 {
                        for di in -2i32..=2 {
                            let (ii, jj) = (i as i32 + di, j as i32 + dj);
                            if ii >= 0 && jj >= 0 && (ii as usize) < g.w && (jj as usize) < g.h {
                                let kk = jj as usize * g.w + ii as usize;
                                if free(&g, kk) {
                                    g.v[kk] = PAVE;
                                }
                            }
                        }
                    }
                }
                break;
            }
        }
        let bp = at(8.0, 0.0);
        put(&mut items, item::BUMP, bp[0], bp[1], yaw_t, q.w.max(5.0), 0.0, 0.0, 0.0);
    }

    // Drives and surface parking (not on the new complexes: their cars go underground).
    let surface = c.era != era::TOWER;
    let mut stalls: Vec<(P2, f32)> = Vec::new();
    let stall_free = |g: &Grid, p: P2, yaw: f32| -> bool {
        let (s, co) = yaw.sin_cos();
        // 2.5 wide across, 5 long along yaw
        for (u, v) in [(-1.05, -2.3), (1.05, -2.3), (1.05, 2.3), (-1.05, 2.3), (0.0, 0.0), (0.0, -2.3), (0.0, 2.3)] {
            let q = [p[0] + co * u + s * v, p[1] - s * u + co * v];
            match g.at(q) {
                Some(k) if g.v[k] == GRASS || g.v[k] == ASPHALT || g.v[k] == BED || (g.v[k] == PAVE && db[k] > 1.2) => {}
                _ => return false,
            }
        }
        true
    };
    if surface {
        let n = c.outline.len();
        if service_len < 40.0 {
            // A ring drive 6 m wide inside the planting strip, the bays on its inner side.
            for k in 0..g.v.len() {
                if (free(&g, k) || g.v[k] == PAVE) && de[k] >= 2.2 && de[k] < 8.2 && db[k] >= 2.0 {
                    g.v[k] = ASPHALT;
                }
            }
            for e in 0..n {
                let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
                let l = geom::dist2(p, q).sqrt();
                if l < 10.0 {
                    continue;
                }
                let d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
                let nn = [-d[1], d[0]];
                let yaw = (-nn[0]).atan2(-nn[1]);
                let mut t = 3.5;
                while t < l - 3.5 {
                    let cc = [p[0] + d[0] * t + nn[0] * 10.7, p[1] + d[1] * t + nn[1] * 10.7];
                    if stall_free(&g, cc, yaw) && !stalls.iter().any(|s| geom::dist2(s.0, cc) < 2.3 * 2.3) {
                        stalls.push((cc, yaw));
                    }
                    t += 2.5;
                }
            }
        } else {
            // Bays along the mapped drives, both sides.
            for &(ri, si) in &segs {
                let r = &m.roads[ri as usize];
                if !matches!(r.kind & !ONEWAY, road::SERVICE | road::RESIDENTIAL) {
                    continue;
                }
                let s = si as usize;
                let (a, b) = (r.pts[s], r.pts[s + 1]);
                if !inside(a) && !inside(b) {
                    continue;
                }
                let l = geom::dist2(a, b).sqrt();
                if l < 7.0 {
                    continue;
                }
                let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                for side in [-1.0f32, 1.0] {
                    let nn = [-d[1] * side, d[0] * side];
                    let yaw = (-nn[0]).atan2(-nn[1]);
                    let off = r.width * 0.5 + 2.65;
                    let mut t = 3.0;
                    while t < l - 3.0 {
                        let cc = [a[0] + d[0] * t + nn[0] * off, a[1] + d[1] * t + nn[1] * off];
                        if inside(cc) && stall_free(&g, cc, yaw) && !stalls.iter().any(|s| geom::dist2(s.0, cc) < 2.3 * 2.3) {
                            stalls.push((cc, yaw));
                        }
                        t += 2.5;
                    }
                }
            }
        }
        // a drive's bays: under each, asphalt
        for (k, &(p, yaw)) in stalls.iter().enumerate() {
            let (s, co) = yaw.sin_cos();
            for u in [-1.0f32, 0.0, 1.0] {
                for v in [-2.0f32, -1.0, 0.0, 1.0, 2.0] {
                    let q = [p[0] + co * u + s * v, p[1] - s * u + co * v];
                    if let Some(kk) = g.at(q) {
                        if g.v[kk] != BUILDING && g.v[kk] != ROAD && g.v[kk] != OUT {
                            g.v[kk] = ASPHALT;
                        }
                    }
                }
            }
            // seven bays in ten are taken in the evening, fewer by day (the client decides who is in)
            let r = rng(1000 + k as u32);
            let occ = (r & 0xff) < 190;
            put(&mut items, item::STALL, p[0], p[1], yaw, occ as u8 as f32, ((r >> 8) & 0xff) as f32 / 255.0, 0.0, 0.0);
            if occ {
                cars.push((box_quad(p, yaw, 0.92, 2.3), 1.45));
            }
        }
    }
    // The newer complexes: paths from the gates to every block, the ramp down to the car park.
    if c.era == era::TOWER || c.era == era::PANEL {
        let gl: Vec<P2> = c.gates.iter().map(|q| [q.p[0] + q.n[0] * 3.0, q.p[1] + q.n[1] * 3.0]).collect();
        for d in &c.dongs {
            let near = gl.iter().copied().min_by(|a, b| geom::dist2(*a, d.0).partial_cmp(&geom::dist2(*b, d.0)).unwrap());
            if let Some(a) = near {
                let (i0, i1, j0, j1) = g.range([a[0].min(d.0[0]) - 2.0, a[1].min(d.0[1]) - 2.0], [a[0].max(d.0[0]) + 2.0, a[1].max(d.0[1]) + 2.0]);
                // an L: along x then along z (the paths of the gardens are not diagonal)
                let mid = [d.0[0], a[1]];
                for j in j0..=j1 {
                    for i in i0..=i1 {
                        let k = j * g.w + i;
                        let cc = g.centre(i, j);
                        let near_l = geom::dist2(geom::closest_on_segment(cc, a, mid).0, cc).min(geom::dist2(geom::closest_on_segment(cc, mid, d.0).0, cc));
                        if near_l <= 1.6 * 1.6 && free(&g, k) {
                            g.v[k] = PAVE;
                        }
                    }
                }
            }
        }
        if let Some(q) = gm {
            for dist in [16.0f32, 22.0, 28.0, 12.0] {
                let p = [q.p[0] + q.n[0] * dist, q.p[1] + q.n[1] * dist];
                let yaw = q.n[0].atan2(q.n[1]);
                let ok = [(-3.6f32, -7.0f32), (3.6, -7.0), (3.6, 7.0), (-3.6, 7.0), (0.0, 0.0)].iter().all(|&(u, v)| {
                    let (s, co) = yaw.sin_cos();
                    let w = [p[0] + co * u + s * v, p[1] - s * u + co * v];
                    g.at(w).map_or(false, |k| g.v[k] != BUILDING && g.v[k] != ROAD && g.v[k] != OUT && db[k] > 1.0)
                });
                if ok {
                    // offset to one side of the drive
                    put(&mut items, item::RAMP, p[0], p[1], yaw, 0.0, 0.0, 0.0, 0.0);
                    let (s, co) = yaw.sin_cos();
                    for u in [-3.4f32, 3.4] {
                        solid.push((box_quad([p[0] + co * u, p[1] - s * u], yaw, 0.2, 6.5), 1.2));
                    }
                    let (i0, i1, j0, j1) = g.range([p[0] - 9.0, p[1] - 9.0], [p[0] + 9.0, p[1] + 9.0]);
                    for j in j0..=j1 {
                        for i in i0..=i1 {
                            let cc = g.centre(i, j);
                            let rel = [cc[0] - p[0], cc[1] - p[1]];
                            let (u, v) = (rel[0] * co - rel[1] * s, rel[0] * s + rel[1] * co);
                            let k = j * g.w + i;
                            if u.abs() < 3.6 && v.abs() < 7.5 && g.v[k] != BUILDING && g.v[k] != ROAD && g.v[k] != OUT {
                                g.v[k] = ASPHALT;
                            }
                        }
                    }
                    break;
                }
            }
        }
    }

    // Playgrounds: one per 10,000 m² of site (1-4), in the most open grass, 45 m apart.
    let site = geom::signed_area(&c.outline).abs();
    let want = ((site / 10_000.0).round() as usize).clamp(1, 4);
    let dn = dist_field(&g, |v| v != GRASS);
    let mut cand: Vec<(f32, usize)> = (0..g.v.len()).filter(|&k| dn[k] >= 7.0).map(|k| (dn[k] + (rng(k as u32) & 0xff) as f32 / 255.0 * 2.0, k)).collect();
    cand.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let (_, _, axis) = obb(&c.outline);
    let pyaw = axis[0].atan2(axis[1]);
    let mut plays: Vec<P2> = Vec::new();
    for &(_, k) in &cand {
        if plays.len() >= want {
            break;
        }
        let p = g.centre(k % g.w, k / g.w);
        if plays.iter().any(|q| geom::dist2(*q, p) < 45.0 * 45.0) {
            continue;
        }
        plays.push(p);
        let (pw, pd) = (12.0, 10.0);
        put(&mut items, item::PLAY, p[0], p[1], pyaw, pw, pd, 0.0, 0.0);
        let (s, co) = pyaw.sin_cos();
        let (i0, i1, j0, j1) = g.range([p[0] - 9.0, p[1] - 9.0], [p[0] + 9.0, p[1] + 9.0]);
        for j in j0..=j1 {
            for i in i0..=i1 {
                let cc = g.centre(i, j);
                let rel = [cc[0] - p[0], cc[1] - p[1]];
                let (u, v) = (rel[0] * co - rel[1] * s, rel[0] * s + rel[1] * co);
                let kk = j * g.w + i;
                if u.abs() < pw * 0.5 && v.abs() < pd * 0.5 && g.v[kk] == GRASS {
                    g.v[kk] = RUBBER;
                }
            }
        }
        // the frames are solid: slide tower, swings
        solid.push((box_quad([p[0] + co * -2.5, p[1] - s * -2.5], pyaw, 1.2, 1.2), 2.6));
        solid.push((box_quad([p[0] + co * 3.0 + s * 2.6, p[1] - s * 3.0 + co * 2.6], pyaw, 1.9, 0.2), 2.3));
        // benches along one long side, a pavilion off one end if there is room
        for u in [-3.0f32, 3.0] {
            let b = [p[0] + co * u + s * (pd * 0.5 + 1.0), p[1] - s * u + co * (pd * 0.5 + 1.0)];
            put(&mut items, item::BENCH, b[0], b[1], pyaw + std::f32::consts::PI, 0.0, 0.0, 0.0, 0.0);
        }
        let pv = [p[0] + co * (pw * 0.5 + 4.0), p[1] - s * (pw * 0.5 + 4.0)];
        if g.at(pv).map_or(false, |k| dn[k] >= 3.0) {
            put(&mut items, item::PAVILION, pv[0], pv[1], pyaw, 0.0, 0.0, 0.0, 0.0);
            for (u, v) in [(-1.8f32, -1.8f32), (1.8, -1.8), (1.8, 1.8), (-1.8, 1.8)] {
                solid.push((box_quad([pv[0] + co * u + s * v, pv[1] - s * u + co * v], pyaw, 0.14, 0.14), 2.8));
            }
        }
    }

    // Trees: a row along the fence and in the grass, clear of walls, drives and each other.
    let mut trees: Vec<P2> = Vec::new();
    let near_tree = |trees: &[P2], p: P2, r: f32| trees.iter().any(|q| geom::dist2(*q, p) < r * r);
    let n = c.outline.len();
    let spacing = if c.era == era::TOWER { 6.0 } else { 7.5 };
    for e in 0..n {
        let (p, q) = (c.outline[e], c.outline[(e + 1) % n]);
        let l = geom::dist2(p, q).sqrt();
        let d = [(q[0] - p[0]) / l.max(1e-3), (q[1] - p[1]) / l.max(1e-3)];
        let nn = [-d[1], d[0]];
        let mut t = 2.5;
        while t < l - 2.0 {
            let x = [p[0] + d[0] * t + nn[0] * 1.3, p[1] + d[1] * t + nn[1] * 1.3];
            if let Some(k) = g.at(x) {
                if g.v[k] == BED && db[k] > 3.5 && dr[k] > 2.5 && !near_tree(&trees, x, 5.0) {
                    trees.push(x);
                }
            }
            t += spacing;
        }
    }
    let step = if c.era == era::TOWER { 5.0 } else { 6.5 };
    let mut zj = lo[1] + 2.0;
    let mut row = 0u32;
    while zj < hi[1] {
        let mut xi = lo[0] + 2.0 + if row % 2 == 1 { step * 0.5 } else { 0.0 };
        while xi < hi[0] {
            let r = rng((xi * 13.0) as i32 as u32 ^ ((zj * 7.0) as i32 as u32).wrapping_mul(31));
            let x = [xi + ((r & 0xff) as f32 / 255.0 - 0.5) * step * 0.6, zj + (((r >> 8) & 0xff) as f32 / 255.0 - 0.5) * step * 0.6];
            if let Some(k) = g.at(x) {
                let keep = (r >> 16) & 0xff < if c.era == era::TOWER { 200 } else { 150 };
                if keep && g.v[k] == GRASS && dn[k] >= 1.5 && db[k] > 4.0 && dr[k] > 2.5 && !near_tree(&trees, x, step * 0.75) {
                    trees.push(x);
                }
            }
            xi += step;
        }
        zj += step * 0.87;
        row += 1;
    }
    for (k, &p) in trees.iter().enumerate() {
        let (sp, sc) = tree_pick(c.era, rng(5000 + k as u32));
        put(&mut items, item::TREE, p[0], p[1], (rng(7000 + k as u32) & 0xffff) as f32 / 65535.0 * 6.283, sp, sc, 0.0, 0.0);
        // the trunk is solid, as the street trees' (props.rs)
        solid.push((box_quad(p, 0.0, 0.15 * sc, 0.15 * sc), 3.0));
    }

    // Bin stores by the blocks where the complex has none mapped.
    if !c.annex.iter().any(|a| a.1 == role::RECYCLE) {
        let mut placed = 0;
        for (k, d) in c.dongs.iter().enumerate() {
            if placed >= (c.dongs.len() / 3).max(1) {
                break;
            }
            if k % 3 != 0 {
                continue;
            }
            let Some(bi) = match_at(m, ix, d.0) else { continue };
            let b = &m.buildings[bi as usize];
            let (l, w, ax) = obb(&b.pts);
            let nn = [-ax[1], ax[0]];
            for s in [1.0f32, -1.0] {
                let p = [d.0[0] + ax[0] * (l * 0.5 + 3.5) * s, d.0[1] + ax[1] * (l * 0.5 + 3.5) * s];
                let p = [p[0] + nn[0] * (w * 0.3), p[1] + nn[1] * (w * 0.3)];
                let ok = g.at(p).map_or(false, |kk| (g.v[kk] == PAVE || g.v[kk] == GRASS || g.v[kk] == BED) && db[kk] > 1.5 && dr[kk] > 1.5) && !near_tree(&trees, p, 2.5);
                if ok {
                    let yaw = ax[0].atan2(ax[1]);
                    put(&mut items, item::RECYCLE, p[0], p[1], yaw, 0.0, 0.0, 0.0, 0.0);
                    solid.push((box_quad(p, yaw, 1.6, 0.9), 2.2));
                    placed += 1;
                    break;
                }
            }
        }
    }

    // The blocks: numbers on the gable ends (on the two widest faces of a tower), roof plant.
    for d in &c.dongs {
        let Some(bi) = match_at(m, ix, d.0) else { continue };
        let b = &m.buildings[bi as usize];
        let h = b.height.max(6.0);
        let gab = gable_walls(b);
        let nb = b.pts.len();
        let mut faces: Vec<(f32, usize)> = (0..nb).filter(|&i| gab[i]).map(|i| (geom::dist2(b.pts[i], b.pts[(i + 1) % nb]), i)).collect();
        if faces.is_empty() {
            faces = (0..nb).map(|i| (geom::dist2(b.pts[i], b.pts[(i + 1) % nb]), i)).collect();
        }
        faces.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        let mut used: Vec<P2> = Vec::new();
        for &(l2, i) in faces.iter() {
            if used.len() >= 2 {
                break;
            }
            let (p, q) = (b.pts[i], b.pts[(i + 1) % nb]);
            let mid = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
            if used.iter().any(|u| geom::dist2(*u, mid) < 100.0) {
                continue;
            }
            let l = l2.sqrt();
            let dd = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
            // outward normal of a CCW footprint
            let mut nn = [dd[1], -dd[0]];
            if geom::point_in_polygon([mid[0] + nn[0] * 0.5, mid[1] + nn[1] * 0.5], &b.pts) {
                nn = [-nn[0], -nn[1]];
            }
            let size = (l * 0.22).clamp(1.6, 3.0);
            used.push(mid);
            put(&mut items, item::LABEL, mid[0] + nn[0] * 0.06, mid[1] + nn[1] * 0.06, nn[0].atan2(nn[1]), h - size * 0.9 - if c.era == era::TOWER { 3.4 } else { 1.6 }, d.1 as f32, size, 0.0);
        }
        let (l, w, ax) = obb(&b.pts);
        let yaw = ax[0].atan2(ax[1]);
        let cen = geom::centroid(&b.pts);
        match c.era {
            era::SLAB | era::CORRIDOR => {
                // one water tank on a frame at one end of the slab
                let p = [cen[0] + ax[0] * (l * 0.32), cen[1] + ax[1] * (l * 0.32)];
                if geom::point_in_polygon(p, &b.pts) {
                    put(&mut items, item::ROOF, p[0], p[1], yaw, h, 0.0, 3.2, 2.2);
                }
            }
            era::TOWER => put(&mut items, item::ROOF, cen[0], cen[1], yaw, h, 1.0, l, w),
            _ => {
                let p = [cen[0] - ax[0] * (l * 0.15), cen[1] - ax[1] * (l * 0.15)];
                if geom::point_in_polygon(p, &b.pts) {
                    put(&mut items, item::ROOF, p[0], p[1], yaw, h, 2.0, 5.0, 4.0);
                }
            }
        }
    }

    // Fences last (they read the gates).
    let (fh, fs) = fence_style(c.era);
    for f in fences(m, ix, c) {
        put(&mut items, item::FENCE, f.a[0], f.a[1], 0.0, f.b[0], f.b[1], fh, fs as f32);
    }
    Layout { grid: g, items, solid, cars }
}

// ------------------------------------------------------------------------------- in the game

/// At boot: apartment blocks have no shop fronts (a complex's shops are in its own low row of
/// shops, the survey 5.3), so their shop flag goes, and with it the signs on their walls and the
/// light boxes in front of them. Returns how many blocks changed and how many signs went.
pub fn strip_shops(m: &mut MapData) -> (usize, usize) {
    const C: f32 = 16.0;
    let key = |x: f32, z: f32| ((x / C).floor() as i32, (z / C).floor() as i32);
    let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    let mut n = 0;
    for (bi, b) in m.buildings.iter_mut().enumerate() {
        if b.kind != kind::APARTMENT || !b.shop || b.pts.len() < 3 {
            continue;
        }
        b.shop = false;
        n += 1;
        let (lo, hi) = bounds(&b.pts);
        let (a, c) = (key(lo[0] - 4.0, lo[1] - 4.0), key(hi[0] + 4.0, hi[1] + 4.0));
        for z in a.1..=c.1 {
            for x in a.0..=c.0 {
                cells.entry((x, z)).or_default().push(bi as u32);
            }
        }
    }
    if n == 0 {
        return (0, 0);
    }
    let before = m.signs.len();
    let (blds, signs) = (&m.buildings, &mut m.signs);
    signs.retain(|s| {
        let Some(list) = cells.get(&key(s.x, s.z)) else { return true };
        // a standing light box stands out on the pavement; the rest hang on the wall
        let reach = if s.mount == 3 { 3.6 } else { 1.8 };
        !list.iter().any(|&bi| poly_dist([s.x, s.z], &blds[bi as usize].pts) < reach)
    });
    (n, before - signs.len())
}

/// What handing the complexes to a booted world changes.
#[derive(Default)]
pub struct Applied {
    /// Buildings repainted: index, low byte of the facade seed, facade type, zone.
    pub looks: Vec<(u32, u8, u8, u8)>,
    /// Blocks of a complex mapped as plain buildings (OSM apartments): they become apartments.
    pub to_apt: Vec<u32>,
    /// The fences, as obstacles.
    pub fences: Vec<([P2; 4], f32)>,
    /// Blocks matched and annexes matched, for the report.
    pub dongs: usize,
    pub annex: usize,
}

/// The index round the complexes (only those cells: the game keeps it for `layout`).
pub fn index_for(m: &MapData, list: &[Complex]) -> Index {
    let boxes: Vec<(P2, P2)> = list
        .iter()
        .map(|c| {
            let (lo, hi) = bounds(&c.outline);
            ([lo[0] - 24.0, lo[1] - 24.0], [hi[0] + 24.0, hi[1] + 24.0])
        })
        .collect();
    Index::within(m, Some(&boxes))
}

/// A building the register does not call an apartment that may still be a block of a complex: five
/// floors and more, on 150 m2 and more. (Houses inside an outline drawn for a redevelopment that has
/// not been built stay houses.)
pub fn could_be_block(b: &Building) -> bool {
    b.pts.len() >= 3 && levels(b) >= 5.0 && geom::signed_area(&b.pts).abs() >= 150.0
}

/// Only what is a complex on this map: the numbered blocks that are apartments (or could be), and
/// the sites that have one. Returns how many sites and blocks went.
pub fn prune(m: &MapData, ix: &Index, list: &mut Vec<Complex>) -> (usize, usize) {
    let (n, mut gone) = (list.len(), 0);
    for c in list.iter_mut() {
        let k = c.dongs.len();
        c.dongs.retain(|d| match_at(m, ix, d.0).is_some_and(|bi| {
            let b = &m.buildings[bi as usize];
            b.kind == kind::APARTMENT || could_be_block(b)
        }));
        gone += k - c.dongs.len();
    }
    list.retain(|c| c.dongs.iter().any(|d| match_at(m, ix, d.0).is_some_and(|bi| is_block(&m.buildings[bi as usize]) || could_be_block(&m.buildings[bi as usize]))));
    // a neighbourhood of houses round one larger building is no complex either
    list.retain(|c| {
        let (x0, x1, z0, z1) = c.outline.iter().fold((f32::MAX, f32::MIN, f32::MAX, f32::MIN), |b, p| (b.0.min(p[0]), b.1.max(p[0]), b.2.min(p[1]), b.3.max(p[1])));
        let (mut houses, mut blocks) = (0, 0);
        for b in &m.buildings {
            let p = b.pts[0];
            if p[0] < x0 - 100.0 || p[0] > x1 + 100.0 || p[1] < z0 - 100.0 || p[1] > z1 + 100.0 || !geom::point_in_polygon(geom::centroid(&b.pts), &c.outline) {
                continue;
            }
            if is_block(b) || could_be_block(b) {
                blocks += 1;
            } else {
                houses += 1;
            }
        }
        houses <= 20 || houses < 8 * blocks
    });
    (n - list.len(), gone)
}

/// Match the complexes' blocks and small buildings to the map (by centroid) and work out their
/// looks and the fences.
pub fn apply(m: &MapData, ix: &Index, list: &[Complex]) -> Applied {
    use crate::mesh::zone;
    let mut a = Applied::default();
    for c in list {
        let low = complex_low(c);
        let style = apt_style(c.era);
        for d in &c.dongs {
            let Some(bi) = match_at(m, ix, d.0) else { continue };
            let b = &m.buildings[bi as usize];
            if b.kind != kind::APARTMENT {
                if b.shop || !(b.kind == kind::RESIDENTIAL || b.kind == kind::OTHER) || !could_be_block(b) {
                    continue;
                }
                a.to_apt.push(bi);
            }
            a.looks.push((bi, low, style, zone::RESIDENTIAL));
            a.dongs += 1;
        }
        for &(p, r) in &c.annex {
            let Some(bi) = match_at(m, ix, p) else { continue };
            let b = &m.buildings[bi as usize];
            if b.kind == kind::APARTMENT || b.kind == kind::PUBLIC || b.kind == kind::TRANSPORT {
                continue;
            }
            a.looks.push((bi, (b.seed & 0xff) as u8, annex_style(r, c.era), if r == role::SHOPS { zone::MIXED } else { zone::RESIDENTIAL }));
            a.annex += 1;
        }
        let (h, _) = fence_style(c.era);
        a.fences.extend(fence_boxes(&fences(m, ix, c), h));
    }
    a
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, Sign};

    fn rect(x: f32, z: f32, w: f32, d: f32) -> Vec<P2> {
        vec![[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
    }

    fn block(x: f32, z: f32, w: f32, d: f32, lv: u8, seed: u16) -> Building {
        Building { pts: rect(x, z, w, d), height: lv as f32 * 2.8, levels: lv, kind: kind::APARTMENT, seed, street: vec![false; 4], ..Default::default() }
    }

    /// Six 15-storey slabs in two columns, an avenue along the south, a service drive from it
    /// into the middle, a row of low shops across the avenue.
    fn estate() -> MapData {
        let mut m = MapData::default();
        let mut s = 1;
        for &x in &[0.0, 90.0] {
            for &z in &[0.0, 40.0, 80.0] {
                m.buildings.push(block(x, z, 60.0, 12.0, 15, s));
                s += 1;
            }
        }
        for k in 0..6 {
            let mut b = Building { pts: rect(-40.0 + k as f32 * 30.0, 150.0, 20.0, 12.0), height: 6.0, levels: 2, kind: kind::COMMERCIAL, seed: 50 + k, street: vec![true; 4], shop: true, ..Default::default() };
            b.street = vec![true; 4];
            m.buildings.push(b);
        }
        m.roads.push(Road { pts: vec![[-120.0, 130.0], [260.0, 130.0]], kind: road::PRIMARY, width: 20.0, name: 0 });
        m.roads.push(Road { pts: vec![[75.0, 130.0], [75.0, 20.0]], kind: road::SERVICE, width: 6.0, name: 0 });
        m
    }

    #[test]
    fn an_outline_over_houses_is_no_complex() {
        let mut m = estate();
        let house = |k: usize| Building { pts: rect(1000.0 + (k % 6) as f32 * 14.0, (k / 6) as f32 * 14.0, 9.0, 9.0), height: 6.0, levels: 2, kind: kind::RESIDENTIAL, seed: 9, street: vec![false; 4], ..Default::default() };
        for k in 0..30 {
            m.buildings.push(house(k));
        }
        let real = Complex { outline: rect(-10.0, -10.0, 170.0, 120.0), dongs: vec![([30.0, 6.0], 101), ([120.0, 6.0], 102)], ..Default::default() };
        let none = Complex { outline: rect(990.0, -10.0, 100.0, 90.0), dongs: vec![([1004.5, 4.5], 101)], ..Default::default() };
        let mut l = vec![real, none];
        let ix = index_for(&m, &l);
        assert_eq!(prune(&m, &ix, &mut l), (1, 1));
        assert_eq!(l[0].dongs.len(), 2);
    }

    #[test]
    fn eras_from_shape_and_year() {
        let slab = block(0.0, 0.0, 60.0, 12.0, 12, 3);
        let tower = block(0.0, 0.0, 24.0, 22.0, 30, 3);
        let panel = block(0.0, 0.0, 40.0, 20.0, 20, 3);
        assert!(matches!(shape_era(&slab), era::SLAB | era::CORRIDOR));
        assert_eq!(shape_era(&tower), era::TOWER);
        assert_eq!(shape_era(&panel), era::PANEL);
        assert_eq!(year_era(2003, false, 0), era::PANEL);
        assert_eq!(year_era(2015, true, 0), era::TOWER);
        assert_eq!(year_era(1978, true, 0), era::CORRIDOR);
        assert_eq!(year_era(1978, true, 200), era::SLAB);
        // the era rides in the top two bits of the seed's low byte
        let c = Complex { era: era::TOWER, seed: 77, ..Default::default() };
        assert_eq!(complex_low(&c) >> 6, era::TOWER);
        assert_eq!(boot_low(&tower) >> 6, era::TOWER);
        // a slab's two short walls are its gable ends
        assert_eq!(gable_walls(&slab), vec![false, true, false, true]);
        assert_eq!(gable_walls(&tower), vec![false; 4]);
    }

    #[test]
    fn gas_station_stands_off_the_street_and_clear_of_buildings() {
        let m = estate();
        let ix = Index::new(&m);
        // a fuel point between the avenue and the slabs, west of the estate
        let f = place_fuel(&m, &ix, [-60.0, 110.0], 9).expect("placed");
        let (s, c) = f.yaw.sin_cos();
        let (d, n) = ([s, c], [c, -s]);
        for iu in -8..=8 {
            for iv in -4..=4 {
                let (u, v) = (iu as f32 * f.len / 16.0, iv as f32 * f.dep / 8.0);
                let q = [f.c[0] + d[0] * u + n[0] * v, f.c[1] + d[1] * u + n[1] * v];
                assert!(m.buildings.iter().all(|b| !geom::point_in_polygon(q, &b.pts)), "in a building at {q:?}");
                // the avenue's carriageway (z 120..140) stays clear
                assert!(!(q[1] > 119.5 && q[1] < 140.5), "on the avenue at {q:?}");
            }
        }
        // it runs along the avenue (east-west), local +x pointing away from it (north, -z)
        assert!(s.abs() > 0.99, "yaw {}", f.yaw);
        assert!(n[1] < -0.99, "x axis {n:?}");
    }

    #[test]
    fn flat_round_trip() {
        let c = Complex {
            outline: rect(0.0, 0.0, 100.0, 80.0),
            era: era::PANEL,
            seed: 4321,
            name: 7,
            phase: 2,
            year: 2004,
            gates: vec![Gate { p: [50.0, 80.0], n: [0.0, -1.0], w: 7.0, car: true, main: true }, Gate { p: [0.0, 40.0], n: [1.0, 0.0], w: 3.0, car: false, main: false }],
            dongs: vec![([20.0, 20.0], 101), ([60.0, 20.0], 102)],
            annex: vec![([50.0, 70.0], role::GUARD)],
        };
        let back = parse_flat(&to_flat(&[c.clone(), c.clone()]));
        assert_eq!(back.len(), 2);
        let b = &back[1];
        assert_eq!((b.era, b.seed, b.name, b.phase, b.year), (c.era, c.seed, c.name, c.phase, c.year));
        assert_eq!(b.outline, c.outline);
        assert_eq!(b.gates, c.gates);
        assert_eq!(b.dongs, c.dongs);
        assert_eq!(b.annex, c.annex);
    }

    #[test]
    fn finds_the_estate_and_fences_it_off_the_roads() {
        let m = estate();
        let (list, st) = detect(&m, &Inputs::default());
        assert_eq!(list.len(), 1, "{st:?}");
        assert_eq!(st.from_cluster, 1);
        let c = &list[0];
        assert_eq!(c.dongs.len(), 6);
        let mut nums: Vec<u16> = c.dongs.iter().map(|d| d.1).collect();
        nums.sort();
        assert_eq!(nums, vec![101, 102, 103, 104, 105, 106]);
        assert!(geom::signed_area(&c.outline) > 0.0);
        // the outline keeps off the avenue's carriageway (half width 10) and its pavement
        for p in &c.outline {
            assert!(p[1] < 130.0 - 10.0, "outline point {p:?} on the avenue");
        }
        // the shops across the avenue are not in it
        for b in &m.buildings[6..] {
            assert!(!geom::point_in_polygon(geom::centroid(&b.pts), &c.outline));
        }
        // the main gate is the service drive's, for cars
        let g = c.gates.iter().find(|g| g.main).expect("a main gate");
        assert!(g.car && (g.p[0] - 75.0).abs() < 4.0, "{g:?}");
        // no fence across the drive, none on the avenue
        let ix = Index::new(&m);
        let f = fences(&m, &ix, c);
        assert!(!f.is_empty());
        for s in &f {
            assert!(seg_cross(s.a, s.b, [75.0, 130.0], [75.0, 20.0]).is_none(), "fence {s:?} across the drive");
            assert!(s.a[1] < 120.0 && s.b[1] < 120.0);
        }
        // straight stretches, one box each
        assert_eq!(fence_boxes(&f, 1.5).len(), f.len());
    }

    #[test]
    fn layout_keeps_clear_of_blocks_and_roads() {
        let m = estate();
        let (list, _) = detect(&m, &Inputs::default());
        let ix = Index::new(&m);
        let l = layout(&m, &ix, &list[0]);
        let count = |k: u8| l.items.chunks(8).filter(|it| it[0] as u8 == k).count();
        assert!(count(item::FENCE) > 0);
        assert!(count(item::TREE) > 10);
        assert!(count(item::PLAY) >= 1);
        assert_eq!(count(item::PILLAR), 2);
        assert_eq!(count(item::LABEL), 12, "two numbers on each slab's gable ends");
        assert!(count(item::STALL) > 0, "bays along the service drive");
        let near_block = |p: P2, r: f32| m.buildings[..6].iter().any(|b| poly_dist(p, &b.pts) < r);
        for it in l.items.chunks(8) {
            let p = [it[1], it[2]];
            match it[0] as u8 {
                item::TREE => assert!(!near_block(p, 3.0), "tree at {p:?} in a wall"),
                item::STALL | item::PLAY | item::BENCH | item::BOOTH => assert!(!near_block(p, 1.0), "item {} at {p:?} in a block", it[0]),
                _ => {}
            }
            if it[0] as u8 != item::LABEL && it[0] as u8 != item::ROOF {
                // nothing stands on the avenue or in the service drive
                assert!(p[1] < 120.0 - 0.5, "item {} at {p:?} on the avenue", it[0]);
                if it[0] as u8 != item::BUMP && it[0] as u8 != item::BARRIER {
                    assert!((p[0] - 75.0).abs() > 3.0 || p[1] < 18.0, "item {} at {p:?} in the drive", it[0]);
                }
            }
        }
        for (q, _) in l.solid.iter().chain(&l.cars) {
            for p in q {
                assert!(p[1] < 120.0 && ((p[0] - 75.0).abs() > 3.0 || p[1] < 18.0), "solid corner {p:?} on a road");
            }
        }
        let a = apply(&m, &ix, &list);
        assert_eq!(a.dongs, 6);
        assert!(a.looks.iter().all(|l| l.1 >> 6 == list[0].era));
    }

    #[test]
    fn apartment_blocks_lose_their_shop_signs() {
        let mut m = MapData::default();
        let mut a = block(0.0, 0.0, 40.0, 12.0, 15, 1);
        a.shop = true;
        m.buildings.push(a);
        let mut s = Building { pts: rect(100.0, 0.0, 20.0, 12.0), height: 6.0, levels: 2, kind: kind::COMMERCIAL, shop: true, ..Default::default() };
        s.street = vec![true; 4];
        m.buildings.push(s);
        m.signs.push(Sign { x: 20.0, y: 3.0, z: -0.2, w: 3.0, h: 0.8, ..Default::default() });
        m.signs.push(Sign { x: 20.0, y: 1.0, z: -3.0, mount: 3, w: 0.5, h: 1.2, ..Default::default() });
        m.signs.push(Sign { x: 110.0, y: 3.0, z: -0.2, w: 3.0, h: 0.8, ..Default::default() });
        assert_eq!(strip_shops(&mut m), (1, 2));
        assert!(!m.buildings[0].shop && m.buildings[1].shop);
        assert_eq!(m.signs.len(), 1);
        assert_eq!(m.signs[0].x, 110.0);
    }
}
