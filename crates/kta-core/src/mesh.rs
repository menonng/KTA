//! Procedural mesh generation from the compact tile.
//!
//! Buildings: extruded footprints split into ground chunks so the renderer can
//! frustum-cull per chunk. Vertex = 12 B position + 3 B normal + 8 B facade
//! attributes; the facade (windows, shopfronts, colors) is drawn by the shader,
//! so buildings need no textures at all.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{triangulate, P2};
use std::collections::HashMap;

pub const ROOF_FLAG: u16 = 1 << 4;

#[derive(Default, Clone)]
pub struct MeshBuf {
    pub pos: Vec<f32>,
    pub nrm: Vec<i8>,
    /// Per vertex: u (cm along facade), v (cm up / roof coord), seed, kindflags.
    pub attr: Vec<u16>,
    /// Per vertex: the building's ground floor and its storeys (crate::storey) and what stands on
    /// the wall's ground floor (crate::groundfloor::Ground::pack).
    pub storey: Vec<u16>,
    /// What `push` writes there.
    pub st: [u16; 2],
    /// Per vertex: the stretch of wall it belongs to (crate::massing): kind + 16 x tint, its ends
    /// along the facade (cm; both 0: the whole wall), the height the wall ends at (cm; 0: the
    /// building's).
    pub part: Vec<u16>,
    /// What `push` writes there.
    pub pt: [u16; 4],
    pub idx: Vec<u16>,
    /// Bounding sphere: cx, cy, cz, r.
    pub bounds: [f32; 4],
    pub buildings: u32,
    /// The first vertex of each building of the chunk plan, in its order (World::build_chunk
    /// gives them their pads from it).
    pub starts: Vec<u32>,
    /// Per vertex: the building's pad (crate::terrain); empty while the land is flat.
    pub pad: Vec<f32>,
}

impl MeshBuf {
    fn vcount(&self) -> usize {
        self.pos.len() / 3
    }
    pub(crate) fn push(&mut self, p: [f32; 3], n: [i8; 3], a: [u16; 4]) -> u16 {
        let i = self.vcount() as u16;
        self.pos.extend_from_slice(&p);
        self.nrm.extend_from_slice(&n);
        self.attr.extend_from_slice(&a);
        self.storey.extend_from_slice(&self.st);
        self.part.extend_from_slice(&self.pt);
        i
    }
    #[allow(dead_code)]
    fn finish_bounds(&mut self) {
        if self.pos.is_empty() {
            return;
        }
        let mut mn = [f32::MAX; 3];
        let mut mx = [f32::MIN; 3];
        for v in self.pos.chunks(3) {
            for k in 0..3 {
                mn[k] = mn[k].min(v[k]);
                mx[k] = mx[k].max(v[k]);
            }
        }
        let c = [(mn[0] + mx[0]) * 0.5, (mn[1] + mx[1]) * 0.5, (mn[2] + mx[2]) * 0.5];
        let mut r2: f32 = 0.0;
        for v in self.pos.chunks(3) {
            let d = (v[0] - c[0]).powi(2) + (v[1] - c[1]).powi(2) + (v[2] - c[2]).powi(2);
            r2 = r2.max(d);
        }
        self.bounds = [c[0], c[1], c[2], r2.sqrt()];
    }
}

/// The first of the two long edges of a gabled house (its walls are meshed from there).
pub fn eave(p: &[P2]) -> usize {
    if dist(p[0], p[1]) >= dist(p[1], p[2]) { 0 } else { 1 }
}

/// A small house under a pitched roof: four walls, two gables, two slopes with an overhang.
fn gable(mb: &mut MeshBuf, p: &[P2], h: f32, seed: u16, kf_wall: u16, kf_roof: u16, b: &crate::data::Building, ground: &crate::groundfloor::Ground, storeys: crate::storey::Storeys) {
    // k: the first of the two long edges (the eaves); the ridge runs along them.
    let k = eave(p);
    let q = [p[k], p[(k + 1) % 4], p[(k + 2) % 4], p[(k + 3) % 4]];
    let short = dist(q[1], q[2]);
    let rise = (short * 0.5 * 0.5).clamp(1.0, 2.6);
    let ma = [(q[1][0] + q[2][0]) * 0.5, (q[1][1] + q[2][1]) * 0.5];
    let mb_ = [(q[3][0] + q[0][0]) * 0.5, (q[3][1] + q[0][1]) * 0.5];
    let hv = cm(h);
    let mut u = 0.0f32;
    for i in 0..4 {
        let a = q[i];
        let bb = q[(i + 1) % 4];
        let d = [bb[0] - a[0], bb[1] - a[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
        let (nx, nz) = (d[1] / len, -d[0] / len);
        let nn = [(nx * 127.0) as i8, 0, (nz * 127.0) as i8];
        let (u0, u1) = (cm(u), cm(u + len));
        let street = b.shop && b.street.get((i + k) % 4).copied().unwrap_or(false);
        let kf = if street { kindflags((b.kind & 7) | 8, false, h) } else { kf_wall };
        mb.st = ground.pack(storeys, ground.class(i, street));
        let b0 = mb.push([a[0], 0.0, a[1]], nn, [u0, 0, seed, kf]);
        let t0 = mb.push([a[0], h, a[1]], nn, [u0, hv, seed, kf]);
        let t1 = mb.push([bb[0], h, bb[1]], nn, [u1, hv, seed, kf]);
        let b1 = mb.push([bb[0], 0.0, bb[1]], nn, [u1, 0, seed, kf]);
        mb.idx.extend_from_slice(&[b0, t0, t1, b0, t1, b1]);
        if i % 2 == 1 {
            // gable end
            let m = if i == 1 { ma } else { mb_ };
            let g0 = mb.push([a[0], h, a[1]], nn, [u0, hv, seed, kf_wall]);
            let g1 = mb.push([m[0], h + rise, m[1]], nn, [cm(u + len * 0.5), cm(h + rise), seed, kf_wall]);
            let g2 = mb.push([bb[0], h, bb[1]], nn, [u1, hv, seed, kf_wall]);
            mb.idx.extend_from_slice(&[g0, g1, g2]);
        } else {
            // slope from the eave (overhanging the wall) up to the ridge, running past both gables
            let (ra, rb) = if i == 0 { (mb_, ma) } else { (ma, mb_) };
            let run = (rise * rise + short * short * 0.25).sqrt();
            let ns = n8([nx * rise, short * 0.5, nz * rise]);
            let over = 0.45;
            let drop = over * rise / (short * 0.5);
            let (ex, ez) = (d[0] / len * 0.35, d[1] / len * 0.35);
            let (ox, oz) = (nx * over, nz * over);
            let ul = cm(u + len + 0.7);
            let rv = cm(run + over);
            let s0 = mb.push([a[0] - ex + ox, h - drop, a[1] - ez + oz], ns, [0, 0, seed, kf_roof]);
            let s1 = mb.push([ra[0] - ex, h + rise, ra[1] - ez], ns, [0, rv, seed, kf_roof]);
            let s2 = mb.push([rb[0] + ex, h + rise, rb[1] + ez], ns, [ul, rv, seed, kf_roof]);
            let s3 = mb.push([bb[0] + ex + ox, h - drop, bb[1] + ez + oz], ns, [ul, 0, seed, kf_roof]);
            mb.idx.extend_from_slice(&[s0, s1, s2, s0, s2, s3]);
            // underside
            let nd = [-ns[0], -ns[1], -ns[2]];
            let d0 = mb.push([a[0] - ex + ox, h - drop - 0.04, a[1] - ez + oz], nd, [u0, hv, seed, kf_wall]);
            let d1 = mb.push([ra[0] - ex, h + rise - 0.04, ra[1] - ez], nd, [u0, hv, seed, kf_wall]);
            let d2 = mb.push([rb[0] + ex, h + rise - 0.04, rb[1] + ez], nd, [u1, hv, seed, kf_wall]);
            let d3 = mb.push([bb[0] + ex + ox, h - drop - 0.04, bb[1] + ez + oz], nd, [u1, hv, seed, kf_wall]);
            mb.idx.extend_from_slice(&[d0, d2, d1, d0, d3, d2]);
        }
        u += len;
    }
}

/// Pack kind (4 bits), roof flag (1 bit) and height in 0.5 m (11 bits).
pub fn kindflags(kind: u8, roof: bool, height: f32) -> u16 {
    let h = ((height * 2.0).round() as u32).min(2047) as u16;
    (kind as u16 & 0xF) | if roof { ROOF_FLAG } else { 0 } | (h << 5)
}

/// What kind of district a building stands in. Not the statutory zoning map: it is read off the
/// buildings themselves (use, height, shop fronts) over the surrounding blocks, which is what
/// makes a street look like a housing alley, a shopping street or an office district.
pub mod zone {
    /// Low-rise housing: detached houses, 다가구·다세대 villas.
    pub const RESIDENTIAL: u8 = 0;
    /// Housing with shops and cafés on the ground floors.
    pub const MIXED: u8 = 1;
    /// Shopping streets: 상가 blocks, signs on every floor.
    pub const COMMERCIAL: u8 = 2;
    /// Office district: towers and large blocks.
    pub const OFFICE: u8 = 3;
    /// Workshops, wholesale markets, printing alleys: low, old, hard-used.
    pub const WORKSHOP: u8 = 4;
    /// Public buildings, stations.
    pub const PUBLIC: u8 = 5;
    /// School buildings (교사동): long blocks of classrooms, painted, with bands of colour.
    pub const SCHOOL: u8 = 6;
    /// University campus buildings: brick and concrete halls, tall floors, big studio windows.
    pub const CAMPUS: u8 = 7;
}

/// The zone of every building (same order as `m.buildings`).
pub fn zones(m: &MapData) -> Vec<u8> {
    use crate::data::kind;
    const CELL: f32 = 70.0;
    // per cell: count, residential, shops, non-residential without shop, footprint, tall footprint, levels
    let mut cells: HashMap<(i32, i32), [f32; 7]> = HashMap::new();
    let mut info = Vec::with_capacity(m.buildings.len());
    for b in &m.buildings {
        if b.pts.len() < 3 {
            info.push(((0, 0), 0.0));
            continue;
        }
        let c = crate::geom::centroid(&b.pts);
        let key = ((c[0] / CELL).floor() as i32, (c[1] / CELL).floor() as i32);
        let area = crate::geom::signed_area(&b.pts).abs();
        let e = cells.entry(key).or_insert([0.0; 7]);
        e[0] += 1.0;
        if kind::housing(b.kind) {
            e[1] += 1.0;
        }
        if b.shop {
            e[2] += 1.0;
        } else if !kind::housing(b.kind) {
            e[3] += 1.0;
        }
        e[4] += area;
        if b.height >= 30.0 {
            e[5] += area;
        }
        e[6] += b.levels.max(1) as f32;
        info.push((key, area));
    }
    m.buildings
        .iter()
        .zip(info)
        .map(|(b, (key, area))| {
            match b.grounds {
                crate::data::grounds::SCHOOL => return zone::SCHOOL,
                crate::data::grounds::CAMPUS => return zone::CAMPUS,
                _ => {}
            }
            if b.kind == kind::PUBLIC || b.kind == kind::TRANSPORT {
                return zone::PUBLIC;
            }
            if b.kind == kind::INDUSTRIAL {
                return zone::WORKSHOP;
            }
            // An apartment block is housing whatever stands round it: never the office rule's
            // tall storeys and curtain walls (its 2.8 m storeys are the facade shader's).
            if b.kind == kind::APARTMENT {
                return zone::RESIDENTIAL;
            }
            // offices, hotels and big stores by the map's word, whatever stands round them
            match b.real {
                crate::realuse::class::OFFICE | crate::realuse::class::HOTEL if b.height >= 12.0 => return zone::OFFICE,
                crate::realuse::class::OFFICE | crate::realuse::class::HOTEL => return zone::MIXED,
                crate::realuse::class::MARKET | crate::realuse::class::STORE | crate::realuse::class::SHOPS => return zone::COMMERCIAL,
                _ => {}
            }
            let mut t = [0.0f32; 7];
            for dx in -1..=1 {
                for dz in -1..=1 {
                    if let Some(e) = cells.get(&(key.0 + dx, key.1 + dz)) {
                        for k in 0..7 {
                            t[k] += e[k];
                        }
                    }
                }
            }
            let n = t[0].max(1.0);
            let (res, shop, other) = (t[1] / n, t[2] / n, t[3] / n);
            let tall = t[5] / t[4].max(1.0);
            let levels = t[6] / n;
            if b.height >= 45.0 || tall > 0.4 || (tall > 0.22 && area > 600.0) {
                zone::OFFICE
            } else if shop > 0.5 && levels >= 2.6 {
                zone::COMMERCIAL
            } else if other > 0.45 && levels < 4.2 && res < 0.3 {
                zone::WORKSHOP
            } else if shop > 0.5 {
                zone::COMMERCIAL
            } else if shop > 0.2 || res < 0.45 {
                zone::MIXED
            } else {
                zone::RESIDENTIAL
            }
        })
        .collect()
}

/// How a building is roofed. Decided from the building alone so the mesh and the rooftop
/// props agree.
pub mod roof {
    /// Flat slab behind a parapet.
    pub const FLAT: u8 = 0;
    /// Flat slab with a skirt of roof tiles round the parapet (다세대·다가구 of the 80s-90s).
    pub const SKIRT: u8 = 1;
    /// Pitched tile roof over a small old house.
    pub const GABLE: u8 = 2;
}

pub fn roof_style(b: &crate::data::Building) -> u8 {
    let h = b.height.max(3.0);
    if b.kind != crate::data::kind::RESIDENTIAL {
        return roof::FLAT;
    }
    let r = (b.seed as u32).wrapping_mul(2654435761) >> 16 & 0xff;
    if b.pts.len() == 4 && h <= 7.5 {
        let e0 = dist(b.pts[0], b.pts[1]);
        let e1 = dist(b.pts[1], b.pts[2]);
        let (short, long) = if e0 < e1 { (e0, e1) } else { (e1, e0) };
        if short >= 3.5 && short <= 11.0 && long <= 18.0 && r < 150 {
            return roof::GABLE;
        }
    }
    if h > 5.0 && h <= 17.0 && r < 120 {
        return roof::SKIRT;
    }
    roof::FLAT
}

fn dist(a: P2, b: P2) -> f32 {
    ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt()
}

fn n8(v: [f32; 3]) -> [i8; 3] {
    let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt().max(1e-6);
    [(v[0] / l * 127.0) as i8, (v[1] / l * 127.0) as i8, (v[2] / l * 127.0) as i8]
}

/// Width of the tile skirt beyond the wall, and where its foot and head sit against the roof slab.
const SKIRT_OUT: f32 = 0.55;
const SKIRT_FOOT: f32 = 0.12;
const SKIRT_HEAD: f32 = 0.98;

fn cm(v: f32) -> u16 {
    (v * 100.0).round().clamp(0.0, 65535.0) as u16
}

fn wrap_cm(v: f32) -> u16 {
    ((v * 100.0).round() as i64).rem_euclid(65536) as u16
}

/// A chunk of buildings that is meshed on demand: the map is far larger than what is drawn, so
/// only the chunks around the camera exist as meshes (see `build_chunk`).
pub struct ChunkPlan {
    /// Building indices.
    pub ids: Vec<u32>,
    /// The blocks standing over a street here (`MapData::passages`), meshed after the buildings.
    pub over: Vec<u32>,
    /// Bounding sphere: cx, cy, cz, r.
    pub bounds: [f32; 4],
}

/// Split the map's buildings into square cells (and into parts that fit 16-bit indices).
pub fn plan_chunks(m: &MapData, cell: f32) -> Vec<ChunkPlan> {
    let mut map: HashMap<(i32, i32), Vec<(Vec<u32>, usize, Vec<u32>)>> = HashMap::new();
    for (bi, b) in m.buildings.iter().enumerate() {
        let n = b.pts.len();
        if n < 3 {
            continue;
        }
        let c = crate::geom::centroid(&b.pts);
        let key = ((c[0] / cell).floor() as i32, (c[1] / cell).floor() as i32);
        // (a building in several blocks and stretches of wall: crate::massing)
        let need = if b.height >= 12.0 { n * 80 + 400 } else { n * 24 + 16 };
        let list = map.entry(key).or_default();
        if list.last().map_or(true, |l| l.1 + need > 65000) {
            list.push((Vec::new(), 0, Vec::new()));
        }
        let l = list.last_mut().unwrap();
        l.0.push(bi as u32);
        l.1 += need;
    }
    for (pi, p) in m.passages.iter().enumerate() {
        let c = crate::geom::centroid(&p.b.pts);
        let need = p.b.pts.len() * 9;
        let list = map.entry(((c[0] / cell).floor() as i32, (c[1] / cell).floor() as i32)).or_default();
        if list.last().map_or(true, |l| l.1 + need > 65000) {
            list.push((Vec::new(), 0, Vec::new()));
        }
        let l = list.last_mut().unwrap();
        l.1 += need;
        l.2.push(pi as u32);
    }
    let mut out: Vec<ChunkPlan> = map
        .into_values()
        .flatten()
        .map(|(ids, _, over)| {
            let (mut mn, mut mx) = ([f32::MAX; 3], [f32::MIN; 3]);
            for b in ids.iter().map(|&i| &m.buildings[i as usize]).chain(over.iter().map(|&i| &m.passages[i as usize].b)) {
                let top = b.height.max(3.0) + 3.0;
                for v in &b.pts {
                    mn = [mn[0].min(v[0] - 0.8), 0.0, mn[2].min(v[1] - 0.8)];
                    mx = [mx[0].max(v[0] + 0.8), mx[1].max(top), mx[2].max(v[1] + 0.8)];
                }
            }
            let c = [(mn[0] + mx[0]) * 0.5, mx[1] * 0.5, (mn[2] + mx[2]) * 0.5];
            let r = ((mx[0] - c[0]).powi(2) + (mx[1] - c[1]).powi(2) + (mx[2] - c[2]).powi(2)).sqrt();
            ChunkPlan { ids, over, bounds: [c[0], c[1], c[2], r] }
        })
        .collect();
    // Deterministic order (by bounds) for stable draw order.
    out.sort_by(|a, b| {
        a.bounds[0]
            .partial_cmp(&b.bounds[0])
            .unwrap_or(std::cmp::Ordering::Equal)
            .then(a.bounds[2].partial_cmp(&b.bounds[2]).unwrap_or(std::cmp::Ordering::Equal))
    });
    out
}

/// Every chunk at full detail (tests and tools; the game meshes chunks one at a time).
pub fn build_chunks(m: &MapData, cell: f32) -> Vec<MeshBuf> {
    let zs = zones(m);
    let st = crate::facade::styles(m, &zs);
    plan_chunks(m, cell).iter().map(|c| build_chunk(m, &zs, &st, &[], &[], c, false)).collect()
}

/// Mesh one chunk. `far`: the distant form (walls and a flat roof only: no parapets, tile skirts
/// or gables), about a quarter of the vertices. `lows`: the low byte of each building's facade
/// seed (empty: the building's own seed). `dressed`: buildings a use site gives its own entrance.
///
/// The gable ends of apartment blocks (crate::complex::gable_walls) carry bit 3 of the kind, the
/// shop-front bit of other buildings: an apartment block has no shop fronts (complex::strip_shops),
/// and the facade shader paints those walls blank but for the block's number.
pub fn build_chunk(m: &MapData, zs: &[u8], st: &[u8], lows: &[u8], dressed: &[bool], plan: &ChunkPlan, far: bool) -> MeshBuf {
    let mut mb_own = MeshBuf::default();
    let mb = &mut mb_own;
    let mut tri = Vec::new();
    for &bi in &plan.ids {
        let bi = bi as usize;
        mb.starts.push(mb.vcount() as u32);
        let b = &m.buildings[bi];
        let p = &b.pts;
        let n = p.len();
        let h = b.height.max(3.0);
        mb.buildings += 1;
        let kf_wall = kindflags(b.kind, false, h);
        // Bit 3 of kind marks a street-facing shop-front wall (glass + signage).
        let kf_shop = kindflags((b.kind & 7) | 8, false, h);
        let kf_roof = kindflags(b.kind, true, h);
        // The seed carries the zone (top three bits) and the facade type to the facade shader.
        let low = lows.get(bi).copied().unwrap_or((b.seed & 0xff) as u8);
        let seed = crate::facade::pack_low(low, zs[bi], st[bi]);
        let storeys = crate::storey::storeys(b, zs[bi], seed);
        let style = if far { roof::FLAT } else { roof_style(b) };
        let first = if style == roof::GABLE { eave(p) } else { 0 };
        let ground = crate::groundfloor::plan(b, zs[bi], seed, first, dressed.get(bi).copied().unwrap_or(false));
        mb.st = ground.pack(storeys, crate::groundfloor::NONE);
        let gab = if b.kind == crate::data::kind::APARTMENT && !b.shop { crate::complex::gable_walls(b) } else { Vec::new() };
        if style == roof::GABLE {
            gable(mb, p, h, seed, kf_wall, kf_roof, b, &ground, storeys);
            continue;
        }

        let mass = crate::massing::plan(b, zs[bi], seed, storeys);
        if !mass.is_empty() {
            blocks(mb, b, h, seed, [kf_wall, kf_shop, kf_roof], &ground, storeys, &mass, far);
            continue;
        }

        // Walls
        let mut u = 0.0f32;
        for i in 0..n {
            let a = p[i];
            let bb = p[(i + 1) % n];
            let d = [bb[0] - a[0], bb[1] - a[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if len < 1e-3 {
                continue;
            }
            let nx = d[1] / len;
            let nz = -d[0] / len;
            let nn = [(nx * 127.0) as i8, 0, (nz * 127.0) as i8];
            let u0 = cm(u);
            let u1 = cm(u + len);
            let hv = cm(h);
            let kf = if (b.shop && b.street.get(i).copied().unwrap_or(false)) || gab.get(i).copied().unwrap_or(false) { kf_shop } else { kf_wall };
            mb.st = ground.pack(storeys, ground.class(i, kf == kf_shop));
            let b0 = mb.push([a[0], 0.0, a[1]], nn, [u0, 0, seed, kf]);
            let t0 = mb.push([a[0], h, a[1]], nn, [u0, hv, seed, kf]);
            let t1 = mb.push([bb[0], h, bb[1]], nn, [u1, hv, seed, kf]);
            let b1 = mb.push([bb[0], 0.0, bb[1]], nn, [u1, 0, seed, kf]);
            mb.idx.extend_from_slice(&[b0, t0, t1, b0, t1, b1]);
            // Roof parapet (난간벽): outer face continues the wall, inner face looks onto the roof.
            if h > 5.0 && !far {
                let hp = h + 0.9;
                let hv2 = cm(hp);
                let o0 = mb.push([a[0], h, a[1]], nn, [u0, hv, seed, kf_wall]);
                let o1 = mb.push([a[0], hp, a[1]], nn, [u0, hv2, seed, kf_wall]);
                let o2 = mb.push([bb[0], hp, bb[1]], nn, [u1, hv2, seed, kf_wall]);
                let o3 = mb.push([bb[0], h, bb[1]], nn, [u1, hv, seed, kf_wall]);
                mb.idx.extend_from_slice(&[o0, o1, o2, o0, o2, o3]);
                let ni = [-nn[0], 0, -nn[2]];
                let i0 = mb.push([a[0], h, a[1]], ni, [u0, hv, seed, kf_wall]);
                let i1 = mb.push([a[0], hp, a[1]], ni, [u0, hv2, seed, kf_wall]);
                let i2 = mb.push([bb[0], hp, bb[1]], ni, [u1, hv2, seed, kf_wall]);
                let i3 = mb.push([bb[0], h, bb[1]], ni, [u1, hv, seed, kf_wall]);
                mb.idx.extend_from_slice(&[i0, i2, i1, i0, i3, i2]);
            }
            if style == roof::SKIRT && h > 5.0 {
                // Tiles laid from the parapet head down over the wall head, and the soffit under them.
                let ns = n8([nx * 0.82, 0.57, nz * 0.82]);
                let (ox, oz) = (nx * SKIRT_OUT, nz * SKIRT_OUT);
                let run = cm(((SKIRT_HEAD - SKIRT_FOOT).powi(2) + SKIRT_OUT * SKIRT_OUT).sqrt());
                let s0 = mb.push([a[0] + ox, h + SKIRT_FOOT, a[1] + oz], ns, [u0, 0, seed, kf_roof]);
                let s1 = mb.push([a[0], h + SKIRT_HEAD, a[1]], ns, [u0, run, seed, kf_roof]);
                let s2 = mb.push([bb[0], h + SKIRT_HEAD, bb[1]], ns, [u1, run, seed, kf_roof]);
                let s3 = mb.push([bb[0] + ox, h + SKIRT_FOOT, bb[1] + oz], ns, [u1, 0, seed, kf_roof]);
                mb.idx.extend_from_slice(&[s0, s1, s2, s0, s2, s3]);
                let nd = [0, -127, 0];
                let hv0 = cm(h);
                let f0 = mb.push([a[0], h + SKIRT_FOOT, a[1]], nd, [u0, hv0, seed, kf_wall]);
                let f1 = mb.push([a[0] + ox, h + SKIRT_FOOT, a[1] + oz], nd, [u0, hv0, seed, kf_wall]);
                let f2 = mb.push([bb[0] + ox, h + SKIRT_FOOT, bb[1] + oz], nd, [u1, hv0, seed, kf_wall]);
                let f3 = mb.push([bb[0], h + SKIRT_FOOT, bb[1]], nd, [u1, hv0, seed, kf_wall]);
                mb.idx.extend_from_slice(&[f0, f1, f2, f0, f2, f3]);
                // Hip at the corner this edge starts from: the wedge between the two skirts.
                let pv = p[(i + n - 1) % n];
                let dp = [a[0] - pv[0], a[1] - pv[1]];
                let lp = (dp[0] * dp[0] + dp[1] * dp[1]).sqrt();
                if lp > 1e-3 {
                    let (px, pz) = (dp[1] / lp, -dp[0] / lp);
                    // Convex corners only (a reflex corner's skirts already meet).
                    if dp[0] * d[1] - dp[1] * d[0] > 0.0 {
                        let nh = n8([(nx + px) * 0.5, 0.6, (nz + pz) * 0.5]);
                        let apex = mb.push([a[0], h + SKIRT_HEAD, a[1]], nh, [u0, run, seed, kf_roof]);
                        let q0 = mb.push([a[0] + px * SKIRT_OUT, h + SKIRT_FOOT, a[1] + pz * SKIRT_OUT], nh, [u0, 0, seed, kf_roof]);
                        let q1 = mb.push([a[0] + (px + nx) * SKIRT_OUT, h + SKIRT_FOOT, a[1] + (pz + nz) * SKIRT_OUT], nh, [u0 + 55, 0, seed, kf_roof]);
                        let q2 = mb.push([a[0] + ox, h + SKIRT_FOOT, a[1] + oz], nh, [u0 + 110, 0, seed, kf_roof]);
                        mb.idx.extend_from_slice(&[q0, apex, q1, q1, apex, q2]);
                    }
                }
            }
            u += len;
        }

        // Roof (flat)
        let base = mb.vcount() as u16;
        for v in p {
            mb.push([v[0], h, v[1]], [0, 127, 0], [wrap_cm(v[0]), wrap_cm(v[1]), seed, kf_roof]);
        }
        tri.clear();
        triangulate(p, &mut tri);
        for t in tri.chunks(3) {
            // CCW in (x,z) math => flip to face +y.
            mb.idx.extend_from_slice(&[base + t[0] as u16, base + t[2] as u16, base + t[1] as u16]);
        }
    }
    mb.bounds = plan.bounds;
    mb_own
}

/// The mesh of a building in several blocks and stretches of wall (crate::massing). The ground
/// floor is as on any building; over it each stretch is a piece of its own, u running on along the
/// whole outline as everywhere.
#[allow(clippy::too_many_arguments)]
fn blocks(mb: &mut MeshBuf, b: &crate::data::Building, h: f32, seed: u16, kf: [u16; 3], ground: &crate::groundfloor::Ground, storeys: crate::storey::Storeys, mass: &crate::massing::Mass, far: bool) {
    use crate::massing::{part, HEAD_DEEP};
    let [kf_wall, kf_shop, kf_roof] = kf;
    let n = b.pts.len();
    // where each wall starts along the outline
    let mut at = vec![0.0f32; n + 1];
    for i in 0..n {
        at[i + 1] = at[i] + dist(b.pts[i], b.pts[(i + 1) % n]);
    }
    let foot = storeys[0] as f32 * 0.001;
    let tiers = mass.tiers(b, h);
    let mut tri = Vec::new();
    let quad = |mb: &mut MeshBuf, a: P2, e: P2, y0: f32, y1: f32, nn: [i8; 3], u0: f32, u1: f32, k: u16| {
        let i0 = mb.push([a[0], y0, a[1]], nn, [cm(u0), cm(y0), seed, k]);
        let i1 = mb.push([a[0], y1, a[1]], nn, [cm(u0), cm(y1), seed, k]);
        let i2 = mb.push([e[0], y1, e[1]], nn, [cm(u1), cm(y1), seed, k]);
        let i3 = mb.push([e[0], y0, e[1]], nn, [cm(u1), cm(y0), seed, k]);
        mb.idx.extend_from_slice(&[i0, i1, i2, i0, i2, i3]);
    };
    for (ti, t) in tiers.iter().enumerate() {
        let c = &t.c;
        let next = tiers.get(ti + 1);
        let top = cm(t.to);
        for i in 0..c.len() {
            let (a, e) = (c[i], c[(i + 1) % c.len()]);
            let len = dist(a.p, e.p);
            if len < 1e-2 {
                continue;
            }
            let dir = [(e.p[0] - a.p[0]) / len, (e.p[1] - a.p[1]) / len];
            let nn = [(dir[1] * 127.0) as i8, 0, (-dir[0] * 127.0) as i8];
            let w = a.wall as usize;
            let own = w < n; // (else the wall along a cut)
            let base = at[a.of as usize];
            let (ua, ub) = (a.u, a.u + len);
            let shop = own && b.shop && b.street.get(w).copied().unwrap_or(false);
            let kf = if shop { kf_shop } else { kf_wall };
            mb.st = ground.pack(storeys, if own { ground.class(w, shop) } else { crate::groundfloor::NONE });
            // the wall's stretches here: [from, to, kind + 16 x tint, rise]
            let mut z: Vec<(f32, f32, u16, f32)> = Vec::new();
            {
                z.extend(mass.zones.iter().filter(|z| z.wall == a.of && (z.tier == 0 || z.tier as usize == ti + 1)).filter_map(|z| {
                    let (a, e) = (z.u0.max(ua), z.u1.min(ub));
                    (e - a > 0.05).then_some((a, e, z.kind as u16 | (z.tint as u16) << 4, z.rise))
                }));
            }
            z.sort_by(|a, c| a.0.total_cmp(&c.0));
            let mut run: Vec<(f32, f32, u16, f32)> = Vec::new();
            let mut u = ua;
            for q in z {
                if q.0 - u > 0.02 {
                    run.push((u, q.0, 0, 0.0));
                }
                run.push(q);
                u = q.1;
            }
            if ub - u > 0.02 || run.is_empty() {
                run.push((u, ub, 0, 0.0));
            }
            let one = run.len() == 1 && run[0].2 == 0 && own && len > at[w + 1] - at[w] - 0.02;
            let p = |u: f32| [a.p[0] + dir[0] * (u - ua), a.p[1] + dir[1] * (u - ua)];
            for &(u0, u1, code, rise) in &run {
                let (p0, p1) = (p(u0), p(u1));
                let (g0, g1) = (base + u0, base + u1);
                let ends = if one { [0, 0] } else { [cm(g0), cm(g1).max(1)] };
                let y0 = t.from.max(0.0);
                if y0 < foot {
                    mb.pt = [0, 0, 0, top];
                    quad(mb, p0, p1, y0, foot.min(t.to), nn, g0, g1, kf);
                }
                mb.pt = [code, ends[0], ends[1], top];
                if t.to > foot {
                    quad(mb, p0, p1, y0.max(foot), t.to, nn, g0, g1, kf);
                }
                // The edge of the roof or terrace: a stair head going on up, else the parapet
                // where nothing stands on over the wall.
                let mut bare: Vec<(f32, f32)> = vec![(u0, u1)];
                if let Some(nx) = next {
                    for k in 0..nx.c.len() {
                        let q = nx.c[k];
                        if q.wall != a.wall {
                            continue;
                        }
                        let l = dist(q.p, nx.c[(k + 1) % nx.c.len()].p);
                        bare = bare.iter().flat_map(|&(s, f)| [(s, f.min(q.u)), (s.max(q.u + l), f)]).filter(|x| x.1 - x.0 > 0.05).collect();
                    }
                }
                for (s, f) in bare {
                    let (q0, q1) = (p(s), p(f));
                    let (g0, g1) = (base + s, base + f);
                    let mut deep = HEAD_DEEP;
                    while deep > 0.9 && ![s + 0.1, f - 0.1].iter().all(|&u| { let q = p(u); crate::geom::point_in_polygon([q[0] - dir[1] * deep, q[1] + dir[0] * deep], &b.pts) }) {
                        deep -= 0.8;
                    }
                    if rise > 0.5 && deep > 0.9 {
                        let y = t.to + rise;
                        mb.pt = [code, ends[0], ends[1], cm(y)];
                        quad(mb, q0, q1, t.to, y, nn, g0, g1, kf_wall);
                        let back = |q: P2| [q[0] - dir[1] * deep, q[1] + dir[0] * deep];
                        let (r0, r1) = (back(q0), back(q1));
                        mb.pt = [part::CAP as u16, 1, 2, cm(y)];
                        let side = [(dir[0] * 127.0) as i8, 0, (dir[1] * 127.0) as i8];
                        quad(mb, q1, r1, t.to, y, side, 0.0, deep, kf_wall);
                        quad(mb, r1, r0, t.to, y, [-nn[0], 0, -nn[2]], deep, deep + f - s, kf_wall);
                        quad(mb, r0, q0, t.to, y, [-side[0], 0, -side[2]], 0.0, deep, kf_wall);
                        mb.pt = [0, 0, 0, cm(y)];
                        let i0 = mb.vcount() as u16;
                        for q in [q0, r0, r1, q1] {
                            mb.push([q[0], y, q[1]], [0, 127, 0], [wrap_cm(q[0]), wrap_cm(q[1]), seed, kf_roof]);
                        }
                        mb.idx.extend_from_slice(&[i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3]);
                    } else if !far && h > 5.0 {
                        let y = t.to + 0.9;
                        mb.pt = [part::CAP as u16, 1, 2, top];
                        quad(mb, q0, q1, t.to, y, nn, g0, g1, kf_wall);
                        let i = mb.idx.len();
                        quad(mb, q0, q1, t.to, y, [-nn[0], 0, -nn[2]], g0, g1, kf_wall);
                        // (its inner face, the other way round)
                        for t in mb.idx[i..].chunks_mut(3) {
                            t.swap(1, 2);
                        }
                    }
                }
            }
        }
        // the roof or terrace over this block
        mb.st = ground.pack(storeys, crate::groundfloor::NONE);
        mb.pt = [0, 0, 0, top];
        let o: Vec<P2> = c.iter().map(|k| k.p).collect();
        let i0 = mb.vcount() as u16;
        for v in &o {
            mb.push([v[0], t.to, v[1]], [0, 127, 0], [wrap_cm(v[0]), wrap_cm(v[1]), seed, kf_roof]);
        }
        tri.clear();
        triangulate(&o, &mut tri);
        for t in tri.chunks(3) {
            mb.idx.extend_from_slice(&[i0 + t[0] as u16, i0 + t[2] as u16, i0 + t[1] as u16]);
        }
    }
    // The blocks on the roof.
    for q in &mass.heads {
        let w = q.wall as usize;
        let (a, e) = (b.pts[w], b.pts[(w + 1) % n]);
        let len = dist(a, e).max(1e-3);
        let dir = [(e[0] - a[0]) / len, (e[1] - a[1]) / len];
        let p = |u: f32, d: f32| [a[0] + dir[0] * u - dir[1] * d, a[1] + dir[1] * u + dir[0] * d];
        // (its corners on the roof, else it stands further in)
        let on = |d1: f32| [(q.u0 + 0.2, d1), (q.u1 - 0.2, d1), (q.u0 + 0.2, q.d0 + 0.2), (q.u1 - 0.2, q.d0 + 0.2)].iter().all(|&(u, d)| { let x = p(u, d); crate::geom::point_in_polygon(x, &b.pts) && mass.top_at(b, x, h) >= h - 0.01 });
        let mut d1 = q.d1;
        while d1 > q.d0 + 2.0 && !on(d1) {
            d1 -= 1.0;
        }
        if !on(d1) {
            continue;
        }
        let y = h + q.rise;
        let c = [p(q.u0, q.d0), p(q.u1, q.d0), p(q.u1, d1), p(q.u0, d1)];
        mb.st = ground.pack(storeys, crate::groundfloor::NONE);
        for i in 0..4 {
            let (s, t) = (c[i], c[(i + 1) % 4]);
            let l = dist(s, t);
            let d = [(t[0] - s[0]) / l, (t[1] - s[1]) / l];
            mb.pt = [q.kind, 1, cm(l).max(2), cm(y)];
            quad(mb, s, t, h, y, [(d[1] * 127.0) as i8, 0, (-d[0] * 127.0) as i8], 0.0, l, kf_wall);
        }
        mb.pt = [0, 0, 0, cm(y)];
        let i0 = mb.vcount() as u16;
        for v in c {
            mb.push([v[0], y, v[1]], [0, 127, 0], [wrap_cm(v[0]), wrap_cm(v[1]), seed, kf_roof]);
        }
        mb.idx.extend_from_slice(&[i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2]);
    }
    mb.pt = [0; 4];
}

#[derive(Default)]
pub struct RoadBuf {
    pub pos: Vec<f32>,
    /// Per vertex: along (m), across (m), kind, half width (m).
    pub attr: Vec<f32>,
    /// Per vertex normal (x, y, z as i8; up for flat ground, sideways on kerbs).
    pub nrm: Vec<i8>,
    pub idx: Vec<u32>,
}

pub const SIDEWALK: u8 = 9;

pub(crate) fn road_y(kind: u8) -> f32 {
    match kind {
        road::PRIMARY => 0.080,
        road::SECONDARY => 0.072,
        road::LINK => 0.068,
        road::TERTIARY => 0.064,
        road::PEDESTRIAN => 0.058,
        road::RESIDENTIAL => 0.054,
        road::SERVICE => 0.050,
        road::FOOTWAY => 0.046,
        road::BUS => 0.082,
        _ => 0.030,
    }
}

/// Ribbon between two signed offsets along the left normal (left > right).
/// `lift`: per point height over `y` (a road off the ground, crate::roadlevel), or empty. `lean`:
/// what an edge point is higher than its middle point at that height (Levels::lean).
fn ribbon(rb: &mut RoadBuf, pts: &[P2], lift: &[f32], lean: &dyn Fn(P2, P2, f32) -> f32, left: f32, right: f32, y0: f32, kind_attr: f32, half: f32) {
    let n = pts.len();
    if n < 2 {
        return;
    }
    let base = (rb.pos.len() / 3) as u32;
    let mut hairpins: Vec<(P2, f32)> = Vec::new();
    let mut along = 0.0f32;
    let seg = |a: P2, b: P2| {
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
        [d[0] / l, d[1] / l]
    };
    // Rows of the strip (its left and right vertex) and where a new strip starts.
    let mut rows = 0u32;
    let mut breaks: Vec<u32> = Vec::new();
    for i in 0..n {
        let t_in = if i > 0 { Some(seg(pts[i - 1], pts[i])) } else { None };
        let t_out = if i + 1 < n { Some(seg(pts[i], pts[i + 1])) } else { None };
        if i > 0 {
            along += crate::geom::dist2(pts[i - 1], pts[i]).sqrt();
        }
        let p = pts[i];
        let y = y0 + lift.get(i).copied().unwrap_or(0.0);
        let mut row = |nrm: P2, k: f32| {
            for o in [left, right] {
                let e = [p[0] + nrm[0] * o * k, p[1] + nrm[1] * o * k];
                rb.pos.extend_from_slice(&[e[0], y + lean(p, e, y - y0), e[1]]);
                rb.attr.extend_from_slice(&[along, o, kind_attr, half]);
            }
            rb.nrm.extend_from_slice(&[0, 127, 0, 0, 127, 0]);
        };
        if let (Some(a), Some(b)) = (t_in, t_out) {
            // doubling back (over 105 degrees): a mitre there pinches both pieces to nothing, so
            // each ends square and the turn is rounded off below
            if a[0] * b[0] + a[1] * b[1] < -0.26 {
                row([a[1], -a[0]], 1.0);
                row([b[1], -b[0]], 1.0);
                rows += 2;
                breaks.push(rows - 1);
                hairpins.push((p, y));
                continue;
            }
        }
        let t = match (t_in, t_out) {
            (Some(a), Some(b)) => {
                let s = [a[0] + b[0], a[1] + b[1]];
                let l = (s[0] * s[0] + s[1] * s[1]).sqrt();
                if l < 1e-4 { b } else { [s[0] / l, s[1] / l] }
            }
            (Some(a), None) => a,
            (None, Some(b)) => b,
            _ => [1.0, 0.0],
        };
        let nrm = [t[1], -t[0]];
        let ref_t = t_out.or(t_in).unwrap();
        let ref_n = [ref_t[1], -ref_t[0]];
        let k = 1.0 / (nrm[0] * ref_n[0] + nrm[1] * ref_n[1]).abs().max(0.5);
        row(nrm, k);
        rows += 1;
    }
    for i in (0..rows - 1).filter(|i| !breaks.contains(&(i + 1))) {
        let l0 = base + i * 2;
        let r0 = l0 + 1;
        let l1 = l0 + 2;
        let r1 = l0 + 3;
        // each triangle faces up by itself: at a sharp bend the inner edge runs backwards and the
        // two halves of the piece wind opposite ways
        let at = |i: u32| [rb.pos[(i * 3) as usize], rb.pos[(i * 3 + 2) as usize]];
        for (a, b, c) in [(l0, r0, l1), (r0, r1, l1)] {
            let (pa, pb, pc) = (at(a), at(b), at(c));
            let cr = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
            rb.idx.extend_from_slice(&if cr < 0.0 { [a, b, c] } else { [a, c, b] });
        }
    }
    for (p, y) in hairpins {
        let r = left.abs().max(right.abs());
        let rim: Vec<P2> = (0..=12).map(|k| (k as f32 / 12.0 * std::f32::consts::TAU).sin_cos()).map(|(s, c)| [p[0] + r * c, p[1] + r * s]).collect();
        // (a footbridge's stair folding back keeps its own paving)
        let base = kind_attr as u32 & 15;
        let foot = matches!(base as u8, road::FOOTWAY | road::PEDESTRIAN);
        fan(rb, p, &rim, y - 0.0005, if foot { base as f32 } else { road::SERVICE as f32 });
    }
}

/// A fan of plain asphalt about `o` (the shader's carriageway with no width of its own: no lines,
/// no gutter), facing up.
fn fan(rb: &mut RoadBuf, o: P2, rim: &[P2], y: f32, kind: f32) {
    fan_at(rb, o, rim, &|_| y, kind);
}

/// The same with a height for each corner (0: the middle, then the rim).
fn fan_at(rb: &mut RoadBuf, o: P2, rim: &[P2], y: &dyn Fn(usize) -> f32, kind: f32) {
    let base = (rb.pos.len() / 3) as u32;
    for (k, p) in std::iter::once(&o).chain(rim).enumerate() {
        rb.pos.extend_from_slice(&[p[0], y(k), p[1]]);
        rb.attr.extend_from_slice(&[p[0] - o[0], p[1] - o[1], kind, 0.0]);
        rb.nrm.extend_from_slice(&[0, 127, 0]);
    }
    for k in 0..rim.len() as u32 - 1 {
        let (a, b) = (rim[k as usize], rim[k as usize + 1]);
        let x = (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        rb.idx.extend_from_slice(&if x > 0.0 { [base, base + k + 2, base + k + 1] } else { [base, base + k + 1, base + k + 2] });
    }
}

/// How a corner between two carriageways is rounded off (`corners`): the kerb leaves both edges
/// `cut` metres from the sharp corner `p` on an arc of radius `r` about `c`.
#[derive(Clone, Copy, Debug)]
pub struct Corner {
    pub p: P2,
    pub c: P2,
    pub r: f32,
    /// Unit directions from `c` to where the arc meets the two edges.
    pub n0: P2,
    pub n1: P2,
    /// The two carriageways (their heights, where they are off the ground).
    ways: [u32; 2],
}

/// One way out of a junction vertex: unit direction, half width, class, length of its first piece.
#[derive(Clone, Copy)]
struct Arm {
    u: P2,
    h: f32,
    kind: u8,
    len: f32,
    end: bool,
    way: u32,
}

/// The arms at each vertex the roads `ids` share at grade, sorted round it. `raised`: those off the
/// ground as well, the roads of each height by themselves.
fn junction_arms(m: &MapData, ids: &[u32], within: Option<(P2, P2)>, raised: bool, f: &mut dyn FnMut(P2, &[Arm])) {
    use crate::geom::FastMap;
    let key = |p: P2| ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32);
    // (vertices near the asked box only; those of one road alone are of no interest)
    let mut at: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    for &i in ids {
        let r = &m.roads[i as usize];
        let n = r.pts.len();
        if n < 2 || matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN | road::BUS) {
            continue;
        }
        for (k, p) in r.pts.iter().enumerate() {
            if within.map_or(true, |(lo, hi)| p[0] > lo[0] && p[0] < hi[0] && p[1] > lo[1] && p[1] < hi[1]) {
                at.entry(key(*p)).or_default().push((i, k as u32));
            }
        }
    }
    let mut nodes: Vec<_> = at.into_iter().filter(|(_, l)| l.len() > 1).collect();
    nodes.sort_unstable_by_key(|n| n.0);
    let mut arms: Vec<Arm> = Vec::new();
    for (_, l) in &nodes {
        let p = m.roads[l[0].0 as usize].pts[l[0].1 as usize];
        let mut lifts: Vec<f32> = if m.levels.is_some() { l.iter().map(|q| m.road_lift(q.0 as usize, p)).collect() } else { vec![0.0; l.len()] };
        let up = lifts.iter().any(|y| y.abs() > 0.05);
        if up && !raised {
            continue;
        }
        // one height at a time (all at once at grade)
        while let Some(&y0) = lifts.iter().find(|y| !y.is_nan()) {
            arms.clear();
            for (&(i, k), y) in l.iter().zip(&mut lifts) {
                if up && !((*y - y0).abs() < 0.3) {
                    continue;
                }
                *y = f32::NAN;
                let r = &m.roads[i as usize];
                let k = k as usize;
                let end = k == 0 || k + 1 == r.pts.len();
                for q in [k.checked_sub(1), Some(k + 1)].into_iter().flatten().filter(|&q| q < r.pts.len()) {
                    let d = [r.pts[q][0] - p[0], r.pts[q][1] - p[1]];
                    let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                    if len > 0.05 {
                        arms.push(Arm { u: [d[0] / len, d[1] / len], h: r.width * 0.5, kind: r.kind & !ONEWAY, len, end, way: i });
                    }
                }
            }
            if arms.len() < 2 {
                continue;
            }
            arms.sort_by(|a, b| a.u[1].atan2(a.u[0]).total_cmp(&b.u[1].atan2(b.u[0])));
            f(p, &arms);
        }
    }
}

/// Angle from arm `a` round to arm `b` (0..2 pi, towards rising atan2).
fn arm_gap(a: &Arm, b: &Arm) -> f32 {
    let g = (a.u[0] * b.u[1] - a.u[1] * b.u[0]).atan2(a.u[0] * b.u[0] + a.u[1] * b.u[1]);
    if g <= 1e-4 { g + std::f32::consts::TAU } else { g }
}

/// Where the edges of arms `a` and `b` that face each other cross, from the vertex.
fn edge_cross(a: &Arm, b: &Arm) -> Option<P2> {
    // a's edge: a.h (-uy, ux) + s u; b's edge: b.h (uy, -ux) + t u
    let (oa, ob) = ([-a.u[1] * a.h, a.u[0] * a.h], [b.u[1] * b.h, -b.u[0] * b.h]);
    let x = a.u[0] * b.u[1] - a.u[1] * b.u[0];
    if x.abs() < 0.05 {
        return None;
    }
    let d = [ob[0] - oa[0], ob[1] - oa[1]];
    let s = (d[0] * b.u[1] - d[1] * b.u[0]) / x;
    Some([oa[0] + a.u[0] * s, oa[1] + a.u[1] * s])
}

/// The rounded corners between the carriageways `ids` at grade (kerb radii are 3-8 m on the real
/// streets; here the arc ends 2.4 m from the corner, before the crossings 2.7 m along).
pub fn corners(m: &MapData, ids: &[u32], within: Option<(P2, P2)>) -> Vec<Corner> {
    corners_of(m, ids, within, false)
}

fn corners_of(m: &MapData, ids: &[u32], within: Option<(P2, P2)>, raised: bool) -> Vec<Corner> {
    let mut out = Vec::new();
    junction_arms(m, ids, within, raised, &mut |v, arms| {
        for k in 0..arms.len() {
            let (a, b) = (&arms[k], &arms[(k + 1) % arms.len()]);
            let g = arm_gap(a, b);
            if !(0.7..2.62).contains(&g) || a.kind == road::SERVICE && b.kind == road::SERVICE {
                continue;
            }
            let cut = if crate::lanes::marked(a.kind) && crate::lanes::marked(b.kind) { 2.4 } else { 1.5 };
            let Some(p) = edge_cross(a, b) else { continue };
            let along = |q: &Arm| p[0] * q.u[0] + p[1] * q.u[1];
            if along(a) + cut > a.len || along(b) + cut > b.len {
                continue;
            }
            let r = cut * (g * 0.5).tan();
            let t0 = [p[0] + a.u[0] * cut, p[1] + a.u[1] * cut];
            // the centre is off a's edge, away from a's own lanes
            let (n0, n1) = ([a.u[1], -a.u[0]], [-b.u[1], b.u[0]]);
            let c = [t0[0] - n0[0] * r, t0[1] - n0[1] * r];
            out.push(Corner { p: [v[0] + p[0], v[1] + p[1]], c: [v[0] + c[0], v[1] + c[1]], r, n0, n1, ways: [a.way, b.way] });
        }
    });
    out
}

/// Asphalt where carriageways meet and their square-ended ribbons do not: the wedge outside a
/// bend between two ways, and the rounded corners. Laid just under the ribbons.
pub fn joint_fill(rb: &mut RoadBuf, m: &MapData, ids: &[u32], within: Option<(P2, P2)>) {
    let y = road_y(road::SERVICE) - 0.001;
    // Off the ground a corner lies as high as the two roads it is between (the nearer to one of
    // them the more like it).
    let laid = |rb: &mut RoadBuf, o: P2, rim: &[P2], ways: [u32; 2]| {
        let flat = m.road_profile(ways[0] as usize).is_none() && m.road_profile(ways[1] as usize).is_none();
        let up = |k: usize| {
            if flat {
                return y;
            }
            let (p, t) = if k == 0 { (o, 0.5) } else { (rim[k - 1], (k - 1) as f32 / (rim.len() - 1).max(1) as f32) };
            let [a, b] = ways.map(|w| m.road_lift(w as usize, p));
            y + a + (b - a) * t
        };
        fan_at(rb, o, rim, &up, road::SERVICE as f32);
    };
    // vertices three marked arms meet at (box_fill)
    let mut boxes: Vec<P2> = Vec::new();
    junction_arms(m, ids, within, true, &mut |v, arms| {
        if arms.iter().filter(|a| crate::lanes::marked(a.kind)).count() >= 3 && m.road_lift(arms[0].way as usize, v).abs() < 0.05 {
            boxes.push(v);
        }
        if !arms.iter().any(|a| a.end) {
            return;
        }
        // neighbours all round; then the wide arms alone, where a narrow one comes between them
        // and does not cover the wedge
        let (mut h1, mut h2) = (0.0f32, 0.0f32);
        for a in arms {
            (h1, h2) = if a.h > h1 { (a.h, h1) } else { (h1, h2.max(a.h)) };
        }
        let wide: Vec<Arm> = arms.iter().copied().filter(|a| a.h >= h2 * 0.75).collect();
        let pairs = |l: &[Arm]| -> Vec<(Arm, Arm)> { (0..l.len()).map(|k| (l[k], l[(k + 1) % l.len()])).collect() };
        let mut all = pairs(arms);
        if wide.len() < arms.len() && wide.len() > 1 {
            all.extend(pairs(&wide));
        }
        for (a, b) in &all {
            let g = arm_gap(a, b);
            if g < std::f32::consts::PI + 0.01 && arms.len() > 1 && (a.h - b.h).abs() < 0.01 || g < 2.0 {
                continue;
            }
            let (ca, cb) = ([-a.u[1] * a.h, a.u[0] * a.h], [b.u[1] * b.h, -b.u[0] * b.h]);
            let mut rim = vec![[v[0] + ca[0], v[1] + ca[1]]];
            if g > std::f32::consts::PI + 0.01 {
                let top = a.h.max(b.h);
                match edge_cross(a, b) {
                    // the two edges run on to where they meet
                    Some(p) if p[0].hypot(p[1]) < top * 1.45 => rim.push([v[0] + p[0], v[1] + p[1]]),
                    // a sharp turn: round it off at the narrower road's half width
                    _ => {
                        let h = a.h.min(b.h);
                        let a0 = ca[1].atan2(ca[0]);
                        let span = g - std::f32::consts::PI;
                        for q in 0..=6 {
                            let (s, c) = (a0 + span * q as f32 / 6.0).sin_cos();
                            rim.push([v[0] + c * h, v[1] + s * h]);
                        }
                    }
                }
            }
            rim.push([v[0] + cb[0], v[1] + cb[1]]);
            laid(rb, v, &rim, [a.way, b.way]);
        }
    });
    for c in corners_of(m, ids, within, true) {
        let (a0, a1) = (c.n0[1].atan2(c.n0[0]), c.n1[1].atan2(c.n1[0]));
        let mut d = a1 - a0;
        while d > std::f32::consts::PI {
            d -= std::f32::consts::TAU;
        }
        while d < -std::f32::consts::PI {
            d += std::f32::consts::TAU;
        }
        let rim: Vec<P2> = (0..=6)
            .map(|k| {
                let (s, k) = (a0 + d * k as f32 / 6.0).sin_cos();
                [c.c[0] + k * c.r, c.c[1] + s * c.r]
            })
            .collect();
        laid(rb, c.p, &rim, c.ways);
    }
    if within.is_some() {
        box_fill(rb, &boxes);
    }
}

/// Asphalt over the scraps of ground left inside a junction where divided streets cross: pieces
/// under 40 m2 shut in by carriageways on every side. A piece a slip road helps to shut in is a
/// traffic island and stays, unless it is a mere scrap (under 4 m2).
fn box_fill(rb: &mut RoadBuf, forks: &[P2]) {
    const RES: f32 = 0.25;
    const PAD: f32 = 12.0;
    let drawn = rb.idx.len() / 3;
    let mut done = vec![false; forks.len()];
    let mut px: Vec<u8> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    for s in 0..forks.len() {
        if done[s] {
            continue;
        }
        // the vertices of one crossing: each within 40 m of the first
        let (mut lo, mut hi, mut n) = (forks[s], forks[s], 0);
        for q in s..forks.len() {
            if !done[q] && crate::geom::dist2(forks[q], forks[s]) < 1600.0 {
                done[q] = true;
                n += 1;
                lo = [lo[0].min(forks[q][0]), lo[1].min(forks[q][1])];
                hi = [hi[0].max(forks[q][0]), hi[1].max(forks[q][1])];
            }
        }
        if n < 2 {
            continue; // (one vertex has no box)
        }
        (lo, hi) = ([lo[0] - PAD, lo[1] - PAD], [hi[0] + PAD, hi[1] + PAD]);
        let (w, h) = (((hi[0] - lo[0]) / RES) as usize, ((hi[1] - lo[1]) / RES) as usize);
        px.clear();
        px.resize(w * h, 0);
        // the carriageways drawn so far, at grade
        for k in 0..drawn {
            let v = [0, 1, 2].map(|q| rb.idx[k * 3 + q] as usize);
            let q = v.map(|i| [(rb.pos[i * 3] - lo[0]) / RES, (rb.pos[i * 3 + 2] - lo[1]) / RES]);
            let (x0, x1) = (q[0][0].min(q[1][0]).min(q[2][0]), q[0][0].max(q[1][0]).max(q[2][0]));
            let (z0, z1) = (q[0][1].min(q[1][1]).min(q[2][1]), q[0][1].max(q[1][1]).max(q[2][1]));
            if x1 < 0.0 || z1 < 0.0 || x0 > w as f32 || z0 > h as f32 || v.iter().any(|&i| rb.pos[i * 3 + 1].abs() > 0.3) {
                continue;
            }
            let base = (rb.attr[v[0] * 4 + 2] as u32 & 15) as u8;
            if matches!(base, road::FOOTWAY | road::PEDESTRIAN) {
                continue;
            }
            let bit = if base == road::LINK { 2 } else { 1 };
            for j in (z0 - 0.5).ceil().max(0.0) as usize..((z1 + 0.5).floor().max(0.0) as usize).min(h) {
                let z = j as f32 + 0.5;
                let (mut a, mut b) = (f32::MAX, f32::MIN);
                for e in 0..3 {
                    let (p, r) = (q[e], q[(e + 1) % 3]);
                    if (p[1] <= z) != (r[1] <= z) {
                        let x = p[0] + (r[0] - p[0]) * (z - p[1]) / (r[1] - p[1]);
                        (a, b) = (a.min(x), b.max(x));
                    }
                }
                let (a, b) = ((a - 0.5).ceil().max(0.0) as usize, ((b + 0.5).floor().max(0.0) as usize).min(w));
                if a < b {
                    px[j * w + a..j * w + b].iter_mut().for_each(|p| *p |= bit);
                }
            }
        }
        for s in 0..w * h {
            if px[s] != 0 || s % w == 0 || s < w || s % w + 1 == w || s + w >= w * h {
                continue;
            }
            let mut piece = vec![s];
            px[s] = 4;
            stack.push(s);
            let (mut open, mut slip) = (false, false);
            while let Some(q) = stack.pop() {
                for o in [q - 1, q + 1, q - w, q + w] {
                    if px[o] == 0 {
                        // (the raster's rim is left alone, so every piece reaching it knows)
                        if o % w == 0 || o < w || o % w + 1 == w || o + w >= w * h {
                            open = true;
                            continue;
                        }
                        px[o] = 4;
                        stack.push(o);
                        if piece.len() <= 640 {
                            piece.push(o);
                        }
                    }
                    slip |= px[o] == 2;
                }
            }
            if open || piece.len() > if slip { 64 } else { 640 } {
                continue;
            }
            // laid in runs along x, a little under the carriageways round it
            piece.sort_unstable();
            let mut k = 0;
            while k < piece.len() {
                let mut e = k;
                while e + 1 < piece.len() && piece[e + 1] == piece[e] + 1 && piece[e + 1] / w == piece[k] / w {
                    e += 1;
                }
                let (x0, x1) = (lo[0] + (piece[k] % w) as f32 * RES - 0.2, lo[0] + (piece[e] % w + 1) as f32 * RES + 0.2);
                let z0 = lo[1] + (piece[k] / w) as f32 * RES;
                let c = [(x0 + x1) * 0.5, z0 + RES * 0.5];
                let (za, zb) = (z0 - 0.13, z0 + RES + 0.13);
                fan(rb, [x0, c[1]], &[[x0, za], [x1, za], [x1, zb], [x0, zb]], road_y(road::FOOTWAY) - 0.002, road::SERVICE as f32);
                k = e + 1;
            }
        }
    }
}

/// Carriageways plus raised pavements with kerbs (see kerb.rs). `crosswalks`
/// (x, z, yaw, width, length each) lower the kerb at their ends.
pub fn build_roads(m: &MapData, crosswalks: &[f32]) -> (RoadBuf, crate::kerb::Ground) {
    let mut rb = RoadBuf::default();
    for i in 0..m.roads.len() {
        road_ribbon(&mut rb, m, i, None);
    }
    joint_fill(&mut rb, m, &(0..m.roads.len() as u32).collect::<Vec<_>>(), None);
    let ground = crate::kerb::build(m, crosswalks, &mut rb);
    (rb, ground)
}

/// The carriageway of road `i` (its map index sets the small height offset against z-fighting).
/// `near`: the roads around it (a streaming cell's list), or None for the whole map.
pub fn road_ribbon(rb: &mut RoadBuf, m: &MapData, i: usize, near: Option<&[u32]>) {
    let r = &m.roads[i];
    let base = r.kind & !ONEWAY;
    let oneway = r.kind & ONEWAY != 0;
    let eps = (i % 16) as f32 * 0.0004;
    let h = r.width * 0.5;
    // Hongdae Red Road: 어울마당로's lanes carry red anti-slip surfacing (crate::streets).
    let red = crate::streets::back_street(m, i).is_some();
    // A median bus lane the map has on a street without one (crate::streets::settle) is drawn as
    // one of the street's general lanes (+128).
    let general = crate::streets::general_bus_lane(m, i);
    let plain = base == road::BUS && !general && bus_lane_plain(m, i, near);
    // +256: its lanes are painted as decals near the camera (crate::lanes, render/lanemarks.ts).
    let kind_attr = base as f32 + if oneway { 16.0 } else { 0.0 } + if red { 32.0 } else { 0.0 } + if plain { 64.0 } else { 0.0 } + if general { 128.0 } else { 0.0 } + if crate::lanes::marked(base) { 256.0 } else { 0.0 };
    // Off the ground (ramps, flyovers, underpasses): the solved profile, crossing points included.
    let (pts, lift) = m.road_profile(i).unwrap_or((&r.pts, &[]));
    let lean = |c: P2, p: P2, h: f32| m.levels.as_ref().map_or(0.0, |l| l.lean(i, c, p, h));
    // (a square drawn as a ring of footway, 걷고싶은거리: the street's own paving is its floor)
    if base == road::PEDESTRIAN && crate::streets::square_beside(m, i) {
        return;
    }
    // (a bridge over the river is level across over land that falls in no straight line: in strips)
    let strips = if m.levels.as_ref().is_some_and(|l| l.level_across(i)) { (h / 1.25).ceil() as usize } else { 1 };
    for k in 0..strips {
        let o = |k: usize| h - 2.0 * h * k as f32 / strips as f32;
        ribbon(rb, pts, lift, &lean, o(k), o(k + 1), road_y(base) + eps, kind_attr, h);
    }
    if base == road::BUS {
        // the seam to the lane beside it (the map's widths leave a hand's breadth of bare ground)
        ribbon(rb, pts, lift, &lean, h + 0.4, -h - 0.4, road_y(road::SERVICE) + 0.002, road::SERVICE as f32, 0.0);
    }
    if oneway {
        median_fill(rb, m, i, near, road_y(base) + eps, kind_attr);
    }
}

/// Asphalt between a one-way carriageway's median edge and the median bus lane beside it
/// (crate::streets::median_gap): the street's leftmost general lane runs up to the bus lane's
/// blue line, where OSM's nominal widths leave a strip of bare ground. Drawn as the inside of the
/// carriageway (no gutter, no markings of its own: crate::lanes paints the lane line).
fn median_fill(rb: &mut RoadBuf, m: &MapData, i: usize, near: Option<&[u32]>, y: f32, kind_attr: f32) {
    let r = &m.roads[i];
    let mg = crate::streets::median_gap(m, i, near);
    if !mg.gap.iter().any(|g| g.map_or(false, |g| g >= 0.15)) {
        return;
    }
    let n = mg.pts.len();
    let h = r.width * 0.5;
    let seg = |a: P2, b: P2| {
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
        [d[0] / l, d[1] / l]
    };
    // mitred left normal and its stretch per sample (as `ribbon`; samples between the
    // carriageway's own points are on a straight line)
    let pts = &mg.pts;
    let nrm: Vec<(P2, f32)> = (0..n)
        .map(|k| {
            let t_in = if k > 0 { Some(seg(pts[k - 1], pts[k])) } else { None };
            let t_out = if k + 1 < n { Some(seg(pts[k], pts[k + 1])) } else { None };
            let t = match (t_in, t_out) {
                (Some(a), Some(b)) => {
                    let s = [a[0] + b[0], a[1] + b[1]];
                    let l = (s[0] * s[0] + s[1] * s[1]).sqrt();
                    if l < 1e-4 { b } else { [s[0] / l, s[1] / l] }
                }
                (Some(a), None) => a,
                (None, Some(b)) => b,
                _ => [1.0, 0.0],
            };
            let nv = [t[1], -t[0]];
            let rt = t_out.or(t_in).unwrap();
            let k = 1.0 / (nv[0] * rt[1] - nv[1] * rt[0]).abs().max(0.5);
            (nv, k)
        })
        .collect();
    // The shader reads the fill as the inside of the carriageway, mirrored in from its left lane
    // (x from 1.4 m inside the edge, inwards): no gutter, no edge snow, the lane surface.
    let x_of = |o: f32| (h - 1.4) - (o - h);
    for k in 0..n - 1 {
        if crate::geom::dist2(pts[k], pts[k + 1]) < 1e-6 {
            continue;
        }
        if let (Some(g0), Some(g1)) = (mg.gap[k], mg.gap[k + 1]) {
            // (on a deck or in a cutting the lanes are the structure's: crate::roadlevel)
            if g0.max(g1) >= 0.15 && [k, k + 1].iter().all(|&q| m.road_lift(i, pts[q]).abs() < 0.3) {
                let base = (rb.pos.len() / 3) as u32;
                for kk in [k, k + 1] {
                    let (nv, s) = nrm[kk];
                    let p = pts[kk];
                    let g = mg.gap[kk].unwrap();
                    for o in [h, h + g] {
                        rb.pos.extend_from_slice(&[p[0] + nv[0] * o * s, y + m.road_lift(i, p), p[1] + nv[1] * o * s]);
                        rb.attr.extend_from_slice(&[mg.cum[kk], x_of(o), kind_attr, h]);
                        rb.nrm.extend_from_slice(&[0, 127, 0]);
                    }
                }
                let (l0, r0, l1, r1) = (base, base + 1, base + 2, base + 3);
                let pa = [rb.pos[(l0 * 3) as usize], rb.pos[(l0 * 3 + 2) as usize]];
                let pb = [rb.pos[(r0 * 3) as usize], rb.pos[(r0 * 3 + 2) as usize]];
                let pc = [rb.pos[(l1 * 3) as usize], rb.pos[(l1 * 3 + 2) as usize]];
                let cr = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
                if cr < 0.0 {
                    rb.idx.extend_from_slice(&[l0, r0, l1, r0, r1, l1]);
                } else {
                    rb.idx.extend_from_slice(&[l0, l1, r0, r0, l1, r1]);
                }
            }
        }
    }
}

/// Streets whose median bus lanes still carry the red surfacing of the 2004 busways. None is
/// listed: every median lane seen in a photograph is grey asphalt between the blue lane line and
/// the yellow centre line (종로1가 2018 and 2020, 양화로 at 홍대입구 2026-08, 통일로 서울역~서대문
/// 2023~2026, 한강대로 서울역~삼각지 2023). The other streets were not seen and follow those
/// four; a street found red in a photograph goes here.
const RED_BUS_STREETS: &[&str] = &[];

/// Is bus lane `i` (an unnamed overlay in the map) plain asphalt, i.e. not on one of
/// `RED_BUS_STREETS`? Its street is the named carriageway nearest the middle of the lane.
fn bus_lane_plain(m: &MapData, i: usize, near: Option<&[u32]>) -> bool {
    if RED_BUS_STREETS.is_empty() {
        return true;
    }
    crate::streets::street_of(m, i, near).map_or(true, |n| !RED_BUS_STREETS.contains(&m.name(n)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Building;

    #[test]
    fn box_building_has_outward_walls_and_up_roof() {
        let mut pts = vec![[0.0, 0.0], [10.0, 0.0], [10.0, 10.0], [0.0, 10.0]];
        crate::geom::clean_polygon(&mut pts, 0.1);
        let m = MapData {
            buildings: vec![Building { pts, height: 9.0, levels: 3, kind: 2, seed: 1, ..Default::default() }],
            ..Default::default()
        };
        let ch = build_chunks(&m, 100.0);
        assert_eq!(ch.len(), 1);
        let mb = &ch[0];
        assert_eq!(mb.vcount(), 4 * 12 + 4);
        assert_eq!(mb.idx.len(), 4 * 18 + 2 * 3);
        // Check every triangle's geometric normal agrees with its vertex normal.
        for t in mb.idx.chunks(3) {
            let v = |i: u16| {
                let i = i as usize * 3;
                [mb.pos[i], mb.pos[i + 1], mb.pos[i + 2]]
            };
            let (a, b, c) = (v(t[0]), v(t[1]), v(t[2]));
            let e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            let e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            let g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            let ni = t[0] as usize * 3;
            let n = [mb.nrm[ni] as f32, mb.nrm[ni + 1] as f32, mb.nrm[ni + 2] as f32];
            assert!(g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0.0);
        }
    }
}
