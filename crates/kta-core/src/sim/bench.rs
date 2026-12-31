//! Sitting down for a while: a walker who comes by a free seat (park benches, pergolas, bus
//! shelters: the client hands the places over, `Crowd::set_seats`) goes round to its front, turns,
//! sits, stays a minute or two, gets up and walks on from where they left the walkway. Company
//! sits down beside them or nobody does. A stool at a table (its yaw handed over a hundred higher)
//! is reached from behind and kept for a meal; some of the crowd turn up already sitting there.
//! Frightened people are up and away at once.

use super::*;

/// Off the walkway for a seat (`Rest`).
pub(super) const REST: u8 = 6;

/// Seats are noticed from this far (m).
const REACH: f32 = 9.0;
/// The feet stand this far in front of the hips before sitting down and after getting up.
const FRONT: f32 = 0.5;
/// Seconds to sit down or get up.
const DOWN: f32 = 0.9;

#[derive(Clone, Copy)]
pub(super) struct Seat {
    p: P2,
    /// Unit direction it faces.
    h: P2,
    /// A stool: the table is before it, the way in behind.
    stool: bool,
    /// Who sat down here last (free once they are doing something else).
    by: u32,
}

impl Seat {
    fn way(&self) -> f32 {
        if self.stool { -1.0 } else { 1.0 }
    }
    /// Where the feet stand before sitting down and after getting up.
    fn front(&self) -> P2 {
        [self.p[0] + self.h[0] * FRONT * self.way(), self.p[1] + self.h[1] * FRONT * self.way()]
    }
}

const GO: u8 = 0;
const SIT: u8 = 1;
const BACK: u8 = 2;

#[derive(Clone, Copy)]
pub(super) struct Rest {
    seat: u32,
    st: u8,
    /// The way there: the last is in front of the seat, the first where the walkway was left.
    pts: [P2; 3],
    n: usize,
    k: usize,
    pos: P2,
    yaw: f32,
    /// Seconds into sitting down (up to DOWN) and seconds left to stay.
    down: f32,
    left: f32,
}

impl Rest {
    pub(super) const NONE: Rest = Rest { seat: 0, st: GO, pts: [[0.0; 2]; 3], n: 0, k: 0, pos: [0.0; 2], yaw: 0.0, down: 0.0, left: 0.0 };
}

impl Crowd {
    /// The places to sit: x, z of the hips and the way each faces (yaw), 3 numbers per place.
    pub fn set_seats(&mut self, s: &[f32]) {
        let old = std::mem::take(&mut self.seats);
        self.asks.clear();
        self.seats = s.chunks_exact(3).map(|c| {
            let stool = c[2] > 50.0;
            let yaw = if stool { c[2] - 100.0 } else { c[2] };
            Seat { p: [c[0], c[1]], h: [yaw.sin(), yaw.cos()], stool, by: u32::MAX }
        }).collect();
        self.seat_grid.clear();
        for (k, s) in self.seats.iter().enumerate() {
            self.seat_grid.entry(dcell(s.p)).or_default().push(k as u32);
        }
        // Whoever sits somewhere keeps their place, unless it is gone.
        for i in 0..self.agents.len() {
            if self.agents[i].mode == REST {
                let k = old.get(self.rests[i].seat as usize).and_then(|o| self.seat_grid.get(&dcell(o.p))?.iter().copied().find(|&k| self.seats[k as usize].p == o.p));
                self.rests[i].seat = k.unwrap_or(u32::MAX);
                if let Some(k) = k {
                    self.seats[k as usize].by = i as u32;
                }
            }
        }
        // Tables that have just come into reach are not all empty: passers-by nobody sees sit at some.
        let Some((c, _)) = self.view else { return };
        let mut left = self.seats.iter().filter(|s| s.stool && !old.iter().any(|o| o.p == s.p)).count() * 2 / 3;
        for i in 0..self.agents.len().min(self.active) {
            if left == 0 {
                break;
            }
            let a = &self.agents[i];
            if a.mode == WALK && !a.away && !a.held && a.park <= 0.0 && a.lead == NO_LEAD && self.hidden(self.place_of(i)) && self.begin_seated(i, c) {
                self.resting += 1;
                left -= 1;
            }
        }
    }

    pub fn seat_count(&self) -> usize {
        self.seats.len()
    }

    fn free(&self, s: usize) -> bool {
        let by = self.seats[s].by as usize;
        by >= self.agents.len() || self.agents[by].mode != REST || self.rests[by].seat != s as u32 || self.agents[by].away || self.agents[by].park > 0.0
    }

    /// The nearest free seat in reach of `p`, for agent `i` to ask the way to (`seat_people`).
    pub(super) fn look_for_seat(&mut self, i: usize, p: P2, player: Option<P2>) {
        let (cx, cz) = dcell(p);
        let mut best = (usize::MAX, REACH);
        for dx in -1..=1 {
            for dz in -1..=1 {
                let Some(l) = self.seat_grid.get(&(cx + dx, cz + dz)) else { continue };
                for &k in l {
                    let s = self.seats[k as usize];
                    // (somebody at either end leaves the middle for later)
                    let d = dist(s.p, p) + rng(&mut self.seed) * 1.5;
                    if d < best.1 && self.free(k as usize) && player.map_or(true, |c| dist(c, s.p) > 1.2) {
                        best = (k as usize, d);
                    }
                }
            }
        }
        if best.0 != usize::MAX {
            self.asks.push((i as u32, best.0 as u32));
        }
    }

    /// After the step: whoever asked for a seat, and their company, sets out for it if the way is
    /// clear (no wall, fence, trunk or street in between).
    pub fn seat_people(&mut self, grid: &SegGrid) {
        for n in 0..self.asks.len() {
            let (i, s) = (self.asks[n].0 as usize, self.asks[n].1 as usize);
            // who is with them (the next one or two; a child anywhere further down the list)
            let mut who = [(i, s); 3];
            let mut m = 1;
            let mut ok = true;
            for j in i + 1..self.agents.len() {
                if self.agents[j].lead != i as u32 || self.info.get(j).map_or(true, |b| b & IN_GROUP == 0) {
                    continue;
                }
                let near = (0..self.seats.len().min(s + 5)).skip(s.saturating_sub(4)).find(|&k| who[..m].iter().all(|w| w.1 != k) && self.free(k) && dist(self.seats[k].p, self.seats[s].p) < 1.7 && self.seats[k].h[0] * self.seats[s].h[0] + self.seats[k].h[1] * self.seats[s].h[1] > 0.9);
                match near {
                    Some(k) if m < 3 => {
                        who[m] = (j, k);
                        m += 1;
                    }
                    _ => ok = false,
                }
            }
            if !ok {
                continue;
            }
            let mut rs = [Rest::NONE; 3];
            let left = if self.seats[s].stool { 240.0 + rng(&mut self.seed) * 700.0 } else { 35.0 + rng(&mut self.seed).powi(2) * 170.0 };
            for (r, &(j, k)) in rs.iter_mut().zip(&who[..m]) {
                match self.way_to(grid, j, k) {
                    Some(w) => *r = Rest { left: left + rng(&mut self.seed) * 1.5, ..w },
                    None => {
                        ok = false;
                        break;
                    }
                }
            }
            if !ok || !self.free(s) {
                continue;
            }
            for (r, &(j, k)) in rs.iter().zip(&who[..m]) {
                self.rests[j] = *r;
                self.seats[k].by = j as u32;
                let a = &mut self.agents[j];
                a.mode = REST;
                a.why = 0;
                a.skip = 0.0;
            }
            self.sat += m as u32;
        }
        self.asks.clear();
    }

    /// Agent `i` turns up at a table where nobody sees them come: sitting there already.
    pub(super) fn begin_seated(&mut self, i: usize, c: P2) -> bool {
        if self.rest <= 0.0 || self.seats.is_empty() || self.resting * 6 > self.active as u32 || self.agents[i].runner || self.agents[i].child || !self.sitters.get(i).copied().unwrap_or(true) || self.info.get(i).is_some_and(|b| b & GROUP_LEAD != 0) || rng(&mut self.seed) > 0.5 {
            return false;
        }
        let n = self.seats.len();
        let k0 = (rng(&mut self.seed) * n as f32) as usize;
        for k in (0..n.min(60)).map(|q| (k0 + q) % n) {
            let s = self.seats[k];
            let d = dist(s.p, c);
            // (over 45 m off, among tables and passers-by, nobody notices one more)
            if !s.stool || !(25.0..RECYCLE - 5.0).contains(&d) || !(d > 45.0 || self.hidden(s.p)) || !self.free(k) {
                continue;
            }
            let at = s.front();
            let mut best: Option<(f32, usize, usize, f32)> = None;
            let (cx, cz) = scell(at);
            for (dx, dz) in (-1..=1).flat_map(|x| (-1..=1).map(move |z| (x, z))) {
                for &(p, g) in self.sgrid.get(&(cx + dx, cz + dz)).into_iter().flatten() {
                    let pts = &self.paths[p as usize];
                    let (q, t) = closest_on_segment(at, pts[g as usize], pts[g as usize + 1]);
                    let d = dist(q, at);
                    if !self.sided(p as usize) && best.map_or(d < 8.0, |b| d < b.0) {
                        best = Some((d, p as usize, g as usize, t));
                    }
                }
            }
            let Some((_, p, g, t)) = best else { continue };
            self.place(i, p, g, t);
            let on = self.walk_pos(&self.agents[i]).0;
            if self.streets().is_some_and(|st| st.meets(on, at).is_some()) {
                continue;
            }
            let yaw = s.h[0].atan2(s.h[1]);
            self.rests[i] = Rest { seat: k as u32, st: SIT, pts: [on, at, at], n: 2, k: 1, pos: s.p, yaw, down: DOWN, left: 60.0 + rng(&mut self.seed) * 800.0 };
            self.seats[k].by = i as u32;
            let a = &mut self.agents[i];
            (a.mode, a.why, a.skip) = (REST, 0, 0.0);
            (self.out[i * 4], self.out[i * 4 + 1], self.out[i * 4 + 2]) = (s.p[0], s.p[1], yaw);
            return true;
        }
        false
    }

    fn way_to(&self, grid: &SegGrid, i: usize, s: usize) -> Option<Rest> {
        if !matches!(self.agents[i].mode, WALK | STAND) || !self.sitters.get(i).copied().unwrap_or(true) {
            return None;
        }
        let p = self.place_of(i);
        let t = self.seats[s];
        let front = t.front();
        let way = t.way();
        let mut r = Rest { seat: s as u32, pos: p, yaw: self.out[i * 4 + 2], ..Rest::NONE };
        r.pts[0] = p;
        r.n = 1;
        let ahead = ((p[0] - front[0]) * t.h[0] + (p[1] - front[1]) * t.h[1]) * way;
        if ahead < -0.1 {
            // from behind or beside: round the nearer end
            let side = [t.h[1], -t.h[0]];
            let sg = if (p[0] - t.p[0]) * side[0] + (p[1] - t.p[1]) * side[1] >= 0.0 { 1.0 } else { -1.0 };
            r.pts[1] = [front[0] + side[0] * sg * 1.6, front[1] + side[1] * sg * 1.6];
            r.n = 2;
        }
        r.pts[r.n] = front;
        r.n += 1;
        for w in r.pts[..r.n].windows(2) {
            if self.streets().is_some_and(|st| st.meets(w[0], w[1]).is_some()) {
                return None;
            }
            let d = [w[1][0] - w[0][0], w[1][1] - w[0][1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
            let o = [-d[1] / l * 0.24, d[0] / l * 0.24];
            for sg in [-1.0, 1.0] {
                let q = |p: P2| [p[0] + o[0] * sg, 0.3, p[1] + o[1] * sg];
                if grid.raycast(q(w[0]), q(w[1])) < 1.0 {
                    return None;
                }
            }
        }
        r.k = 1;
        Some(r)
    }

    /// One step of a rest. Returns position, heading and whether the legs move.
    pub(super) fn rest(&mut self, a: &mut Agent, i: usize, dt: f32) -> (P2, f32, bool) {
        let mut r = self.rests[i];
        let scared = a.panic > 0.0;
        a.panic = (a.panic - dt).max(0.0);
        if r.st == SIT {
            let s = self.seats.get(r.seat as usize).copied();
            r.left = if scared { 0.0 } else { r.left - dt };
            let up = r.left <= 0.0;
            r.down = (r.down + if up { -dt * if scared { 2.5 } else { 1.0 } } else { dt }).min(DOWN);
            a.pace = 0.0;
            if let Some(s) = s {
                // turning round before sitting back
                r.yaw = eased(r.yaw, s.h[0].atan2(s.h[1]), dt * 6.0);
                let f = (r.down / DOWN).clamp(0.0, 1.0);
                let f = f * f * (3.0 - 2.0 * f);
                let k = FRONT * s.way() * (1.0 - f);
                r.pos = [s.p[0] + s.h[0] * k, s.p[1] + s.h[1] * k];
            }
            if up && r.down <= 0.0 || s.is_none() {
                r.st = BACK;
                r.k = r.n - 1;
            }
            self.rests[i] = r;
            return (r.pos, r.yaw, false);
        }
        if scared && r.st == GO {
            r.st = BACK;
        }
        let to = if r.st == GO {
            r.pts[r.k]
        } else if r.k == 0 {
            self.walk_pos(a).0
        } else {
            r.pts[r.k - 1]
        };
        let d = [to[0] - r.pos[0], to[1] - r.pos[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
        let v = a.speed * if scared { 3.4 } else { 1.0 };
        let s = (v * dt).min(l);
        if l > 1e-4 {
            r.pos = [r.pos[0] + d[0] / l * s, r.pos[1] + d[1] / l * s];
            r.yaw = eased(r.yaw, d[0].atan2(d[1]), dt * 7.0);
        }
        a.pace = v;
        if l - s < 0.05 {
            if r.st == GO {
                r.k += 1;
                if r.k >= r.n {
                    r.st = SIT;
                    r.down = 0.0;
                }
            } else if r.k == 0 {
                a.mode = WALK;
                a.checked = false;
                a.ease = 2.0;
            } else {
                r.k -= 1;
            }
        }
        self.rests[i] = r;
        (r.pos, r.yaw, true)
    }

    /// STAND_SIT from the moment they lower themselves until they begin to get up.
    pub(super) fn rest_info(&self, i: usize) -> u8 {
        let r = &self.rests[i];
        if r.st == SIT && r.left > 0.0 { STAND_SIT } else { 0 }
    }

    /// Debug: who sits where: agent, x, z, heading, seconds left.
    pub fn seated(&self) -> Vec<f32> {
        let mut v = Vec::new();
        for (i, a) in self.agents.iter().enumerate() {
            if a.mode == REST && self.rest_info(i) == STAND_SIT && self.out[i * 4] < PARKED {
                v.extend_from_slice(&[i as f32, self.out[i * 4], self.out[i * 4 + 1], self.out[i * 4 + 2], self.rests[i].left]);
            }
        }
        v
    }
}

pub(super) fn eased(yaw: f32, want: f32, k: f32) -> f32 {
    let d = (want - yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU) - std::f32::consts::PI;
    yaw + d * k.min(1.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lane(n: usize) -> Crowd {
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [60.0, 0.0]], kind: road::FOOTWAY, width: 3.0, name: 0 };
        let m = MapData { roads: vec![r], ..Default::default() };
        let mut c = Crowd::new(&m, n, 9);
        c.rest = 1.0;
        c
    }

    fn at(c: &Crowd, i: usize) -> P2 {
        [c.out[i * 4], c.out[i * 4 + 1]]
    }

    const OPEN: [[P2; 2]; 1] = [[[-90.0, -90.0], [-89.0, -90.0]]];

    #[test]
    fn they_sit_down_stay_and_walk_on() {
        let mut c = lane(1);
        c.agents[0].runner = false;
        // A bench 4 m off the lane with its back to it: round the end, and sit facing away.
        c.set_seats(&[30.0, 4.0, 0.0]);
        let g = SegGrid::from_segments(&OPEN, &[1.0], 12.0);
        let (mut sat, mut up, mut last) = (0, false, at(&c, 0));
        for _ in 0..40000 {
            c.step(0.05, None);
            c.seat_people(&g);
            let p = at(&c, 0);
            assert!(dist(p, last) < 0.25, "jumped {last:?} -> {p:?}");
            last = p;
            if c.info[0] & 7 == STAND_SIT {
                sat += 1;
                if sat > 60 {
                    assert!(dist(p, [30.0, 4.0]) < 0.02 || c.rests[0].down < DOWN, "{p:?}");
                    assert!(c.out[2].cos() > 0.99, "faces the way the bench does");
                }
            } else if sat > 0 && c.agents[0].mode == WALK {
                up = true;
                break;
            }
        }
        assert!(sat as f32 * 0.05 > 30.0, "sat {} s", sat as f32 * 0.05);
        assert!(up, "never got up");
    }

    #[test]
    fn a_stool_is_reached_from_behind_and_some_turn_up_on_it() {
        let mut c = lane(1);
        c.agents[0].runner = false;
        // the table lies beyond the stool: nobody walks past z = 4.05
        c.set_seats(&[30.0, 4.0, 100.0]);
        let g = SegGrid::from_segments(&OPEN, &[1.0], 12.0);
        let mut sat = 0;
        for _ in 0..40000 {
            c.step(0.05, None);
            c.seat_people(&g);
            assert!(at(&c, 0)[1] < 4.05, "through the table");
            if c.info[0] & 7 == STAND_SIT {
                sat += 1;
                assert!(sat < 40 || c.out[2].cos() > 0.99, "faces the table");
            } else if sat > 0 {
                break;
            }
        }
        assert!(sat as f32 * 0.05 > 200.0, "sat {} s", sat as f32 * 0.05);
        // and out of sight they start there
        let mut c = lane(8);
        c.set_seats(&[30.0, 4.0, 100.0]);
        c.agents[0].runner = false;
        c.agents[0].child = false;
        assert!((0..200).any(|_| c.begin_seated(0, [0.0, 0.0])));
        c.step(0.05, None);
        assert_eq!(c.agents[0].mode, REST);
        assert!(dist(at(&c, 0), [30.0, 4.0]) < 0.02);
    }

    #[test]
    fn a_seat_is_taken_once_and_not_through_a_fence() {
        let mut c = lane(12);
        c.set_seats(&[20.0, 4.0, 3.14159, 40.0, 4.0, 3.14159]);
        // a fence along the second bench
        let g = SegGrid::from_segments(&[[[35.0, 2.5], [45.0, 2.5]]], &[1.2], 12.0);
        let mut most = 0;
        for _ in 0..24000 {
            c.step(0.05, None);
            c.seat_people(&g);
            let s = c.seated();
            most = most.max(s.len() / 5);
            assert!(s.chunks_exact(5).all(|p| p[1] < 30.0), "sat behind the fence");
        }
        assert_eq!(most, 1);
    }

    #[test]
    fn company_sits_together_and_a_shot_gets_them_up() {
        let mut c = lane(2);
        c.agents[0].runner = false;
        c.agents[0].lead = NO_LEAD;
        c.agents[1] = Agent { lead: 0, gap: 0.6, ..c.agents[0] };
        c.set_seats(&[29.6, 3.0, 3.14159, 30.4, 3.0, 3.14159]);
        let g = SegGrid::from_segments(&OPEN, &[1.0], 12.0);
        let mut both = false;
        for _ in 0..60000 {
            c.step(0.05, None);
            c.seat_people(&g);
            assert!(c.seated().len() != 5 || c.agents[0].mode == REST && c.agents[1].mode == REST);
            if c.seated().len() == 10 && c.rests[0].down >= DOWN {
                both = true;
                break;
            }
        }
        assert!(both, "the two never sat down together");
        c.scare([30.0, 6.0], 20.0, 6.0);
        for _ in 0..24 {
            c.step(0.05, None);
        }
        assert!(c.seated().is_empty());
        let d = dist(at(&c, 0), [29.6, 3.0]);
        assert!(d > 1.0, "still at the bench ({d} m)");
    }

    #[test]
    fn a_child_far_down_the_list_is_not_left_standing() {
        let mut c = lane(9);
        for a in &mut c.agents {
            (a.runner, a.lead) = (false, NO_LEAD);
        }
        assert!(c.pair_child(8, 0));
        // one seat only, then two side by side
        let g = SegGrid::from_segments(&OPEN, &[1.0], 12.0);
        for (seats, want) in [(&[29.6f32, 3.0, 3.14159][..], false), (&[29.6, 3.0, 3.14159, 30.4, 3.0, 3.14159][..], true)] {
            c.set_seats(seats);
            c.sitters = (0..9).map(|i| i == 0 || i == 8).collect();
            let mut sat = false;
            for _ in 0..40000 {
                c.step(0.05, None);
                c.seat_people(&g);
                let beside = c.info[8] & IN_GROUP != 0;
                if c.agents[0].mode == REST && beside {
                    assert_eq!(c.agents[8].mode, REST);
                    sat = true;
                }
            }
            assert!(sat == want || !want && !c.seated().is_empty(), "{want}");
        }
    }
}
