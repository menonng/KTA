//! Which level something stands on: the street, a station (or another room under or over it), or a
//! road off the ground. At one (x, z) there can be several floors; every question here takes the
//! height as well, and answers for whoever is there, not for where the player happens to be.
//! The game asks these through web/src/play/level.ts.
use crate::geom::P2;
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
        for s in self.spaces.iter().filter(|s| s.kind == EXIT_STAIR && s.contains(p, 0.0)) {
            let f = s.floor(p);
            if (f - y).abs() < STEP_ON && near.map_or(true, |b| (f - y).abs() < (b - y).abs()) {
                near = Some(f);
            }
            if s.open_start && s.y1 < s.y0 && f < y && s.local(p)[1] < -s.hz + ENT_OPEN_LEN {
                hole = Some(f);
            }
        }
        near.or(hole)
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
            for s in self.under.spaces.iter().filter(|s| s.contains(p, 0.0)) {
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
        w.set_terrain(crate::terrain::Terrain { x0: -500.0, z0: -500.0, step: 100.0, nx: 11, nz: 11, t: vec![0.5; 121] });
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
