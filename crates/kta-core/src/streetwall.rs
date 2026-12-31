//! Which kind of street a building wall faces (docs (75)): the facade kit and the upper-floor
//! sign fill (web/src/render/signfill.ts) tell a wall on a main road from one on a back street.
//!
//! The tile data marks the street-facing walls (`Building::street`, kta-datatool: a point 4 m or
//! 9 m out from the wall's middle within 3 m of a road's edge). This probes the same two points
//! against the roads of the streaming cell and says whether any road met there is a main one; where
//! they meet only a pavement (a mapped footway, or no road: the wide pavements of Jongno), it goes
//! on to 14 m and 19 m, and stops at the first carriageway.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::P2;
use std::collections::HashMap;

/// A street wall facing a main road (primary to tertiary, links, bus lanes, or 14 m wide).
pub const MAIN: u8 = 3;
/// A street wall facing only back streets (residential, service, pedestrian, footways).
pub const MINOR: u8 = 4;

/// A street wall on a pedestrian street wide enough to shop in (레드로드, 명동): a back street to the
/// facade, a main one to the shops' signs.
pub const WALK: u8 = 5;
const WALK_W: f32 = 5.5;

const BIN: f32 = 32.0;
/// How far the probe may lie from a road's edge (as kta-datatool marks the street walls).
const REACH: f32 = 3.0;

/// Pavements and walks: the probe looks past them for the carriageway.
fn is_walk(kind: u8) -> bool {
    matches!(kind & !ONEWAY, road::PEDESTRIAN | road::FOOTWAY)
}

pub fn is_main(kind: u8, width: f32) -> bool {
    matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::BUS) || width >= 14.0
}

/// Road segments of a streaming cell in 32 m bins, built once per `facade_cell` call.
pub struct Roads<'a> {
    map: &'a MapData,
    bins: HashMap<(i32, i32), Vec<(u32, u32)>>,
}

impl<'a> Roads<'a> {
    pub fn new(map: &'a MapData, ids: &[u32]) -> Roads<'a> {
        let mut bins: HashMap<(i32, i32), Vec<(u32, u32)>> = HashMap::new();
        for &ri in ids {
            let r = &map.roads[ri as usize];
            let pad = r.width * 0.5 + REACH;
            for (si, s) in r.pts.windows(2).enumerate() {
                let (x0, x1) = (((s[0][0].min(s[1][0]) - pad) / BIN).floor() as i32, ((s[0][0].max(s[1][0]) + pad) / BIN).floor() as i32);
                let (z0, z1) = (((s[0][1].min(s[1][1]) - pad) / BIN).floor() as i32, ((s[0][1].max(s[1][1]) + pad) / BIN).floor() as i32);
                for bx in x0..=x1 {
                    for bz in z0..=z1 {
                        bins.entry((bx, bz)).or_default().push((ri, si as u32));
                    }
                }
            }
        }
        Roads { map, bins }
    }

    /// MAIN, MINOR or WALK for the wall from a to b (outward normal on its right, as the shop walls),
    /// 0 when no road lies in front of it.
    pub fn faces(&self, a: P2, b: P2) -> u8 {
        self.probe(a, b, &[4.0, 9.0, 14.0, 19.0], |_| false)
    }

    /// As `faces`, probing at the given distances out from the wall's middle, nearest first,
    /// stopping at the first carriageway met and where `blocked` (another building stands there).
    pub fn probe(&self, a: P2, b: P2, offs: &[f32], blocked: impl Fn(P2) -> bool) -> u8 {
        let d = [b[0] - a[0], b[1] - a[1]];
        let len = d[0].hypot(d[1]);
        if len < 1e-3 {
            return 0;
        }
        let n = [d[1] / len, -d[0] / len];
        let mut out = 0;
        for &o in offs {
            let p = [a[0] + d[0] * 0.5 + n[0] * o, a[1] + d[1] * 0.5 + n[1] * o];
            if out == 0 && blocked(p) {
                return 0;
            }
            let key = ((p[0] / BIN).floor() as i32, (p[1] / BIN).floor() as i32);
            let mut carriage = false;
            for &(ri, si) in self.bins.get(&key).map(|v| v.as_slice()).unwrap_or(&[]) {
                let r = &self.map.roads[ri as usize];
                let (c, _) = crate::geom::closest_on_segment(p, r.pts[si as usize], r.pts[si as usize + 1]);
                if crate::geom::dist2(p, c).sqrt() - r.width * 0.5 < REACH {
                    if is_main(r.kind, r.width) {
                        return MAIN;
                    }
                    if out != WALK {
                        out = if r.kind & !ONEWAY == road::PEDESTRIAN && (r.width >= WALK_W || crate::streets::car_free(self.map, ri as usize)) { WALK } else { MINOR };
                    }
                    carriage |= !is_walk(r.kind);
                }
            }
            if carriage {
                break;
            }
        }
        out
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Road;

    #[test]
    fn main_and_back_streets() {
        let mut m = MapData::default();
        m.roads.push(Road { pts: vec![[0.0, -50.0], [0.0, 50.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        m.roads.push(Road { pts: vec![[100.0, -50.0], [100.0, 50.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 });
        let r = Roads::new(&m, &[0, 1]);
        // a wall at x = 10 facing -x (towards the avenue): from (10, 10) to (10, -10) has its
        // right-hand normal at -x
        assert_eq!(r.faces([10.0, 10.0], [10.0, -10.0]), MAIN);
        // the same wall turned round faces nothing
        assert_eq!(r.faces([10.0, -10.0], [10.0, 10.0]), 0);
        // a wall at x = 106 facing the back street
        assert_eq!(r.faces([106.0, 10.0], [106.0, -10.0]), MINOR);
        // past a wide pavement mapped as a footway: the avenue still
        m.roads.push(Road { pts: vec![[200.0, -50.0], [200.0, 50.0]], kind: road::PRIMARY, width: 12.0, name: 0 });
        m.roads.push(Road { pts: vec![[214.0, -50.0], [214.0, 50.0]], kind: road::FOOTWAY, width: 3.0, name: 0 });
        let r = Roads::new(&m, &[0, 1, 2, 3]);
        assert_eq!(r.faces([218.0, 10.0], [218.0, -10.0]), MAIN);
        // a back street between the wall and an avenue: the back street
        m.roads.push(Road { pts: vec![[300.0, -50.0], [300.0, 50.0]], kind: road::PRIMARY, width: 12.0, name: 0 });
        m.roads.push(Road { pts: vec![[314.0, -50.0], [314.0, 50.0]], kind: road::RESIDENTIAL, width: 4.0, name: 0 });
        let r = Roads::new(&m, &[0, 1, 2, 3, 4, 5]);
        assert_eq!(r.faces([318.0, 10.0], [318.0, -10.0]), MINOR);
    }
}
