//! Streets that run through a building at ground level (건물 통로): the building's storeys stand
//! over the street, its parts either side carry them. The data tool (`kta-datatool
//! --patch-passages`) cuts the street free and stores the strip over it as a `data::Passage`;
//! here the strip is meshed with the building it belongs to (the same facade, from the soffit
//! up), and the client is told what it needs to finish the inside (render/passages.ts): which
//! edges are walls, mouths and open sides, and where the posts stand.

use crate::data::{MapData, Passage};
use crate::geom::{closest_on_segment, dist2, point_in_polygon, triangulate, P2};
use crate::mesh::{kindflags, MeshBuf};
use crate::roadclear;

/// What an edge of a passage is (`edges`).
pub mod edge {
    /// A part of the building stands against it: a wall of the passage.
    pub const WALL: u8 = 0;
    /// The street runs out under it.
    pub const MOUTH: u8 = 1;
    /// Open, but no street through it: posts carry it.
    pub const OPEN: u8 = 2;
}

fn bbox(p: &[P2]) -> [f32; 4] {
    p.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, q| [b[0].min(q[0]), b[1].min(q[1]), b[2].max(q[0]), b[3].max(q[1])])
}

fn apart(a: &[f32; 4], b: &[f32; 4], gap: f32) -> bool {
    a[2] + gap < b[0] || b[2] + gap < a[0] || a[3] + gap < b[1] || b[3] + gap < a[1]
}

/// The parts of its building that stand against each passage (building indices): the footprints
/// with its seed that touch it.
pub fn parts(m: &MapData) -> Vec<Vec<u32>> {
    let mut out = vec![Vec::new(); m.passages.len()];
    if out.is_empty() {
        return out;
    }
    let mut seeds: crate::geom::FastMap<u16, Vec<u32>> = Default::default();
    for (i, p) in m.passages.iter().enumerate() {
        seeds.entry(p.b.seed).or_default().push(i as u32);
    }
    let boxes: Vec<[f32; 4]> = m.passages.iter().map(|p| bbox(&p.b.pts)).collect();
    for (bi, b) in m.buildings.iter().enumerate() {
        let Some(ids) = seeds.get(&b.seed) else { continue };
        let bb = bbox(&b.pts);
        for &i in ids {
            if !apart(&bb, &boxes[i as usize], 0.3) && touches(&m.passages[i as usize].b.pts, &b.pts) {
                out[i as usize].push(bi as u32);
            }
        }
    }
    out
}

fn touches(a: &[P2], b: &[P2]) -> bool {
    let near = |p: P2, f: &[P2]| (0..f.len()).any(|k| dist2(p, closest_on_segment(p, f[k], f[(k + 1) % f.len()]).0) < 0.09);
    a.iter().any(|&p| near(p, b)) || b.iter().any(|&p| near(p, a))
}

/// The passage's part of a chunk mesh: the facade over each open edge from the soffit up, the
/// parapet, the roof. `seed`: the facade seed of the building it belongs to.
/// `soffit`: its height over the pad (`World::passage_soffit`), under `clear` where the building
/// stands high over this street: the storeys are carried on down to it.
pub fn mesh(mb: &mut MeshBuf, p: &Passage, soffit: f32, seed: u16, far: bool) {
    let (b, h) = (&p.b, p.b.height.max(3.0));
    let (kf, kf_roof) = (kindflags(b.kind, false, h), kindflags(b.kind, true, h));
    let cm = |v: f32| (v * 100.0).round().clamp(0.0, 65535.0) as u16;
    let n = b.pts.len();
    let mut u = 0.0f32;
    for i in 0..n {
        let (a, c) = (b.pts[i], b.pts[(i + 1) % n]);
        let d = [c[0] - a[0], c[1] - a[1]];
        let len = d[0].hypot(d[1]);
        if len < 1e-3 {
            continue;
        }
        if b.street.get(i).copied().unwrap_or(false) {
            let nn = [(d[1] / len * 127.0) as i8, 0, (-d[0] / len * 127.0) as i8];
            let (u0, u1) = (cm(u), cm(u + len));
            let top = if h > 5.0 && !far { h + 0.9 } else { h };
            let v: [u16; 4] = [
                mb.push([a[0], p.clear, a[1]], nn, [u0, cm(p.clear), seed, kf]),
                mb.push([a[0], top, a[1]], nn, [u0, cm(top), seed, kf]),
                mb.push([c[0], top, c[1]], nn, [u1, cm(top), seed, kf]),
                mb.push([c[0], p.clear, c[1]], nn, [u1, cm(p.clear), seed, kf]),
            ];
            mb.idx.extend_from_slice(&[v[0], v[1], v[2], v[0], v[2], v[3]]);
            // (The storeys over the soffit once more for those under it: the facade has none
            // below its own ground.)
            let mut y1 = p.clear;
            while y1 > soffit + 0.01 {
                let y0 = (y1 - (h - p.clear).max(1.0)).max(soffit);
                let (c0, c1) = (cm(p.clear), cm(p.clear + y1 - y0));
                let v: [u16; 4] = [
                    mb.push([a[0], y0, a[1]], nn, [u0, c0, seed, kf]),
                    mb.push([a[0], y1, a[1]], nn, [u0, c1, seed, kf]),
                    mb.push([c[0], y1, c[1]], nn, [u1, c1, seed, kf]),
                    mb.push([c[0], y0, c[1]], nn, [u1, c0, seed, kf]),
                ];
                mb.idx.extend_from_slice(&[v[0], v[1], v[2], v[0], v[2], v[3]]);
                y1 = y0;
            }
            if top > h {
                let ni = [-nn[0], 0, -nn[2]];
                let v = [
                    mb.push([a[0], h, a[1]], ni, [u0, cm(h), seed, kf]),
                    mb.push([a[0], top, a[1]], ni, [u0, cm(top), seed, kf]),
                    mb.push([c[0], top, c[1]], ni, [u1, cm(top), seed, kf]),
                    mb.push([c[0], h, c[1]], ni, [u1, cm(h), seed, kf]),
                ];
                mb.idx.extend_from_slice(&[v[0], v[2], v[1], v[0], v[3], v[2]]);
            }
        }
        u += len;
    }
    let base = (mb.pos.len() / 3) as u16;
    let wrap = |v: f32| ((v * 100.0).round() as i64).rem_euclid(65536) as u16;
    for q in &b.pts {
        mb.push([q[0], h, q[1]], [0, 127, 0], [wrap(q[0]), wrap(q[1]), seed, kf_roof]);
    }
    let mut tri = Vec::new();
    triangulate(&b.pts, &mut tri);
    for t in tri.chunks(3) {
        // (as the roofs in mesh::build_chunk)
        mb.idx.extend_from_slice(&[base + t[0] as u16, base + t[2] as u16, base + t[1] as u16]);
    }
}

/// What each edge of passage `i` is (`edge::*`), and the posts that carry its open sides and wide
/// spans (their centres), clear of every lane under it.
pub fn edges(m: &MapData, i: usize) -> (Vec<u8>, Vec<P2>) {
    let p = &m.passages[i];
    let pts = &p.b.pts;
    let n = pts.len();
    let bb = bbox(pts);
    let mut lanes: Vec<(P2, P2, f32)> = Vec::new();
    for r in &m.roads {
        let half = roadclear::band_through(r);
        if half <= 0.0 {
            continue;
        }
        for w in r.pts.windows(2) {
            if !apart(&bbox(&[w[0], w[1]]), &bb, half + 1.0) {
                lanes.push((w[0], w[1], half));
            }
        }
    }
    let o = |u: P2, v: P2, w: P2| (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    let kinds: Vec<u8> = (0..n)
        .map(|k| {
            let (a, b) = (pts[k], pts[(k + 1) % n]);
            if !p.b.street.get(k).copied().unwrap_or(false) {
                edge::WALL
            } else if lanes.iter().any(|&(c, d, half)| {
                o(a, b, c) * o(a, b, d) < 0.0 && o(c, d, a) * o(c, d, b) < 0.0
                    // (or it lies in the lane beside the line: a mouth in several pieces)
                    || { let q = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]; dist2(q, closest_on_segment(q, c, d).0) < (half - 0.1) * (half - 0.1) }
            }) {
                edge::MOUTH
            } else {
                edge::OPEN
            }
        })
        .collect();
    // Posts: every few metres on a grid along the passage's longest wall or side, inside it, off
    // the lanes, and away from its walls.
    let mut axis = ([1.0f32, 0.0f32], 0.0f32);
    for k in 0..n {
        let (a, b) = (pts[k], pts[(k + 1) % n]);
        let l = dist2(a, b).sqrt();
        if kinds[k] != edge::MOUTH && l > axis.1 {
            axis = ([(b[0] - a[0]) / l, (b[1] - a[1]) / l], l);
        }
    }
    let (ax, c) = (axis.0, crate::geom::centroid(pts));
    let along = |q: P2| ((q[0] - c[0]) * ax[0] + (q[1] - c[1]) * ax[1], -(q[0] - c[0]) * ax[1] + (q[1] - c[1]) * ax[0]);
    let (mut t0, mut t1, mut s0, mut s1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
    for &q in pts {
        let (t, s) = along(q);
        (t0, t1, s0, s1) = (t0.min(t), t1.max(t), s0.min(s), s1.max(s));
    }
    let mut posts: Vec<P2> = Vec::new();
    let free = |q: P2| {
        point_in_polygon(q, pts)
            && lanes.iter().all(|&(a, b, half)| dist2(q, closest_on_segment(q, a, b).0) > (half + POST * 0.75).powi(2))
            && (0..n).all(|k| {
                let d = dist2(q, closest_on_segment(q, pts[k], pts[(k + 1) % n]).0);
                d > if kinds[k] == edge::WALL { 2.2f32 * 2.2 } else { 0.12 }
            })
    };
    let steps = (((t1 - t0 - 2.0 * POST) / 7.0).ceil()).max(1.0);
    for i in 0..=steps as usize {
        let t = t0 + POST + (t1 - t0 - 2.0 * POST) * i as f32 / steps;
        let mut s = s0 + 0.35;
        while s <= s1 - 0.3 {
            let q = [c[0] + ax[0] * t - ax[1] * s, c[1] + ax[1] * t + ax[0] * s];
            if free(q) && posts.iter().all(|&g| dist2(g, q) > 16.0) {
                posts.push(q);
            }
            s += 0.35;
        }
    }
    (kinds, posts)
}

/// The street may rise this far over the building's pad inside a passage (m).
pub const SINK: f32 = 0.4;

/// Side of a post (m).
pub const POST: f32 = 0.6;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{road, Building, Road};

    /// A block 20 m deep an alley runs through, north to south.
    fn block() -> MapData {
        let part = |x0: f32, x1: f32| Building { pts: vec![[x0, 0.0], [x1, 0.0], [x1, 20.0], [x0, 20.0]], height: 14.0, levels: 4, seed: 77, street: vec![false; 4], ..Default::default() };
        let mut over = part(-1.85, 1.85);
        over.street = vec![true, false, true, false];
        MapData {
            buildings: vec![part(-12.0, -1.85), part(1.85, 12.0), Building { seed: 77, ..part(200.0, 210.0) }],
            passages: vec![Passage { b: over, clear: 3.8 }],
            roads: vec![Road { pts: vec![[0.0, -30.0], [0.0, 50.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 }],
            ..Default::default()
        }
    }

    #[test]
    fn a_passage_finds_its_building_and_leaves_the_street_open_under_it() {
        let m = block();
        assert_eq!(parts(&m), vec![vec![0, 1]]);
        let (k, posts) = edges(&m, 0);
        assert_eq!(k, vec![edge::MOUTH, edge::WALL, edge::MOUTH, edge::WALL]);
        assert!(posts.is_empty(), "posts in an alley: {posts:?}");
        let mut mb = MeshBuf::default();
        mesh(&mut mb, &m.passages[0], m.passages[0].clear, 5, false);
        assert!(mb.pos.chunks(3).all(|v| v[1] >= 3.8 - 1e-3), "something hangs under the soffit");
        // the roof faces up, the mouths out
        for t in mb.idx.chunks(3) {
            let p: Vec<[f32; 3]> = t.iter().map(|&i| { let i = i as usize * 3; [mb.pos[i], mb.pos[i + 1], mb.pos[i + 2]] }).collect();
            let (u, v) = ([p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]);
            let c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            let i = t[0] as usize * 3;
            let n = [mb.nrm[i] as f32, mb.nrm[i + 1] as f32, mb.nrm[i + 2] as f32];
            assert!(c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0.0, "a face wound inwards at {:?}", p[0]);
        }
        // a car drives through, from end to end
        let g = crate::sim::SegGrid::new(&m, 12.0);
        for z in -20..40 {
            let mut p = [0.0, z as f32];
            g.resolve(&mut p, 0.9);
            assert_eq!(p, [0.0, z as f32]);
        }
    }

    #[test]
    fn a_wide_passage_stands_on_posts_beside_its_lanes() {
        let mut m = block();
        m.buildings[0].pts = vec![[-22.0, 0.0], [-8.0, 0.0], [-8.0, 20.0], [-22.0, 20.0]];
        m.buildings[1].pts = vec![[8.0, 0.0], [22.0, 0.0], [22.0, 20.0], [8.0, 20.0]];
        m.passages[0].b.pts = vec![[-8.0, 0.0], [8.0, 0.0], [8.0, 20.0], [-8.0, 20.0]];
        m.roads = vec![-4.5f32, 4.5].iter().map(|&x| Road { pts: vec![[x, -30.0], [x, 50.0]], kind: road::PRIMARY, width: 6.5, name: 0 }).collect();
        let (_, posts) = edges(&m, 0);
        assert!(posts.len() >= 3, "{posts:?}");
        assert!(posts.iter().all(|p| p[0].abs() < 1.5), "a post in a lane: {posts:?}");
    }
}
