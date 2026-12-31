//! Road surface marks streamed with the ground cells (render/roadmarks.ts draws them as one
//! instanced decal layer): manhole covers and kerb-side gully grates on the carriageways, the
//! stop line where an alley meets a through street, and the children's protection zones
//! (어린이보호구역) around schools: dark-red anti-slip surfacing, the (30) speed roundel, the
//! '어린이 보호구역' and '천천히' lettering.
//!
//! Sizes after the road-marking rules (도로교통법 시행규칙 별표 6) and the sewer design standard
//! (하수도시설기준 2011, gully grates 0.40 x 0.50 / 0.40 x 1.00 m); spacings that no document gives
//! (manholes, grates) are estimates, marked below. Everything is a function of the road's index
//! and the map, so a mark comes out the same whichever cell asks, and a cell keeps only the marks
//! whose centre lies inside it.

use crate::data::{grounds, road, MapData, ONEWAY};
use crate::geom::{centroid, closest_on_segment, dist2, FastMap, P2};
use crate::props::Rng;
use crate::stream::{CellIndex, Key, CELL};

/// Floats per mark: x, y, z, yaw (local +z along it), width (local x), length (local z), tile,
/// seed 0..1.
pub const STRIDE: usize = 8;

/// Decal tiles (the atlas in render/roadmarks.ts).
pub mod tile {
    /// Dark-red anti-slip surfacing (미끄럼방지 포장), drawn procedurally.
    pub const RED: f32 = 0.0;
    /// Speed limit 30 roundel (노면표시 518): red ring, white disc, black figures.
    pub const SPEED30: f32 = 1.0;
    /// '어린이 보호구역' in two lines, read from the near line.
    pub const SCHOOL: f32 = 2.0;
    /// '천천히' (노면표시 519).
    pub const SLOW: f32 = 3.0;
    /// Round sewer cover with vent holes.
    pub const MH_SEWER: f32 = 4.0;
    /// Round cover with a city pattern plate (stylised, no real emblem).
    pub const MH_PATTERN: f32 = 5.0;
    /// Round cover with radial ribs.
    pub const MH_RIBS: f32 = 6.0;
    /// Double square telecom / power cover (0.62 x 1.12).
    pub const MH_TEL: f32 = 7.0;
    /// Round water-main cover (lettered).
    pub const MH_WATER: f32 = 8.0;
    /// Galvanised gully grate, bars along the kerb.
    pub const DRAIN: f32 = 9.0;
    /// Gully grate in a yellow-painted box (the city's 'yellow box' trial).
    pub const DRAIN_YELLOW: f32 = 10.0;
    /// White stop line (노면표시 530).
    pub const STOP: f32 = 11.0;
}

/// Zone radius around a school (m): the law allows up to 300 m from the main gate; the gate is
/// not in the data, so the radius is taken from the school buildings' centre (estimate).
pub(crate) const ZONE_R: f32 = 230.0;

fn road_y(kind: u8) -> f32 {
    crate::mesh::road_y(kind)
}

/// Arc-length walker over a polyline.
struct Line<'a> {
    pts: &'a [P2],
    acc: Vec<f32>,
}

impl<'a> Line<'a> {
    fn new(pts: &'a [P2]) -> Line<'a> {
        let mut acc = vec![0.0f32];
        for s in pts.windows(2) {
            let l = dist2(s[0], s[1]).sqrt();
            acc.push(acc.last().unwrap() + l);
        }
        Line { pts, acc }
    }
    fn len(&self) -> f32 {
        *self.acc.last().unwrap_or(&0.0)
    }
    /// Point and unit direction at arc length s (clamped).
    fn at(&self, s: f32) -> (P2, P2) {
        let n = self.pts.len();
        let s = s.clamp(0.0, self.len());
        let mut i = match self.acc.binary_search_by(|a| a.partial_cmp(&s).unwrap()) {
            Ok(i) => i,
            Err(i) => i.saturating_sub(1),
        };
        if i + 1 >= n {
            i = n - 2;
        }
        let (a, b) = (self.pts[i], self.pts[i + 1]);
        let l = (self.acc[i + 1] - self.acc[i]).max(1e-4);
        let t = ((s - self.acc[i]) / l).clamp(0.0, 1.0);
        let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d)
    }
    /// Index of the segment holding s and the arc length where it ends.
    fn seg_end(&self, s: f32) -> f32 {
        for &a in &self.acc {
            if a > s + 1e-3 {
                return a;
            }
        }
        self.len()
    }
}

fn yaw_of(d: P2) -> f32 {
    d[0].atan2(d[1])
}

struct Out {
    lo: P2,
    hi: P2,
    v: Vec<f32>,
}

impl Out {
    #[allow(clippy::too_many_arguments)]
    fn put(&mut self, p: P2, y: f32, dir: P2, w: f32, l: f32, tile: f32, seed: f32) {
        if p[0] < self.lo[0] || p[0] >= self.hi[0] || p[1] < self.lo[1] || p[1] >= self.hi[1] {
            return;
        }
        self.v.extend_from_slice(&[p[0], y, p[1], yaw_of(dir), w, l, tile, seed]);
    }
}

/// Centres of the schools near cell `k`: school buildings within reach, merged per 160 m.
pub(crate) fn schools(m: &MapData, ix: &CellIndex, k: Key) -> Vec<P2> {
    let reach = ((ZONE_R + 200.0) / CELL).ceil() as i32;
    let mut pts: Vec<(P2, f32)> = Vec::new();
    for dz in -reach..=reach {
        for dx in -reach..=reach {
            let Some(ids) = ix.buildings.get(&(k.0 + dx, k.1 + dz)) else { continue };
            for &i in ids {
                let b = &m.buildings[i as usize];
                if b.grounds != grounds::SCHOOL || b.pts.len() < 3 {
                    continue;
                }
                let c = centroid(&b.pts);
                match pts.iter_mut().find(|(p, _)| dist2(*p, c) < 160.0 * 160.0) {
                    Some((p, n)) => {
                        *p = [(p[0] * *n + c[0]) / (*n + 1.0), (p[1] * *n + c[1]) / (*n + 1.0)];
                        *n += 1.0;
                    }
                    None => pts.push((c, 1.0)),
                }
            }
        }
    }
    pts.sort_by(|a, b| (a.0[0], a.0[1]).partial_cmp(&(b.0[0], b.0[1])).unwrap());
    pts.into_iter().map(|p| p.0).collect()
}

/// The marks of streaming cell `k` (STRIDE floats each). `crosswalks`: x, z, yaw, width, length
/// per crossing (Props::crosswalks); nothing is put on them.
pub fn cell(m: &MapData, ix: &CellIndex, crosswalks: &[f32], k: Key) -> Vec<f32> {
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    let mut out = Out { lo, hi: [lo[0] + CELL, lo[1] + CELL], v: Vec::new() };
    let empty = Vec::new();
    let ids = ix.roads.get(&k).unwrap_or(&empty);

    // Junctions among the roads that reach the cell: vertices shared by two roads (0.5 m grid),
    // with the widest half width there and whether a through street is one of them.
    let mut verts: FastMap<(i32, i32), (u32, f32, bool, u32)> = FastMap::default();
    for &ri in ids {
        let r = &m.roads[ri as usize];
        let major = matches!(r.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::BUS);
        for p in &r.pts {
            let e = verts.entry(((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32)).or_insert((u32::MAX, 0.0, false, 0));
            if e.0 != ri {
                e.3 += 1;
                e.0 = ri;
            }
            e.1 = e.1.max(r.width * 0.5);
            e.2 |= major;
        }
    }
    let junctions: Vec<(P2, f32)> = verts.iter().filter(|(_, v)| v.3 >= 2).map(|(k, v)| ([k.0 as f32 * 0.5, k.1 as f32 * 0.5], v.1)).collect();
    let near_junction = |p: P2, pad: f32| junctions.iter().any(|(q, h)| dist2(*q, p) < (h + pad) * (h + pad));
    let on_crossing = |p: P2| {
        crosswalks.chunks_exact(5).any(|c| {
            let r = c[4] * 0.5 + 1.5;
            let w = c[3] * 0.5 + 1.0;
            (p[0] - c[0]).abs() < w + r && (p[1] - c[1]).abs() < w + r && {
                let (sn, cs) = c[2].sin_cos();
                let d = [p[0] - c[0], p[1] - c[1]];
                let along = d[0] * sn + d[1] * cs;
                let across = d[0] * cs - d[1] * sn;
                along.abs() < r && across.abs() < w
            }
        })
    };
    let sites = schools(m, ix, k);

    for &ri in ids {
        let r = &m.roads[ri as usize];
        let base = r.kind & !ONEWAY;
        let oneway = r.kind & ONEWAY != 0;
        if matches!(base, road::FOOTWAY | road::PEDESTRIAN | road::BUS) || r.pts.len() < 2 {
            continue;
        }
        let line = Line::new(&r.pts);
        let len = line.len();
        if len < 4.0 {
            continue;
        }
        let half = r.width * 0.5;
        let y = road_y(base) + 0.014;
        let mut rng = Rng::new(ri.wrapping_mul(7919) ^ 0x6d61726b);
        let local = matches!(base, road::TERTIARY | road::RESIDENTIAL | road::SERVICE);

        // Manhole covers on the local streets (the through streets have their own models):
        // every 28-48 m, an ESTIMATE (sewer manholes stand at junctions and changes of grade,
        // ~30-75 m apart on straight runs; telecom and water covers add to them).
        if local && half > 1.4 {
            let mut s = 6.0 + rng.f() * 22.0;
            while s < len - 3.0 {
                let (p, d) = line.at(s);
                let pick = rng.f();
                let lat_r = rng.f();
                let seed = rng.f();
                s += 28.0 + rng.f() * 20.0;
                let nrm = [d[1], -d[0]];
                let (tile, w, l, lat) = if pick < 0.36 {
                    (tile::MH_SEWER, 0.74, 0.74, (lat_r - 0.5) * (half - 0.8))
                } else if pick < 0.5 {
                    (tile::MH_PATTERN, 0.74, 0.74, (lat_r - 0.5) * (half - 0.8))
                } else if pick < 0.68 {
                    (tile::MH_RIBS, 0.74, 0.74, (lat_r - 0.5) * (half - 0.8))
                } else if pick < 0.86 {
                    // telecom / power covers keep to one side of the lane
                    (tile::MH_TEL, 0.7, 1.2, (if lat_r < 0.5 { -1.0 } else { 1.0 }) * (half - 0.9).max(0.0))
                } else {
                    (tile::MH_WATER, 0.7, 0.7, (lat_r - 0.5) * (half - 0.8))
                };
                let q = [p[0] + nrm[0] * lat, p[1] + nrm[1] * lat];
                if near_junction(q, 1.0) || on_crossing(q) {
                    continue;
                }
                out.put(q, y, d, w, l, tile, seed);
            }
        }

        // Gully grates by the kerb (or the alley edge) on both sides, long side along the road:
        // every 20-34 m (ESTIMATE: the standard gives a spacing table by size and lanes that was
        // not available). One in five is a pair, one in eight sits in a painted yellow box.
        if half > 1.5 {
            for side in [-1.0f32, 1.0] {
                let mut s = 4.0 + rng.f() * 16.0;
                while s < len - 2.0 {
                    let (p, d) = line.at(s);
                    let a = rng.f();
                    let b = rng.f();
                    let seed = rng.f();
                    s += 20.0 + rng.f() * 14.0;
                    if half < 2.2 && side < 0.0 && a < 0.6 {
                        continue;
                    }
                    let nrm = [d[1] * side, -d[0] * side];
                    let off = half - 0.25;
                    let q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off];
                    if near_junction(q, 1.5) || on_crossing(q) {
                        continue;
                    }
                    let yellow = b < 0.125;
                    let l = if a > 0.8 { 2.04 } else { 1.0 };
                    out.put(q, y + 0.001, d, 0.4, l, if yellow { tile::DRAIN_YELLOW } else { tile::DRAIN }, seed);
                }
            }
        }

        // Stop line where an alley runs into a through street (정지선, 0.30-0.45 m in town).
        if matches!(base, road::RESIDENTIAL | road::SERVICE) && half > 1.6 {
            for end in [0usize, 1] {
                // traffic of a one-way alley only arrives at its last vertex
                if oneway && end == 0 {
                    continue;
                }
                let p = if end == 0 { r.pts[0] } else { r.pts[r.pts.len() - 1] };
                let Some(&(_, jh, major, n)) = verts.get(&((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32)) else { continue };
                if n < 2 || !major || jh <= half {
                    continue;
                }
                let s = if end == 0 { jh + 1.4 } else { len - jh - 1.4 };
                if s < 1.0 || s > len - 1.0 {
                    continue;
                }
                let (q, d) = line.at(s);
                // heading into the junction
                let hd = if end == 0 { [-d[0], -d[1]] } else { d };
                let right = [-hd[1], hd[0]];
                let (w, lat) = if !oneway && half >= 2.5 { (half - 0.3, half * 0.5) } else { (r.width - 0.5, 0.0) };
                let c = [q[0] + right[0] * lat, q[1] + right[1] * lat];
                out.put(c, y + 0.002, hd, w, 0.35, tile::STOP, rng.f());
            }
        }

        // Children's protection zones.
        if sites.is_empty() || !matches!(base, road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::SERVICE) {
            continue;
        }
        for (si, site) in sites.iter().enumerate() {
            // quick reject: no vertex or segment of the road within the zone
            let mut best = (f32::MAX, 0.0f32);
            for (i, s) in r.pts.windows(2).enumerate() {
                let (c, _) = closest_on_segment(*site, s[0], s[1]);
                let dd = dist2(c, *site);
                if dd < best.0 {
                    let t = dist2(c, s[0]).sqrt();
                    best = (dd, line.acc[i] + t);
                }
            }
            if best.0 > ZONE_R * ZONE_R {
                continue;
            }
            let mut zr = Rng::new(ri.wrapping_mul(31) ^ (si as u32).wrapping_mul(7717) ^ 0x7a6f6e65);
            let inside = |s: f32| dist2(line.at(s).0, *site) < ZONE_R * ZONE_R;
            let lane_w = if oneway { r.width } else { half };
            let two_lane = !oneway && r.width >= 5.5;
            // Zone entries: where the road crosses into the radius (sampled every 2 m).
            if r.width >= 4.5 {
                let step = 2.0;
                let mut s = 0.0f32;
                let mut was = inside(0.0);
                while s < len {
                    let s2 = (s + step).min(len);
                    let now = inside(s2);
                    if now != was {
                        // entering along +s (now inside) or along -s (was inside)
                        let fwd = now;
                        if fwd || !oneway {
                            let at = |t: f32| if fwd { s2 + t } else { s - t };
                            let (_, d0) = line.at(at(0.0));
                            let hd = if fwd { d0 } else { [-d0[0], -d0[1]] };
                            let right = [-hd[1], hd[0]];
                            let lat = if two_lane { half * 0.5 } else { 0.0 };
                            let mw = (lane_w - 0.4).clamp(1.2, 2.3);
                            // red surfacing over the first 20 m, then the lettering and the roundel
                            red_run(&mut out, &line, if fwd { s2 } else { (s - 20.0).max(0.0) }, if fwd { (s2 + 20.0).min(len) } else { s }, y - 0.004, r.width - 0.3, zr.f());
                            for (t, tl, l) in [(5.0, tile::SCHOOL, mw * 1.7), (12.0, tile::SPEED30, mw.min(2.0))] {
                                let ss = at(t);
                                if ss < 0.5 || ss > len - 0.5 {
                                    continue;
                                }
                                let (p, _) = line.at(ss);
                                let q = [p[0] + right[0] * lat, p[1] + right[1] * lat];
                                let w = if tl == tile::SPEED30 { mw.min(2.0) } else { mw };
                                out.put(q, y + 0.004, hd, w, l, tl, zr.f());
                            }
                        }
                    }
                    was = now;
                    s = s2;
                }
            }
            // In front of the school (the nearest stretch, standing in for the gate): red
            // surfacing over 30 m and '천천히' for each direction.
            if best.0 < 140.0 * 140.0 && len > 12.0 {
                let sc = best.1;
                red_run(&mut out, &line, (sc - 15.0).max(0.0), (sc + 15.0).min(len), y - 0.004, r.width - 0.3, zr.f());
                if r.width >= 4.0 {
                    for dirn in [1.0f32, -1.0] {
                        if oneway && dirn < 0.0 {
                            continue;
                        }
                        let ss = sc - dirn * 11.0;
                        if ss < 1.0 || ss > len - 1.0 {
                            continue;
                        }
                        let (p, d) = line.at(ss);
                        let hd = [d[0] * dirn, d[1] * dirn];
                        let right = [-hd[1], hd[0]];
                        let lat = if two_lane { half * 0.5 } else { 0.0 };
                        let mw = (lane_w - 0.4).clamp(1.2, 2.3);
                        let q = [p[0] + right[0] * lat, p[1] + right[1] * lat];
                        out.put(q, y + 0.004, hd, mw, mw * 1.3, tile::SLOW, zr.f());
                    }
                }
            }
        }
    }
    out.v
}

/// Red surfacing along the road from arc length a to b, one quad per polyline segment piece.
fn red_run(out: &mut Out, line: &Line, a: f32, b: f32, y: f32, w: f32, seed: f32) {
    let mut s = a;
    while s < b - 0.2 {
        let e = line.seg_end(s).min(b);
        let (p0, d) = line.at(s + 1e-3);
        let l = e - s;
        let mid = [p0[0] + d[0] * l * 0.5, p0[1] + d[1] * l * 0.5];
        // a little longer than the piece so bends leave no gaps
        out.put(mid, y, d, w.max(1.5), l + 0.6, tile::RED, seed);
        s = e;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Building, Road};

    fn square(c: P2, h: f32) -> Vec<P2> {
        vec![[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]]
    }

    #[test]
    fn marks_stay_in_their_cell_and_school_zone_is_lettered() {
        let m = MapData {
            roads: vec![
                Road { pts: vec![[-400.0, 100.0], [600.0, 100.0]], kind: road::RESIDENTIAL, width: 7.0, name: 0 },
                Road { pts: vec![[100.0, -300.0], [100.0, 100.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 },
                Road { pts: vec![[100.0, 100.0], [100.0, 600.0]], kind: road::SECONDARY, width: 14.0, name: 0 },
            ],
            buildings: vec![Building { pts: square([160.0, 160.0], 20.0), height: 12.0, levels: 4, kind: 1, grounds: grounds::SCHOOL, ..Default::default() }],
            ..Default::default()
        };
        let ix = CellIndex::new(&m);
        let mut all = Vec::new();
        for k in ix.list() {
            let v = cell(&m, &ix, &[], k);
            assert_eq!(v.len() % STRIDE, 0);
            for r in v.chunks(STRIDE) {
                assert_eq!(crate::stream::cell_of([r[0], r[2]]), k, "mark outside its cell");
                assert!(r[4] > 0.0 && r[5] > 0.0);
            }
            all.extend(v);
        }
        let count = |t: f32| all.chunks(STRIDE).filter(|r| r[6] == t).count();
        assert!(count(tile::SCHOOL) >= 2, "zone entries lettered");
        assert!(count(tile::SPEED30) >= 2);
        assert!(count(tile::RED) >= 2);
        assert!(count(tile::SLOW) >= 1);
        assert!(count(tile::DRAIN) + count(tile::DRAIN_YELLOW) > 20);
        assert!(count(tile::MH_SEWER) + count(tile::MH_RIBS) + count(tile::MH_PATTERN) + count(tile::MH_TEL) + count(tile::MH_WATER) > 5);
        // the alley meeting the secondary road gets a stop line
        assert!(count(tile::STOP) >= 1);
    }
}
