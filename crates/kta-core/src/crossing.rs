//! Where people cross the roads that carry traffic, and when they may.
//!
//! `signal` is the junction clock: the same fixed cycle as the lamps drawn by
//! `web/src/render/signals.ts` (the client hands its clock over every frame, so the picture and
//! the people never disagree). `Streets` holds the carriageways people must not simply walk onto,
//! the painted crossings from kerb to kerb (the halves of a dual carriageway joined into one),
//! and finds the way on foot between two points on the pavements: along the kerbs and over the
//! crossings only.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{dist2, FastMap, P2};

/// The two-phase signal cycle of a junction. Keep in step with `web/src/render/signals.ts`
/// (`__kta.crossings.clock()` compares the two for every site).
pub mod signal {
    pub const GREEN: f32 = 26.0;
    pub const YELLOW: f32 = 3.0;
    pub const ALL_RED: f32 = 1.0;
    pub const HALF: f32 = GREEN + YELLOW + ALL_RED;
    pub const CYCLE: f32 = 2.0 * HALF;
    /// The walking figure flashes for the last seconds: nobody should start any more.
    pub const FLASH: f32 = 8.0;

    /// Seconds of walk time left for people crossing a road of `group` (0: don't walk).
    pub fn walk_left(clock: f32, site: i32, group: i32) -> f32 {
        let offset = (site as f64 * 13.7) % CYCLE as f64;
        let other = 1 - group;
        let t = (clock as f64 + offset - other as f64 * HALF as f64).rem_euclid(CYCLE as f64) as f32;
        if t < GREEN {
            GREEN - t
        } else {
            0.0
        }
    }
}

/// How far behind the kerb line the ends of a crossing lie (m).
pub const KERB_BACK: f32 = 0.5;
/// A gap between two carriageways at least this wide is a refuge to stop on.
const REFUGE: f32 = 2.5;
/// Between a carriageway and the median busway the map leaves gaps up to this wide that are drawn as
/// roadway: nobody stops there.
const MEDIAN: f32 = 10.5;
const CELL: f32 = 16.0;
/// Carriageways are filed in the cells they come this near to.
const PAD: f32 = 7.0;
/// Pavement and corner: this near to a carriageway counts as a place to walk along.
const VERGE: f32 = 6.8;
/// How far apart two crossing ends are for people to walk from one to the other.
const LINK: f32 = 45.0;

/// A painted crossing from pavement to pavement.
#[derive(Clone, Copy, Debug)]
pub struct Crossing {
    /// The two ends, KERB_BACK behind the kerbs.
    pub e: [P2; 2],
    /// Unit direction from e[0] to e[1], and the distance.
    pub u: P2,
    pub len: f32,
    /// Half the painted length along the road.
    pub hl: f32,
    /// Signal site (-1: a zebra without signals) and the group of the road crossed.
    pub site: i32,
    pub group: i32,
    /// Road kind (`road::*`) and the width of roadway between the kerbs.
    pub kind: u8,
    pub width: f32,
}

impl Crossing {
    /// A narrow street of the lowest class that has traffic: where a few people do not wait for
    /// the green man. Never an arterial.
    pub fn small(&self) -> bool {
        self.kind >= road::TERTIARY && self.width <= 9.0
    }

    /// Direction of walking when entering at `side`.
    pub fn heading(&self, side: usize) -> P2 {
        if side == 0 {
            self.u
        } else {
            [-self.u[0], -self.u[1]]
        }
    }
}

/// A straight piece of carriageway: start, unit direction, length, half width.
#[derive(Clone, Copy)]
struct Seg {
    a: P2,
    d: P2,
    len: f32,
    half: f32,
    /// A median busway: crossed within the crossing of the road beside it, not painted itself.
    bus: bool,
}

impl Seg {
    fn local(&self, p: P2) -> P2 {
        let v = [p[0] - self.a[0], p[1] - self.a[1]];
        [v[0] * self.d[0] + v[1] * self.d[1], v[0] * self.d[1] - v[1] * self.d[0]]
    }

    fn holds(&self, p: P2) -> bool {
        let q = self.local(p);
        q[0] >= 0.0 && q[0] <= self.len && q[1].abs() < self.half
    }

    /// Distance from `p` to the piece (0 inside).
    fn dist(&self, p: P2) -> f32 {
        let q = self.local(p);
        let dx = (-q[0]).max(q[0] - self.len).max(0.0);
        let dy = (q[1].abs() - self.half).max(0.0);
        (dx * dx + dy * dy).sqrt()
    }

    /// Parameter 0..1 where p -> q enters the piece (None: never, or it starts inside).
    fn enter(&self, p: P2, q: P2) -> Option<f32> {
        let (a, b) = (self.local(p), self.local(q));
        let (mut lo, mut hi) = (0.0f32, 1.0f32);
        for (s, e, mn, mx) in [(a[0], b[0], 0.0, self.len), (a[1], b[1], -self.half, self.half)] {
            let d = e - s;
            if d.abs() < 1e-6 {
                if s < mn || s > mx {
                    return None;
                }
                continue;
            }
            let (t0, t1) = ((mn - s) / d, (mx - s) / d);
            lo = lo.max(t0.min(t1));
            hi = hi.min(t0.max(t1));
        }
        (lo < hi && lo > 0.0).then_some(lo)
    }
}

/// A way on foot: points to walk to, and for each the crossing used to get there
/// (crossing * 2 + the side it is entered at; -1: along the pavement).
#[derive(Clone, Copy, Debug)]
pub struct Way {
    pub pts: [P2; Way::MAX],
    pub cross: [i32; Way::MAX],
    pub n: usize,
}

impl Way {
    pub const MAX: usize = 14;
    pub const EMPTY: Way = Way { pts: [[0.0; 2]; Way::MAX], cross: [-1; Way::MAX], n: 0 };

    /// How many crossings the way takes.
    pub fn crossings(&self) -> usize {
        self.cross[..self.n].iter().filter(|c| **c >= 0).count()
    }
}

#[derive(Default)]
pub struct Streets {
    pub list: Vec<Crossing>,
    segs: Vec<Seg>,
    grid: FastMap<(i32, i32), Vec<u32>>,
    /// Crossing ends (crossing * 2 + side) by CELL square.
    ends: FastMap<(i32, i32), Vec<u32>>,
    /// Which ends people can walk to from an end along the pavement, and how far (worked out the
    /// first time anybody asks).
    links: Vec<std::cell::OnceCell<Vec<(u32, f32)>>>,
}

fn cell(p: P2) -> (i32, i32) {
    ((p[0] / CELL).floor() as i32, (p[1] / CELL).floor() as i32)
}

fn lerp(a: P2, b: P2, t: f32) -> P2 {
    [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

/// Roads that carry the simulated traffic.
pub fn carries_traffic(kind: u8) -> bool {
    matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::BUS)
}

impl Streets {
    /// The carriageways at street level, and the crossings painted on them (`crosswalks`: x, z,
    /// yaw, width, length each; `info`: site, group, road kind each).
    pub fn new(m: &MapData, crosswalks: &[f32], info: &[[i32; 3]]) -> Streets {
        let mut s = Streets::default();
        for (ri, r) in m.roads.iter().enumerate() {
            if !carries_traffic(r.kind) {
                continue;
            }
            for w in r.pts.windows(2) {
                let len = dist2(w[0], w[1]).sqrt();
                if len < 0.05 {
                    continue;
                }
                // (decks and cuttings do not cut the pavements at street level)
                if m.levels.is_some() && m.road_lift(ri, lerp(w[0], w[1], 0.5)).abs() > 1.0 {
                    continue;
                }
                let half = (r.width * 0.5 - 0.15).max(0.5);
                let id = s.segs.len() as u32;
                s.segs.push(Seg { a: w[0], d: [(w[1][0] - w[0][0]) / len, (w[1][1] - w[0][1]) / len], len, half, bus: r.kind & !ONEWAY == road::BUS });
                let reach = half + PAD;
                let lo = cell([w[0][0].min(w[1][0]) - reach, w[0][1].min(w[1][1]) - reach]);
                let hi = cell([w[0][0].max(w[1][0]) + reach, w[0][1].max(w[1][1]) + reach]);
                for x in lo.0..=hi.0 {
                    for z in lo.1..=hi.1 {
                        let c = [(x as f32 + 0.5) * CELL, (z as f32 + 0.5) * CELL];
                        if s.segs[id as usize].dist(c) < PAD + CELL * 0.71 {
                            s.grid.entry((x, z)).or_default().push(id);
                        }
                    }
                }
            }
        }
        // The painted bands by cell: a crossing runs over paint (its own, and that of the other
        // half of a dual carriageway), not on through a junction.
        let mut bands: FastMap<(i32, i32), Vec<usize>> = FastMap::default();
        for k in 0..crosswalks.len() / 5 {
            let c = &crosswalks[k * 5..k * 5 + 5];
            let r = (c[3] + c[4]) * 0.5 + 1.5;
            let (lo, hi) = (cell([c[0] - r, c[1] - r]), cell([c[0] + r, c[1] + r]));
            for x in lo.0..=hi.0 {
                for z in lo.1..=hi.1 {
                    bands.entry((x, z)).or_default().push(k);
                }
            }
        }
        let painted = |p: P2, yaw: f32| {
            bands.get(&cell(p)).is_some_and(|l| {
                l.iter().any(|&k| {
                    let c = &crosswalks[k * 5..k * 5 + 5];
                    let (sn, cs) = c[2].sin_cos();
                    let d = [p[0] - c[0], p[1] - c[1]];
                    (yaw - c[2]).cos().abs() > 0.85 && (d[0] * sn + d[1] * cs).abs() < c[4] * 0.5 + 1.2 && (d[0] * cs - d[1] * sn).abs() < c[3] * 0.5 + 0.3
                })
            })
        };
        for (c, i) in crosswalks.chunks_exact(5).zip(info) {
            let (sn, cs) = c[2].sin_cos();
            let on_paint = |p: P2| painted(p, c[2]);
            let (p, across) = ([c[0], c[1]], [cs, -sn]);
            let (Some(k0), Some(k1)) = (s.kerb(p, [-across[0], -across[1]], &on_paint), s.kerb(p, across, &on_paint)) else { continue };
            let (a, b) = (k0 + KERB_BACK, k1 + KERB_BACK);
            let x = Crossing {
                e: [[p[0] - across[0] * a, p[1] - across[1] * a], [p[0] + across[0] * b, p[1] + across[1] * b]],
                u: across,
                len: a + b,
                hl: c[4] * 0.5,
                site: i[0],
                group: i[1],
                kind: i[2] as u8,
                width: k0 + k1,
            };
            // The two halves of a dual carriageway have a crosswalk each: one crossing.
            let same = s.near_ends(x.e[0], 5.0).find_map(|e| {
                let o = &s.list[(e / 2) as usize];
                (dist2(o.e[(1 - e % 2) as usize], x.e[1]) < 25.0).then_some((e / 2) as usize)
            });
            if let Some(o) = same {
                if s.list[o].site < 0 && x.site >= 0 {
                    (s.list[o].site, s.list[o].group) = (x.site, x.group);
                }
                s.list[o].kind = s.list[o].kind.min(x.kind);
                continue;
            }
            let id = s.list.len() as u32;
            for sd in 0..2 {
                s.ends.entry(cell(x.e[sd])).or_default().push(id * 2 + sd as u32);
            }
            s.list.push(x);
        }
        s.links = (0..s.list.len() * 2).map(|_| std::cell::OnceCell::new()).collect();
        s
    }

    /// Distance from `p` (on a carriageway) along `u` to the far kerb, over gaps too narrow to
    /// stand on. None if `p` is not on a carriageway, there is no kerb within 60 m, or the way
    /// leads over more than a few metres of roadway nobody painted a crossing on.
    fn kerb(&self, p: P2, u: P2, painted: &dyn Fn(P2) -> bool) -> Option<f32> {
        const STEP: f32 = 0.25;
        let at = |s: f32| [p[0] + u[0] * s, p[1] + u[1] * s];
        if !self.inside(p) {
            return None;
        }
        let (mut s, mut bare) = (0.0, 0.0);
        while s < 60.0 {
            s += STEP;
            if self.inside(at(s)) {
                if !self.busway(at(s)) && !painted(at(s)) {
                    bare += STEP;
                    if bare > 3.0 {
                        return None;
                    }
                }
                continue;
            }
            // (beside a median busway the gap is roadway too, however wide: streets.rs `median_gap`)
            let from_bus = self.busway(at(s - STEP));
            let on = (1..=(MEDIAN / STEP) as usize).map(|k| s + k as f32 * STEP).find(|&t| self.inside(at(t))).filter(|&t| t - s <= REFUGE || from_bus || self.busway(at(t)));
            match on {
                Some(t) => s = t - STEP,
                None => return Some(s),
            }
        }
        None
    }

    /// Is `p` on a median busway and no other carriageway?
    fn busway(&self, p: P2) -> bool {
        self.inside(p) && self.grid.get(&cell(p)).is_some_and(|l| l.iter().all(|&s| self.segs[s as usize].bus || !self.segs[s as usize].holds(p)))
    }

    fn end(&self, e: u32) -> P2 {
        self.list[(e / 2) as usize].e[(e % 2) as usize]
    }

    /// Crossing ends within `r` metres of `p`.
    fn near_ends(&self, p: P2, r: f32) -> impl Iterator<Item = u32> + '_ {
        let (lo, hi) = (cell([p[0] - r, p[1] - r]), cell([p[0] + r, p[1] + r]));
        (lo.0..=hi.0)
            .flat_map(move |x| (lo.1..=hi.1).map(move |z| (x, z)))
            .filter_map(|k| self.ends.get(&k))
            .flatten()
            .copied()
            .filter(move |&e| dist2(self.end(e), p) < r * r)
    }

    /// Is `p` on a carriageway with traffic?
    pub fn inside(&self, p: P2) -> bool {
        self.grid.get(&cell(p)).is_some_and(|l| l.iter().any(|&s| self.segs[s as usize].holds(p)))
    }

    /// Within `r` metres of a carriageway with traffic (r well under the grid's cell).
    pub fn near(&self, p: P2, r: f32) -> bool {
        self.grid.get(&cell(p)).is_some_and(|l| l.iter().any(|&s| self.segs[s as usize].dist(p) < r))
    }

    /// On the pavement: right beside a carriageway with traffic, but not on it.
    fn verge(&self, p: P2) -> bool {
        self.near(p, VERGE)
    }

    /// Where the straight line a -> b first steps onto a carriageway (0..1).
    pub fn meets(&self, a: P2, b: P2) -> Option<f32> {
        let (lo, hi) = (cell([a[0].min(b[0]), a[1].min(b[1])]), cell([a[0].max(b[0]), a[1].max(b[1])]));
        let mut best: Option<f32> = None;
        for x in lo.0..=hi.0 {
            for z in lo.1..=hi.1 {
                let Some(l) = self.grid.get(&(x, z)) else { continue };
                for &s in l {
                    if let Some(t) = self.segs[s as usize].enter(a, b) {
                        if best.map_or(true, |o| t < o) {
                            best = Some(t);
                        }
                    }
                }
            }
        }
        best
    }

    /// Can people walk straight from a to b along the pavement (off the carriageways, and beside
    /// one all the way: the straight line cannot run through the houses)?
    pub fn walkable(&self, a: P2, b: P2) -> bool {
        let l = dist2(a, b).sqrt();
        if l > LINK || self.meets(a, b).is_some() {
            return false;
        }
        // (`meets` says nothing about a road they stand on: out of it by the nearest way only)
        if self.inside(a) && (1..).map(|k| k as f32 * 0.5).take_while(|s| *s < l).take(4).all(|s| self.inside(lerp(a, b, s / l))) {
            return false;
        }
        let n = (l / 3.0).ceil() as usize;
        l < 6.0 || (1..n).all(|k| self.verge(lerp(a, b, k as f32 / n as f32)))
    }

    fn links(&self, e: u32) -> &[(u32, f32)] {
        self.links[e as usize].get_or_init(|| {
            let p = self.end(e);
            self.near_ends(p, LINK).filter(|&o| o / 2 != e / 2 && self.walkable(p, self.end(o))).map(|o| (o, dist2(p, self.end(o)).sqrt())).collect()
        })
    }

    /// The way on foot from `s` to `j`, over the painted crossings only. Returns its cost (metres,
    /// a wait at the kerb counted as some more).
    pub fn way(&self, s: P2, j: P2, out: &mut Way) -> Option<f32> {
        out.n = 0;
        if self.walkable(s, j) {
            out.pts[0] = j;
            out.cross[0] = -1;
            out.n = 1;
            return Some(dist2(s, j).sqrt());
        }
        const N: usize = 48;
        // node: crossing end, cost so far, previous node, reached over the crossing itself, done
        let mut nodes: [(u32, f32, i32, bool, bool); N] = [(0, 0.0, -1, false, false); N];
        let mut n = 0;
        for e in self.near_ends(s, LINK) {
            if n < N && self.walkable(s, self.end(e)) {
                nodes[n] = (e, dist2(s, self.end(e)).sqrt(), -1, false, false);
                n += 1;
            }
        }
        const LIMIT: f32 = 150.0;
        let mut best: Option<(f32, usize)> = None;
        loop {
            let bound = best.map_or(LIMIT, |b| b.0);
            let Some(k) = (0..n).filter(|&k| !nodes[k].4 && nodes[k].1 < bound).min_by(|&a, &b| nodes[a].1.total_cmp(&nodes[b].1)) else { break };
            nodes[k].4 = true;
            let (e, cost, _, over, _) = nodes[k];
            let p = self.end(e);
            if over {
                let left = dist2(p, j).sqrt();
                if cost + left < bound && self.walkable(p, j) {
                    best = Some((cost + left, k));
                }
            }
            let mut reach = |o: u32, c: f32, over: bool| {
                // (the two sides of the search, arrived over the crossing or along the pavement, are
                // kept apart: only after crossing does the goal or another crossing make sense)
                if let Some(q) = nodes[..n].iter_mut().find(|q| q.0 == o && q.3 == over) {
                    if !q.4 && c < q.1 {
                        (q.1, q.2) = (c, k as i32);
                    }
                } else if n < N {
                    nodes[n] = (o, c, k as i32, over, false);
                    n += 1;
                }
            };
            if over {
                for &(o, d) in self.links(e) {
                    reach(o, cost + d, false);
                }
            } else {
                let c = &self.list[(e / 2) as usize];
                reach(e ^ 1, cost + c.len + if c.site >= 0 { 15.0 } else { 8.0 }, true);
            }
        }
        let (cost, last) = best?;
        // Back along the chain: the ends in order, then the goal.
        let mut chain = [0usize; N];
        let (mut k, mut l) = (last as i32, 0);
        while k >= 0 {
            chain[l] = k as usize;
            l += 1;
            k = nodes[k as usize].2;
        }
        if l + 1 > Way::MAX {
            return None;
        }
        for (i, &k) in chain[..l].iter().rev().enumerate() {
            let (e, _, _, over, _) = nodes[k];
            out.pts[i] = self.end(e);
            out.cross[i] = if over { (e ^ 1) as i32 } else { -1 };
        }
        out.pts[l] = j;
        out.cross[l] = -1;
        out.n = l + 1;
        Some(cost)
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    use crate::data::Road;

    /// Two roads crossing at the origin, 14 m and 7 m wide, a crosswalk on every arm.
    pub fn junction(site: i32) -> (MapData, Vec<f32>, Vec<[i32; 3]>) {
        let r = |a: P2, b: P2, kind: u8, width: f32| Road { pts: vec![a, [0.0, 0.0], b], kind, width, name: 0 };
        let m = MapData { roads: vec![r([0.0, -80.0], [0.0, 80.0], road::PRIMARY, 14.0), r([-80.0, 0.0], [80.0, 0.0], road::TERTIARY, 7.0)], ..Default::default() };
        let mut cw = Vec::new();
        let mut info = Vec::new();
        for (p, yaw, w, g, k) in [([0.0, 11.5], 0.0f32, 14.0, 0, 1), ([0.0, -11.5], 0.0, 14.0, 0, 1), ([11.5, 0.0], std::f32::consts::FRAC_PI_2, 7.0, 1, 3), ([-11.5, 0.0], std::f32::consts::FRAC_PI_2, 7.0, 1, 3)] {
            cw.extend_from_slice(&[p[0], p[1], yaw, w, 3.6]);
            info.push([site, g, k]);
        }
        (m, cw, info)
    }

    #[test]
    fn the_walk_light_runs_opposite_to_the_road_it_crosses() {
        use signal::*;
        // Site 0 has no offset: group 0's traffic has the first 26 s, so its road is crossed from 30 s on.
        assert_eq!(walk_left(5.0, 0, 0), 0.0);
        assert!((walk_left(31.0, 0, 0) - 25.0).abs() < 1e-3);
        assert!((walk_left(5.0, 0, 1) - 21.0).abs() < 1e-3);
        assert_eq!(walk_left(27.0, 0, 1), 0.0);
        // Both roads are never crossed at once, and it comes round every cycle.
        for k in 0..240 {
            let t = k as f32 * 0.5;
            assert!(walk_left(t, 7, 0) == 0.0 || walk_left(t, 7, 1) == 0.0);
            assert!((walk_left(t, 7, 0) - walk_left(t + CYCLE, 7, 0)).abs() < 1e-3);
        }
    }

    #[test]
    fn crossings_run_from_kerb_to_kerb() {
        let (m, cw, info) = junction(0);
        let s = Streets::new(&m, &cw, &info);
        assert_eq!(s.list.len(), 4);
        let c = &s.list[0];
        assert!((c.width - 14.0).abs() < 0.8 && (c.len - c.width - 2.0 * KERB_BACK).abs() < 1e-3, "{c:?}");
        assert!(!s.inside(c.e[0]) && !s.inside(c.e[1]));
        assert!(!c.small() && s.list[2].small());
    }

    #[test]
    fn the_halves_of_a_dual_carriageway_are_one_crossing() {
        let one = |x: f32| Road { pts: vec![[x, -80.0], [x, 80.0]], kind: road::PRIMARY | ONEWAY, width: 10.0, name: 0 };
        let m = MapData { roads: vec![one(-5.5), one(5.5)], ..Default::default() };
        let s = Streets::new(&m, &[-5.5, 10.0, 0.0, 10.0, 3.6, 5.5, 10.0, 0.0, 10.0, 3.6], &[[3, 0, 1], [3, 0, 1]]);
        assert_eq!(s.list.len(), 1);
        assert!((s.list[0].width - 21.0).abs() < 1.0, "{:?}", s.list[0]);
    }

    #[test]
    fn the_way_across_takes_the_crossing_and_round_a_corner_none() {
        let (m, cw, info) = junction(0);
        let s = Streets::new(&m, &cw, &info);
        let mut w = Way::EMPTY;
        // From the north-east pavement across the 14 m road to the north-west one.
        let (a, b) = ([8.5, 20.0], [-8.5, 20.0]);
        s.way(a, b, &mut w).expect("a way");
        assert_eq!(w.crossings(), 1);
        assert_eq!(w.n, 3);
        assert_eq!(w.pts[2], b);
        // Standing a step out on the roadway already changes nothing about that.
        assert!(!s.walkable([6.0, 20.0], b) && s.walkable([6.0, 20.0], a));
        // Round the corner: no road in the way.
        s.way([8.5, 9.0], [20.0, 5.0], &mut w).expect("a way");
        assert_eq!((w.n, w.crossings()), (1, 0));
        // To the corner diagonally opposite: two crossings, each leg off the carriageway.
        s.way([8.5, 9.0], [-20.0, -5.0], &mut w).expect("a way");
        assert_eq!(w.crossings(), 2);
        let mut p = [8.5, 9.0];
        for k in 0..w.n {
            if w.cross[k] < 0 {
                assert!(s.meets(p, w.pts[k]).is_none(), "leg {k} steps onto the road");
            }
            p = w.pts[k];
        }
    }

    #[test]
    fn no_way_over_a_road_without_a_crossing() {
        let (m, _, _) = junction(0);
        let s = Streets::new(&m, &[], &[]);
        assert!(s.way([8.5, 20.0], [-8.5, 20.0], &mut Way::EMPTY.clone()).is_none());
    }

    #[test]
    fn nobody_is_left_standing_between_the_lanes_and_the_busway() {
        let road = |x: f32, w: f32, kind: u8| Road { pts: vec![[x, -60.0], [x, 60.0]], kind: kind | ONEWAY, width: w, name: 0 };
        // carriageway, 5 m of filled roadway, busways, 5 m, carriageway; the crosswalk over it all
        let m = MapData { roads: vec![road(-15.0, 9.0, road::PRIMARY), road(-2.0, 3.6, road::BUS), road(2.0, 3.6, road::BUS), road(15.0, 9.0, road::PRIMARY)], ..Default::default() };
        let cw = vec![-15.0, 0.0, 0.0, 9.0, 4.0, 15.0, 0.0, 0.0, 9.0, 4.0];
        let s = Streets::new(&m, &cw, &[[0, 0, 0], [0, 0, 0]]);
        assert_eq!(s.list.len(), 1);
        assert!((s.list[0].len - 40.0).abs() < 1.5, "{:?}", s.list[0]);
        // without the busway the middle is a place to stop
        let m = MapData { roads: vec![road(-15.0, 9.0, road::PRIMARY), road(15.0, 9.0, road::PRIMARY)], ..Default::default() };
        assert_eq!(Streets::new(&m, &cw, &[[0, 0, 0], [0, 0, 0]]).list.len(), 2);
    }
}
