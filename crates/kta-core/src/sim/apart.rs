//! People keep a body's width from one another, go round what stands on the pavement, and use the
//! whole of a wide pavement or an open square. Each walks a line of his own along a path (`walk`);
//! without this they came together in files where the map has one narrow footway across a square,
//! walked through each other where two lines met and through the benches beside them.
use super::*;

/// Centres of two people are kept this far apart (m), and how far anyone goes out of his line for it.
const SPACE: f32 = 0.66;
const MOST: f32 = 1.25;
/// Somebody coming towards one, or dawdling before one, is seen this far off (m).
const AHEAD: f32 = 2.6;
/// Looked after this near the player (m).
const NEAR: f32 = 75.0;
/// How far out beyond a path's own width they spread where nothing stands there (m): a pavement beside a
/// street, a footway, and a footway over one of the squares below.
const PAVEMENT: f32 = 3.5;
const FOOT: f32 = 2.2;
const SQUARE: f32 = 7.0;
/// Open squares people cross anywhere (x0, z0, x1, z1): 서울역 광장, 서울광장, 광화문광장.
const SQUARES: &[[f32; 4]] = &[[4078.0, 175.0, 4103.0, 312.0], [4530.0, -960.0, 4660.0, -850.0], [4452.0, -1740.0, 4500.0, -1290.0]];

/// Room beyond the width of each path (flattened: `voff[path] + seg`), right and left, in tenths of a metre.
#[derive(Default)]
pub(super) struct Room(Vec<[u8; 2]>);

impl Crowd {
    /// Measures the room beside every walkway against the walls and what stands in the street.
    pub fn find_room(&mut self, m: &MapData, grid: &SegGrid) {
        let n: usize = self.paths.iter().map(|p| p.len()).sum();
        self.room = Room(vec![[0; 2]; n]);
        for p in 0..self.low_from.min(self.paths.len()) {
            let main = matches!(self.kinds[p], road::PRIMARY | road::SECONDARY | road::TERTIARY);
            if !main && !matches!(self.kinds[p], road::FOOTWAY | road::PEDESTRIAN) {
                continue;
            }
            // (on a bridge or a ramp there is the railing)
            if m.levels.as_ref().is_some_and(|l| l.prof[self.roads[p] as usize].is_some()) {
                continue;
            }
            for s in 0..self.paths[p].len() - 1 {
                for (side, sd) in [1.0f32, -1.0].into_iter().enumerate() {
                    if self.right_only[p] != 0 && self.right_only[p] as f32 != sd {
                        continue;
                    }
                    self.room.0[self.voff[p] as usize + s][side] = (self.measure(m, grid, p, s, sd, main) * 10.0) as u8;
                }
            }
        }
    }

    fn measure(&self, m: &MapData, grid: &SegGrid, p: usize, s: usize, sd: f32, main: bool) -> f32 {
        let (a, b) = (self.paths[p][s], self.paths[p][s + 1]);
        let len = dist(a, b).max(0.01);
        let (d, w) = ([(b[0] - a[0]) / len, (b[1] - a[1]) / len], self.widths[p]);
        let nr = [d[1] * sd, -d[0] * sd];
        let k = (len / 3.0).ceil().clamp(1.0, 40.0) as usize;
        let mut room = if main { PAVEMENT } else { FOOT };
        if !main && SQUARES.iter().any(|q| [a, b].iter().all(|p| p[0] > q[0] && p[0] < q[2] && p[1] > q[1] && p[1] < q[3])) {
            room = SQUARE;
        }
        for i in 0..=k {
            let c = [a[0] + d[0] * len * i as f32 / k as f32, a[1] + d[1] * len * i as f32 / k as f32];
            let mut e = 0.0;
            while e < room {
                let q = [c[0] + nr[0] * (w + e + 0.5), c[1] + nr[1] * (w + e + 0.5)];
                if grid.deepest(q, 0.7).is_some_and(|h| h.1 > 0.0) || self.streets().is_some_and(|s| s.inside(q) || s.near(q, 0.6)) || m.streams.as_ref().is_some_and(|c| c.in_opening(q, -1.0)) {
                    break;
                }
                e += 0.5;
            }
            room = room.min(e);
            if room <= 0.0 {
                return 0.0;
            }
        }
        room
    }

    /// Nobody spreads to where these boxes stand (`World::add_obstacles`).
    pub fn keep_clear(&mut self, boxes: &[([P2; 4], f32)]) {
        if self.room.0.is_empty() {
            return;
        }
        for (q, _) in boxes {
            let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
            let (x, z) = scell(c);
            for i in -1..=1 {
                for j in -1..=1 {
                    for &(p, s) in self.sgrid.get(&(x + i, z + j)).map_or(&[][..], |v| v) {
                        let (p, s) = (p as usize, s as usize);
                        let k = self.voff[p] as usize + s;
                        if self.room.0[k] == [0; 2] {
                            continue;
                        }
                        let (a, b) = (self.paths[p][s], self.paths[p][s + 1]);
                        let len = dist(a, b).max(0.01);
                        let d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
                        let at = |v: P2| ((v[0] - a[0]) * d[0] + (v[1] - a[1]) * d[1], (v[0] - a[0]) * d[1] - (v[1] - a[1]) * d[0]);
                        let c4 = q.map(at);
                        if c4.iter().all(|v| v.0 < -0.5) || c4.iter().all(|v| v.0 > len + 0.5) {
                            continue;
                        }
                        for (side, sd) in [1.0f32, -1.0].into_iter().enumerate() {
                            // (what lies on the line itself is gone round, below)
                            let near = c4.iter().map(|v| v.1 * sd).fold(f32::MAX, f32::min) - self.widths[p] - 0.5;
                            let far = c4.iter().map(|v| v.1 * sd).fold(f32::MIN, f32::max);
                            if far > self.widths[p] {
                                let r = (near.max(0.0) * 10.0) as u8;
                                self.room.0[k][side] = self.room.0[k][side].min(r);
                            }
                        }
                    }
                }
            }
        }
    }

    /// How far out of his path's own width someone walks: his share (`line`) of the room there, drawn in in
    /// time before it ends.
    pub(super) fn spread(&self, a: &Agent) -> f32 {
        let least = self.outer[a.path] * a.line;
        if !self.spaced {
            return least;
        }
        let Some(here) = self.room.0.get(self.voff[a.path] as usize + a.seg) else { return least };
        let side = (a.lat_to < 0.0) as usize;
        let len = dist(self.paths[a.path][a.seg], self.paths[a.path][a.seg + 1]);
        let (left, next) = if a.dir > 0.0 { ((1.0 - a.t) * len, a.seg + 1) } else { (a.t * len, a.seg.wrapping_sub(1)) };
        let on = if next < self.paths[a.path].len() - 1 { self.room.0[self.voff[a.path] as usize + next][side] as f32 * 0.1 } else { 0.0 };
        ((here[side] as f32 * 0.1).min(on + left.max(0.0) * 0.38) * a.line).max(least)
    }

    /// The room there is beside the width of his path, on his side (m).
    pub(super) fn room_at(&self, a: &Agent) -> f32 {
        let r = self.room.0.get(self.voff[a.path] as usize + a.seg).map_or(0.0, |r| r[(a.lat_to < 0.0) as usize] as f32 * 0.1);
        r.max(self.outer[a.path])
    }

    /// After `step`: those near the player are moved off one another, and off what stands in their way.
    pub fn keep_apart(&mut self, dt: f32, player: P2, grid: &SegGrid) {
        if !self.spaced {
            return;
        }
        let n = self.active.min(self.agents.len());
        self.apart.resize(self.agents.len(), [0.0; 2]);
        let mut near: Vec<u32> = Vec::new();
        for i in 0..n {
            let p = [self.out[i * 4], self.out[i * 4 + 1]];
            if p[0] < PARKED && (p[0] - player[0]).abs() < NEAR && (p[1] - player[1]).abs() < NEAR {
                near.push(i as u32);
            } else {
                self.apart[i] = [0.0; 2];
            }
        }
        // where each stands now, last step's shift with him
        let at: Vec<P2> = near.iter().map(|&i| { let i = i as usize; [self.out[i * 4] + self.apart[i][0], self.out[i * 4 + 1] + self.apart[i][1]] }).collect();
        // (the way each goes, as long as his speed: nothing for who stands)
        let heads: Vec<P2> = near.iter().map(|&i| { let (s, c) = self.out[i as usize * 4 + 2].sin_cos(); let v = (self.agents[i as usize].pace).min(1.0); [s * v, c * v] }).collect();
        let cell = |p: P2| ((p[0] / AHEAD).floor() as i32, (p[1] / AHEAD).floor() as i32);
        let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (k, p) in at.iter().enumerate() {
            cells.entry(cell(*p)).or_default().push(k as u32);
        }
        // (one floor over another: a storey's people are not in the way of the next one's)
        let high: Vec<f32> = near.iter().map(|&i| self.aloft(i as usize).unwrap_or(-99.0)).collect();
        for (k, &i) in near.iter().enumerate() {
            let i = i as usize;
            let a = self.agents[i];
            let mut push = [0.0f32; 2];
            // (who sits, goes through a door or is being led stays in place; a company's places are their own)
            let still = !matches!(a.mode, WALK | STAND | cross::TRIP);
            if !still {
                let (cx, cz) = cell(at[k]);
                for dx in -1..=1 {
                    for dz in -1..=1 {
                        for &o in cells.get(&(cx + dx, cz + dz)).map_or(&[][..], |v| v) {
                            let (o, j) = (o as usize, near[o as usize] as usize);
                            if o == k || (high[k] - high[o]).abs() > 1.6 {
                                continue;
                            }
                            let b = &self.agents[j];
                            // (friends walk closer than strangers)
                            let with = a.lead == j as u32 || b.lead == i as u32 || a.lead != NO_LEAD && a.lead == b.lead;
                            let space = if with { 0.5 } else { SPACE };
                            let d = [at[k][0] - at[o][0], at[k][1] - at[o][1]];
                            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
                            if l >= space {
                                // on my line and nearer every step: to the side of him one is on already, else to the right
                                let h = heads[k];
                                let (on, lat) = (-(d[0] * h[0] + d[1] * h[1]), -d[0] * h[1] + d[1] * h[0]);
                                let closing = h[0] * (h[0] - heads[o][0]) + h[1] * (h[1] - heads[o][1]);
                                if !with && on > 0.0 && on < AHEAD && lat.abs() < space && a.pace > 0.3 && closing > 0.25 {
                                    let sg = if lat.abs() < 0.06 { 1.0 } else { lat.signum() };
                                    let f = (space - lat.abs() + 0.08) * (1.0 - 0.6 * on / AHEAD) * 0.6;
                                    push[0] -= h[1] * sg * f;
                                    push[1] += h[0] * sg * f;
                                }
                                continue;
                            }
                            // (in the very same place: each to his own side)
                            let u = if l > 0.02 { [d[0] / l, d[1] / l] } else { let t = i as f32 * 2.4; [t.cos(), t.sin()] };
                            let f = (space - l) * 0.5;
                            push[0] += u[0] * f;
                            push[1] += u[1] * f;
                        }
                    }
                }
                if let Some((_, deep, nr)) = grid.deepest(at[k], BODY_R + 0.06).filter(|_| !self.up(a.path)) {
                    push[0] += nr[0] * deep;
                    push[1] += nr[1] * deep;
                }
            }
            let mut s = self.apart[i];
            let pl = (push[0] * push[0] + push[1] * push[1]).sqrt();
            if pl > 1e-4 {
                // (a side step, not a slide: at most 0.9 m/s)
                let v = (pl * 6.0).min(0.9) * dt / pl;
                s = [s[0] + push[0] * v, s[1] + push[1] * v];
            } else {
                let back = (1.0 - 0.45 * dt).max(0.0);
                s = [s[0] * back, s[1] * back];
            }
            let l = (s[0] * s[0] + s[1] * s[1]).sqrt();
            if l > MOST {
                s = [s[0] * MOST / l, s[1] * MOST / l];
            }
            let p = [self.out[i * 4], self.out[i * 4 + 1]];
            // never out onto the street for it
            if s != [0.0; 2] && a.mode != cross::TRIP && self.streets().is_some_and(|t| t.inside([p[0] + s[0], p[1] + s[1]]) && !t.inside(p)) {
                s = self.apart[i].map(|v| v * 0.9);
                if self.streets().is_some_and(|t| t.inside([p[0] + s[0], p[1] + s[1]])) {
                    s = [0.0; 2];
                }
            }
            self.apart[i] = s;
        }
        for &i in &near {
            let i = i as usize;
            self.out[i * 4] += self.apart[i][0];
            self.out[i * 4 + 1] += self.apart[i][1];
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn foot(w: f32) -> MapData {
        MapData { roads: vec![crate::data::Road { pts: vec![[0.0, 0.0], [60.0, 0.0]], kind: road::FOOTWAY, width: w, name: 0 }], ..Default::default() }
    }

    #[test]
    fn two_who_meet_pass_each_other() {
        let m = foot(2.5);
        let grid = SegGrid::from_segments(&[], &[], 8.0);
        let mut c = Crowd::new(&m, 2, 5);
        for (i, (t, d)) in [(0.3, 1.0), (0.7, -1.0)].into_iter().enumerate() {
            let a = &mut c.agents[i];
            (a.t, a.dir, a.lateral, a.lat_to, a.look, a.lead, a.runner) = (t, d, 0.0, 0.0, 1e9, NO_LEAD, false);
        }
        let mut near = f32::MAX;
        for _ in 0..60 * 20 {
            c.step(1.0 / 60.0, Some([30.0, 20.0]));
            c.keep_apart(1.0 / 60.0, [30.0, 20.0], &grid);
            near = near.min(dist([c.out[0], c.out[1]], [c.out[4], c.out[5]]));
        }
        assert!(near > 0.3 && near < 3.0, "{near}");
    }

    #[test]
    fn a_square_is_crossed_over_its_width_and_a_lane_between_walls_is_not() {
        for (walls, wide) in [(false, true), (true, false)] {
            let m = foot(2.5);
            let segs: Vec<[P2; 2]> = if walls { vec![[[-5.0, 1.6], [65.0, 1.6]], [[-5.0, -1.6], [65.0, -1.6]]] } else { vec![] };
            let h = vec![9.0; segs.len()];
            let grid = SegGrid::from_segments(&segs, &h, 8.0);
            let mut c = Crowd::new(&m, 60, 5);
            c.find_room(&m, &grid);
            let mut far = 0.0f32;
            for _ in 0..60 * 30 {
                c.step(1.0 / 60.0, None);
                far = c.out.chunks_exact(4).filter(|o| o[0] > 15.0 && o[0] < 45.0).map(|o| o[1].abs()).fold(far, f32::max);
            }
            assert_eq!(far > 1.7, wide, "{far}");
        }
    }
}
