//! Underpasses (docs/implementation-plan.md 2026-12-28 (134)). Each is laid out as one piece: the
//! way down, the covered stretch and the way up again. What the map tags as a tunnel is the covered
//! part, so the ramps lie outside it wherever the streets leave the room, and begin inside where a
//! junction is too near. One that cannot get a car's height under what crosses it is no underpass:
//! it stays on the street instead of being half a pit.
//!
//! Grades, depths and headrooms are estimates (road structure rule: 4.5 m headroom; lanes' own
//! underpasses and car parks are signed for 2.3-3.5 m), not survey values.

use super::*;

/// Depth of the road in the covered part, per layer of the map (m): 4.5 m of headroom, a slab and
/// the paving over it.
const DEPTH: f32 = 6.0;
/// The same for a lane's or a car park's (m).
const LANE_DEPTH: f32 = 4.4;
/// Headroom and slab under a street (m).
const UNDER_STREET: f32 = 5.3;
const LANE_UNDER: f32 = 3.8;
/// Grades tried, gentlest first; the last ones only for lanes and car parks.
const GRADES: [f32; 7] = [0.06, 0.07, 0.08, 0.10, 0.12, 0.14, 0.17];
/// From this grade on it costs, and the steepest there is: streets, lanes.
const GOOD: [f32; 2] = [0.07, 0.12];
const MOST: [f32; 2] = [0.10, 0.17];
/// What taking the junctions beside it down counts for against the rest.
const DIG: f32 = 850.0;
/// Up to this far from a tunnel its ramps can reach (m).
pub(super) const REACH: f32 = 280.0;

/// A ramp's shape: how deep it is `d` m along from where it leaves the street.
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct Ramp {
    grade: f32,
    depth: f32,
}

impl Ramp {
    /// Length of the curves at its head and its foot (m).
    fn ease(&self) -> f32 {
        (self.grade * 100.0).clamp(6.0, 10.0)
    }
    /// From the street to the level stretch (m).
    fn len(&self) -> f32 {
        if self.depth <= 0.0 { 0.0 } else { self.depth / self.grade + self.ease() }
    }
    fn at(&self, d: f32) -> f32 {
        let (g, e, l) = (self.grade, self.ease(), self.len());
        if d <= 0.0 || l <= 0.0 {
            0.0
        } else if d >= l {
            self.depth
        } else if self.depth < g * e {
            // (too short for both curves)
            let t = d / l;
            self.depth * t * t * (3.0 - 2.0 * t)
        } else if d < e {
            g * d * d / (2.0 * e)
        } else if d < l - e {
            g * (d - e * 0.5)
        } else {
            self.depth - g * (l - d) * (l - d) / (2.0 * e)
        }
    }
}

/// One way as the layout sees it: its nodes with how far along they are, and how much of it at
/// either end is still beside the street it leaves (no ramp there).
struct Line {
    s: Vec<f32>,
    n: Vec<u32>,
    first: [f32; 2],
}

impl Line {
    fn len(&self) -> f32 {
        self.s[self.s.len() - 1]
    }
    /// Metres that count towards a ramp up to `s`.
    fn w(&self, s: f32) -> f32 {
        (s - self.first[0]).clamp(0.0, (self.len() - self.first[0] - self.first[1]).max(0.0))
    }
}

/// One underpass's distances: per node, metres of ramp from where it leaves the street, and from
/// the nearest tunnel.
#[derive(Default)]
struct Laid {
    ramp: Ramp,
    of: Vec<u32>,
    d: FastMap<u32, f32>,
    dt: FastMap<u32, f32>,
}

#[derive(Default)]
pub(super) struct Underpasses {
    lines: FastMap<u32, Line>,
    laid: Vec<Laid>,
    /// Node heights (below 0).
    pub y: FastMap<u32, f32>,
    /// How far a deck beside it may lift a node (above `y`).
    pub room: FastMap<u32, f32>,
    /// Tunnels this module answers for.
    pub own: std::collections::HashSet<u32>,
    /// Tunnels that stay on the street.
    pub flat: std::collections::HashSet<u32>,
    /// Crossings (index) that are at the street because of that.
    pub skip: std::collections::HashSet<usize>,
    /// Crossings an underpass has no room to get under without taking the junctions beside it down
    /// too (`Levels::new` digs those).
    pub dig: std::collections::HashSet<usize>,
    /// Laid out, left on the street, dug with their junctions, footways cut.
    pub stats: [usize; 4],
}

/// Where a footway meets or crosses the ways of an underpass: the node, whether on the tunnel.
pub(super) struct Foot {
    pub node: u32,
    pub tunnel: bool,
}

pub(super) struct Site<'a, 'b> {
    pub m: &'a MapData,
    pub ways: &'a [Way<'b>],
    pub wpts: &'a [Vec<(P2, u32)>],
    pub adj: &'a [Vec<(u32, f32)>],
    /// Nodes that stay on the street.
    pub pin: &'a [bool],
    /// What is raised, before any underpass.
    pub lift: &'a [f32],
    pub xs: &'a [Xing],
    pub xnode: &'a [u32],
    pub feet: &'a [Foot],
}

/// A lane, a ramp or a car park's drive: lower and steeper than a street's.
fn lane(w: &Way) -> bool {
    w.half <= 3.2
}

impl Underpasses {
    pub fn new(c: &Site) -> Underpasses {
        let mut o = Underpasses::default();
        let car = |w: &Way| !matches!(w.kind, road::FOOTWAY | road::PEDESTRIAN | road::BUS) && w.pts.len() >= 2;
        let tunnels: Vec<u32> = (0..c.ways.len() as u32).filter(|&i| c.ways[i as usize].tunnel && car(&c.ways[i as usize]) && c.wpts[i as usize].len() >= 2).collect();
        if tunnels.is_empty() {
            return o;
        }
        // the ways within reach, and which of them meet at each node
        let near = distances(c.adj, tunnels.iter().flat_map(|&t| c.wpts[t as usize].iter().map(|q| (q.1, 0.0))), None, REACH);
        let mut at: FastMap<u32, Vec<u32>> = FastMap::default();
        for (wi, l) in c.wpts.iter().enumerate() {
            if l.len() >= 2 && l.iter().any(|q| near.contains_key(&q.1)) {
                let mut s = vec![0.0f32; l.len()];
                for i in 1..l.len() {
                    s[i] = s[i - 1] + dist2(l[i - 1].0, l[i].0).sqrt();
                }
                for q in l {
                    let v = at.entry(q.1).or_default();
                    if v.last() != Some(&(wi as u32)) {
                        v.push(wi as u32);
                    }
                }
                o.lines.insert(wi as u32, Line { s, n: l.iter().map(|q| q.1).collect(), first: [0.0; 2] });
            }
        }
        // A way down that starts from a street at grade runs beside it (or across it) at first.
        for (&wi, l) in o.lines.iter_mut() {
            let w = &c.ways[wi as usize];
            for back in [false, true] {
                let n = if back { l.n[l.n.len() - 1] } else { l.n[0] };
                if !c.pin[n as usize] {
                    continue;
                }
                let mut p: Vec<P2> = w.pts.to_vec();
                if back {
                    p.reverse();
                }
                let beside = at[&n].iter().filter(|&&k| k != wi && !c.ways[k as usize].tunnel).map(|&k| (c.ways[k as usize].pts, c.ways[k as usize].half));
                l.first[back as usize] = split_length(&p, w.half, beside);
            }
        }
        // one underpass: the tunnels that share an end
        let mut group: Vec<Vec<u32>> = Vec::new();
        let mut done: std::collections::HashSet<u32> = Default::default();
        for &t in &tunnels {
            if !done.insert(t) {
                continue;
            }
            let mut g = vec![t];
            let mut i = 0;
            while i < g.len() {
                for n in &o.lines[&g[i]].n {
                    for &k in &at[n] {
                        if c.ways[k as usize].tunnel && done.insert(k) {
                            g.push(k);
                        }
                    }
                }
                i += 1;
            }
            group.push(g);
        }
        // the crossings by the node of the one below: which, how high the one above is
        let mut below: FastMap<u32, Vec<(usize, f32, bool, bool)>> = FastMap::default();
        for (xi, x) in c.xs.iter().enumerate() {
            let track = x.3 as usize >= c.ways.len();
            let lb = if track {
                let t = &c.m.tracks[x.3 as usize - c.ways.len()];
                if t.flags & track::BRIDGE != 0 { (t.layer as i32).max(1) } else { t.layer as i32 }
            } else {
                c.ways[x.3 as usize].layer
            };
            let a_low = c.ways[x.0 as usize].layer < lb;
            let (low, up) = if a_low { (xi * 2, xi * 2 + 1) } else { (xi * 2 + 1, xi * 2) };
            if c.xnode[low] == u32::MAX {
                continue;
            }
            let (hu, firm) = if a_low && track {
                (track_height(&c.m.tracks[x.3 as usize - c.ways.len()]), true)
            } else {
                let w = &c.ways[if a_low { x.3 } else { x.0 } as usize];
                let n = c.xnode[up] as usize;
                (if w.tunnel { -DEPTH * w.layer.unsigned_abs() as f32 } else { c.lift[n] }, w.tunnel || w.flags & (ext::BRIDGE | ext::RIVER) != 0)
            };
            below.entry(c.xnode[low]).or_default().push((xi, hu, track, firm));
        }
        let mut feet: FastMap<u32, bool> = FastMap::default();
        for f in c.feet {
            *feet.entry(f.node).or_default() |= f.tunnel;
        }
        for g in &group {
            o.lay(c, g, &at, &below, &feet);
        }
        for l in &o.laid {
            for (&n, &d) in &l.d {
                let y = -l.ramp.at(d);
                if y < -0.02 {
                    let e = o.y.entry(n).or_insert(0.0);
                    *e = e.min(y);
                    let up = l.dt.get(&n).copied().unwrap_or(0.0) * MOST[0];
                    let e = o.room.entry(n).or_insert(up);
                    *e = e.min(up);
                }
            }
        }
        o
    }

    /// Distances from the tunnels of `g` out to the first streets that stay put.
    fn outward(&self, g: &[u32], at: &FastMap<u32, Vec<u32>>, stop: &dyn Fn(u32) -> bool) -> FastMap<u32, f32> {
        let tunnel: std::collections::HashSet<u32> = g.iter().copied().collect();
        let mut best: FastMap<u32, f32> = FastMap::default();
        let mut q = BinaryHeap::new();
        for t in g {
            for &n in &self.lines[t].n {
                q.push(Item(0.0, n));
            }
        }
        while let Some(Item(nd, n)) = q.pop() {
            if best.contains_key(&n) {
                continue;
            }
            best.insert(n, -nd);
            if stop(n) || -nd > REACH {
                continue;
            }
            for wi in at.get(&n).into_iter().flatten().filter(|w| !tunnel.contains(w)) {
                self.each_side(*wi, n, |m, l| {
                    if !best.contains_key(&m) {
                        q.push(Item(nd - l, m));
                    }
                });
            }
        }
        best
    }

    /// The nodes next to `n` along way `wi`, with the metres to them that count.
    fn each_side(&self, wi: u32, n: u32, mut f: impl FnMut(u32, f32)) {
        let l = &self.lines[&wi];
        for i in (0..l.n.len()).filter(|&i| l.n[i] == n) {
            for j in [i.wrapping_sub(1), i + 1] {
                if j < l.n.len() {
                    f(l.n[j], (l.w(l.s[j]) - l.w(l.s[i])).abs());
                }
            }
        }
    }

    /// Ramp metres per node with the street held at `stop`, for a ramp of length `len`.
    fn inward(&self, g: &[u32], at: &FastMap<u32, Vec<u32>>, dt: &FastMap<u32, f32>, stop: &dyn Fn(u32) -> bool, len: f32) -> FastMap<u32, f32> {
        let tunnel: std::collections::HashSet<u32> = g.iter().flat_map(|t| self.lines[t].n.iter().copied()).collect();
        let mut best: FastMap<u32, f32> = FastMap::default();
        let mut q = BinaryHeap::new();
        for (&n, &t) in dt {
            if stop(n) {
                q.push(Item(0.0, n));
            } else if !tunnel.contains(&n) {
                q.push(Item(-(len - t).max(0.0), n));
            }
        }
        while let Some(Item(nd, n)) = q.pop() {
            if best.contains_key(&n) {
                continue;
            }
            best.insert(n, -nd);
            for wi in at.get(&n).into_iter().flatten() {
                self.each_side(*wi, n, |m, l| {
                    if dt.contains_key(&m) && !best.contains_key(&m) {
                        q.push(Item(nd - l, m));
                    }
                });
            }
        }
        // (nothing of the street's leads to it)
        for &n in &tunnel {
            best.entry(n).or_insert(1e4);
        }
        best
    }

    /// Ramp metres at `s` along way `wi`.
    fn along(l: &Line, tunnel: bool, laid: &Laid, s: f32) -> Option<f32> {
        let k = l.s.partition_point(|&q| q < s).clamp(1, l.s.len() - 1);
        let (a, b) = (k - 1, k);
        let of = |f: &FastMap<u32, f32>| -> Option<f32> {
            let (wa, ws, wb) = (l.w(l.s[a]), l.w(s), l.w(l.s[b]));
            let (da, db) = (f.get(&l.n[a]).map(|d| d + ws - wa), f.get(&l.n[b]).map(|d| d + wb - ws));
            match (da, db) {
                (Some(x), Some(y)) => Some(x.min(y)),
                // (past the last node looked at, where a street held it up, the way is on the street)
                (x, y) => x.or(y).map(|_| 0.0),
            }
        };
        let d = of(&laid.d)?;
        if tunnel {
            return Some(d);
        }
        Some(d.min((laid.ramp.len() - of(&laid.dt)?).max(0.0)))
    }

    /// Lays out the underpass of tunnels `g`: the cheapest of the grades, the depths and the
    /// footways it goes round, or the street if none is an underpass.
    fn lay(&mut self, c: &Site, g: &[u32], at: &FastMap<u32, Vec<u32>>, below: &FastMap<u32, Vec<(usize, f32, bool, bool)>>, feet: &FastMap<u32, bool>) {
        let small = g.iter().all(|&t| lane(&c.ways[t as usize]));
        let layer = g.iter().map(|&t| c.ways[t as usize].layer.unsigned_abs().clamp(1, 2)).max().unwrap();
        let long: f32 = g.iter().map(|t| self.lines[t].len()).sum();
        let deep = cover(g.iter().map(|&t| c.ways[t as usize].half).fold(0.0, f32::max));
        let depths: &[f32] = if layer > 1 { &[15.0] } else if small { &[DEPTH, LANE_DEPTH] } else { &[DEPTH] };
        let need = |hu: f32, track: bool, xi: usize| hu - if small { LANE_UNDER + if track { 0.4 } else { 0.0 } } else if track { c.xs[xi].6 } else { UNDER_STREET };
        // what a way over it costs where there is no headroom: it meets the street there, or it is cut
        // (a little less than there should be is a sign with the height on it)
        let miss = |q: &(usize, f32, bool, bool), y: f32| {
            let by = y - need(q.1, q.2, q.0).min(0.0);
            match (q.2, q.3, y > -0.12) {
                _ if by <= 0.05 => 0.0,
                (true, ..) => 6000.0,
                (.., false) if by < if small { 0.6 } else { 1.6 } => by * 150.0,
                (_, true, on) => if on { 1500.0 } else { 2000.0 },
                (_, _, on) => if on { 250.0 } else { 900.0 },
            }
        };
        let inside: std::collections::HashSet<u32> = g.iter().flat_map(|t| self.lines[t].n.iter().copied()).collect();
        let other: std::collections::HashSet<u32> = self.lines.iter().filter(|(k, _)| c.ways[**k as usize].tunnel && !g.contains(k)).flat_map(|(_, l)| l.n.iter().copied()).collect();
        let mut best: Option<(f32, Laid, usize, Vec<usize>)> = None;
        // the footways outside: all kept on the street, or none
        for keep in [true, false] {
            let stop = |n: u32| c.pin[n as usize] || keep && feet.get(&n) == Some(&false);
            let dt = self.outward(g, at, &stop);
            for &depth in depths {
                for grade in GRADES {
                    if grade > MOST[small as usize] {
                        break;
                    }
                    let mut ramp = Ramp { grade, depth };
                    let d = self.inward(g, at, &dt, &stop, ramp.len());
                    // as deep as there is room for: level at the lowest place
                    let mut most = 0.0f32;
                    for t in g {
                        let l = &self.lines[t];
                        for i in 1..l.n.len() {
                            most = most.max((d[&l.n[i - 1]] + d[&l.n[i]] + l.w(l.s[i]) - l.w(l.s[i - 1])) * 0.5).max(d[&l.n[i]]).max(d[&l.n[i - 1]]);
                        }
                    }
                    ramp.depth = depth.min((most - ramp.ease()) * grade);
                    if ramp.depth < deep + 0.05 {
                        continue;
                    }
                    let d = if ramp.depth < depth { self.inward(g, at, &dt, &stop, ramp.len()) } else { d };
                    let laid = Laid { ramp, of: g.to_vec(), d, dt: dt.iter().map(|(&n, &d)| (n, d)).collect() };
                    // what it costs
                    let mut cut = 0;
                    let (mut lack, mut short) = (0.0f32, Vec::new());
                    let mut cost = (grade - GOOD[small as usize]).max(0.0) * 3000.0 + grade * 100.0 + (depth - ramp.depth) * 4.0;
                    for (n, d) in &laid.d {
                        let y = -ramp.at(*d);
                        // (outside, a street that stays where it is loses nothing)
                        if inside.contains(n) || y < -0.12 && !other.contains(n) {
                            for q in below.get(n).into_iter().flatten() {
                                let k = miss(q, y);
                                lack += k;
                                if k > 0.0 && inside.contains(n) {
                                    short.push(q.0);
                                }
                            }
                        }
                        if feet.contains_key(n) && y < -0.12 && y > FOOT_SLAB {
                            cut += 1;
                        }
                    }
                    // (streets coming in along a lane's tunnel: it is a way under a building, on their level)
                    let in_at = if small { g.iter().map(|t| &self.lines[t].n).map(|n| n.iter().skip(1).take(n.len().saturating_sub(2)).filter(|&&n| c.pin[n as usize]).count()).sum::<usize>() } else { 0 };
                    cost += in_at as f32 * 400.0;
                    let mut open = 0.0;
                    for t in g {
                        let l = &self.lines[t];
                        let k = (l.len() / 3.0).ceil().max(1.0);
                        for j in 0..k as usize {
                            let d = Self::along(l, true, &laid, l.len() * (j as f32 + 0.5) / k).unwrap_or(0.0);
                            if ramp.at(d) < deep {
                                open += l.len() / k;
                            }
                        }
                    }
                    if open > long - 4.0 {
                        continue;
                    }
                    // where it has not the room the junctions beside it can go down with it
                    if lack <= DIG {
                        short.clear();
                    }
                    cost += cut as f32 * 500.0 + open + if short.is_empty() { lack } else { DIG };
                    if best.as_ref().map_or(true, |b| cost < b.0) {
                        best = Some((cost, laid, cut, short));
                    }
                }
            }
        }
        self.own.extend(g.iter().copied());
        // or on the street, or dug as deep as what crosses it needs, junctions and all
        let over = || g.iter().flat_map(|t| self.lines[t].n.iter()).flat_map(|n| below.get(n).into_iter().flatten());
        let flat = 100.0 + long * if small { 1.0 } else { 6.0 } + over().filter(|q| need(q.1, q.2, q.0) < -0.1).map(|q| miss(q, 0.0)).sum::<f32>();
        let digs: Vec<usize> = over().filter(|q| need(q.1, q.2, q.0) < -0.1).map(|q| q.0).collect();
        let dug = if digs.is_empty() { f32::MAX } else { DIG };
        match best {
            Some((cost, laid, cut, short)) if cost < flat.min(dug + long * 6.0) => {
                self.stats[0] += 1;
                self.stats[3] += cut;
                self.dig.extend(short);
                self.laid.push(laid);
            }
            _ if dug < flat => {
                self.stats[2] += 1;
                self.dig.extend(digs);
            }
            _ => {
                self.stats[1] += 1;
                let skip: Vec<usize> = over().filter(|q| !q.2 && !q.3).map(|q| q.0).collect();
                self.skip.extend(skip);
                self.flat.extend(g.iter().copied());
            }
        }
    }

    /// Height of way `wi` at `s` m along it, if an underpass takes it down (0 on the street, None:
    /// no underpass near).
    pub fn height(&self, wi: u32, s: f32) -> Option<f32> {
        let l = self.lines.get(&wi)?;
        let mut y: Option<f32> = None;
        for u in &self.laid {
            if !l.n.iter().any(|n| u.d.contains_key(n)) {
                continue;
            }
            if let Some(d) = Self::along(l, u.of.contains(&wi), u, s) {
                y = Some(y.unwrap_or(0.0).min(-u.ramp.at(d)));
            }
        }
        y
    }
}
