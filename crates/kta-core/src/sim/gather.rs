//! Standing somewhere for a while with others: listeners round a busker, a queue at a food stand,
//! people waiting for somebody at a station exit. The client hands the places over
//! (sim/gather.ts, by place, hour and weather); a walker who comes by goes to a free one, stays,
//! and walks on from where they left the walkway. A queue is joined at its end and moves up.
//! Everybody else walks round the whole company (`Crowd::set_gather`'s circles).

use super::*;

/// Off the walkway for a place to stand (`Stay`).
pub(super) const GATHER: u8 = 7;

/// Numbers per place in `set_gather`: x, z, yaw, the point it is entered from (x, z), its company,
/// its kind (GATHER_*), seconds to stay.
pub const PLACE: usize = 8;
pub const GATHER_LISTEN: u8 = 1;
pub const GATHER_QUEUE: u8 = 2;
pub const GATHER_WAIT: u8 = 3;

/// A company is noticed from this far (m), and nobody stands or passes nearer than CLOSE.
const REACH: f32 = 14.0;
const CLOSE: f32 = 0.5;

#[derive(Clone, Copy)]
pub(super) struct Spot {
    p: P2,
    yaw: f32,
    enter: P2,
    set: u16,
    kind: u8,
    stay: f32,
    /// Who took it last (free once they are doing something else).
    by: u32,
    /// A wall stands between it and the eye.
    behind: bool,
}

const GO: u8 = 0;
const STAY: u8 = 1;
const BACK: u8 = 2;

#[derive(Clone, Copy)]
pub(super) struct Stay {
    spot: u32,
    st: u8,
    pts: [P2; 4],
    n: usize,
    k: usize,
    pos: P2,
    yaw: f32,
    left: f32,
}

impl Stay {
    pub(super) const NONE: Stay = Stay { spot: u32::MAX, st: GO, pts: [[0.0; 2]; 4], n: 0, k: 0, pos: [0.0; 2], yaw: 0.0, left: 0.0 };
}

#[derive(Default)]
pub(super) struct Gather {
    spots: Vec<Spot>,
    /// What passers-by keep clear of: x, z, radius.
    circles: Vec<[f32; 3]>,
    stays: Vec<Stay>,
    asks: Vec<(u32, u32)>,
    turn: usize,
    /// Who would like to go on (`gather_people` finds the way out).
    outs: Vec<u32>,
}

impl Crowd {
    /// The places to stand (PLACE numbers each) and the circles others walk round (x, z, r each).
    /// The places of a queue come head first. Whoever stands at a place that is still there stays.
    pub fn set_gather(&mut self, s: &[f32], circles: &[f32]) {
        let g = &mut self.gather;
        let old = std::mem::take(&mut g.spots);
        g.asks.clear();
        g.stays.resize(self.agents.len(), Stay::NONE);
        g.spots = s
            .chunks_exact(PLACE)
            .map(|c| Spot { p: [c[0], c[1]], yaw: c[2], enter: [c[3], c[4]], set: c[5] as u16, kind: c[6] as u8, stay: c[7], by: u32::MAX, behind: false })
            .collect();
        g.circles = circles.chunks_exact(3).map(|c| [c[0], c[1], c[2]]).collect();
        for i in 0..self.agents.len() {
            if self.agents[i].mode == GATHER {
                let k = old.get(g.stays[i].spot as usize).and_then(|o| g.spots.iter().position(|s| s.p == o.p && s.kind == o.kind));
                g.stays[i].spot = k.map_or(u32::MAX, |k| k as u32);
                if let Some(k) = k {
                    g.spots[k].by = i as u32;
                }
            }
        }
    }

    fn holder(&self, k: usize) -> Option<usize> {
        let by = self.gather.spots[k].by as usize;
        let a = self.agents.get(by)?;
        (a.mode == GATHER && self.gather.stays[by].spot == k as u32 && self.gather.stays[by].st != BACK && !a.away && a.park <= 0.0).then_some(by)
    }

    /// Can `k` be gone to now: free, and in a queue right behind the last one there.
    fn open(&self, k: usize) -> bool {
        let s = &self.gather.spots;
        if self.holder(k).is_some() {
            return false;
        }
        let same = |j: usize| s.get(j).is_some_and(|o| o.set == s[k].set && o.kind == GATHER_QUEUE);
        s[k].kind != GATHER_QUEUE || (k == 0 || !same(k - 1) || self.holder(k - 1).is_some()) && (k + 1..).take_while(|&j| same(j)).all(|j| self.holder(j).is_none())
    }

    /// A place in reach of `p` for agent `i` to ask the way to (`gather_people`): true if any.
    pub(super) fn look_for_place(&mut self, i: usize, p: P2, player: Option<P2>) -> bool {
        let mut best = (usize::MAX, REACH);
        for k in 0..self.gather.spots.len() {
            let s = self.gather.spots[k];
            if (s.p[0] - p[0]).abs() > REACH || (s.p[1] - p[1]).abs() > REACH {
                continue;
            }
            // (not all to the nearest place: a ring fills all round)
            let d = dist(s.p, p) * 0.4 + rng(&mut self.seed) * 8.0;
            if d < best.1 && self.open(k) && player.map_or(true, |c| dist(c, s.p) > 0.9) {
                best = (k, d);
            }
        }
        if best.0 == usize::MAX {
            return false;
        }
        self.gather.asks.push((i as u32, best.0 as u32));
        true
    }

    /// After the step: whoever asked for a place, and their company, sets out for it if the way is
    /// clear of walls, streets and the others standing there.
    pub fn gather_people(&mut self, grid: &SegGrid) {
        // One place a step: is there a wall between it and the eye (people may turn up there then).
        if let (Some((c, _)), n @ 1..) = (self.view, self.gather.spots.len()) {
            let k = self.gather.turn % n;
            self.gather.turn = k + 1;
            let p = self.gather.spots[k].p;
            self.gather.spots[k].behind = dist(p, c) > 25.0 && grid.raycast([c[0], 1.6, c[1]], [p[0], 1.6, p[1]]) < 0.98;
        }
        // Someone walking out of sight stands at a free place out of sight from now on: company is
        // there before it is seen, also when its place was only named after everybody was out.
        if let (Some((c, _)), n @ 1.., false) = (self.view, self.active, self.gather.spots.is_empty()) {
            let i = ((rng(&mut self.seed) * n as f32) as usize).min(n - 1);
            let a = &self.agents[i];
            let p = [self.out[i * 4], self.out[i * 4 + 1]];
            if a.mode == WALK && !a.away && !a.held && a.park <= 0.0 && a.lead == NO_LEAD && p[0] < PARKED && dist(p, c) > 60.0 && self.hidden(p) {
                self.begin_at_place(i, c);
            }
        }
        // Out between the others, straight back or to a side; a moment later if nobody lets them.
        for n in 0..self.gather.outs.len() {
            let i = self.gather.outs[n] as usize;
            let mut r = self.gather.stays[i];
            let Some(s) = self.gather.spots.get(r.spot as usize).copied().filter(|_| self.agents[i].mode == GATHER && r.st == STAY) else { continue };
            let d = [s.enter[0] - s.p[0], s.enter[1] - s.p[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
            let k = l.max(1.9) / l;
            let home = self.walk_pos(&self.agents[i]).0;
            let way = [0.0f32, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6].into_iter().map(|a| {
                let (sn, cs) = a.sin_cos();
                [r.pos[0] + (d[0] * cs - d[1] * sn) * k, r.pos[1] + (d[0] * sn + d[1] * cs) * k]
            });
            if let Some(q) = way.into_iter().find(|&q| self.way_clear(grid, r.pos, q, r.spot as usize) && self.way_clear(grid, q, home, r.spot as usize)) {
                r.pts = [home, q, r.pos, r.pos];
                (r.n, r.k, r.st) = (3, 2, BACK);
                self.gather.stays[i] = r;
            }
        }
        self.gather.outs.clear();
        for n in 0..self.gather.asks.len() {
            let (i, k) = (self.gather.asks[n].0 as usize, self.gather.asks[n].1 as usize);
            let mut who = [(i, k); 4];
            let (mut m, mut ok) = (1, self.open(k));
            let s = self.gather.spots[k];
            for j in 0..self.agents.len() {
                if !ok {
                    break;
                }
                if self.agents[j].lead != i as u32 || j == i || self.info.get(j).map_or(true, |b| b & IN_GROUP == 0) {
                    continue;
                }
                let next = if s.kind == GATHER_QUEUE {
                    Some(k + m).filter(|&q| self.gather.spots.get(q).is_some_and(|o| o.set == s.set))
                } else {
                    // beside them: the nearest free place of the same company
                    (0..self.gather.spots.len())
                        .filter(|&q| self.gather.spots[q].set == s.set && who[..m].iter().all(|w| w.1 != q) && self.holder(q).is_none())
                        .map(|q| (q, dist(self.gather.spots[q].p, s.p)))
                        .filter(|q| q.1 < 2.0)
                        .min_by(|a, b| a.1.total_cmp(&b.1))
                        .map(|q| q.0)
                };
                match next {
                    Some(q) if m < 4 => {
                        who[m] = (j, q);
                        m += 1;
                    }
                    _ => ok = false,
                }
            }
            let mut ws = [Stay::NONE; 4];
            let left = s.stay * (0.5 + rng(&mut self.seed));
            for (w, &(j, q)) in ws.iter_mut().zip(&who[..m]) {
                match self.way_in(grid, j, q).filter(|_| ok) {
                    Some(x) => *w = Stay { left: left + rng(&mut self.seed) * 1.5, ..x },
                    None => ok = false,
                }
            }
            if !ok {
                continue;
            }
            for (w, &(j, q)) in ws.iter().zip(&who[..m]) {
                self.gather.stays[j] = *w;
                self.gather.spots[q].by = j as u32;
                let a = &mut self.agents[j];
                (a.mode, a.why, a.skip) = (GATHER, 0, 0.0);
            }
        }
        self.gather.asks.clear();
    }

    fn way_in(&self, grid: &SegGrid, i: usize, k: usize) -> Option<Stay> {
        if !matches!(self.agents[i].mode, WALK | STAND) {
            return None;
        }
        let (p, s) = (self.place_of(i), self.gather.spots[k]);
        let mut w = Stay { spot: k as u32, pos: p, yaw: self.out[i * 4 + 2], n: 3, k: 1, ..Stay::NONE };
        w.pts = [p, s.enter, s.p, s.p];
        // Straight there, else round one side of the company.
        if !self.way_clear(grid, p, s.enter, k) {
            let d = [s.enter[0] - p[0], s.enter[1] - p[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
            let via = [2.5f32, -2.5, 5.0, -5.0].into_iter().map(|o| [p[0] + d[0] * 0.5 - d[1] / l * o, p[1] + d[1] * 0.5 + d[0] / l * o]);
            let v = via.into_iter().find(|&v| self.way_clear(grid, p, v, k) && self.way_clear(grid, v, s.enter, k))?;
            w.pts = [p, v, s.enter, s.p];
            w.n = 4;
        }
        self.way_clear(grid, s.enter, s.p, k).then_some(w)
    }

    fn way_clear(&self, grid: &SegGrid, a: P2, b: P2, k: usize) -> bool {
        if self.streets().is_some_and(|st| st.meets(a, b).is_some()) {
            return false;
        }
        let others = (0..self.gather.spots.len()).filter(|&j| j != k && self.holder(j).is_some());
        if others.into_iter().any(|j| {
            let q = self.gather.spots[j].p;
            dist(closest_on_segment(q, a, b).0, q) < CLOSE
        }) {
            return false;
        }
        let d = [b[0] - a[0], b[1] - a[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        let o = [-d[1] / l * 0.24, d[0] / l * 0.24];
        [-1.0, 1.0].into_iter().all(|sg| grid.raycast([a[0] + o[0] * sg, 0.3, a[1] + o[1] * sg], [b[0] + o[0] * sg, 0.3, b[1] + o[1] * sg]) >= 1.0)
    }

    /// One step of a stay. Returns position, heading and whether the legs move.
    pub(super) fn stay(&mut self, a: &mut Agent, i: usize, dt: f32) -> (P2, f32, bool) {
        let mut r = self.gather.stays[i];
        let scared = a.panic > 0.0;
        a.panic = (a.panic - dt).max(0.0);
        let spot = self.gather.spots.get(r.spot as usize).copied();
        let mut want = None;
        if r.st == STAY {
            // Up a place when the one ahead is free; only the head of a queue is served.
            let mut first = true;
            if let Some(s) = spot.filter(|s| s.kind == GATHER_QUEUE && r.spot > 0) {
                let k = r.spot as usize - 1;
                if self.gather.spots[k].set == s.set {
                    first = false;
                    if self.holder(k).is_none() && self.gather.spots[k].by != i as u32 {
                        self.gather.spots[k].by = i as u32;
                        r.spot = k as u32;
                        r.pts[r.n - 1] = self.gather.spots[k].p;
                    }
                }
            }
            if first {
                r.left -= dt;
            }
            want = Some(r.pts[r.n - 1]);
            if r.left <= 0.0 {
                self.gather.outs.push(i as u32);
            }
            // (nobody lets them out: past the others after all)
            if r.left <= -12.0 || scared || spot.is_none() {
                r.st = BACK;
                r.k = r.n - 1;
                want = None;
                // (from further up the queue: out beside it, then along it)
                if let Some(s) = self.gather.spots.get(r.spot as usize) {
                    if r.n == 3 && dist(s.enter, r.pts[1]) > 0.1 {
                        r.pts = [r.pts[0], r.pts[1], s.enter, s.p];
                        (r.n, r.k) = (4, 3);
                    } else {
                        r.pts[r.n - 2] = s.enter;
                    }
                }
            }
        }
        if r.st == GO && (scared || spot.is_none()) {
            r.st = BACK;
        }
        let to = match (want, r.st) {
            (Some(p), _) => p,
            (_, GO) => r.pts[r.k],
            _ if r.k == 0 => self.walk_pos(a).0,
            _ => r.pts[r.k - 1],
        };
        let d = [to[0] - r.pos[0], to[1] - r.pos[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
        let v = a.speed * if scared { 3.4 } else if want.is_some() { 0.6 } else { 1.0 };
        let s = (v * dt).min(l);
        if l > 1e-4 {
            r.pos = [r.pos[0] + d[0] / l * s, r.pos[1] + d[1] / l * s];
        }
        let face = if want.is_some() && l < 0.05 { spot.map_or(r.yaw, |s| s.yaw) } else if l > 1e-3 { d[0].atan2(d[1]) } else { r.yaw };
        r.yaw = bench::eased(r.yaw, face, dt * 6.0);
        let moves = l > 0.02;
        a.pace = if moves { v } else { 0.0 };
        if want.is_none() && l - s < 0.05 {
            if r.st == GO {
                r.k += 1;
                if r.k >= r.n {
                    r.st = STAY;
                }
            } else if r.k == 0 {
                a.mode = WALK;
                a.checked = false;
                a.ease = 2.0;
                a.look = 20.0; // (on their way, not straight back)
            } else {
                r.k -= 1;
            }
        }
        self.gather.stays[i] = r;
        (r.pos, r.yaw, moves)
    }

    /// STAND_WAIT while they stand there.
    pub(super) fn stay_info(&self, i: usize) -> u8 {
        let r = &self.gather.stays[i];
        if r.st == STAY && self.agents[i].pace == 0.0 { STAND_WAIT } else { 0 }
    }

    /// Someone brought back near the player out of sight begins at a free place there.
    pub(super) fn begin_at_place(&mut self, i: usize, c: P2) -> bool {
        if self.gather.spots.is_empty() || self.agents[i].runner || self.agents[i].child || self.info.get(i).is_some_and(|b| b & GROUP_LEAD != 0) || rng(&mut self.seed) > 0.4 {
            return false;
        }
        let k0 = (rng(&mut self.seed) * self.gather.spots.len() as f32) as usize;
        for q in 0..self.gather.spots.len() {
            let k = (k0 + q) % self.gather.spots.len();
            let s = self.gather.spots[k];
            if !(25.0..RECYCLE - 5.0).contains(&dist(s.p, c)) || !(s.behind || self.hidden(s.p)) || !self.open(k) {
                continue;
            }
            // The walkway they will go on along: the nearest one the way out leads to.
            let mut best: Option<(f32, usize, usize, f32)> = None;
            let (cx, cz) = scell(s.enter);
            for (dx, dz) in (-1..=1).flat_map(|x| (-1..=1).map(move |z| (x, z))) {
                for &(p, g) in self.sgrid.get(&(cx + dx, cz + dz)).into_iter().flatten() {
                    let pts = &self.paths[p as usize];
                    let (q, t) = closest_on_segment(s.enter, pts[g as usize], pts[g as usize + 1]);
                    let d = dist(q, s.enter);
                    if self.widths[p as usize] <= 3.0 && best.map_or(d < 12.0, |b| d < b.0) {
                        best = Some((d, p as usize, g as usize, t));
                    }
                }
            }
            let Some((_, p, g, t)) = best else { continue };
            self.place(i, p, g, t);
            let on = self.walk_pos(&self.agents[i]).0;
            if self.streets().is_some_and(|st| st.meets(on, s.enter).is_some()) {
                continue;
            }
            let left = s.stay * (0.2 + rng(&mut self.seed));
            self.gather.stays[i] = Stay { spot: k as u32, st: STAY, pts: [on, s.enter, s.p, s.p], n: 3, k: 2, pos: s.p, yaw: s.yaw, left };
            self.gather.spots[k].by = i as u32;
            self.agents[i].mode = GATHER;
            (self.out[i * 4], self.out[i * 4 + 1], self.out[i * 4 + 2]) = (s.p[0], s.p[1], s.yaw);
            return true;
        }
        false
    }

    /// The side step (added to `lateral`) that takes a walker at `b`, going along `fw` with normal
    /// `n`, round a company ahead; `w` is how far from the middle the lane goes. None: nothing there.
    pub(super) fn round_company(&self, b: P2, fw: P2, n: P2, lateral: f32, w: f32) -> Option<f32> {
        for c in &self.gather.circles {
            let v = [c[0] - b[0], c[1] - b[1]];
            let r = c[2] + 0.45;
            if v[0].abs() > r + 6.0 || v[1].abs() > r + 6.0 {
                continue;
            }
            let (along, lat) = (v[0] * fw[0] + v[1] * fw[1], v[0] * n[0] + v[1] * n[1]);
            if !(-r..r + 5.0).contains(&along) || lat.abs() >= r {
                continue;
            }
            // Of the two ways round, the shorter one the lane has room for.
            let sides = [lat - r, lat + r];
            let fits = |s: f32| (lateral + s).abs() <= w + 0.35;
            let pick = sides.into_iter().filter(|&s| fits(s)).min_by(|a, b| a.abs().total_cmp(&b.abs()));
            return Some(pick.unwrap_or(if (lateral + sides[0]).abs() < (lateral + sides[1]).abs() { sides[0] } else { sides[1] }));
        }
        None
    }

    /// Whether company stands (or would) within `r` m of `p`.
    pub(super) fn company_near(&self, p: P2, r: f32) -> bool {
        self.gather.spots.iter().any(|s| dist(s.p, p) < r)
    }

    /// Who stands where (render: what they do there): agent, kind, place, company, 4 numbers each.
    pub fn gathered(&self) -> Vec<f32> {
        let mut v = Vec::new();
        for (i, a) in self.agents.iter().enumerate() {
            let r = self.gather.stays.get(i);
            if let (GATHER, Some(r)) = (a.mode, r) {
                if let (STAY, Some(s)) = (r.st, self.gather.spots.get(r.spot as usize)) {
                    v.extend_from_slice(&[i as f32, s.kind as f32, r.spot as f32, s.set as f32]);
                }
            }
        }
        v
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lane(n: usize) -> Crowd {
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [80.0, 0.0]], kind: road::FOOTWAY, width: 6.0, name: 0 };
        let mut c = Crowd::new(&MapData { roads: vec![r], ..Default::default() }, n, 9);
        c.agents.iter_mut().for_each(|a| a.runner = false);
        c
    }

    fn at(c: &Crowd, i: usize) -> P2 {
        [c.out[i * 4], c.out[i * 4 + 1]]
    }

    const FAR: [[P2; 2]; 1] = [[[-90.0, -90.0], [-89.0, -90.0]]];

    #[test]
    fn a_ring_fills_and_nobody_stands_in_anybody() {
        let mut c = lane(40);
        let mut s = Vec::new();
        for k in 0..10 {
            let a = -1.2 + k as f32 * 0.27;
            let p = |r: f32| [40.0 + a.sin() * r, 9.0 - a.cos() * r];
            s.extend_from_slice(&[p(3.4)[0], p(3.4)[1], a + std::f32::consts::PI, p(4.4)[0], p(4.4)[1], 0.0, GATHER_LISTEN as f32, 60.0]);
        }
        c.set_gather(&s, &[]);
        let g = SegGrid::from_segments(&FAR, &[1.0], 12.0);
        let (mut most, mut left) = (0, false);
        let mut last: Vec<P2> = (0..40).map(|i| at(&c, i)).collect();
        for _ in 0..12000 {
            c.step(0.05, None);
            c.gather_people(&g);
            let w: Vec<usize> = c.gathered().chunks_exact(4).map(|q| q[0] as usize).collect();
            left |= w.len() < most;
            most = most.max(w.len());
            for (n, &i) in w.iter().enumerate() {
                assert!(w[..n].iter().all(|&j| dist(at(&c, i), at(&c, j)) > 0.6));
            }
            for i in 0..40 {
                assert!(dist(last[i], at(&c, i)) < 0.35, "jumped");
                last[i] = at(&c, i);
            }
        }
        assert!(most >= 7, "{most}");
        assert!(left, "nobody ever went on");
    }

    #[test]
    fn a_queue_is_joined_at_its_end_and_moves_up() {
        let mut c = lane(16);
        let s: Vec<f32> = (0..5).flat_map(|k| [40.0 + k as f32 * 0.8, 6.0, -1.57, 40.0 + k as f32 * 0.8, 5.0, 0.0, GATHER_QUEUE as f32, 20.0]).collect();
        c.set_gather(&s, &[]);
        let g = SegGrid::from_segments(&FAR, &[1.0], 12.0);
        let (mut up, mut most) = (0, 0);
        let mut was = std::collections::HashMap::new();
        for _ in 0..16000 {
            c.step(0.05, None);
            c.gather_people(&g);
            let q = c.gathered();
            most = most.max(q.len() / 4);
            for w in q.chunks_exact(4) {
                if was.insert(w[0] as usize, w[2]).is_some_and(|b| b == w[2] + 1.0) {
                    up += 1;
                }
            }
            for (n, a) in q.chunks_exact(4).enumerate() {
                assert!(q.chunks_exact(4).take(n).all(|b| dist(at(&c, a[0] as usize), at(&c, b[0] as usize)) > 0.35));
            }
        }
        assert!(most >= 3 && up > 3, "most {most}, moved up {up}");
    }

    #[test]
    fn passers_by_go_round_and_a_shot_empties_it() {
        let mut c = lane(30);
        c.set_gather(&[40.0, 1.0, 0.0, 40.0, 1.6, 0.0, GATHER_WAIT as f32, 1e6], &[40.0, 1.0, 1.0]);
        let g = SegGrid::from_segments(&FAR, &[1.0], 12.0);
        let mut inside = 0;
        for f in 0..8000 {
            c.step(0.05, None);
            c.gather_people(&g);
            let on: Vec<usize> = c.gathered().chunks_exact(4).map(|q| q[0] as usize).collect();
            if f > 200 {
                inside += (0..30).filter(|&i| !on.contains(&i) && c.agents[i].mode == WALK && c.agents[i].ease <= 0.0 && dist(at(&c, i), [40.0, 1.0]) < 0.8).count();
            }
        }
        assert!(inside < 40, "{inside} walked through");
        assert_eq!(c.gathered().len(), 4);
        c.scare([40.0, 3.0], 20.0, 6.0);
        c.step(0.05, None);
        c.step(0.05, None);
        assert!(c.gathered().is_empty());
    }
}
