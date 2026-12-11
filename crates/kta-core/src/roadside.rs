//! What lines a road where it has no pavement (docs/implementation-plan.md 2026-12-10 (33)):
//! expressways (자동차전용도로), their ramps and raised roads get guardrails, concrete barriers
//! and noise walls instead of a kerb and pavement, and nobody walks there. Which side of which
//! road has what is decided when the tiles are patched (`kta-datatool --patch-roads`, stored in
//! `data::RoadExt`); this module turns it into pavement widths, barrier lines and their solid
//! footprints. Roads the patch could not match keep the old class rule (pavements along the
//! main roads, one-way carriageways on their right only).

use crate::data::{edge, ext, road, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};

/// Pavement width on one side of road `ri` (`sd` > 0: left of the point order), 0 for none.
pub fn pavement(m: &MapData, ri: usize, sd: f32) -> f32 {
    let r = &m.roads[ri];
    let w = crate::kerb::pavement_width(r.kind);
    if w <= 0.0 {
        return 0.0;
    }
    let e = m.ext(ri);
    if !e.known() {
        // the old rule: both sides, a one-way carriageway its right side only
        return if r.kind & ONEWAY != 0 && sd > 0.0 { 0.0 } else { w };
    }
    if e.walk(sd) {
        w
    } else {
        0.0
    }
}

/// Is road `ri` one nobody walks along (an expressway or its ramp)?
pub fn no_walking(m: &MapData, ri: usize) -> bool {
    m.ext(ri).flags & ext::MOTORROAD != 0
}

/// A barrier line along one side of a road.
#[derive(Clone, Debug)]
pub struct Barrier {
    /// `edge::*`
    pub kind: u8,
    pub road: u32,
    /// +1 left, -1 right of the road's point order.
    pub side: i8,
    pub pts: Vec<P2>,
    /// Height of the road surface at each point (0 at grade; a deck's parapet stands on it).
    pub ys: Vec<f32>,
    /// Along a bridge or raised road: not a wall for what passes beneath.
    pub deck: bool,
}

/// Distance from the road's centre line to the barrier's centre (its kerb face 0.15 m out).
pub fn barrier_offset(half: f32, kind: u8) -> f32 {
    half + if kind == edge::GUARDRAIL { 0.35 } else { 0.45 }
}

/// Footprint half width and height of a barrier kind.
pub fn barrier_size(kind: u8) -> (f32, f32) {
    match kind {
        edge::GUARDRAIL => (0.12, 0.8),
        edge::NOISE => (0.3, 4.0),
        _ => (0.3, 0.86),
    }
}

/// Barrier lines of every road side the patch gave one: offset out from the carriageway, and
/// broken wherever another carriageway reaches it (junctions, ramps joining, side roads).
pub fn barriers(m: &MapData) -> Vec<Barrier> {
    const C: f32 = 16.0;
    let key = |p: P2| ((p[0] / C).floor() as i32, (p[1] / C).floor() as i32);
    // carriageway segments of every car road
    let mut segs: Vec<(P2, P2, f32, u32)> = Vec::new();
    let mut grid: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    for (ri, r) in m.roads.iter().enumerate() {
        let base = r.kind & !ONEWAY;
        if matches!(base, road::FOOTWAY | road::PEDESTRIAN) {
            continue;
        }
        let h = r.width * 0.5;
        for s in r.pts.windows(2) {
            let id = segs.len() as u32;
            let (lo, hi) = ([s[0][0].min(s[1][0]) - h - 1.0, s[0][1].min(s[1][1]) - h - 1.0], [s[0][0].max(s[1][0]) + h + 1.0, s[0][1].max(s[1][1]) + h + 1.0]);
            let (k0, k1) = (key(lo), key(hi));
            if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 400 {
                continue;
            }
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    grid.entry((x, z)).or_default().push(id);
                }
            }
            segs.push((s[0], s[1], h, ri as u32));
        }
    }
    let raised = |ri: usize| m.ext(ri).flags & ext::BRIDGE != 0;
    let mut out = Vec::new();
    for (ri, r) in m.roads.iter().enumerate() {
        let e = m.ext(ri);
        // (the river renderer builds the parapets of the Han bridges and bank viaducts)
        if !e.known() || e.edge == 0 || r.pts.len() < 2 || e.flags & ext::RIVER != 0 {
            continue;
        }
        let h = r.width * 0.5;
        for sd in [1.0f32, -1.0] {
            let kind = e.edge_of(sd);
            if kind == edge::NONE {
                continue;
            }
            let off = barrier_offset(h, kind);
            let line = offset_line(&r.pts, off * sd);
            // samples every 2 m; keep those clear of every other carriageway
            let mut run: Vec<P2> = Vec::new();
            let profiled = m.road_profile(ri).is_some();
            let flush = |run: &mut Vec<P2>, out: &mut Vec<Barrier>| {
                let len: f32 = run.windows(2).map(|w| dist2(w[0], w[1]).sqrt()).sum();
                if run.len() >= 2 && len >= 6.0 {
                    let pts = std::mem::take(run);
                    out.push(Barrier { kind, road: ri as u32, side: sd as i8, ys: vec![0.0; pts.len()], pts, deck: raised(ri) });
                } else {
                    run.clear();
                }
            };
            for w in line.windows(2) {
                let l = dist2(w[0], w[1]).sqrt();
                let n = ((l / 2.0).ceil() as usize).max(1);
                for k in 0..=n {
                    if k == 0 && !run.is_empty() {
                        continue;
                    }
                    let f = k as f32 / n as f32;
                    let p = [w[0][0] + (w[1][0] - w[0][0]) * f, w[0][1] + (w[1][1] - w[0][1]) * f];
                    let clear = grid.get(&key(p)).map_or(true, |l| {
                        l.iter().all(|&id| {
                            let (a, b, oh, oi) = segs[id as usize];
                            // its own carriageway only where it comes back round (a loop ramp)
                            let reach = if oi as usize == ri { oh - 0.3 } else { oh + 0.6 };
                            let (c, _) = closest_on_segment(p, a, b);
                            dist2(c, p) > reach * reach
                        })
                    });
                    // Off the ground the parapets and cutting walls of crate::roadlevel take over.
                    let level = profiled && m.road_lift(ri, p).abs() > crate::roadlevel::EDGE;
                    if clear && !level {
                        run.push(p);
                    } else {
                        flush(&mut run, &mut out);
                    }
                }
            }
            flush(&mut run, &mut out);
        }
    }
    out
}

/// A polyline moved `off` metres along its left normal (mitred joints).
pub fn offset_line(pts: &[P2], off: f32) -> Vec<P2> {
    let n = pts.len();
    let dir = |a: P2, b: P2| {
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
        [d[0] / l, d[1] / l]
    };
    (0..n)
        .map(|i| {
            let t_in = (i > 0).then(|| dir(pts[i - 1], pts[i]));
            let t_out = (i + 1 < n).then(|| dir(pts[i], pts[i + 1]));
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
            let rt = t_out.or(t_in).unwrap_or([1.0, 0.0]);
            let nv = [t[1], -t[0]];
            let k = 1.0 / (nv[0] * rt[1] - nv[1] * rt[0]).abs().max(0.5);
            [pts[i][0] + nv[0] * off * k, pts[i][1] + nv[1] * off * k]
        })
        .collect()
}

/// Solid footprints of the barriers (a thin box per segment) for the wall grid.
pub fn obstacle_quads(bs: &[Barrier]) -> Vec<([P2; 4], f32)> {
    let mut out = Vec::new();
    for b in bs.iter().filter(|b| !b.deck) {
        let (hw, ht) = barrier_size(b.kind);
        for w in b.pts.windows(2) {
            let d = [w[1][0] - w[0][0], w[1][1] - w[0][1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if l < 1e-3 {
                continue;
            }
            let n = [d[1] / l * hw, -d[0] / l * hw];
            out.push(([[w[0][0] + n[0], w[0][1] + n[1]], [w[1][0] + n[0], w[1][1] + n[1]], [w[1][0] - n[0], w[1][1] - n[1]], [w[0][0] - n[0], w[0][1] - n[1]]], ht));
        }
    }
    out
}

/// Flat list for the renderer: per barrier kind, side, point count, then x, y, z per point.
pub fn flatten(bs: &[Barrier]) -> Vec<f32> {
    let mut o = Vec::new();
    for b in bs {
        o.extend_from_slice(&[b.kind as f32, b.side as f32, b.pts.len() as f32]);
        for (p, y) in b.pts.iter().zip(&b.ys) {
            o.extend_from_slice(&[p[0], *y, p[1]]);
        }
    }
    o
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, RoadExt};

    #[test]
    fn expressway_has_barriers_and_no_pavement_but_breaks_at_a_ramp() {
        let mut m = MapData::default();
        // a one-way expressway east, a ramp joining from the right halfway
        m.roads.push(Road { pts: vec![[0.0, 0.0], [200.0, 0.0]], kind: road::PRIMARY | ONEWAY, width: 14.0, name: 0 });
        m.roads.push(Road { pts: vec![[60.0, 30.0], [100.0, 6.0]], kind: road::LINK | ONEWAY, width: 6.0, name: 0 });
        m.roads.push(Road { pts: vec![[0.0, 50.0], [200.0, 50.0]], kind: road::PRIMARY, width: 20.0, name: 0 });
        m.road_ext = vec![
            RoadExt { flags: ext::KNOWN | ext::MOTORROAD, layer: 0, lanes: 4, edge: edge::BARRIER | edge::GUARDRAIL << 4 },
            RoadExt { flags: ext::KNOWN | ext::MOTORROAD | ext::RAMP, layer: 0, lanes: 1, edge: edge::GUARDRAIL | edge::GUARDRAIL << 4 },
            RoadExt { flags: ext::KNOWN | ext::WALK_R, layer: 0, lanes: 0, edge: 0 },
        ];
        assert_eq!(pavement(&m, 0, 1.0), 0.0);
        assert_eq!(pavement(&m, 0, -1.0), 0.0);
        assert_eq!(pavement(&m, 2, 1.0), 0.0);
        assert!(pavement(&m, 2, -1.0) > 3.0);
        assert!(no_walking(&m, 0) && !no_walking(&m, 2));
        let bs = barriers(&m);
        let right: Vec<&Barrier> = bs.iter().filter(|b| b.road == 0 && b.side < 0).collect();
        // the right-hand guardrail (south side, +z) is broken where the ramp comes in
        assert!(right.len() >= 2, "{right:?}");
        assert!(right.iter().all(|b| b.pts.iter().all(|p| (p[1] - 7.35).abs() < 0.01)));
        assert!(bs.iter().any(|b| b.road == 0 && b.side > 0 && b.kind == edge::BARRIER));
        assert!(!obstacle_quads(&bs).is_empty());
    }
}
