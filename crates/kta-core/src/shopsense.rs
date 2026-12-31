//! Which buildings may carry shop signs (docs (101)).
//!
//! The data tool gave a shop front to a share of the street buildings by lot: 92 % of the ones of
//! unknown use, 35 % of the houses, and filled every street wall of theirs with fascias. The shop
//! register (소상공인시장진흥공단 상가정보, data-src/biz, joined to the buildings it stands in) says
//! otherwise: of the street buildings of unknown use round Euljiro and Hongdae 6-10 % hold any
//! business, of the houses 18-37 %, against 60-97 % of the commercial buildings. And a public
//! building one real shop was mapped on had all its other bays filled as well.
//!
//! `tame` puts that right at boot, before anything reads the shops: buildings whose fronts are all
//! made up keep them by a fixed draw of their seed and outline at about the register's share; a
//! school keeps none; a public building keeps only the shops the map has on it. A made-up front is
//! known by its place: the density pass set one in the middle of each bay of about 6 m, a mapped
//! shop stands where the map has it.
//!
//! `sites` names the buildings the overlays change after loading (apartment complexes, use sites,
//! campuses), so that the sign layer can settle every wall before the first frame.

use crate::complex;
use crate::data::{grounds, kind, Building, MapData, Sign};
use crate::geom::{point_in_polygon, FastMap, P2};
use crate::mesh::zone;
use crate::realuse::{self, class};

const C: f32 = 24.0;

/// The share of its street front the map's own shops must take for a public building, a car park or
/// a hotel to keep them.
const MAPPED_FRONT: f32 = 1.0 / 3.0;

/// A building of a use of its own, no place of trade: public, a station, a works or a warehouse.
/// It never has a made-up shop.
pub fn own_use(b: &Building) -> bool {
    matches!(b.kind, kind::PUBLIC | kind::TRANSPORT | kind::INDUSTRIAL) || (b.real != class::NONE && !realuse::trade(b.real))
}

/// A fixed draw 0..1 for a building: the same on every map cut (its first corner and seed).
fn draw(b: &Building, salt: u32) -> f32 {
    let q = |v: f32| (v * 4.0).round() as i32 as u32;
    let mut h = q(b.pts[0][0]).wrapping_mul(73856093) ^ q(b.pts[0][1]).wrapping_mul(19349663) ^ (b.seed as u32 + salt).wrapping_mul(83492791);
    h = (h ^ (h >> 15)).wrapping_mul(2246822519);
    h = (h ^ (h >> 13)).wrapping_mul(3266489917);
    ((h ^ (h >> 16)) >> 8) as f32 / 16777216.0
}

/// The share of the made-up shop buildings that keep their shops (the tool's own lot gave them to
/// 35 % of the houses and 92 % of the unknown ones), by the neighbourhood and the street.
fn keep_share(k: u8, z: u8, main: bool) -> f32 {
    let (back, front) = match (k, z) {
        (kind::RESIDENTIAL, zone::RESIDENTIAL) => (0.2, 0.4),
        (kind::RESIDENTIAL, zone::MIXED) => (0.4, 0.6),
        (kind::RESIDENTIAL, zone::COMMERCIAL) => (0.65, 0.8),
        (kind::RESIDENTIAL, _) => (0.45, 0.6),
        (_, zone::RESIDENTIAL) => (0.08, 0.2),
        (_, zone::MIXED) => (0.12, 0.25),
        (_, zone::COMMERCIAL) => (0.25, 0.45),
        (_, zone::WORKSHOP) => (0.3, 0.4),
        (_, _) => (0.15, 0.3),
    };
    if main { front } else { back }
}

/// The wall of `b` a sign hangs on (or stands before): its index, the sign's place along it (m)
/// and the wall's length.
pub fn wall_of(s: &Sign, b: &Building) -> Option<(usize, f32, f32)> {
    let (sn, cs) = s.yaw.sin_cos();
    let across = (s.vertical || s.mount == 4 || s.mount == 3) && s.mount != 5;
    let nrm = if across { [cs, -sn] } else { [sn, cs] };
    let (lo, hi) = match s.mount {
        5 => (-1.6, 0.2),
        3 => (-0.2, 3.6),
        _ => (-0.2, 1.2),
    };
    let n = b.pts.len();
    for i in 0..n {
        let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
        let d = [q[0] - p[0], q[1] - p[1]];
        let len = d[0].hypot(d[1]);
        if len < 1.0 {
            continue;
        }
        let t = [d[0] / len, d[1] / len];
        let w = [t[1], -t[0]];
        if w[0] * nrm[0] + w[1] * nrm[1] < 0.9 {
            continue;
        }
        let r = [s.x - p[0], s.z - p[1]];
        let (off, along) = (r[0] * w[0] + r[1] * w[1], r[0] * t[0] + r[1] * t[1]);
        if off > lo && off < hi && along > -0.3 && along < len + 0.3 {
            return Some((i, along, len));
        }
    }
    None
}

/// A ground-floor fascia where kta-datatool's density pass puts one: the middle of a bay, as wide
/// as the bay less 0.45 m.
fn made_up(s: &Sign, along: f32, len: f32) -> bool {
    let bays = (len / 6.0).round().max(1.0);
    let bw = len / bays;
    let w = (bw - 0.45).clamp(2.2, 9.0).min(len - 0.3);
    let at = along / bw - 0.5;
    (s.w - w).abs() < 0.12 && ((at - at.round()) * bw).abs() < 0.12
}

fn cells_of(b: &Building, pad: f32, mut f: impl FnMut((i32, i32))) {
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for p in &b.pts {
        lo = [lo[0].min(p[0]), lo[1].min(p[1])];
        hi = [hi[0].max(p[0]), hi[1].max(p[1])];
    }
    let c = |v: f32| (v / C).floor() as i32;
    for z in c(lo[1] - pad)..=c(hi[1] + pad) {
        for x in c(lo[0] - pad)..=c(hi[0] + pad) {
            f((x, z));
        }
    }
}

/// What `drop_on` leaves on a building.
#[derive(Clone, Copy, PartialEq)]
enum Leave {
    /// None of its signs.
    Nothing,
    /// The ground floor's signs, and none above.
    Ground,
    /// The ground floor's mapped shops, no made-up ones.
    Mapped,
}

/// Take signs off the buildings listed.
fn drop_on(m: &mut MapData, list: &[(u32, Leave)]) -> usize {
    let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    for (k, &(bi, _)) in list.iter().enumerate() {
        cells_of(&m.buildings[bi as usize], 4.0, |c| cells.entry(c).or_default().push(k as u32));
    }
    let before = m.signs.len();
    let blds = &m.buildings;
    m.signs.retain(|s| {
        let Some(v) = cells.get(&((s.x / C).floor() as i32, (s.z / C).floor() as i32)) else { return true };
        for &k in v {
            let (bi, leave) = list[k as usize];
            let Some((_, along, len)) = wall_of(s, &blds[bi as usize]) else { continue };
            return match leave {
                Leave::Nothing => false,
                Leave::Ground => s.y < 4.6 && s.mount != 5,
                Leave::Mapped => s.y < 4.6 && s.mount == 0 && !made_up(s, along, len),
            };
        }
        true
    });
    before - m.signs.len()
}

/// Buildings the register calls public that let their ground floor on such a street (a point in
/// each): the block beside 명동치안센터 (photograph of 2024).
const WALK_LETS: &[P2] = &[[5177.0, -696.0]];

/// Fronts on them that are no shop (x, z, reach): 명동치안센터 (web/src/render/placemd.ts builds it).
const WALK_NOT: &[[f32; 3]] = &[[5169.4, -702.5, 3.2]];

/// How far from a car-free shopping street's edge its shop fronts stand (m).
const WALK_FRONT: f32 = 7.0;

/// The fronts of the car-free shopping streets (crate::streets::car_free): every wall onto one of
/// them that belongs to a place of trade, or to a building of no known use, is shops from end to
/// end (street photographs of 명동: not one blank ground floor among the walls of trade). Gives the
/// bays without a shop one, named like a shop nearby. Returns the buildings on those streets.
fn line_walks(m: &mut MapData) -> std::collections::HashSet<u32> {
    let mut on = std::collections::HashSet::new();
    let walks: Vec<usize> = (0..m.roads.len()).filter(|&i| crate::streets::car_free(m, i)).collect();
    if walks.is_empty() {
        return on;
    }
    let mut bx = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
    let segs: Vec<(P2, P2, f32)> = walks.iter().flat_map(|&i| m.roads[i].pts.windows(2).map(move |s| (i, s[0], s[1]))).map(|(i, a, b)| (a, b, m.roads[i].width * 0.5 + WALK_FRONT)).collect();
    for s in &segs {
        for p in [s.0, s.1] {
            bx = [bx[0].min(p[0] - 40.0), bx[1].min(p[1] - 40.0), bx[2].max(p[0] + 40.0), bx[3].max(p[1] + 40.0)];
        }
    }
    let inside = |x: f32, z: f32| x > bx[0] && x < bx[2] && z > bx[1] && z < bx[3];
    let near: Vec<u32> = (0..m.buildings.len() as u32).filter(|&i| m.buildings[i as usize].pts.first().is_some_and(|p| inside(p[0], p[1]))).collect();
    let signs: Vec<usize> = (0..m.signs.len()).filter(|&i| inside(m.signs[i].x, m.signs[i].z)).collect();
    let donors: Vec<usize> = signs.iter().copied().filter(|&i| { let s = &m.signs[i]; s.mount == 0 && !s.vertical && s.y < 4.6 && s.h >= 0.5 && s.w > 3.0 && s.label != 0 }).collect();
    if donors.is_empty() {
        return on;
    }
    let mut new = Vec::new();
    let mut walls: Vec<(u32, usize)> = Vec::new();
    for &bi in &near {
        let b = &m.buildings[bi as usize];
        if b.pts.len() < 3 || b.grounds != grounds::NONE || own_use(b) && !WALK_LETS.iter().any(|&p| point_in_polygon(p, &b.pts)) || b.real == class::HOTEL || matches!(b.kind, kind::APARTMENT) || b.height < 3.2 {
            continue;
        }
        let n = b.pts.len();
        for i in 0..n {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let d = [q[0] - p[0], q[1] - p[1]];
            let len = d[0].hypot(d[1]);
            if len < 0.3 {
                continue;
            }
            let (t, w) = ([d[0] / len, d[1] / len], [d[1] / len, -d[0] / len]);
            let faces = |c: P2| segs.iter().any(|s| {
                let o = crate::geom::closest_on_segment(c, s.0, s.1).0;
                let v = [o[0] - c[0], o[1] - c[1]];
                let l = v[0].hypot(v[1]);
                l < s.2 && v[0] * w[0] + v[1] * w[1] > 0.75 * l
            });
            // (open in front: not a wall between two houses)
            let open = |c: P2| ![0.7f32, 1.8].iter().any(|&o| { let f = [c[0] + w[0] * o, c[1] + w[1] * o]; near.iter().any(|&k| k != bi && { let u = &m.buildings[k as usize].pts; (u[0][0] - f[0]).abs() < 120.0 && (u[0][1] - f[1]).abs() < 120.0 && point_in_polygon(f, u) }) });
            let bays = (len / 6.0).round().max(1.0);
            let bw = len / bays;
            let sw = (bw - 0.45).clamp(2.2, 9.0).min(len - 0.3);
            // (the short sides of a rounded corner: glass, no board of their own)
            let mut any = len < 2.4 && { let c = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5]; faces(c) && open(c) };
            for k in 0..if len < 2.4 { 0 } else { bays as usize } {
                let s = bw * (k as f32 + 0.5);
                let c = [p[0] + t[0] * s, p[1] + t[1] * s];
                if !faces(c) || !open(c) || WALK_NOT.iter().any(|v| (v[0] - c[0]).hypot(v[1] - c[1]) < v[2]) {
                    continue;
                }
                any = true;
                let taken = signs.iter().any(|&j| {
                    let g = &m.signs[j];
                    (g.mount == 0 || g.mount == 6) && !g.vertical && g.y < 4.6 && (g.x - c[0]).abs() < 12.0 && (g.z - c[1]).abs() < 12.0
                        && wall_of(g, b).is_some_and(|(wi, along, _)| wi == i && (along - s).abs() < (g.w + sw) * 0.5 - 0.3)
                });
                if taken {
                    continue;
                }
                let key = ((c[0] * 4.0).round() as i32 as u32).wrapping_mul(73856093) ^ ((c[1] * 4.0).round() as i32 as u32).wrapping_mul(19349663);
                let h = (key ^ (key >> 15)).wrapping_mul(2246822519);
                let like = &m.signs[donors[(h >> 7) as usize % donors.len()]];
                new.push(Sign { x: c[0] + w[0] * 0.25, z: c[1] + w[1] * 0.25, y: 3.55, yaw: w[0].atan2(w[1]), w: sw, h: 1.15, label: like.label, vertical: false, mount: 0 });
            }
            if any {
                walls.push((bi, i));
            }
        }
    }
    for (bi, i) in walls {
        let b = &mut m.buildings[bi as usize];
        b.street.resize(b.pts.len(), false);
        b.street[i] = true;
        b.shop = true;
        on.insert(bi);
    }
    m.signs.extend(new);
    on
}

/// At boot, once the zones are known: see above. Returns how many buildings lost their shops and
/// how many signs went.
pub fn tame(m: &mut MapData, zones: &[u8]) -> (usize, usize) {
    let walks = line_walks(m);
    // the shop buildings of doubtful standing, on a grid
    let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    let doubtful = |b: &Building| b.pts.len() >= 3 && (b.shop || b.grounds != grounds::NONE || (b.real != class::NONE && !realuse::trade(b.real))) && (b.real == class::HOTEL || !matches!(b.kind, kind::COMMERCIAL | kind::OFFICE | kind::APARTMENT));
    for (bi, b) in m.buildings.iter().enumerate() {
        if doubtful(b) {
            cells_of(b, 1.5, |c| cells.entry(c).or_default().push(bi as u32));
        }
    }
    if cells.is_empty() {
        return (0, 0);
    }
    // whose each sign is, and those with a shop the map has
    let mut mapped = vec![false; m.buildings.len()];
    let mut width = vec![0.0f32; m.buildings.len()];
    let mut whose: Vec<(u32, bool)> = Vec::with_capacity(m.signs.len());
    for s in &m.signs {
        let mut on = (u32::MAX, false);
        for &bi in cells.get(&((s.x / C).floor() as i32, (s.z / C).floor() as i32)).map_or(&[][..], |v| v) {
            if let Some((_, along, len)) = wall_of(s, &m.buildings[bi as usize]) {
                // (what stands at a made-up front's door goes with it: only fascias stay)
                let real = s.mount == 0 && !s.vertical && s.y <= 4.6 && s.h >= 0.5 && !made_up(s, along, len);
                mapped[bi as usize] |= real;
                width[bi as usize] += if real { s.w } else { 0.0 };
                on = (bi, real);
                break;
            }
        }
        whose.push(on);
    }
    let main_roads = MainRoads::new(m);
    let mut left: Vec<Option<Leave>> = vec![None; m.buildings.len()];
    let mut n = 0;
    for bi in 0..m.buildings.len() {
        let b = &m.buildings[bi];
        if !doubtful(b) {
            continue;
        }
        let leave = if b.grounds != grounds::NONE {
            Some(Leave::Nothing)
        } else if walks.contains(&(bi as u32)) {
            None
        } else if own_use(b) || b.real == class::HOTEL {
            // (a café in a hospital's corner is inside: the whole street front is a row of shops
            // only where the map's own shops line a third of it)
            let n = b.pts.len();
            let front: f32 = (0..n).filter(|&i| b.street.get(i).copied().unwrap_or(false)).map(|i| crate::geom::dist2(b.pts[i], b.pts[(i + 1) % n]).sqrt()).sum();
            Some(if mapped[bi] && !realuse::shut(b.real) && width[bi] >= front * MAPPED_FRONT { Leave::Mapped } else { Leave::Nothing })
        } else if mapped[bi] {
            None
        } else {
            let main = main_roads.near(b);
            (draw(b, 17) >= keep_share(b.kind, zones[bi], main)).then_some(Leave::Nothing)
        };
        let Some(leave) = leave else { continue };
        if leave == Leave::Nothing && m.buildings[bi].shop {
            m.buildings[bi].shop = false;
            n += 1;
        }
        left[bi] = Some(leave);
    }
    let before = m.signs.len();
    let mut k = 0;
    m.signs.retain(|_| {
        let (bi, real) = whose[k];
        k += 1;
        bi == u32::MAX || left[bi as usize].is_none_or(|l| l == Leave::Mapped && real)
    });
    (n, before - m.signs.len())
}

/// The main roads on a grid of 64 m.
struct MainRoads(FastMap<(i32, i32), Vec<(P2, P2, f32)>>);

impl MainRoads {
    fn new(m: &MapData) -> Self {
    let mut near: FastMap<(i32, i32), Vec<(P2, P2, f32)>> = FastMap::default();
        for r in &m.roads {
            if !crate::streetwall::is_main(r.kind, r.width) {
                continue;
            }
            let pad = r.width * 0.5 + 14.0;
            let c = |v: f32| (v / 64.0).floor() as i32;
            for s in r.pts.windows(2) {
                for x in c(s[0][0].min(s[1][0]) - pad)..=c(s[0][0].max(s[1][0]) + pad) {
                    for z in c(s[0][1].min(s[1][1]) - pad)..=c(s[0][1].max(s[1][1]) + pad) {
                        near.entry((x, z)).or_default().push((s[0], s[1], pad));
                    }
                }
            }
        }
        MainRoads(near)
    }

    /// Whether a building stands on a main road: one within 14 m of a street wall's middle.
    fn near(&self, b: &Building) -> bool {
        let n = b.pts.len();
        (0..n).filter(|&i| b.street.get(i).copied().unwrap_or(false)).any(|i| {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let c = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
            self.0
                .get(&((c[0] / 64.0).floor() as i32, (c[1] / 64.0).floor() as i32))
                .is_some_and(|v| v.iter().any(|&(a, b, pad)| crate::geom::dist2(c, crate::geom::closest_on_segment(c, a, b).0) < pad * pad))
        })
    }
}

/// What the sign layer may do on a building, from the overlays (bits 3-4 of `World::wall_roads`).
pub mod site {
    pub const FREE: u8 = 0;
    /// No signs at all: a complex's blocks, a church or hall on its own, a campus building.
    pub const BARE: u8 = 1;
    /// The map's ground-floor shops alone: a clinic or a hotel over them hangs its own name
    /// (render/uses.ts), a complex's row of shops.
    pub const GROUND: u8 = 2;
}

/// Every sign off these buildings, and nothing more to hang there.
pub fn clear(m: &mut MapData, ids: &[u32]) {
    drop_on(m, &ids.iter().map(|&bi| (bi, Leave::Nothing)).collect::<Vec<_>>());
}

/// The buildings the overlays change after loading (the flat lists of World::set_complexes,
/// set_uses and set_campus), as `site` values, and their signs taken off the map.
pub fn sites(m: &mut MapData, complexes: &[f32], uses: &[f32], campus: &[f32]) -> Vec<u8> {
    // public buildings, stations, works: nothing but the shops the map has on their ground floor;
    // a hotel or a department store has its own name on the wall, not its tenants' boards
    let mut out: Vec<u8> = m
        .buildings
        .iter()
        .map(|b| match b.real {
            class::HOTEL | class::STORE if b.shop => site::GROUND,
            class::HOTEL => site::BARE,
            _ if own_use(b) && b.shop => site::GROUND,
            _ if own_use(b) => site::BARE,
            _ => site::FREE,
        })
        .collect();
    let list = complex::parse_flat(complexes);
    let ix = complex::index_for(m, &list);
    for c in &list {
        for d in &c.dongs {
            if let Some(bi) = complex::match_at(m, &ix, d.0) {
                let b = &m.buildings[bi as usize];
                if b.kind == kind::APARTMENT || (!b.shop && (b.kind == kind::RESIDENTIAL || b.kind == kind::OTHER)) {
                    out[bi as usize] = site::BARE;
                }
            }
        }
        for a in &c.annex {
            if let Some(bi) = complex::match_at(m, &ix, a.0) {
                // (a guard house or the residents' hall: no shop)
                let v = if m.buildings[bi as usize].shop { site::GROUND } else { site::BARE };
                if out[bi as usize] == site::FREE {
                    out[bi as usize] = v;
                }
            }
        }
    }
    let rows: Vec<&[f32]> = uses.chunks_exact(4).collect();
    let boxes: Vec<(P2, P2)> = rows.iter().map(|r| ([r[0] - 1.0, r[1] - 1.0], [r[0] + 1.0, r[1] + 1.0])).collect();
    let ix = complex::Index::within(m, Some(&boxes));
    let mut taken = std::collections::HashSet::new();
    for r in rows {
        let p = [r[0], r[1]];
        // (the first building not yet taken, as World::set_uses goes about it)
        let mut found = false;
        for bi in ix.buildings([p[0] - 0.5, p[1] - 0.5], [p[0] + 0.5, p[1] + 0.5]) {
            let b = &m.buildings[bi as usize];
            if b.kind != kind::APARTMENT && !taken.contains(&bi) && point_in_polygon(p, &b.pts) {
                if found {
                    // (a second outline over a church's: its walls stand in the same place)
                    if r[3] as u32 & 1 != 0 && out[bi as usize] == site::FREE {
                        out[bi as usize] = site::BARE;
                    }
                    continue;
                }
                found = true;
                taken.insert(bi);
                // (a hospital or hotel with no shop under it: nothing of the map's)
                out[bi as usize] = if r[3] as u32 & 1 != 0 || !b.shop { site::BARE } else { site::GROUND };
            }
        }
    }
    if let Some(spec) = crate::campus::parse_flat(campus) {
        let a = crate::campus::apply(m, &spec);
        for bi in a.restyled.iter().map(|r| r.0).chain(a.hidden) {
            out[bi as usize] = site::BARE;
        }
    }
    // the walls of a station at ground level
    for (i, b) in m.buildings.iter().enumerate() {
        if b.pts.len() > 2 && m.bare.iter().any(|p| crate::geom::dist2(*p, b.pts[0]) < 500.0 * 500.0 && point_in_polygon(*p, &b.pts)) {
            out[i] = site::BARE;
        }
    }
    let list: Vec<(u32, Leave)> = out.iter().enumerate().filter(|(_, &v)| v != site::FREE).map(|(i, &v)| (i as u32, if v == site::BARE { Leave::Nothing } else { Leave::Ground })).collect();
    drop_on(m, &list);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A 12 x 8 m house whose south wall (z = 8 side facing +z) faces the street.
    fn house(x: f32, k: u8, seed: u16) -> Building {
        // clockwise from above in (x, z): the outward normal of p -> q is (dz, -dx)
        Building { pts: vec![[x, 0.0], [x + 12.0, 0.0], [x + 12.0, 8.0], [x, 8.0]], height: 9.0, levels: 3, kind: k, seed, shop: true, street: vec![true, false, false, false], ..Default::default() }
    }
    fn fascia(x: f32, w: f32) -> Sign {
        Sign { x, y: 3.55, z: -0.25, yaw: std::f32::consts::PI, w, h: 1.15, ..Default::default() }
    }

    #[test]
    fn made_up_shops_go_and_mapped_ones_stay() {
        let mut m = MapData::default();
        for i in 0..200 {
            let x = i as f32 * 20.0;
            m.buildings.push(house(x, kind::OTHER, i));
            m.signs.push(fascia(x + 3.0, 5.55));
            m.signs.push(fascia(x + 9.0, 5.55));
        }
        // a house with a shop of the map's, off the bays
        m.buildings.push(house(5000.0, kind::RESIDENTIAL, 7));
        m.signs.push(fascia(5004.6, 8.4));
        // a public building whose mapped shop takes over a third of its front, with one made-up
        // bay; a second one with a kiosk in a corner; a police station (no shop, whatever is in it)
        m.buildings.push(house(5100.0, kind::PUBLIC, 7));
        m.signs.push(fascia(5102.6, 4.4));
        m.signs.push(fascia(5109.0, 5.55));
        m.buildings.push(house(5200.0, kind::PUBLIC, 7));
        m.signs.push(fascia(5202.6, 2.4));
        m.buildings.push(Building { real: class::POLICE, ..house(5300.0, kind::PUBLIC, 7) });
        m.signs.push(fascia(5302.6, 8.4));
        let z = vec![zone::RESIDENTIAL; m.buildings.len()];
        let (n, gone) = tame(&mut m, &z);
        assert!(!m.buildings[202].shop && !m.buildings[203].shop && !m.signs.iter().any(|s| s.x > 5200.0));
        assert!(n > 172 && n < 200, "{n} of 200 lose their shops");
        assert_eq!(gone, (n - 2) * 2 + 3);
        assert!(m.buildings[200].shop && m.signs.iter().any(|s| s.x == 5004.6));
        assert!(m.signs.iter().any(|s| s.x == 5102.6) && !m.signs.iter().any(|s| s.x == 5109.0));
    }

    #[test]
    fn a_church_is_bare_and_a_clinic_keeps_the_shops_below() {
        let mut m = MapData::default();
        for x in [0.0, 100.0] {
            m.buildings.push(house(x, kind::COMMERCIAL, 1));
            m.signs.push(fascia(x + 3.0, 5.55));
            m.signs.push(Sign { y: 6.85, ..fascia(x + 3.0, 5.0) });
        }
        let v = sites(&mut m, &[], &[6.0, 4.0, 0.0, 1.0, 106.0, 4.0, 0.0, 0.0], &[]);
        assert_eq!(v, vec![site::BARE, site::GROUND]);
        assert_eq!(m.signs.len(), 1);
        assert!(m.signs[0].x > 100.0 && m.signs[0].y < 4.0);
    }
}
