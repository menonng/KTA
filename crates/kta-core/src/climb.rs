//! Standing on things: the footprints near the player whose tops can be stood on (low roofs,
//! kiosks, parked cars, street furniture), handed to the client, which keeps the player's
//! standing height (`World::floor`) and decides what can be climbed (web/src/play/climb.ts).
//!
//! The walls stay where they are: a player standing at height `floor` passes over every wall
//! whose top is at or below it (`SegGrid::resolve_above`, the clearance the client sets with
//! `set_player_air`), so the edge of the roof he stands on lets him walk off it, and walls that
//! rise above his feet still stop him.

use crate::geom::P2;
use crate::stream;
use crate::World;

/// What a surface is (first value of each record of `World::surfaces_near`).
pub mod kind {
    /// A building's roof (its whole outline).
    pub const ROOF: f32 = 0.0;
    /// A box from the prop generator or the renderer (parked car, cabinet, kiosk, rail ..).
    pub const BOX: f32 = 1.0;
}

impl World {
    /// The walls of the building round `p` no longer stop the player or the camera (the client has decks,
    /// stairs and walls of its own there: render/heroes); crowd and cars keep off it as before.
    pub fn open_building(&mut self, p: P2) -> bool {
        let mut first = 0;
        for b in &self.map.buildings {
            if crate::geom::point_in_polygon(p, &b.pts) {
                self.grid.heights[first..first + b.pts.len()].fill(f32::NEG_INFINITY);
                return true;
            }
            first += b.pts.len();
        }
        false
    }

    /// Footprints within `r` metres of `p` that can be stood on, flattened: per surface
    /// [kind, contact tag (boxes; 0 for roofs), top height (m above the pavement), corner count n,
    /// x0, z0, .. x(n-1), z(n-1)]. Roofs higher than `max_top` are left out.
    pub fn surfaces_near(&self, p: P2, r: f32, max_top: f32) -> Vec<f32> {
        let mut o = Vec::new();
        let near = |pts: &[P2]| {
            let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
            for q in pts {
                x0 = x0.min(q[0]);
                z0 = z0.min(q[1]);
                x1 = x1.max(q[0]);
                z1 = z1.max(q[1]);
            }
            p[0] > x0 - r && p[0] < x1 + r && p[1] > z0 - r && p[1] < z1 + r
        };
        // Buildings are indexed by the cell of their first corner: look a building's size beyond.
        let pad = r + 160.0;
        let (cx0, cz0) = stream::cell_of([p[0] - pad, p[1] - pad]);
        let (cx1, cz1) = stream::cell_of([p[0] + pad, p[1] + pad]);
        for cz in cz0..=cz1 {
            for cx in cx0..=cx1 {
                let Some(list) = self.cells.buildings.get(&(cx, cz)) else { continue };
                for &bi in list {
                    let b = &self.map.buildings[bi as usize];
                    if b.height > max_top || b.pts.len() < 3 || !near(&b.pts) {
                        continue;
                    }
                    o.extend([kind::ROOF, 0.0, b.height, b.pts.len() as f32]);
                    o.extend(b.pts.iter().flatten());
                }
            }
        }
        // The grid holds the obstacles' sides after the walls and light boxes, four each, in order;
        // a vehicle taken away has its sides cleared off the grid (`clear_footprint`).
        let first = (self.grid.walls + self.grid.signs) as usize;
        for (i, (q, h)) in self.props.obstacles.iter().enumerate() {
            if *h > max_top || *h <= 0.0 || !near(q) {
                continue;
            }
            if self.grid.segs.get(first + i * 4).is_some_and(|s| s[0][0] > 1.0e6) {
                continue;
            }
            let tag = self.obs_tag.get(i).copied().unwrap_or(crate::contact::PROP);
            o.extend([kind::BOX, tag as f32, *h, 4.0]);
            o.extend(q.iter().flatten());
        }
        o
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn a_doorway_in_a_wall_lets_the_player_through_only_there() {
        let m = MapData { buildings: vec![shed(0.0, 0.0, 8.0, 6.0)], ..Default::default() };
        let mut g = SegGrid::new(&m, 12.0);
        // Walking north into the south wall (z = 0) at x = 2 and at x = 5.
        let walk = |g: &SegGrid, x: f32| {
            let mut p = Player::default();
            p.state = [x, 0.0, -2.0, 0.0, 0.0, 0.0];
            for _ in 0..150 {
                p.step(g, 0.0, 1.0 / 60.0, input::FWD, [0.0, 1.0]);
            }
            p.state[2]
        };
        assert!(walk(&g, 2.0) < 0.0, "through a wall without a door");
        g.gaps.push(([[1.4, 0.0], [2.6, 0.0]], 2.4));
        assert!(walk(&g, 2.0) > 1.0, "the doorway did not let him in");
        assert!(walk(&g, 5.0) < 0.0, "through the wall beside the doorway");
        // a ray through the doorway under its head passes, over it or beside it does not
        assert!(g.raycast([2.0, 1.5, -2.0], [2.0, 1.5, 2.0]) > 0.99, "a ray stopped in the doorway");
        assert!(g.raycast([2.0, 2.8, -2.0], [2.0, 2.8, 2.0]) < 0.6, "a ray through the wall over the doorway");
        assert!(g.raycast([5.0, 1.5, -2.0], [5.0, 1.5, 2.0]) < 0.6, "a ray through the wall beside the doorway");
    }

    use crate::data::{Building, MapData};
    use crate::sim::{input, Player, SegGrid};

    fn shed(x: f32, z: f32, w: f32, h: f32) -> Building {
        Building { pts: vec![[x, z], [x + w, z], [x + w, z + w], [x, z + w]], height: h, levels: 1, kind: 0, seed: 0, shop: false, street: vec![false; 4], grounds: 0, real: 0, row: 0 }
    }

    #[test]
    fn a_player_standing_on_a_roof_walks_off_its_edge_but_not_through_a_taller_wall() {
        let m = MapData { buildings: vec![shed(0.0, 0.0, 6.0, 3.0), shed(6.0, 0.0, 6.0, 9.0)], ..Default::default() };
        let g = SegGrid::new(&m, 12.0);
        // On the low roof (3 m), feet at its top: the outer edge (x = 0) lets him off ...
        let mut p = Player::default();
        p.lift = 3.02;
        p.state = [1.0, 3.0, 3.0, 0.0, 0.0, 0.0];
        for _ in 0..120 {
            p.step(&g, 0.0, 1.0 / 60.0, input::FWD, [-1.0, 0.0]);
        }
        assert!(p.state[0] < -0.5, "held on the roof at x = {}", p.state[0]);
        // ... the taller neighbour's wall (x = 6, 9 m) stops him.
        let mut p = Player::default();
        p.lift = 3.02;
        p.state = [5.0, 3.0, 3.0, 0.0, 0.0, 0.0];
        for _ in 0..120 {
            p.step(&g, 0.0, 1.0 / 60.0, input::FWD, [1.0, 0.0]);
        }
        assert!(p.state[0] < 6.0 - 0.2, "walked into the taller building: x = {}", p.state[0]);
    }
}
