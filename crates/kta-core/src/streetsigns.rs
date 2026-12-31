//! What the signs at the signalised junctions say (docs/implementation-plan.md (143)).
//!
//! Street photographs of 을지로 (2025) show three of them all along the avenue, and the map had
//! none: the blue street-name plate (도로명판) hung from the signal mast, naming the street that
//! crosses; the round speed-limit sign on the same arm; and the green direction board (방향표지)
//! on an arm of its own some 100 m before a junction of main roads, with a place ahead, to the
//! left and to the right. The street names are the map's. The places are its stations: for each
//! way the first one that lies in that direction; the real boards name districts and bridges
//! too, which the map does not know, so the wording is this map's and not the board's.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::P2;
use crate::lanes::Net;

/// Signal head index, name index of the crossing street, speed limit (0: no sign on this arm).
pub const PLATE: usize = 3;
/// x, z, yaw it faces, reach over the lanes, metres to the junction, then place ahead, left and
/// right and the crossing street left and right (name indices, 0: none).
pub const BOARD: usize = 10;

fn class(kind: u8) -> u8 {
    match kind & !ONEWAY {
        road::PRIMARY => 3,
        road::SECONDARY => 2,
        road::TERTIARY => 1,
        _ => 0,
    }
}

/// An arm of a junction site: road, heading away from the site.
struct Arm {
    ri: u32,
    dir: P2,
    /// Traffic can leave the junction along it, arrive by it.
    out: bool,
    inn: bool,
    at: P2,
    v: u32,
}

fn heading(pts: &[P2], v: usize, step: i32, reach: f32) -> Option<P2> {
    let (mut k, mut l) = (v as i32, 0.0);
    while l < reach {
        let n = k + step;
        if n < 0 || n as usize >= pts.len() {
            break;
        }
        let (a, b) = (pts[k as usize], pts[n as usize]);
        l += (b[0] - a[0]).hypot(b[1] - a[1]);
        k = n;
    }
    let (a, b) = (pts[v], pts[k as usize]);
    let n = (b[0] - a[0]).hypot(b[1] - a[1]);
    (n > 0.5).then(|| [(b[0] - a[0]) / n, (b[1] - a[1]) / n])
}

pub struct Signs {
    pub plates: Vec<f32>,
    pub boards: Vec<f32>,
}

pub fn build(m: &MapData, heads: &[f32], points: &[f32], blocked: &dyn Fn(P2, f32) -> bool) -> Signs {
    let net = Net::new(m, None);
    let sites = points.chunks_exact(4).map(|p| p[3] as usize + 1).max().unwrap_or(0);
    let mut arms: Vec<Vec<Arm>> = (0..sites).map(|_| Vec::new()).collect();
    let mut at: Vec<Vec<P2>> = vec![Vec::new(); sites];
    for p in points.chunks_exact(4) {
        // (the signal points are rounded to half a metre: every vertex that rounds there)
        for i in -5..=5 {
            for j in -5..=5 {
                let q = [p[0] + i as f32 * crate::data::Q, p[1] + j as f32 * crate::data::Q];
                if let Some(&(r, v)) = net.at(q).first() {
                    at[p[3] as usize].push(m.roads[r as usize].pts[v as usize]);
                }
            }
        }
    }
    for (s, pts) in at.iter().enumerate() {
        for &p in pts {
            for &(ri, v) in net.at(p) {
                let r = &m.roads[ri as usize];
                let one = r.kind & ONEWAY != 0;
                for step in [1i32, -1] {
                    let Some(dir) = heading(&r.pts, v as usize, step, 25.0) else { continue };
                    // (a short piece between two points of the same site leads nowhere)
                    let end = [p[0] + dir[0] * 18.0, p[1] + dir[1] * 18.0];
                    if pts.iter().any(|q| (q[0] - end[0]).hypot(q[1] - end[1]) < 14.0 && (q[0] - p[0]).hypot(q[1] - p[1]) > 1.0) {
                        continue;
                    }
                    arms[s].push(Arm { ri, dir, out: !one || step > 0, inn: !one || step < 0, at: p, v });
                }
            }
        }
    }
    let name = |ri: u32| m.roads[ri as usize].name;
    // the street a driver heading `d` meets on side `sd` (+1 right, -1 left)
    let side = |s: usize, d: P2, sd: f32| {
        arms[s]
            .iter()
            .filter(|a| a.out && !m.name(name(a.ri)).is_empty() && (a.dir[1] * d[0] - a.dir[0] * d[1]) * sd > 0.64)
            .max_by_key(|a| (class(m.roads[a.ri as usize].kind), (m.roads[a.ri as usize].width * 10.0) as i32))
    };
    let mut plates = Vec::new();
    for (i, h) in heads.chunks_exact(7).enumerate() {
        if h[0] != 0.0 {
            continue;
        }
        let (s, d) = (h[5] as usize, [-h[3].sin(), -h[3].cos()]);
        let on = arms[s].iter().filter(|a| a.dir[0] * d[0] + a.dir[1] * d[1] > 0.8).max_by_key(|a| class(m.roads[a.ri as usize].kind));
        let own = on.map_or(0, |a| name(a.ri));
        let n = [1.0, -1.0].iter().filter_map(|&sd| side(s, d, sd)).map(|a| name(a.ri)).find(|&n| n != own).unwrap_or(0);
        // 안전속도 5030: 50 km/h on the main roads of the city, 30 on the streets that feed them
        let limit = on.map_or(0.0, |a| if class(m.roads[a.ri as usize].kind) >= 2 { 50.0 } else { 30.0 });
        let sign = crate::props::place_key([h[1], h[2]]) % 5 < 2;
        plates.extend_from_slice(&[i as f32, n as f32, if sign { limit } else { 0.0 }]);
    }

    // the first station in a cone ahead
    let place = |c: P2, d: P2, not: &[u16]| {
        m.stations
            .iter()
            .filter(|s| !not.contains(&s.name) && !m.name(s.name).is_empty())
            .filter_map(|s| {
                let v = [s.x - c[0], s.z - c[1]];
                let l = v[0].hypot(v[1]);
                let u = v[0] * d[0] + v[1] * d[1];
                (l > 220.0 && l < 2600.0 && u > l * 0.92).then_some((l, s.name))
            })
            .min_by(|a, b| a.0.total_cmp(&b.0))
            .map_or(0, |b| b.1)
    };
    let mut boards: Vec<f32> = Vec::new();
    for s in 0..sites {
        for a in arms[s].iter().filter(|a| a.inn) {
            let r = &m.roads[a.ri as usize];
            if class(r.kind) < 2 || r.width < 11.0 && r.kind & ONEWAY == 0 {
                continue;
            }
            let d = [-a.dir[0], -a.dir[1]];
            let sides = [side(s, d, -1.0), side(s, d, 1.0)];
            // only before a junction of main roads
            if !sides.iter().flatten().any(|q| class(m.roads[q.ri as usize].kind) >= 2) {
                continue;
            }
            let Some((q, t, left, far)) = back(m, &net, &at, s, a) else { continue };
            if far < 55.0 {
                continue;
            }
            // `q` stands on the road's line, `t` is the way the traffic drives there
            let half = m.roads[left as usize].width * 0.5;
            let one = m.roads[left as usize].kind & ONEWAY != 0;
            let right = [-t[1], t[0]];
            let Some(p) = (0..12)
                .map(|k| (k + 1) as f32 * 0.5 * if k % 2 == 0 { 6.0 } else { -6.0 })
                .map(|u| [q[0] + right[0] * (half + 0.95) + t[0] * u, q[1] + right[1] * (half + 0.95) + t[1] * u])
                .find(|p| !blocked(*p, 0.4))
            else {
                continue;
            };
            if boards.chunks_exact(BOARD).any(|b| (b[0] - p[0]).hypot(b[1] - p[1]) < 45.0 && b[2].sin() * t[0] + b[2].cos() * t[1] < -0.7) {
                continue;
            }
            let c = a.at;
            let ahead = place(c, d, &[]);
            let l = sides[0].map_or((0, 0), |q| (place(c, q.dir, &[ahead]), name(q.ri)));
            let rr = sides[1].map_or((0, 0), |q| (place(c, q.dir, &[ahead, l.0]), name(q.ri)));
            let reach = (if one { half } else { half * 0.5 + 1.2 }).clamp(3.2, 6.0);
            boards.extend_from_slice(&[p[0], p[1], (-t[0]).atan2(-t[1]), reach, far, ahead as f32, l.0 as f32, rr.0 as f32, l.1 as f32, rr.1 as f32]);
        }
    }
    Signs { plates, boards }
}

/// Up to 110 m back from a junction along an arm: the point, the way its traffic drives there,
/// the road it is on and the distance. Follows the street through its joints; stays 40 m short
/// of the signals before it and off everything that leaves the ground.
fn back(m: &MapData, net: &Net, at: &[Vec<P2>], s: usize, a: &Arm) -> Option<(P2, P2, u32, f32)> {
    const WANT: f32 = 110.0;
    let (mut ri, mut k) = (a.ri, a.v as i32);
    let r = &m.roads[ri as usize];
    let mut step = {
        let f = heading(&r.pts, a.v as usize, 1, 25.0);
        if f.is_some_and(|f| f[0] * a.dir[0] + f[1] * a.dir[1] > 0.99) { 1i32 } else { -1 }
    };
    let mut path: Vec<(P2, u32)> = vec![(a.at, ri)];
    let mut len = 0.0;
    let mut dir = a.dir;
    while len < WANT + 40.0 {
        let pts = &m.roads[ri as usize].pts;
        let n = k + step;
        if n < 0 || n as usize >= pts.len() {
            // on along the street of the same class that goes straight on
            let p = pts[k as usize];
            let next = net
                .at(p)
                .iter()
                .filter(|q| q.0 != ri && class(m.roads[q.0 as usize].kind) >= 2)
                .flat_map(|&(q, v)| [1i32, -1].map(|st| (q, v, st)))
                .filter(|&(q, _, st)| m.roads[q as usize].kind & ONEWAY == 0 || st < 0)
                .filter_map(|(q, v, st)| heading(&m.roads[q as usize].pts, v as usize, st, 15.0).map(|h| (h[0] * dir[0] + h[1] * dir[1], q, v, st)))
                .max_by(|x, y| x.0.total_cmp(&y.0));
            match next {
                Some((c, q, v, st)) if c > 0.85 => (ri, k, step) = (q, v as i32, st),
                _ => break,
            }
            continue;
        }
        let (p, q) = (pts[k as usize], pts[n as usize]);
        let l = (q[0] - p[0]).hypot(q[1] - p[1]);
        if l > 0.01 {
            dir = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
            path.push((q, ri));
            len += l;
        }
        k = n;
        if at.iter().enumerate().any(|(o, v)| o != s && v.iter().any(|v| (v[0] - q[0]).hypot(v[1] - q[1]) < 1.0)) {
            break;
        }
    }
    let far = (len - 40.0).min(WANT);
    if far <= 0.0 {
        return None;
    }
    let mut left = far;
    for w in path.windows(2) {
        let (p, (q, ri)) = (w[0].0, w[1]);
        let l = (q[0] - p[0]).hypot(q[1] - p[1]);
        if left <= l {
            let t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
            let c = [p[0] + t[0] * left, p[1] + t[1] * left];
            return (m.road_lift(ri as usize, c).abs() < 0.2).then_some((c, [-t[0], -t[1]], ri, far));
        }
        left -= l;
    }
    None
}
