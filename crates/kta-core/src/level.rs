//! Which level something stands on: the street, a station (or another room under or over it), or a
//! road off the ground. At one (x, z) there can be several floors; every question here takes the
//! height as well, and answers for whoever is there, not for where the player happens to be.
//! The game asks these through web/src/play/level.ts.
use crate::geom::{closest_on_segment, dist2, point_in_polygon, P2};
use crate::sim::BODY_R;
use crate::subway::{Underground, ENT_OPEN_LEN, EXIT_STAIR};
use crate::World;

/// The street (pavements, carriageways, squares).
pub const STREET: u8 = 0;
/// A station, a passage, a street stair, an elevated station, a room under a building.
pub const STATION: u8 = 1;
/// A ramp, a deck, a cutting, a tunnel (crate::roadlevel), a stream's bed or banks (crate::channel).
pub const DECK: u8 = 2;

/// A floor this far over the feet is still stepped on to (m).
const REACH: f32 = 0.6;
/// The street stair's flight is stepped on to when it is this near the walker's own height (m).
const STEP_ON: f32 = 0.65;

impl Underground {
    /// The street stair a walker at `p`, feet at `y`, goes on to: the flight at his height there,
    /// or, over the open hole of an entrance (no street under him), the flight below.
    /// A flight passing over or far under him is none of his.
    pub fn stair_entry(&self, p: P2, y: f32) -> Option<f32> {
        let mut near: Option<f32> = None;
        let mut hole = None;
        for (_, s) in self.here(p).filter(|(_, s)| s.kind == EXIT_STAIR && s.contains(p, 0.0)) {
            let f = s.floor(p);
            if (f - y).abs() < STEP_ON && near.map_or(true, |b| (f - y).abs() < (b - y).abs()) {
                near = Some(f);
            }
            if s.open_start && s.y1 < s.y0 && f < y && s.local(p)[1] < -s.hz + ENT_OPEN_LEN {
                hole = Some(f);
            }
        }
        near.or(hole).or_else(|| self.pit_floor(p).filter(|f| *f < y))
    }

    /// The floor of an exit that opens on a road off the ground, for a walker at `p` on that road
    /// with his feet at `y`.
    pub fn road_entry(&self, p: P2, y: f32) -> Option<f32> {
        self.road_doors.iter().find_map(|d| {
            let s = &self.spaces[d.space];
            let f = s.floor(p);
            ((f - y).abs() < STEP_ON && s.contains(p, 0.0)).then_some(f)
        })
    }

    /// `p`, at height `y`, is just outside the open end of such an exit.
    pub fn at_road_door(&self, p: P2, y: f32) -> bool {
        self.road_doors.iter().any(|d| {
            let q = [p[0] - d.at[0], p[1] - d.at[1]];
            let (t, u) = (q[0] * d.out[0] + q[1] * d.out[1], q[1] * d.out[0] - q[0] * d.out[1]);
            (y - d.y).abs() < STEP_ON && t > -0.1 && t < 1.5 && u.abs() < d.half + 0.3
        })
    }

    /// The height street stair `i` opens at: 0, but for one on to a road off the ground.
    pub fn exit_level(&self, i: usize) -> f32 {
        self.road_doors.iter().find(|d| d.exit == i).map_or(0.0, |d| d.y)
    }

    /// The floor under an opening in the pavement beyond the flight it starts (`pits`).
    fn pit_floor(&self, p: P2) -> Option<f32> {
        self.pits.iter().any(|h| h.contains(p, 0.0)).then(|| self.here(p).filter(|(_, s)| matches!(s.kind, EXIT_STAIR | crate::subway::CORRIDOR) && s.contains(p, 0.0)).map(|(_, s)| s.floor(p)).filter(|f| *f < 0.0).fold(None, |m: Option<f32>, f| Some(m.map_or(f, |m| m.max(f))))).flatten()
    }
}

impl World {
    /// The highest floor at `p` not over the feet of something at height `y` (what it stands on or
    /// would land on), and its level. With no floor under it (under the lowest one) the nearest above.
    pub fn floor_under(&self, p: P2, y: f32) -> (f32, u8) {
        let mut best: Option<(f32, u8)> = None;
        let mut above: Option<(f32, u8)> = None;
        let mut put = |f: f32, k: u8| {
            if f <= y + REACH {
                if best.map_or(true, |b| f > b.0) {
                    best = Some((f, k));
                }
            } else if above.map_or(true, |b| f < b.0) {
                above = Some((f, k));
            }
        };
        let mut hole = false;
        if self.under_enabled {
            hole |= self.under.pit_floor(p).is_some();
            for (_, s) in self.under.here(p).filter(|(_, s)| s.contains(p, 0.0)) {
                let f = s.floor(p);
                hole |= s.kind == EXIT_STAIR && s.open_start && s.y1 < s.y0 && s.local(p)[1] < -s.hz + ENT_OPEN_LEN;
                // (a shaft down from an elevated station, subway.rs F_PORTAL: until its roof is under it)
                hole |= s.kind != EXIT_STAIR && s.y0.min(s.y1) < -1.0 && s.y0.max(s.y1).abs() < 0.05 && f > -s.clear;
                // (not where a stair well or a flight takes the floor away)
                if self.under.floor(p, f).is_some_and(|g| (g - f).abs() < 0.05) {
                    put(f, STATION);
                }
            }
        }
        if let Some(c) = &self.map.streams {
            // a stream's channel: its bed, and no street where it is open
            if let Some(b) = c.bed(p, self.map.land.as_deref()).filter(|b| *b < -0.14 && !self.in_shaft(p, *b)) {
                put(b, DECK);
            }
            hole |= c.void(p);
        }
        if !hole {
            put(self.ground_height(p), STREET);
        }
        if let Some(l) = self.map.levels.as_ref() {
            for w in l.near(p) {
                let h = l.height_on(w as usize, p) + 0.07;
                if let Some(s) = self.level_y(p, h, 0.05).filter(|s| s.abs() > 0.14) {
                    put(s, DECK);
                }
            }
        }
        best.or(above).unwrap_or((0.0, STREET))
    }

    /// Inside a station's shaft or room that passes height `y` at `p` (a stream's bed is not there).
    fn in_shaft(&self, p: P2, y: f32) -> bool {
        self.under_enabled && self.under.spaces.iter().any(|s| s.contains(p, 0.0) && s.floor(p) < y + 0.6 && y < s.floor(p) + s.clear)
    }

    /// Where a body of radius `r` whose feet are at `y` stands: pushed out of the walls of its own
    /// level, the floor there and the level: (x, z, floor, level).
    pub fn stand(&self, p: P2, y: f32, r: f32) -> (P2, f32, u8) {
        let (f, k) = self.floor_under(p, y);
        // (a fall of its own keeps the walls of the height it is at)
        let at = if (f - y).abs() < 1.5 { f } else { y };
        let mut q = p;
        match k {
            STATION => self.under.grid(at).resolve(&mut q, r.min(0.95)),
            DECK => self.off_grid(p, at).resolve(&mut q, r),
            _ => self.grid.resolve(&mut q, r),
        }
        if q == p {
            return (p, f, k);
        }
        let (g, n) = self.floor_under(q, f);
        // Pushed on to nothing at that height: left where it was.
        if (g - f).abs() > 1.0 { (p, f, k) } else { (q, g, n) }
    }

    /// Can one walk from the open end of street stair `i` (`Underground::exit_paths`) to the pavement:
    /// no building's wall in its mouth, and from a step inside it a way as wide as a walker, past
    /// everything that stands in the street, to a street's side 12 m off (or 60 m off anywhere), out of doors,
    /// and never on railway land; nor may a building stand on any part of a planned one.
    pub fn exit_opens(&self, i: usize) -> bool {
        use crate::data::{road, ONEWAY};
        const G: f32 = 0.15;
        const FAR: f32 = 60.0;
        let path = &self.under.exit_paths[i];
        let o = path[0];
        let l = dist2(o, path[1]).sqrt().max(1e-3);
        let d = [(path[1][0] - o[0]) / l, (path[1][1] - o[1]) / l];
        // (t: in from the open end, u: across it)
        let at = |t: f32, u: f32| [o[0] + d[0] * t + d[1] * u, o[1] + d[1] * t - d[0] * u];
        if let Some(d) = self.under.road_doors.iter().find(|d| d.exit == i) {
            // (on to a road off the ground: from the door along that road, between its walls)
            let free = |k: (i32, i32), y: f32| {
                let p = at(k.0 as f32 * G, k.1 as f32 * G);
                let f = self.level_y(p, y, 0.6).or_else(|| self.under.floor(p, y).filter(|_| k.0 >= -4))?;
                let mut q = p;
                self.off_grid(p, y).resolve(&mut q, BODY_R);
                (dist2(p, q) < 0.02 * 0.02).then_some(f)
            };
            let mut seen: std::collections::HashSet<(i32, i32)> = [(2, 0)].into();
            let mut queue: std::collections::VecDeque<((i32, i32), f32)> = [((2, 0), d.y)].into();
            while let Some((k, y)) = queue.pop_front() {
                if dist2(at(k.0 as f32 * G, k.1 as f32 * G), o) > 12.0 * 12.0 {
                    return true;
                }
                for (a, b) in [(1, 0), (-1, 0), (0, 1), (0, -1)] {
                    let n = (k.0 + a, k.1 + b);
                    if !seen.contains(&n) {
                        if let Some(f) = free(n, y) {
                            seen.insert(n);
                            queue.push_back((n, f));
                        }
                    }
                }
            }
            return false;
        }
        // (a planned exit may have rails between its lanes: one lane free will do)
        let lanes = (self.exit_reach(i) / G) as i32;
        if (-lanes..=lanes).all(|u| (-6..=2).any(|k| { let p = at(k as f32 * G, u as f32 * G); self.contact_at(p[0], p[1], BODY_R)[0] == crate::contact::WALL as f32 })) {
            return false;
        }
        if self.exit_built_over(i) {
            return false;
        }
        let near: Vec<(P2, P2, f32)> = (0..self.map.roads.len())
            .filter(|&r| self.map.ext(r).layer == 0)
            .flat_map(|r| {
                let q = &self.map.roads[r];
                let half = if matches!(q.kind & !ONEWAY, road::PEDESTRIAN | road::FOOTWAY) { 1.0 } else { q.width * 0.5 + 3.0 };
                q.pts.windows(2).map(move |s| (s[0], s[1], half))
            })
            .filter(|s| dist2(closest_on_segment(o, s.0, s.1).0, o) < (FAR + 20.0) * (FAR + 20.0))
            .collect();
        // Railway land: the beds up to their fences, and the strip between two tracks. Nobody gets
        // to the street along or over it, but at a level crossing.
        let mut beds: Vec<(P2, P2, f32)> = Vec::new();
        if let Some(rail) = &self.levels.rail {
            for (t, y) in self.map.tracks.iter().zip(&rail.ys) {
                beds.extend(t.pts.windows(2).zip(y.windows(2)).filter(|(s, y)| y[0].min(y[1]) < 3.0 && dist2(closest_on_segment(o, s[0], s[1]).0, o) < (FAR + 20.0) * (FAR + 20.0)).map(|(s, _)| (s[0], s[1], t.width * 0.5 + 1.0)));
            }
        }
        // (a street that passes under the tracks is a way, its pavements 4 m to either side with it)
        let mut under: Vec<P2> = Vec::new();
        for (sp, t) in self.levels.rail.iter().flat_map(|r| &r.spans).filter(|s| !s.level).filter_map(|s| Some((s, self.map.tracks.get(s.track as usize)?))) {
            let mut along = 0.0;
            for q in t.pts.windows(2) {
                let l = dist2(q[0], q[1]).sqrt().max(1e-3);
                under.extend((0..=l as i32).map(|k| k as f32).filter(|k| (sp.s0 - 4.0..=sp.s1 + 4.0).contains(&(along + k))).map(|k| [q[0][0] + (q[1][0] - q[0][0]) * k / l, q[0][1] + (q[1][1] - q[0][1]) * k / l]));
                along += l;
            }
        }
        under.retain(|p| dist2(*p, o) < (FAR + 20.0) * (FAR + 20.0));
        let xings: Vec<P2> = self.map.xings.iter().map(|x| [x.x, x.z]).filter(|x| dist2(*x, o) < (FAR + 20.0) * (FAR + 20.0)).collect();
        let on_rails = |p: P2| {
            const BETWEEN: f32 = 8.0;
            if beds.is_empty() || xings.iter().any(|x| dist2(*x, p) < 10.0 * 10.0) || under.iter().any(|x| dist2(*x, p) < 5.0 * 5.0) {
                return false;
            }
            let to: Vec<(P2, f32, f32)> = beds
                .iter()
                .map(|b| {
                    let c = closest_on_segment(p, b.0, b.1).0;
                    ([c[0] - p[0], c[1] - p[1]], dist2(c, p).sqrt(), b.2)
                })
                .filter(|q| q.1 < BETWEEN)
                .collect();
            to.iter().any(|q| q.1 < q.2) || to.iter().any(|a| to.iter().any(|b| a.0[0] * b.0[0] + a.0[1] * b.0[1] < -0.8 * a.1 * b.1))
        };
        let blocks: Vec<&[P2]> = self.map.buildings.iter().filter(|b| b.pts.iter().any(|&q| dist2(q, o) < 400.0 * 400.0)).map(|b| b.pts.as_slice()).collect();
        let outdoors = |p: P2| !blocks.iter().any(|b| point_in_polygon(p, b));
        let free = |k: (i32, i32)| {
            let p = at(k.0 as f32 * G, k.1 as f32 * G);
            if on_rails(p) {
                return false;
            }
            let mut q = p;
            self.grid.resolve(&mut q, BODY_R);
            dist2(p, q) < 0.02 * 0.02
        };
        let mut seen: std::collections::HashSet<(i32, i32)> = (-lanes.max(4)..=lanes.max(4)).map(|u| (2, u)).filter(|&k| free(k)).collect();
        let mut queue: std::collections::VecDeque<(i32, i32)> = seen.iter().copied().collect();
        while let Some(k) = queue.pop_front() {
            let p = at(k.0 as f32 * G, k.1 as f32 * G);
            let far = dist2(p, o).sqrt();
            if (far > FAR || far > 12.0 && near.iter().any(|s| dist2(closest_on_segment(p, s.0, s.1).0, p) < s.2 * s.2)) && outdoors(p) {
                return true;
            }
            if far > FAR + 5.0 {
                continue;
            }
            for (a, b) in [(1, 0), (-1, 0), (0, 1), (0, -1)] {
                let n = (k.0 + a, k.1 + b);
                if !seen.contains(&n) && free(n) {
                    seen.insert(n);
                    queue.push_back(n);
                }
            }
        }
        false
    }

    /// Does a building stand on part of planned street stair `i`: its mouth and a step before it, its
    /// opening in the ground, or a raised one's flights, over their whole width?
    pub fn exit_built_over(&self, i: usize) -> bool {
        let (Some(plans), top) = (&self.map.plans, self.under.exit_paths[i][0]) else { return false };
        let Some(x) = plans.exits.iter().map(|&(_, p, k)| &plans.list[p].exits[k]).find(|x| x.path.last().is_some_and(|t| dist2([t[0], t[1]], top) < 0.25)) else { return false };
        let near: Vec<_> = self.map.buildings.iter().filter(|b| b.pts.iter().any(|&q| dist2(q, top) < 400.0 * 400.0)).collect();
        let q: Vec<[f32; 3]> = x.path.iter().rev().copied().collect();
        let raised = q.last().is_some_and(|e| e[2] > 0.5);
        let across = ((x.w - 0.3) / 0.3).ceil().max(1.0) as i32;
        q.windows(2).enumerate().any(|(k, s)| {
            let l = (s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1]).max(1e-3);
            let d = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
            let from = if k == 0 { -4 } else { 0 };
            (from..=(l / 0.2) as i32).map(|t| t as f32 * 0.2).any(|t| {
                let y = s[0][2] + (s[1][2] - s[0][2]) * t.max(0.0) / l;
                // (an opening as far as a man's height under the street; a raised one all the way up,
                // but for the last step into its hall)
                (raised && (k + 2 < q.len() || t < l - 1.0) || !raised && y > -2.2)
                    && (0..=across).any(|u| {
                        let u = (u as f32 / across as f32 - 0.5) * (x.w - 0.3);
                        let p = [s[0][0] + d[0] * t + d[1] * u, s[0][1] + d[1] * t - d[0] * u];
                        near.iter().any(|b| b.height > y + 0.1 && point_in_polygon(p, &b.pts))
                    })
            })
        })
    }

    /// How far to either side of a street stair's middle line its lanes lie (0 but for a planned
    /// station's, which may be wide and railed: less the body's own width).
    fn exit_reach(&self, i: usize) -> f32 {
        let (Some(plans), path) = (&self.map.plans, &self.under.exit_paths[i]) else { return 0.0 };
        plans.exits.iter().map(|&(_, p, k)| &plans.list[p].exits[k]).find(|x| x.path.last().is_some_and(|t| dist2([t[0], t[1]], path[0]) < 0.25)).map_or(0.0, |x| (x.w * 0.5 - BODY_R - 0.1).max(0.0))
    }

    /// Does street stair `i` come down to its landing with no wall or gate line across it (a stair
    /// over a hall can end on the hall's own fare gates)?
    pub fn exit_lands(&self, i: usize) -> bool {
        let path = &self.under.exit_paths[i];
        // (down the middle of its flights, at the height of the step; a planned one's down any lane)
        let lanes = (self.exit_reach(i) / 0.15) as i32;
        let mut y = self.under.exit_level(i);
        path.windows(2).all(|w| (0..=2 * lanes).map(|k| (k + 1) / 2 * if k % 2 == 0 { 1 } else { -1 }).any(|lane| {
            let l = dist2(w[0], w[1]).sqrt().max(1e-3);
            let (ox, oz) = ((w[1][1] - w[0][1]) / l * lane as f32 * 0.15, (w[0][0] - w[1][0]) / l * lane as f32 * 0.15);
            let from = y;
            let n = (dist2(w[0], w[1]).sqrt() / 0.1).ceil().max(1.0) as usize;
            let down = (0..=n).all(|k| {
                let t = k as f32 / n as f32;
                let p = [w[0][0] + (w[1][0] - w[0][0]) * t + ox, w[0][1] + (w[1][1] - w[0][1]) * t + oz];
                let mut q = p;
                if let Some(f) = self.under.floor(p, y).filter(|f| (f - y).abs() < 0.5) {
                    y = f;
                    self.under.grid(y).resolve(&mut q, BODY_R);
                }
                dist2(p, q) < 0.05 * 0.05
            });
            if !down {
                y = from;
            }
            down
        }))
    }

    /// Put the player on the floor at (x, z) under height `y`, on its level (out of a car on a
    /// deck, back on his feet in a station, a save made below). Returns the level.
    pub fn spawn_at(&mut self, x: f32, z: f32, y: f32) -> u8 {
        let (q, f, k) = self.stand([x, z], y, crate::sim::BODY_R);
        self.player.state[0] = q[0];
        self.player.state[1] = f;
        self.player.state[2] = q[1];
        self.underground = k == STATION;
        self.on_level = k == DECK;
        self.floor_was = self.floor;
        k
    }

    /// The player carried by what he drives, at its height (web/src/play/play.ts, every frame):
    /// the level he is on goes with it.
    pub fn carry_player(&mut self, x: f32, z: f32, y: f32, yaw: f32, speed: f32) {
        self.place_player(x, z, yaw, speed);
        self.player.state[1] = y;
        self.on_level = !self.underground && self.level_y([x, z], y, 1.0).is_some_and(|s| s.abs() > 0.14);
        self.carried = true;
    }

    /// The player's level.
    pub fn player_level(&self) -> u8 {
        if self.underground {
            STATION
        } else if self.on_level {
            DECK
        } else {
            STREET
        }
    }

    /// The player is among the people of the street: on it, not over or under it.
    pub fn among_street(&self) -> bool {
        !self.underground && self.player.state[1].abs() < 1.6
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{ext, road, MapData, Road, RoadExt};

    /// A street and a flyover across it, on the ground at both of its ends.
    fn world() -> World {
        let r = |pts: Vec<P2>| Road { pts, kind: road::PRIMARY, width: 16.0, name: 0 };
        let roads = vec![
            r(vec![[-300.0, 0.0], [300.0, 0.0]]),
            r(vec![[0.0, -400.0], [0.0, -150.0]]),
            r(vec![[0.0, -150.0], [0.0, 150.0]]),
            r(vec![[0.0, 150.0], [0.0, 400.0]]),
            r(vec![[-200.0, -400.0], [0.0, -400.0], [200.0, -400.0]]),
            r(vec![[-200.0, 400.0], [0.0, 400.0], [200.0, 400.0]]),
        ];
        let mut road_ext = vec![RoadExt { flags: ext::KNOWN, ..Default::default() }; 6];
        road_ext[2] = RoadExt { flags: ext::KNOWN | ext::BRIDGE, layer: 1, lanes: 4, edge: 0 };
        World::new(&crate::data::write(&MapData { roads, road_ext, names: vec![String::new()], ..Default::default() }), 1, 0).unwrap()
    }

    #[test]
    fn the_floor_is_the_one_under_the_height_asked_for() {
        let w = world();
        let up = w.floor_under([0.0, 0.0], 30.0);
        assert!(up.1 == DECK && up.0 > 4.0, "{up:?}");
        assert_eq!(w.floor_under([0.0, 0.0], 0.0).1, STREET);
        assert_eq!(w.floor_under([0.0, 0.0], up.0 - 2.0).1, STREET, "under the deck");
    }

    #[test]
    fn people_stand_on_the_terraces_added_to_the_world() {
        let mut w = world();
        // two steps: 40 x 20 m at 1 m, 20 x 10 m on it at 2.5 m (the second turned by 45 degrees)
        w.add_decks(&[80.0, 60.0, 120.0, 60.0, 120.0, 80.0, 80.0, 80.0, 1.0]);
        w.add_decks(&[100.0, 63.0, 107.0, 70.0, 100.0, 77.0, 93.0, 70.0, 2.5]);
        assert_eq!(w.hill_top([82.0, 61.0]), 1.0);
        assert_eq!(w.hill_top([100.0, 70.0]), 2.5, "the upper step wins");
        assert_eq!(w.hill_top([94.0, 64.5]), 1.0, "in the upper step's box but not on it");
        assert_eq!(w.hill_top([70.0, 70.0]), 0.0);
        // on land half a metre up the tops count from the street under them
        w.set_terrain(crate::terrain::Terrain { x0: -500.0, z0: -500.0, step: 100.0, nx: 11, nz: 11, t: vec![0.5; 121], deeper: vec![] });
        assert_eq!(w.hill_top([82.0, 61.0]), 0.5);
    }

    #[test]
    fn a_driver_is_at_the_height_of_his_car_and_gets_out_there() {
        let mut w = world();
        let h = w.floor_under([0.0, 0.0], 30.0).0;
        w.driving = true;
        for _ in 0..30 {
            w.carry_player(0.0, 0.0, h, 0.0, 5.0);
            w.step(1.0 / 60.0, 0, [0.0, 1.0]);
        }
        assert!((w.player.state[1] - h).abs() < 0.01 && w.on_level && !w.among_street());
        w.driving = false;
        assert_eq!(w.spawn_at(1.5, 0.0, h), DECK);
        for _ in 0..30 {
            w.step(1.0 / 60.0, 0, [0.0, 1.0]);
        }
        assert!((w.player.state[1] - h).abs() < 0.1);
        w.spawn(0.0, 0.0);
        assert!(!w.on_level && w.player.state[1] < 0.3, "spawn is on the street");
    }
}
