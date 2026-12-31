//! How the crowd gets over the streets with traffic (crate::crossing has the map side of it).
//!
//! A walker whose pavement line is about to step onto such a carriageway, or who turns into
//! another street at a junction, plans a trip: along the kerbs and over the painted crossings to
//! where their next pavement begins. At a crossing they stop behind the kerb, each at their own
//! spot, and go when the walking figure shows (never in its flashing last seconds), or, at a zebra
//! without signals, when they have looked and the traffic leaves a gap. Caught by the flashing
//! figure they hurry. On the narrowest streets a few do not wait for the figure when nothing comes.
//! Companions wait and cross side by side.

use super::*;
use crate::crossing::{signal, Streets, Way};

/// Out of a walkway, on the way over a street (`Trip`).
pub(super) const TRIP: u8 = 5;

const GO: u8 = 0;
/// Heading for the spot behind the kerb.
const APPROACH: u8 = 1;
const WAIT: u8 = 2;
const CROSS: u8 = 3;

/// Moving vehicles the client hands over: x, z, sin and cos of the heading, speed, half width,
/// half length.
pub const CAR: usize = 7;
pub const MAX_CARS: usize = 96;
/// Someone on a crossing, for the traffic (`Crowd::users`): crossing, x, z, velocity x, z.
pub const USER: usize = 5;
pub const MAX_USERS: usize = 128;

/// Tallies since the start (debug): how crossings were begun, and what went on meanwhile.
#[derive(Default, Clone, Copy, Debug)]
pub struct Tally {
    /// Began on the steady walking figure, in its flashing seconds, on red at a signal.
    pub green: u32,
    pub flash: u32,
    pub red: u32,
    /// Of the red ones: on purpose, on a small street.
    pub jay: u32,
    /// Began at a zebra without signals.
    pub zebra: u32,
    /// Still on the road when the figure turned red.
    pub late: u32,
    /// Trips planned, and roads turned back from for want of a way over.
    pub trips: u32,
    pub back: u32,
    /// Waits that ended in a crossing: how many, and their seconds.
    pub waits: u32,
    pub wait_s: f32,
}

#[derive(Clone, Copy)]
pub(super) struct Trip {
    way: Way,
    /// The leg being walked, and how.
    k: usize,
    st: u8,
    pos: P2,
    yaw: f32,
    /// Where they are heading now (their spot behind the kerb, the far side of the crossing).
    to: P2,
    /// Seconds before stepping off once they may; seconds waited; does not wait for the figure.
    react: f32,
    waited: f32,
    jay: bool,
    /// Seconds held up on the crossing by a car in the way.
    held: f32,
    /// On the crossing when the light turned (counted once).
    late: bool,
    /// The walkway the trip ends on.
    goal: Spot,
}

impl Trip {
    pub(super) const NONE: Trip = Trip { way: Way::EMPTY, k: 0, st: GO, pos: [0.0; 2], yaw: 0.0, to: [0.0; 2], react: 0.0, waited: 0.0, jay: false, held: 0.0, late: false, goal: Spot { path: 0, seg: 0, t: 0.0, dir: 1.0, lat: 0.0, p: [0.0; 2] } };
}

/// A place on a walkway, and which way to go on from there.
#[derive(Clone, Copy)]
struct Spot {
    path: usize,
    seg: usize,
    t: f32,
    dir: f32,
    lat: f32,
    p: P2,
}

/// How far someone about to step off relies on the drivers.
#[derive(Clone, Copy)]
enum Trust {
    None,
    /// The figure is green: whoever can still stop will.
    Light,
    /// Waited long enough at a zebra: a driver with plenty of room has to give way.
    Driver,
}

fn sub(a: P2, b: P2) -> P2 {
    [a[0] - b[0], a[1] - b[1]]
}

fn dot(a: P2, b: P2) -> f32 {
    a[0] * b[0] + a[1] * b[1]
}

/// Point at `s` metres right of and `f` metres ahead of `p` for someone heading along `h`.
fn off(p: P2, h: P2, s: f32, f: f32) -> P2 {
    [p[0] - h[1] * s + h[0] * f, p[1] + h[0] * s + h[1] * f]
}

fn h_yaw(h: P2) -> f32 {
    h[0].atan2(h[1])
}

impl Crowd {
    /// The streets with traffic and their crossings (once the props are placed).
    pub fn set_streets(&mut self, s: Streets) {
        self.streets = Some(std::rc::Rc::new(s));
        for a in &mut self.agents {
            a.checked = false;
        }
    }

    pub fn streets(&self) -> Option<&Streets> {
        self.streets.as_deref()
    }

    /// Looks along the rest of this walkway segment for a carriageway: `a.stop_t` is where the
    /// walker's line meets it (none: beyond reach).
    pub(super) fn look_ahead(&self, a: &mut Agent) {
        a.checked = true;
        a.stop_t = if a.dir > 0.0 { f32::MAX } else { f32::MIN };
        let Some(st) = &self.streets else { return };
        let at = |t: f32, lateral: f32| self.walk_pos(&Agent { t, lateral, dodge: 0.0, ..*a }).0;
        let (from, to) = (a.t, if a.dir > 0.0 { 1.0 } else { 0.0 });
        if let Some(f) = st.meets(at(from, a.lateral), at(to, a.lat_to)) {
            a.stop_t = from + (to - from) * f;
        }
    }

    /// Where walkway `path` can first be walked freely going `dir` from vertex `v`, on the side
    /// `side` (+1 / -1 of the direction of travel; ignored on lanes walked down the middle):
    /// past the roadway of the junction, on to the next walkway where this one ends inside it.
    fn landing(&self, st: &Streets, mut path: usize, mut v: usize, mut dir: f32, side: f32, lane: f32) -> Option<Spot> {
        const FREE: f32 = 4.0;
        let (mut gone, mut free, mut first) = (0.0f32, 0.0f32, None::<Spot>);
        for _hop in 0..4 {
            let w = self.widths[path];
            let lat = if self.sided(path) { side * dir * w } else { (lane * dir).clamp(-w, w) };
            if self.right_only[path] != 0 && self.sided(path) && lat.signum() != self.right_only[path] as f32 {
                return None;
            }
            let pts = &self.paths[path];
            loop {
                let seg = if dir > 0.0 {
                    if v + 1 >= pts.len() {
                        break;
                    }
                    v
                } else {
                    if v == 0 {
                        break;
                    }
                    v - 1
                };
                let len = dist(pts[seg], pts[seg + 1]).max(0.01);
                let n = len.ceil() as usize;
                for k in 0..=n {
                    let f = k as f32 / n as f32;
                    let t = if dir > 0.0 { f } else { 1.0 - f };
                    let (p, _) = self.walk_pos(&Agent { path, seg, t, lateral: lat, dodge: 0.0, ..self.agents[0] });
                    if st.inside(p) {
                        (free, first) = (0.0, None);
                    } else {
                        if k > 0 || first.is_none() {
                            free += if first.is_some() { len / n as f32 } else { 0.0 };
                        }
                        first = first.or(Some(Spot { path, seg, t, dir, lat, p }));
                        if free >= FREE {
                            return first;
                        }
                    }
                }
                gone += len;
                if gone > 55.0 {
                    return None;
                }
                v = if dir > 0.0 { v + 1 } else { v - 1 };
            }
            // The end of this walkway: the one that carries straight on.
            let e = if dir > 0.0 { pts.len() - 1 } else { 0 };
            let h = self.heading(path, if dir > 0.0 { e - 1 } else { 0 }, dir);
            let k = self.voff[path] as usize + e;
            let mut next = None;
            let mut al = 0.8;
            for &(q, qv) in &self.junc[self.junc_off[k] as usize..self.junc_off[k + 1] as usize] {
                let (q, qv) = (q as usize, qv as usize);
                for d in [1.0f32, -1.0] {
                    if let Some(s) = self.seg_from(q, qv, d) {
                        let c = dot(self.heading(q, s, d), h);
                        if c > al {
                            al = c;
                            next = Some((q, qv, d));
                        }
                    }
                }
            }
            match next {
                Some((q, qv, d)) => (path, v, dir) = (q, qv, d),
                // a dead end: good enough when the end itself is off the road
                None => return first,
            }
        }
        None
    }

    fn seg_from(&self, path: usize, v: usize, dir: f32) -> Option<usize> {
        if dir > 0.0 {
            (v + 1 < self.paths[path].len()).then_some(v)
        } else {
            v.checked_sub(1)
        }
    }

    /// Unit direction of travel along segment `seg` of `path`.
    fn heading(&self, path: usize, seg: usize, dir: f32) -> P2 {
        let d = sub(self.paths[path][seg + 1], self.paths[path][seg]);
        let l = dot(d, d).sqrt().max(0.01);
        [d[0] / l * dir, d[1] / l * dir]
    }

    /// The pavement line of `a` is about to step onto a carriageway: on over the crossings, or
    /// round the corner; back where there is no way over. `pos` is where they are.
    pub(super) fn meet_road(&mut self, a: &mut Agent, i: usize, pos: P2) {
        // The junctions ahead on this walkway, whose other streets they might take.
        let pts = &self.paths[a.path];
        let mut vs = [0usize; 3];
        let mut nv = 0;
        let mut v = if a.dir > 0.0 { a.seg + 1 } else { a.seg };
        let mut far = dist(pos, pts[v]);
        loop {
            let k = self.voff[a.path] as usize + v;
            if self.junc_off[k + 1] > self.junc_off[k] {
                vs[nv] = v;
                nv += 1;
            }
            let on = if a.dir > 0.0 { v + 1 } else { v.wrapping_sub(1) };
            if nv == vs.len() || on >= pts.len() {
                break;
            }
            far += dist(pts[v], pts[on]);
            if far > 32.0 {
                break;
            }
            v = on;
        }
        if !self.plan(a, i, pos, &vs[..nv], true) {
            self.tally.back += 1;
            a.dir = -a.dir;
            a.checked = false;
            if a.turned > 0.0 {
                // Shut in between two roads (a strip of footway on a median): off home as soon as
                // nobody looks, standing about until then.
                if self.hidden(pos) {
                    a.away = true;
                } else {
                    a.mode = STAND;
                    a.why = STAND_PLAIN;
                    a.face = h_yaw(self.heading(a.path, a.seg, a.dir));
                    a.mt = 6.0 + rng(&mut self.seed) * 10.0;
                }
            }
            a.turned = 20.0;
        }
    }

    /// Plan a trip from `pos` to one of the walkways meeting at vertices `vs` of the walker's own,
    /// or (`on`) further along it. False if nothing suitable was found.
    pub(super) fn plan(&mut self, a: &mut Agent, i: usize, pos: P2, vs: &[usize], on: bool) -> bool {
        let Some(st) = self.streets.clone() else { return false };
        let h = self.heading(a.path, a.seg, a.dir);
        let main = self.sided(a.path);
        // which side of their direction of travel they walk on
        let side = if main { (a.lateral * a.dir).signum() } else { 0.0 };
        #[derive(Clone, Copy)]
        struct Cand {
            path: usize,
            v: usize,
            dir: f32,
            side: f32,
            w: f32,
        }
        let mut c = [Cand { path: 0, v: 0, dir: 0.0, side: 0.0, w: 0.0 }; 40];
        let mut n = 0;
        let mut total = 0.0;
        let mut add = |k: Cand| {
            if n < c.len() {
                c[n] = k;
                n += 1;
                total += k.w;
            }
        };
        if on {
            let v = if a.dir > 0.0 { a.seg + 1 } else { a.seg };
            // (from the vertex behind: the free stretch may begin on this very segment)
            let from = if a.dir > 0.0 { v - 1 } else { v + 1 };
            add(Cand { path: a.path, v: from, dir: a.dir, side, w: 4.0 });
        }
        for &v in vs {
            let k = self.voff[a.path] as usize + v;
            for j in self.junc_off[k]..self.junc_off[k + 1] {
                let (q, qv) = self.junc[j as usize];
                let (q, qv) = (q as usize, qv as usize);
                for dir in [1.0f32, -1.0] {
                    let Some(s) = self.seg_from(q, qv, dir) else { continue };
                    let along = dot(self.heading(q, s, dir), h);
                    let w = if along > 0.8 { 3.0 } else if along < -0.6 { 0.1 } else { 1.0 };
                    if self.sided(q) {
                        for sd in [1.0f32, -1.0] {
                            // straight on, people keep to their side
                            add(Cand { path: q, v: qv, dir, side: sd, w: if along > 0.8 && main && sd != side { w * 0.1 } else { w } });
                        }
                    } else {
                        add(Cand { path: q, v: qv, dir, side: 0.0, w });
                    }
                }
            }
        }
        let mut best: Option<(f32, Way, Spot)> = None;
        for _ in 0..n.min(6) {
            // a draw by weight, without putting back
            let mut r = rng(&mut self.seed) * total;
            let Some(k) = (0..n).filter(|&k| c[k].w > 0.0).find(|&k| {
                r -= c[k].w;
                r <= 0.0
            }).or_else(|| (0..n).rev().find(|&k| c[k].w > 0.0)) else { break };
            let q = c[k];
            total -= q.w;
            c[k].w = 0.0;
            let lane = if main { 0.6 * side } else { a.lateral * a.dir };
            let from = if q.path == a.path && on && q.v.abs_diff(if a.dir > 0.0 { a.seg + 1 } else { a.seg }) == 1 && q.dir == a.dir { self.beyond(&st, a, side, lane) } else { self.landing(&st, q.path, q.v, q.dir, q.side, lane) };
            let Some(goal) = from else { continue };
            let mut way = Way::EMPTY;
            let Some(cost) = st.way(pos, goal.p, &mut way) else { continue };
            // (frightened people do not stop for the lights: round the corner, or back)
            let over = way.crossings();
            if a.panic > 0.0 && over > 0 {
                continue;
            }
            if best.as_ref().map_or(true, |b| cost < b.0) {
                best = Some((cost, way, goal));
            }
            let keen = [1.0, 0.7, 0.25, 0.05][over.min(3)];
            if rng(&mut self.seed) < keen {
                best = Some((cost, way, goal));
                break;
            }
        }
        let Some((_, way, goal)) = best else { return false };
        self.tally.trips += 1;
        let yaw = h[0].atan2(h[1]);
        self.trips[i] = Trip { way, goal, pos, yaw, ..Trip::NONE };
        a.mode = TRIP;
        a.checked = false;
        self.next_leg(a, i);
        true
    }

    /// Further along the walker's own walkway, past the roadway their line meets at `a.stop_t`.
    fn beyond(&self, st: &Streets, a: &Agent, side: f32, lane: f32) -> Option<Spot> {
        let len = dist(self.paths[a.path][a.seg], self.paths[a.path][a.seg + 1]).max(0.01);
        // on this same segment, past the roadway
        let mut run = 0.0;
        let mut first = None;
        let mut t = a.stop_t + a.dir * 0.5 / len;
        while (0.0..=1.0).contains(&t) {
            let (p, _) = self.walk_pos(&Agent { t, lateral: a.lat_to, dodge: 0.0, ..*a });
            if st.inside(p) {
                (run, first) = (0.0, None);
            } else {
                first = first.or(Some(Spot { path: a.path, seg: a.seg, t, dir: a.dir, lat: a.lat_to, p }));
                run += 1.0;
                if run >= 5.0 {
                    return first;
                }
            }
            t += a.dir / len;
        }
        let v = if a.dir > 0.0 { a.seg + 1 } else { a.seg };
        self.landing(st, a.path, v, a.dir, side, lane)
    }

    /// Set out on leg `k` of the trip, or end it on the walkway it was planned to.
    fn next_leg(&mut self, a: &mut Agent, i: usize) {
        let Some(st) = self.streets.clone() else { return };
        let mut tr = self.trips[i];
        // (the walk to a crossing's end is the approach to it)
        if tr.k + 1 < tr.way.n && tr.way.cross[tr.k] < 0 && tr.way.cross[tr.k + 1] >= 0 {
            tr.k += 1;
        }
        if tr.k >= tr.way.n {
            let g = tr.goal;
            (a.path, a.seg, a.t, a.dir) = (g.path, g.seg, g.t, g.dir);
            (a.lateral, a.lat_to, a.dodge) = (g.lat, g.lat, 0.0);
            a.mode = WALK;
            a.checked = false;
            a.ease = 3.0;
            return;
        }
        let x = tr.way.cross[tr.k];
        if x < 0 {
            tr.st = GO;
            tr.jay = false;
            tr.to = tr.way.pts[tr.k];
        } else {
            let c = &st.list[(x / 2) as usize];
            tr.st = APPROACH;
            tr.waited = 0.0;
            tr.held = 0.0;
            tr.late = false;
            tr.to = self.spot(&st, i, x, c.e[(x % 2) as usize], c.heading((x % 2) as usize), c.hl);
            tr.jay = c.small() && c.site >= 0 && rng(&mut self.seed) < 0.07;
            tr.react = if c.site >= 0 { 0.2 + rng(&mut self.seed) * 1.1 } else { 0.7 + rng(&mut self.seed) * 1.2 };
        }
        self.trips[i] = tr;
    }

    /// Somewhere behind the kerb to wait, clear of the others there: mostly on the right half
    /// (people keep to the right crossing too), at any depth.
    fn spot(&mut self, st: &Streets, i: usize, x: i32, e: P2, h: P2, hl: f32) -> P2 {
        let mut best = (e, -1.0f32);
        // (company stands beside them: room for them too)
        let mut gaps = [0.0f32; 4];
        let mut n = 1;
        for b in self.agents.iter().filter(|b| b.lead == i as u32 && b.lead != NO_LEAD).take(3) {
            gaps[n] = -b.gap * self.trips[i].goal.dir;
            n += 1;
        }
        for k in 0..12 {
            let right = if rng(&mut self.seed) < 0.75 { 0.15 + rng(&mut self.seed) * (hl - 0.2) } else { -rng(&mut self.seed) * (hl - 0.2) };
            let back = rng(&mut self.seed) * rng(&mut self.seed).max(0.35) * (1.7 + k as f32 * 0.12);
            let p = off(e, h, right, -back);
            if gaps[..n].iter().any(|&g| st.inside(off(p, h, abreast(right, g, hl), 0.0))) {
                continue;
            }
            let mut d = 9.0f32;
            for (j, b) in self.agents.iter().enumerate() {
                if j != i && b.lead != i as u32 && b.mode == TRIP {
                    let t = &self.trips[j];
                    if t.k < t.way.n && t.way.cross[t.k] == x && matches!(t.st, APPROACH | WAIT) {
                        d = gaps[..n].iter().fold(d, |d, &g| d.min(dist(t.to, off(p, h, abreast(right, g, hl), 0.0))));
                    }
                }
            }
            if d > best.1 {
                best = (p, d);
            }
            if d > 0.75 {
                break;
            }
        }
        best.0
    }

    /// Near enough to their spot behind the kerb, and to the paint, to go straight over.
    fn straight_on(&self, st: &Streets, x: i32, tr: &Trip) -> bool {
        let c = &st.list[(x / 2) as usize];
        let h = c.heading((x % 2) as usize);
        dist(tr.pos, tr.to) < 2.6 && dot(sub(tr.pos, c.e[(x % 2) as usize]), [-h[1], h[0]]).abs() < c.hl - 0.3
    }

    /// May someone who walks at `v` m/s step off at crossing `x` (crossing * 2 + side) now?
    fn may_start(&self, st: &Streets, x: i32, v: f32, jay: bool, waited: f32) -> bool {
        let c = &st.list[(x / 2) as usize];
        if c.site >= 0 {
            let left = signal::walk_left(self.clock, c.site, c.group);
            // Time enough at a brisk walk; as the figure turns green everybody goes.
            if left > signal::FLASH && (left > signal::GREEN - 3.0 || left > c.len / (v * 1.3)) {
                return self.gap(st, x, v, 0.0, Trust::Light);
            }
            return jay && waited > 2.0 && left <= 0.0 && self.gap(st, x, v, 3.0, Trust::None);
        }
        self.gap(st, x, v, 1.0, if waited > 8.0 { Trust::Driver } else { Trust::None })
    }

    /// Does the traffic leave time to cross at `v` m/s (`margin` s to spare)? Cars with room to
    /// stop count for nothing where their light is red, or after a long wait at a zebra.
    fn gap(&self, st: &Streets, x: i32, v: f32, margin: f32, trust: Trust) -> bool {
        let c = &st.list[(x / 2) as usize];
        let (e, u) = (c.e[(x % 2) as usize], c.heading((x % 2) as usize));
        let r = [-u[1], u[0]];
        self.cars[..self.ncars * CAR].chunks_exact(CAR).all(|k| {
            let d = sub([k[0], k[1]], e);
            let (across, along) = (dot(d, u), dot(d, r));
            if along.abs() > 60.0 || !(-20.0..c.len + 20.0).contains(&across) {
                return true;
            }
            let (hu, hr) = (dot([k[2], k[3]], u), dot([k[2], k[3]], r));
            // the car's extent along the road and across it, as it stands
            let (el, ew) = (k[6] * hr.abs() + k[5] * hu.abs(), k[6] * hu.abs() + k[5] * hr.abs());
            let clear = along.abs() - el - c.hl;
            if clear < 0.3 {
                // on the crossing: gone first (a standing one is walked round)
                return k[4] < 0.3 || !(-ew..c.len + ew).contains(&across);
            }
            let vr = hr * k[4];
            if vr * along >= 0.0 || vr.abs() < 0.3 {
                return true; // going away, or standing
            }
            let t = clear / vr.abs();
            let at = across + hu * k[4] * t;
            if !(-1.0..c.len + 1.0).contains(&at) {
                return true;
            }
            match trust {
                Trust::None => {}
                Trust::Light => return clear > k[4] * k[4] / 9.0 + 1.0,
                Trust::Driver => return clear > k[4] * k[4] / 5.0 + k[4] * 0.8 + 1.5,
            }
            t > (at + ew + 0.8).min(c.len) / v + margin
        })
    }

    /// One step of a trip. Returns position, heading and whether the legs move.
    pub(super) fn trip(&mut self, a: &mut Agent, i: usize, dt: f32, player: Option<P2>) -> (P2, f32, bool) {
        let Some(st) = self.streets.clone() else {
            a.mode = WALK;
            return (self.trips[i].pos, 0.0, false);
        };
        let mut tr = self.trips[i];
        let run = if a.panic > 0.0 { 3.4 } else if self.jogging(a) { 2.0 } else { 1.0 };
        a.panic = (a.panic - dt).max(0.0);
        let x = tr.way.cross.get(tr.k).copied().unwrap_or(-1);
        let mut v = a.speed * run;
        match tr.st {
            APPROACH | WAIT => {
                let near = dist(tr.pos, tr.to);
                if tr.st == APPROACH && near < 0.12 {
                    tr.st = WAIT;
                }
                if tr.st == WAIT {
                    tr.waited += dt;
                }
                // Those who come up while the figure walks go straight over; at a zebra everybody
                // looks first.
                let c = &st.list[(x / 2) as usize];
                if (tr.st == WAIT || (c.site >= 0 && self.straight_on(&st, x, &tr))) && self.may_start(&st, x, v, tr.jay, tr.waited) {
                    tr.react -= dt;
                    if tr.react <= 0.0 || tr.st == APPROACH {
                        self.start(&st, x, &mut tr, i);
                    }
                }
                if tr.st == WAIT {
                    // facing across, each a little their own way
                    let h = c.heading((x % 2) as usize);
                    let want = h[0].atan2(h[1]) + 0.7 * (((i * 7919) % 101) as f32 / 101.0 - 0.5);
                    let d = (want - tr.yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU) - std::f32::consts::PI;
                    tr.yaw += d * (dt * 4.0).min(1.0);
                    a.pace = 0.0;
                    self.trips[i] = tr;
                    return (tr.pos, tr.yaw, false);
                }
            }
            CROSS => {
                let c = &st.list[(x / 2) as usize];
                let rem = dist(tr.pos, tr.to);
                v *= 1.05;
                if c.site >= 0 {
                    let left = signal::walk_left(self.clock, c.site, c.group);
                    if left > 0.0 {
                        let need = rem / left;
                        v = if left < signal::FLASH { v.max((v * 1.35).min(need * 1.3)).max(need * 1.1) } else { v.max(need * 1.05) };
                    } else if !tr.jay {
                        v = v.max(2.3);
                        if !tr.late && rem > KERB_LEFT {
                            tr.late = true;
                            self.tally.late += 1;
                        }
                    }
                }
                v = v.min((a.speed * run).max(2.6));
            }
            _ => {}
        }
        // Towards the next point, round the player.
        let d = sub(tr.to, tr.pos);
        let l = dot(d, d).sqrt();
        let h = if l > 1e-3 { [d[0] / l, d[1] / l] } else { [tr.yaw.sin(), tr.yaw.cos()] };
        if let Some(pl) = player.filter(|_| !self.player_off) {
            let b = sub(pl, tr.pos);
            let (f, r) = (dot(b, h), -b[0] * h[1] + b[1] * h[0]);
            if (0.0..0.8).contains(&f) && r.abs() < 0.6 && a.panic <= 0.0 {
                v = 0.0; // face to face: a step aside
                let s = if r > 0.0 { -0.8 } else { 0.8 } * dt;
                tr.pos = [tr.pos[0] - h[1] * s, tr.pos[1] + h[0] * s];
            }
        }
        let mut h = h;
        if tr.st == CROSS {
            if let Some((side, still)) = self.car_ahead(tr.pos, h) {
                tr.held += dt;
                if !still {
                    v = 0.0;
                } else {
                    // a car left standing on the crossing: round its nearer end
                    h = side;
                }
            }
        } else if a.panic <= 0.0 && self.car_passing(i, h) {
            v = 0.0;
        }
        let s = (v * dt).min(l);
        tr.pos = [tr.pos[0] + h[0] * s, tr.pos[1] + h[1] * s];
        let want = h[0].atan2(h[1]);
        let turn = (want - tr.yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU) - std::f32::consts::PI;
        tr.yaw += turn * (dt * 7.0).min(1.0);
        a.pace = v;
        let there = l - s < 0.06 && tr.st != APPROACH;
        self.trips[i] = tr;
        let (pos, yaw) = (tr.pos, tr.yaw);
        if there {
            self.trips[i].k += 1;
            self.next_leg(a, i);
        }
        (pos, yaw, v > 0.0)
    }

    /// Step off the kerb: straight over, a little to the right of where they stood.
    fn start(&mut self, st: &Streets, x: i32, tr: &mut Trip, i: usize) {
        let c = &st.list[(x / 2) as usize];
        let side = (x % 2) as usize;
        let h = c.heading(side);
        let r = [-h[1], h[0]];
        let lat = dot(sub(tr.pos, c.e[side]), r).clamp(-c.hl + 0.2, c.hl - 0.2);
        // (with company they go straight: there is room abreast where they stood)
        let lat = if lat < 0.1 && !self.agents.iter().any(|b| b.lead == i as u32) { lat * 0.4 + 0.25 } else { lat };
        tr.to = off(c.e[1 - side], h, lat, 0.15);
        tr.st = CROSS;
        if tr.waited > 0.0 {
            self.tally.waits += 1;
            self.tally.wait_s += tr.waited;
        }
        if c.site < 0 {
            self.tally.zebra += 1;
            return;
        }
        let left = signal::walk_left(self.clock, c.site, c.group);
        if left > signal::FLASH {
            self.tally.green += 1;
        } else if left > 0.0 {
            self.tally.flash += 1;
        } else {
            self.tally.red += 1;
            self.tally.jay += tr.jay as u32;
        }
    }

    /// Off the crossings (round a corner, over the mouth of a drive): is a moving car across the
    /// way of agent `i`, going along `h`, within the next step? They let it go by. Standing cars
    /// do not count: one that has stopped for them must not wait for them to go first.
    pub(super) fn car_passing(&mut self, i: usize, h: P2) -> bool {
        if (self.tick + i as u32) % 4 == 0 {
            let p = [self.out[i * 4], self.out[i * 4 + 1]];
            self.halted[i] = self.cars[..self.ncars * CAR].chunks_exact(CAR).any(|k| {
                let d = sub(p, [k[0], k[1]]);
                if d[0].abs() > 6.0 || d[1].abs() > 6.0 || k[4] < 0.3 {
                    return false;
                }
                // where the car is in a third of a second, and they a step on
                let (f, m) = ([k[2], k[3]], k[4] * 0.3);
                let q = [d[0] + h[0] * 0.6, d[1] + h[1] * 0.6];
                let (l0, w0) = (dot(d, f), dot(d, [f[1], -f[0]]));
                let (l1, w1) = (dot(q, f) - m, dot(q, [f[1], -f[0]]));
                let nearer = w1.abs() < w0.abs() || l1.abs() < l0.abs();
                nearer && w1.abs() < k[5] + 0.3 && l1.abs() < k[6] + 0.3 + m
            });
        }
        self.halted[i]
    }

    /// A car in the way within a step ahead: which way round it leads past its nearer end, and
    /// whether it is standing.
    fn car_ahead(&self, p: P2, h: P2) -> Option<(P2, bool)> {
        for k in self.cars[..self.ncars * CAR].chunks_exact(CAR) {
            let d = sub(p, [k[0], k[1]]);
            if d[0].abs() > 9.0 || d[1].abs() > 9.0 {
                continue;
            }
            let f = [k[2], k[3]];
            let s = [f[1], -f[0]];
            let still = k[4] < 0.3;
            let (reach, pad) = if still { (0.6, 0.35) } else { (1.1 + k[4] * 0.25, 0.45) };
            let q = [d[0] + h[0] * reach, d[1] + h[1] * reach];
            let (l0, w0) = (dot(d, f), dot(d, s));
            let (l1, w1) = (dot(q, f), dot(q, s));
            // (inside the box's shadow already, or about to step into it)
            let hit = |l: f32, w: f32| l.abs() < k[6] + pad && w.abs() < k[5] + pad;
            let ahead = l0 * dot(h, f) + w0 * dot(h, s) < 0.0;
            if ahead && (hit(l1, w1) || hit((l0 + l1) * 0.5, (w0 + w1) * 0.5)) {
                let sg = if l0 >= 0.0 { 1.0 } else { -1.0 };
                return Some(([f[0] * sg, f[1] * sg], still));
            }
        }
        None
    }

    /// Beside a companion who is getting over a street: at their side, waiting and walking as
    /// they do, with a trip of one's own to finish should they part.
    pub(super) fn beside(&mut self, a: &mut Agent, i: usize, l: usize, dt: f32) -> (P2, f32, bool) {
        let la = self.agents[l];
        let lt = self.trips[l];
        let me = self.place_of(i);
        let mut h = [lt.yaw.sin(), lt.yaw.cos()];
        // (the side they will be on where the trip ends; at a crossing the one that is on the paint)
        let mut g = -a.gap * lt.goal.dir;
        let x = lt.way.cross.get(lt.k).copied().unwrap_or(-1);
        // their own spot behind the kerb, or on the far side
        let mut own = lt.to;
        // (three abreast with room on one side only: that one walks a step behind)
        let three = !a.child && self.agents.get(l + 2).is_some_and(|b| b.lead == l as u32 && !b.child);
        let mut back = if lt.st == WAIT { -0.1 } else { 0.0 };
        if let Some(st) = self.streets() {
            if x >= 0 {
                let c = &st.list[(x / 2) as usize];
                let u = c.heading((x % 2) as usize);
                let side = abreast(dot(sub(lt.to, c.e[0]), [-u[1], u[0]]), g, c.hl);
                if side != g && three {
                    back = -0.75;
                }
                g = side;
                let q = off(lt.to, u, g, 0.0);
                if !st.inside(q) {
                    own = q;
                }
                if lt.st != APPROACH {
                    h = u;
                }
            }
            // along the kerb: on the side away from the traffic, or behind them
            if lt.st != CROSS && st.inside(off(lt.pos, h, g, back)) {
                let both = st.inside(off(lt.pos, h, -g, back));
                g = if both { 0.0 } else { -g };
                if three || both {
                    back = -0.75;
                }
            }
        }
        // (the fourth of a party behind the others)
        if !a.child && i == l + 3 {
            back -= 0.95;
        }
        let to = off(lt.pos, h, g, back);
        let d = sub(to, me);
        let gone = dot(d, d).sqrt();
        let s = gone.min((la.pace.max(la.speed * 0.6) + 0.7) * dt);
        let pos = if gone > 1e-4 { [me[0] + d[0] / gone * s, me[1] + d[1] / gone * s] } else { me };
        a.mode = TRIP;
        (a.path, a.seg, a.t, a.dir) = (la.path, la.seg, la.t, la.dir);
        (a.speed, a.panic, a.pace, a.ease, a.look) = (la.speed, la.panic, la.pace, 3.0, 10.0);
        a.checked = false;
        self.trips[i] = Trip { pos, to: own, ..lt };
        let still = gone < 0.1 && lt.st == WAIT;
        let yaw = if still || lt.st != WAIT { lt.yaw } else { d[0].atan2(d[1]) };
        (pos, yaw, !still && (la.pace > 0.0 || gone > 0.1))
    }

    /// Frightened on the way over a street: whoever is not on the roadway turns back, or, with a
    /// street already behind them, runs on to where the trip was to end.
    pub(super) fn flee_trip(&mut self, i: usize) {
        let tr = self.trips[i];
        if tr.st == CROSS {
            return;
        }
        let a = self.agents[i];
        let on = self.streets().is_some_and(|st| st.meets(tr.pos, self.walk_pos(&a).0).is_some() && st.meets(tr.pos, tr.goal.p).is_none());
        let a = &mut self.agents[i];
        if on {
            let g = tr.goal;
            (a.path, a.seg, a.t, a.dir) = (g.path, g.seg, g.t, g.dir);
            (a.lateral, a.lat_to, a.dodge) = (g.lat, g.lat, 0.0);
        }
        a.mode = OUT_DOOR;
        a.mt = 0.0;
        a.spot = tr.pos;
        a.dkind = DOOR_NONE;
        a.checked = false;
    }

    pub(super) fn trip_info(&self, i: usize) -> u8 {
        match self.trips[i].st {
            WAIT => STAND_SIGNAL,
            CROSS => CROSSING,
            _ => 0,
        }
    }

    /// The people on the crossings now, for the traffic: `USER` numbers each in `users`.
    pub(super) fn list_users(&mut self, dt: f32) {
        self.nusers = 0;
        for i in 0..self.agents.len() {
            if self.agents[i].mode != TRIP || self.trips[i].st != CROSS || self.out[i * 4] >= PARKED || self.nusers >= MAX_USERS {
                continue;
            }
            let t = &self.trips[i];
            let v = if dt > 0.0 { self.agents[i].pace } else { 0.0 };
            let u = self.nusers * USER;
            self.users[u..u + USER].copy_from_slice(&[(t.way.cross[t.k] / 2) as f32, self.out[i * 4], self.out[i * 4 + 1], t.yaw.sin() * v, t.yaw.cos() * v]);
            self.nusers += 1;
        }
    }

    /// Debug: how many wait at each crossing end just now, [crossing * 2 + side, x, z] each.
    pub fn waiting(&self) -> Vec<f32> {
        let mut v = Vec::new();
        for (i, a) in self.agents.iter().enumerate() {
            let t = &self.trips[i];
            if a.mode == TRIP && t.st == WAIT && self.out[i * 4] < PARKED {
                v.extend_from_slice(&[t.way.cross[t.k] as f32, self.out[i * 4], self.out[i * 4 + 1]]);
            }
        }
        v
    }
}

/// The side (`g` metres right, or as far left) for someone abreast of a companion who crosses `lat`
/// metres right of the middle: the one that is on the paint, `hl` either way.
fn abreast(lat: f32, g: f32, hl: f32) -> f32 {
    if (lat + g).abs() > hl - 0.1 && (lat - g).abs() < (lat + g).abs() {
        -g
    } else {
        g
    }
}

/// Counted late only with this much of the way still to go (m): off the roadway but for a step.
const KERB_LEFT: f32 = 1.2;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::crossing::tests::junction;

    /// A crowd on the two streets of `junction`, signalled (`site` >= 0) or not.
    fn crowd(site: i32, n: usize) -> Crowd {
        let (m, cw, info) = junction(site);
        let mut c = Crowd::new(&m, n, 77);
        c.set_streets(Streets::new(&m, &cw, &info));
        c
    }

    fn at(c: &Crowd, i: usize) -> P2 {
        [c.out[i * 4], c.out[i * 4 + 1]]
    }

    #[test]
    fn they_wait_behind_the_kerb_and_cross_on_the_walking_figure() {
        let mut c = crowd(0, 60);
        let (mut waited, mut deep) = (0, [f32::MAX, f32::MIN]);
        let mut last: Vec<P2> = (0..60).map(|i| at(&c, i)).collect();
        for k in 0..12000 {
            c.clock = k as f32 * 0.05;
            c.step(0.05, None);
            let w = c.waiting();
            let w: Vec<_> = w.chunks_exact(3).collect();
            for (n, a) in w.iter().enumerate() {
                let i = (0..60).find(|&i| at(&c, i) == [a[1], a[2]]).unwrap();
                let s = c.streets().unwrap();
                assert!(!s.inside([a[1], a[2]]), "waiting on the road at {:?}", at(&c, i));
                let x = a[0] as usize;
                let back = -dot(sub([a[1], a[2]], s.list[x / 2].e[x % 2]), s.list[x / 2].heading(x % 2));
                deep = [deep[0].min(back), deep[1].max(back)];
                assert_eq!(c.info[i] & 7, STAND_SIGNAL);
                waited += 1;
                // not standing in one another (company still coming up may pass by the others)
                for b in w[..n].iter().filter(|b| last.contains(&[a[1], a[2]]) && last.contains(&[b[1], b[2]])) {
                    assert!(dist([a[1], a[2]], [b[1], b[2]]) > 0.25, "two in one place: {i} lead {} pos {:?} {a:?} {b:?}", c.agents[i].lead as i32, c.trips[i].pos);
                }
            }
            last = (0..60).map(|i| at(&c, i)).collect();
        }
        let t = c.tally;
        assert!(t.green > 40, "{t:?}");
        assert!(t.flash == 0 && t.red == t.jay && t.zebra == 0, "{t:?}");
        assert!(t.late * 20 <= t.green, "{t:?}");
        assert!(waited > 1000 && deep[1] - deep[0] > 1.0, "{waited} {deep:?}");
    }

    #[test]
    fn only_a_small_street_is_crossed_on_red() {
        let mut c = crowd(0, 60);
        let mut red = 0;
        for k in 0..12000 {
            c.clock = k as f32 * 0.05;
            let was = c.tally.red;
            c.step(0.05, None);
            red += c.tally.red - was;
            for i in 0..60 {
                let t = c.trips[i];
                if c.agents[i].mode == TRIP && t.jay {
                    assert!(c.streets().unwrap().list[(t.way.cross[t.k] / 2) as usize].small());
                }
            }
        }
        assert!(red > 0 && red == c.tally.jay, "{:?}", c.tally);
    }

    #[test]
    fn caught_by_the_flashing_figure_they_hurry() {
        let mut c = crowd(0, 1);
        let s = c.streets.clone().unwrap();
        // Crossing 0 (14 m, group 0): 5 s of walk time left, 11 m still to go.
        c.clock = signal::CYCLE - signal::YELLOW - signal::ALL_RED - 5.0;
        let left = signal::walk_left(c.clock, 0, 0);
        assert!((2.0..signal::FLASH).contains(&left), "{left}");
        let h = s.list[0].heading(0);
        let mut way = Way::EMPTY;
        s.way(s.list[0].e[0], off(s.list[0].e[1], h, 0.0, 5.0), &mut way).unwrap();
        let k = (0..way.n).find(|&k| way.cross[k] >= 0).unwrap();
        c.agents[0].mode = TRIP;
        c.agents[0].speed = 1.1;
        c.agents[0].runner = false;
        c.trips[0] = Trip { way, k, st: CROSS, pos: off(s.list[0].e[1], h, 0.0, -left * 1.9), to: s.list[0].e[1], ..Trip::NONE };
        c.step(0.05, None);
        assert!(c.agents[0].pace > 1.7, "pace {}", c.agents[0].pace);
        assert!(c.agents[0].pace <= 2.7);
    }

    #[test]
    fn at_a_zebra_they_let_a_car_pass() {
        let mut c = crowd(-1, 1);
        let s = c.streets.clone().unwrap();
        let e = &s.list[0];
        // A car coming down the avenue at 10 m/s, `d` metres short of the crossing.
        let mut car = |d: f32, v: f32| {
            let mid = [(e.e[0][0] + e.e[1][0]) * 0.5, (e.e[0][1] + e.e[1][1]) * 0.5];
            c.cars[..CAR].copy_from_slice(&[mid[0], mid[1] - d, 0.0, 1.0, v, 0.9, 2.2]);
            c.ncars = 1;
            (c.may_start(&s, 0, 1.2, false, 0.0), c.may_start(&s, 0, 1.2, false, 20.0))
        };
        assert_eq!(car(25.0, 10.0), (false, false), "stepped out in front of it");
        assert_eq!(car(45.0, 10.0), (false, true), "after a long wait a driver with room gives way");
        assert_eq!(car(25.0, 0.0), (true, true), "a standing one is no reason to wait");
        assert_eq!(car(-12.0, 10.0), (true, true), "gone past");
    }

    #[test]
    fn a_walker_lets_a_car_go_by_that_cuts_the_corner() {
        for v in [3.0f32, 0.0] {
            let r = crate::data::Road { pts: vec![[0.0, 0.0], [60.0, 0.0]], kind: road::PEDESTRIAN, width: 6.0, name: 0 };
            let m = crate::data::MapData { roads: vec![r], ..Default::default() };
            let mut c = Crowd::new(&m, 1, 3);
            let a = &mut c.agents[0];
            (a.t, a.dir, a.lateral, a.lat_to, a.look, a.speed) = (0.3, 1.0, 0.0, 0.0, 1e9, 1.3);
            c.step(0.0, None);
            // over their way at x = 21, coming down z; or standing beside it
            let mut z = -6.0;
            for _ in 0..900 {
                z += v / 60.0;
                c.cars[..CAR].copy_from_slice(&[21.0, z, 0.0, 1.0, v, 0.9, 2.2]);
                c.ncars = 1;
                c.step(1.0 / 60.0, None);
                let d = [c.out[0] - 21.0, c.out[1] - z];
                assert!(v == 0.0 || d[0].abs() > 0.95 || d[1].abs() > 2.25, "into its side: {d:?}");
            }
            assert!(c.out[0] > 26.0, "still waiting at {}", c.out[0]);
        }
    }

    #[test]
    fn companions_cross_together() {
        let mut c = crowd(0, 2);
        for i in 0..2 {
            c.agents[i].runner = false;
        }
        c.agents[0].lead = NO_LEAD;
        c.agents[1] = Agent { lead: 0, gap: 0.6, ..c.agents[0] };
        c.step(0.0, None);
        let (mut both, mut off_paint) = (0, 0.0f32);
        for k in 0..24000 {
            c.clock = k as f32 * 0.05;
            c.step(0.05, None);
            if c.info[0] & CROSSING != 0 && k > 400 {
                assert!(c.info[1] & CROSSING != 0, "left their companion behind");
                let d = dist(at(&c, 0), at(&c, 1));
                assert!(d < 2.0, "{d} m apart on the crossing");
                let x = c.trips[0].way.cross[c.trips[0].k] / 2;
                let b = &c.streets().unwrap().list[x as usize];
                let q = sub(at(&c, 1), b.e[0]);
                off_paint = off_paint.max((q[0] * b.u[1] - q[1] * b.u[0]).abs() - b.hl);
                both += 1;
            }
        }
        assert!(both > 100, "{both}");
        assert!(off_paint < 0.2, "{off_paint} m beside the paint");
    }

    #[test]
    fn no_turning_on_the_spot_where_there_is_no_way_over() {
        let (m, _, _) = junction(0);
        let mut c = Crowd::new(&m, 20, 5);
        c.set_streets(Streets::new(&m, &[], &[]));
        for _ in 0..6000 {
            c.step(0.05, None);
        }
        // five minutes, twenty people: about once each time they come up to the corner
        assert!(c.tally.back < 160, "{:?}", c.tally);
        assert_eq!(c.tally.green + c.tally.zebra + c.tally.red, 0);
    }
}
