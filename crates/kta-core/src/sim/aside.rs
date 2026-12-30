//! Out of the way of someone running straight at them: whoever is in the player's line takes a
//! quick step to the side, and drifts back once he is past. (The unhurried sidestep of a walker who
//! meets the player face to face is `walk`'s own `dodge`.)

use super::*;

/// Event kind in `Crowd::events`: this agent just jumped aside for the player.
pub const STEPPED_ASIDE: f32 = 2.0;
/// The player is running at this speed or more (m/s; he walks at 1.4).
const RUN: f32 = 2.8;
/// How far they step (m), and how close to his line somebody has to be to bother.
const STEP: f32 = 0.85;
const LINE: f32 = 0.75;

#[derive(Clone, Copy, Default)]
pub(super) struct Aside {
    /// Where they stand besides their place, and where they are going to.
    pub off: P2,
    to: P2,
    /// Seconds before they drift back.
    hold: f32,
}

impl Crowd {
    /// The player's velocity from where he was a step ago (a jump of the position is none).
    pub(super) fn player_moved(&mut self, player: Option<P2>, dt: f32) {
        self.player_v = match (self.player_was, player) {
            (Some(a), Some(b)) if dt > 0.0 && dist(a, b) < 14.0 * dt => [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt],
            _ => [0.0; 2],
        };
        self.player_was = player;
    }

    /// He is somewhere else than among them: his speed is not worked out from the last step.
    pub fn forget_player(&mut self) {
        self.player_was = None;
    }

    /// The place `pos` of agent `i` with the step aside added.
    pub(super) fn step_aside(&mut self, a: &Agent, i: usize, pos: P2, player: Option<P2>, dt: f32) -> P2 {
        let s = self.asides[i];
        let v = self.player_v;
        let sp = (v[0] * v[0] + v[1] * v[1]).sqrt();
        if sp < RUN && s.hold <= 0.0 && s.off == [0.0; 2] {
            return pos;
        }
        let mut s = s;
        s.hold -= dt;
        if let (Some(c), true) = (player, sp >= RUN && s.hold <= 0.0 && self.can_step(a, i)) {
            let h = [v[0] / sp, v[1] / sp];
            let d = [pos[0] + s.off[0] - c[0], pos[1] + s.off[1] - c[1]];
            let (ahead, side) = (d[0] * h[0] + d[1] * h[1], d[0] * -h[1] + d[1] * h[0]);
            // about to be run into: within 0.8 s (they look up late)
            if ahead > 0.2 && ahead < sp * 0.8 && side.abs() < LINE {
                let away = if side.abs() < 0.08 { if i % 2 == 0 { 1.0 } else { -1.0 } } else { side.signum() };
                for sg in [away, -away] {
                    let to = [s.off[0] - h[1] * STEP * sg, s.off[1] + h[0] * STEP * sg];
                    if self.room(a, i, [pos[0] + to[0], pos[1] + to[1]]) {
                        s.to = to;
                        s.hold = 1.1;
                        self.events.extend_from_slice(&[i as f32, STEPPED_ASIDE, pos[0], pos[1]]);
                        break;
                    }
                }
            }
        }
        // a quick step out (about 3 m/s), an easy drift back
        let (to, rate) = if s.hold > 0.0 { (s.to, 3.2) } else { ([0.0; 2], 0.6) };
        let d = [to[0] - s.off[0], to[1] - s.off[1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
        let k = if l > 1e-4 { (rate * dt / l).min(1.0) } else { 1.0 };
        s.off = [s.off[0] + d[0] * k, s.off[1] + d[1] * k];
        if s.hold <= 0.0 && l < 1e-3 {
            s = Aside::default();
        }
        self.asides[i] = s;
        [pos[0] + s.off[0], pos[1] + s.off[1]]
    }

    fn can_step(&self, a: &Agent, i: usize) -> bool {
        matches!(a.mode, WALK | STAND | OUT_DOOR) || a.mode == cross::TRIP || a.mode == bench::REST && self.rest_info(i) == 0
    }

    /// Is `p` a place to step to: off the roads with traffic, and still within the lane walked in
    /// (its walls are close)? Those on a crossing may step about on the road.
    fn room(&self, a: &Agent, i: usize, p: P2) -> bool {
        if !(a.mode == cross::TRIP && self.trip_info(i) == CROSSING) && self.streets().is_some_and(|s| s.inside(p)) {
            return false;
        }
        let w = self.widths[a.path];
        if self.sided[a.path] || a.mode == cross::TRIP {
            return true;
        }
        let pts = &self.paths[a.path];
        let (q, _) = closest_on_segment(p, pts[a.seg], pts[a.seg + 1]);
        dist(p, q) < w + 0.45
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn they_jump_out_of_a_runners_way_and_not_of_a_walkers() {
        for (speed, jumps) in [(5.0f32, true), (1.4, false)] {
            let r = crate::data::Road { pts: vec![[0.0, 0.0], [100.0, 0.0]], kind: road::PEDESTRIAN, width: 8.0, name: 0 };
            let m = MapData { roads: vec![r], ..Default::default() };
            let mut c = Crowd::new(&m, 1, 3);
            {
                let a = &mut c.agents[0];
                (a.t, a.lateral, a.lat_to, a.mode, a.mt, a.why) = (0.5, 0.3, 0.3, STAND, 1e9, STAND_PLAIN);
            }
            c.step(0.0, None);
            let (home, mut near, mut far) = ([c.out[0], c.out[1]], f32::MAX, 0.0f32);
            let mut last = home;
            let mut events = 0;
            for k in 0..400 {
                let pl = [30.0 + k as f32 * speed / 60.0, -0.1];
                c.step(1.0 / 60.0, Some(pl));
                let p = [c.out[0], c.out[1]];
                assert!(dist(p, last) < 0.07, "a leap, not a step");
                last = p;
                near = near.min(dist(p, pl));
                far = far.max(dist(p, home));
                events += c.events.drain(..).as_slice().chunks_exact(4).filter(|e| e[1] == STEPPED_ASIDE).count();
            }
            assert_eq!(events, jumps as usize);
            if jumps {
                assert!(near > 0.75, "run into ({near} m)");
                assert!(far < 1.0 && dist(last, home) < 0.05, "back in place: {far} {last:?}");
            } else {
                assert_eq!(far, 0.0);
            }
        }
    }
}
