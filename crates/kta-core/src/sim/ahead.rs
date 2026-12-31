//! People ahead of the player. Whoever falls far behind is put back where nobody sees (`respawn`),
//! which is beside and behind him: on foot along a shopping street he would only ever meet the few
//! who happen to come towards him. So some of those out of sight come out of the shops ahead, a
//! party at a time, while the street there has fewer people than its shops would bring.
use super::*;

/// Seconds between two parties coming out.
const EVERY: f32 = 0.6;
/// How far ahead (m), and the share of a street's people within `ROUND` m of a door.
const FROM: f32 = 28.0;
const TO: f32 = 130.0;
const ROUND: f32 = 25.0;
const SHARE: f32 = 1.0 / 24.0;

impl Crowd {
    /// Whether the player is somewhere else at once (a start, a jump, a ride): nobody has seen
    /// that street yet, so it may fill all round, not only out of his sight.
    pub(super) fn new_scene(&mut self, player: Option<P2>) -> bool {
        let new = match (self.eye_was, player) {
            (Some(a), Some(b)) => dist(a, b) > 40.0,
            (None, Some(_)) => true,
            _ => false,
        };
        self.eye_was = player;
        new
    }

    /// Now and then a party from out of sight comes out of a shop ahead.
    pub(super) fn fill_ahead(&mut self, dt: f32) {
        self.fill_t -= dt;
        let Some((c, f)) = self.view else { return };
        if self.fill_t > 0.0 || self.doors.is_empty() || self.active == 0 {
            return;
        }
        self.fill_t = EVERY / self.press * (0.5 + rng(&mut self.seed));
        // Who: walking, unseen, with everybody they are out with.
        let Some(i) = (0..12).find_map(|_| {
            let i = ((rng(&mut self.seed) * self.active as f32) as usize).min(self.active - 1);
            (self.agents[i].lead == NO_LEAD && !self.agents[i].runner && self.unseen(i, c)).then_some(i)
        }) else {
            return;
        };
        let with: Vec<usize> = (0..self.agents.len()).filter(|&j| j != i && self.agents[j].lead == i as u32).collect();
        if with.iter().any(|&j| j < self.active && !self.unseen(j, c)) {
            return;
        }
        // Where: a shop door ahead with few people about for a street like that.
        for _ in 0..8 {
            let r = (FROM * FROM + rng(&mut self.seed) * (TO * TO - FROM * FROM)).sqrt();
            let (sn, cs) = ((rng(&mut self.seed) - 0.5) * 1.8).sin_cos();
            let q = [c[0] + (f[0] * cs - f[1] * sn) * r, c[1] + (f[0] * sn + f[1] * cs) * r];
            let Some(l) = self.dgrid.get(&dcell(q)) else { continue };
            let k = l[((rng(&mut self.seed) * l.len() as f32) as usize).min(l.len() - 1)];
            let d = self.doors[k as usize];
            if d.kind != DOOR_SHOP || dist(d.p, c) < FROM {
                continue;
            }
            let near = (0..self.agents.len()).filter(|&j| dist([self.out[j * 4], self.out[j * 4 + 1]], d.p) < ROUND).count();
            if near as f32 >= self.pull(d.p) * self.active as f32 * SHARE * self.press {
                continue;
            }
            let Some((p, g, t)) = self.walkway_at(d.p, 7.0) else { continue };
            self.place(i, p, g, t);
            let on = self.walk_pos(&self.agents[i]).0;
            let wait = rng(&mut self.seed);
            if self.streets().is_some_and(|s| s.meets(on, d.p).is_some()) {
                // (stays away: put back out of sight as usual)
                self.agents[i].away = true;
                return;
            }
            let a = self.agents[i];
            for (n, &j) in std::iter::once(&i).chain(&with).enumerate() {
                let b = &mut self.agents[j];
                if n > 0 {
                    (b.path, b.seg, b.t, b.dir, b.lateral, b.lat_to, b.dodge, b.panic, b.away, b.checked) = (p, g, t, a.dir, a.lateral, a.lat_to, 0.0, 0.0, false, false);
                }
                (b.mode, b.dkind, b.spot, b.mt) = (INSIDE, DOOR_SHOP, d.p, wait + 0.6 * n as f32);
                (self.out[j * 4], self.out[j * 4 + 1]) = (PARKED, PARKED);
            }
            return;
        }
    }

    fn unseen(&self, i: usize, c: P2) -> bool {
        let (a, p) = (&self.agents[i], [self.out[i * 4], self.out[i * 4 + 1]]);
        matches!(a.mode, WALK | STAND) && !a.away && !a.held && a.park <= 0.0 && p[0] < PARKED && dist(p, c) > 60.0 && self.hidden(p)
    }

    /// The pavement or walkway nearest to `p`, within `r` m: path, segment, how far along it.
    fn walkway_at(&self, p: P2, r: f32) -> Option<(usize, usize, f32)> {
        let (cx, cz) = scell(p);
        let mut best: Option<(f32, usize, usize, f32)> = None;
        for (dx, dz) in (-1..=1).flat_map(|x| (-1..=1).map(move |z| (x, z))) {
            for &(k, g) in self.sgrid.get(&(cx + dx, cz + dz)).into_iter().flatten() {
                let pts = &self.paths[k as usize];
                let (q, t) = closest_on_segment(p, pts[g as usize], pts[g as usize + 1]);
                let d = (dist(q, p) - self.widths[k as usize]).max(0.0);
                if d < best.map_or(r, |b| b.0) {
                    best = Some((d, k as usize, g as usize, t));
                }
            }
        }
        best.map(|b| (b.1, b.2, b.3))
    }
}
