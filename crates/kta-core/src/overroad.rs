//! Buildings that stand over a through road: elevated stations above a boulevard's median,
//! blocks bridging a street. OSM gives them as plain footprints, so drawn from the ground they
//! wall the road in. They are found here once at load and lifted onto piers (`lift`): no walls,
//! collision, shop fronts or props at street level, the road runs on underneath.

use crate::data::{road, MapData};

type P2 = [f32; 2];

fn inside(poly: &[P2], p: P2) -> bool {
    crate::geom::point_in_polygon(p, poly)
}

/// Length of road centreline under a footprint for it to count (m).
pub const MIN_UNDER: f32 = 30.0;

/// (building index, metres of through road under it, that road's kind), for every building a
/// carriageway (primary to tertiary, 9 m wide or more, or a bus lane) runs under for
/// `MIN_UNDER` or more.
pub fn find(m: &MapData) -> Vec<(usize, f32, u8)> {
    // Buildings by 64 m cell of their bounding box.
    const C: f32 = 64.0;
    let key = |x: f32, z: f32| ((x / C).floor() as i32, (z / C).floor() as i32);
    let mut grid: std::collections::HashMap<(i32, i32), Vec<u32>> = std::collections::HashMap::new();
    let mut bbox = Vec::with_capacity(m.buildings.len());
    for (i, b) in m.buildings.iter().enumerate() {
        let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
        for p in &b.pts {
            x0 = x0.min(p[0]);
            z0 = z0.min(p[1]);
            x1 = x1.max(p[0]);
            z1 = z1.max(p[1]);
        }
        bbox.push([x0, z0, x1, z1]);
        // Only footprints long enough to hold MIN_UNDER of road.
        if b.pts.len() < 3 || (x1 - x0).hypot(z1 - z0) < MIN_UNDER {
            continue;
        }
        let (a, b2) = (key(x0, z0), key(x1, z1));
        for cx in a.0..=b2.0 {
            for cz in a.1..=b2.1 {
                grid.entry((cx, cz)).or_default().push(i as u32);
            }
        }
    }
    let mut under: std::collections::HashMap<u32, (f32, u8)> = std::collections::HashMap::new();
    const STEP: f32 = 3.0;
    for r in &m.roads {
        let k = r.kind & 0x7f;
        let through = matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY) && r.width >= 9.0 || k == road::BUS;
        if !through {
            continue;
        }
        for w in r.pts.windows(2) {
            let (a, b) = (w[0], w[1]);
            let len = (b[0] - a[0]).hypot(b[1] - a[1]);
            let n = (len / STEP).ceil().max(1.0) as usize;
            for s in 0..n {
                let t = (s as f32 + 0.5) / n as f32;
                let p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                let Some(ids) = grid.get(&key(p[0], p[1])) else { continue };
                for &bi in ids {
                    let bb = bbox[bi as usize];
                    if p[0] < bb[0] || p[0] > bb[2] || p[1] < bb[1] || p[1] > bb[3] {
                        continue;
                    }
                    if inside(&m.buildings[bi as usize].pts, p) {
                        let e = under.entry(bi).or_insert((0.0, k));
                        e.0 += len / n as f32;
                    }
                }
            }
        }
    }
    let mut v: Vec<(usize, f32, u8)> = under.into_iter().filter(|(_, (l, _))| *l >= MIN_UNDER).map(|(b, (l, k))| (b as usize, l, k)).collect();
    v.sort_by_key(|e| e.0);
    v
}

/// A building taken off the ground: its footprint, the height of its top and of its underside
/// (the road's clearance), and where its piers stand (clear of every carriageway and footway).
#[derive(Clone, Debug, Default)]
pub struct Lifted {
    pub pts: Vec<P2>,
    pub height: f32,
    pub base: f32,
    pub piers: Vec<P2>,
}

fn seg_dist(p: P2, a: P2, b: P2) -> f32 {
    let (dx, dz) = (b[0] - a[0], b[1] - a[1]);
    let l2 = dx * dx + dz * dz;
    let t = if l2 > 0.0 { (((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2).clamp(0.0, 1.0) } else { 0.0 };
    (p[0] - a[0] - dx * t).hypot(p[1] - a[1] - dz * t)
}

/// Take the buildings `find` names out of the map (so nothing at street level knows them: walls,
/// collision, shop fronts, signs, props) and return them as structures on piers.
pub fn lift(m: &mut MapData) -> Vec<Lifted> {
    let hits = find(m);
    let mut out = Vec::with_capacity(hits.len());
    for &(bi, _, _) in hits.iter().rev() {
        let b = m.buildings.remove(bi);
        let h = b.height.max(12.0);
        // Underside: room for buses and lorries below, a deck's depth of structure above.
        let base = (h * 0.4).clamp(6.5, 9.5);
        // Roads around the footprint.
        let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
        for p in &b.pts {
            x0 = x0.min(p[0]);
            z0 = z0.min(p[1]);
            x1 = x1.max(p[0]);
            z1 = z1.max(p[1]);
        }
        let near: Vec<(P2, P2, f32)> = m
            .roads
            .iter()
            .flat_map(|r| {
                let k = r.kind & 0x7f;
                let half = r.width / 2.0 + if k == road::FOOTWAY || k == road::PEDESTRIAN { 1.0 } else { 1.6 };
                r.pts.windows(2).map(move |w| (w[0], w[1], half))
            })
            .filter(|(a, c, _)| a[0].max(c[0]) > x0 - 20.0 && a[0].min(c[0]) < x1 + 20.0 && a[1].max(c[1]) > z0 - 20.0 && a[1].min(c[1]) < z1 + 20.0)
            .collect();
        // The long axis: the longest edge's direction.
        let n = b.pts.len();
        let (mut ax, mut az, mut best) = (1.0f32, 0.0f32, 0.0f32);
        for i in 0..n {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let l = (q[0] - p[0]).hypot(q[1] - p[1]);
            if l > best {
                best = l;
                ax = (q[0] - p[0]) / l;
                az = (q[1] - p[1]) / l;
            }
        }
        let (mut t0, mut t1, mut s0, mut s1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
        for p in &b.pts {
            let (t, s) = (p[0] * ax + p[1] * az, -p[0] * az + p[1] * ax);
            t0 = t0.min(t);
            t1 = t1.max(t);
            s0 = s0.min(s);
            s1 = s1.max(s);
        }
        let sm = (s0 + s1) / 2.0;
        let mut piers = Vec::new();
        let clear = |p: P2| inside(&b.pts, p) && near.iter().all(|&(a, c, half)| seg_dist(p, a, c) > half);
        let mut t = t0 + 6.0;
        while t <= t1 - 4.0 {
            // One pier each side of the middle line where the deck is wide, else the nearest free spot.
            for side in [-1.0f32, 1.0] {
                let mut k = 0.0f32;
                while sm + side * k >= s0 + 1.5 && sm + side * k <= s1 - 1.5 {
                    let s = sm + side * k;
                    let p = [t * ax - s * az, t * az + s * ax];
                    if clear(p) {
                        if !piers.iter().any(|q: &P2| (q[0] - p[0]).hypot(q[1] - p[1]) < 5.0) {
                            piers.push(p);
                        }
                        break;
                    }
                    k += 1.5;
                }
            }
            t += 16.0;
        }
        out.push(Lifted { pts: b.pts, height: h, base, piers });
    }
    out.reverse();
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Building, Road};

    fn map() -> MapData {
        let mut m = MapData::default();
        // A 200 x 30 m hall along x with two carriageways running under it, and a shop beside it.
        m.buildings.push(Building { pts: vec![[0.0, -15.0], [200.0, -15.0], [200.0, 15.0], [0.0, 15.0]], height: 25.0, ..Default::default() });
        m.buildings.push(Building { pts: vec![[0.0, 30.0], [20.0, 30.0], [20.0, 45.0], [0.0, 45.0]], height: 9.0, ..Default::default() });
        m.roads.push(Road { pts: vec![[-50.0, -8.0], [250.0, -8.0]], kind: road::SECONDARY, width: 10.0, name: 0 });
        m.roads.push(Road { pts: vec![[-50.0, 8.0], [250.0, 8.0]], kind: road::SECONDARY, width: 10.0, name: 0 });
        // A narrow lane clipping the shop's corner does not count.
        m.roads.push(Road { pts: vec![[-5.0, 32.0], [40.0, 32.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 });
        m
    }

    #[test]
    fn a_hall_over_a_boulevard_is_lifted_and_its_piers_stand_clear_of_the_lanes() {
        let mut m = map();
        assert_eq!(find(&m).iter().map(|h| h.0).collect::<Vec<_>>(), vec![0]);
        let l = lift(&mut m);
        assert_eq!(m.buildings.len(), 1);
        assert_eq!(l.len(), 1);
        assert!(l[0].base >= 6.5 && l[0].base < l[0].height);
        assert!(l[0].piers.len() >= 8, "piers along the median: {}", l[0].piers.len());
        for p in &l[0].piers {
            assert!((p[1] + 8.0).abs() > 6.5 && (p[1] - 8.0).abs() > 6.5, "pier in a lane at {p:?}");
        }
    }
}
