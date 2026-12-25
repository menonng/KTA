//! What stands on the ground floor of a wall with no shop front: which wall has the entrance, in
//! which bay, and whether a garage shutter goes with it. One answer per building, worked out from
//! the street mask and the vertex seed, for the façade shader (packed into the vertices beside the
//! storey heights, `pack`), the façade kit and the breaking glass (`World::facade_cell`). The
//! windows between them are the seed's own hashes, the same in the shader (world.ts kGround) and
//! in web/src/render/groundfloor.ts.
use crate::data::{kind, Building};
use crate::mesh::zone;
use crate::storey::{khs, Storeys};

/// Classes of a wall (two bits in the vertex): nothing to draw, a side or back wall, a street
/// wall, the street wall with the entrance.
pub const NONE: u8 = 0;
pub const SIDE: u8 = 1;
pub const STREET: u8 = 2;
pub const DOOR: u8 = 3;

/// A building's ground floor. Walls are numbered in the order they are meshed.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ground {
    /// The building has one (else every wall is NONE).
    pub on: bool,
    /// Walls onto a street (the first 24).
    pub street: u32,
    /// The wall with the entrance (-1: none) and its bay (facade u over the bay width).
    pub wall: i32,
    pub bay: u32,
    /// What goes with the entrance: a garage shutter two bays up (1) or down (2), or the glazed
    /// front of a lobby round it (3: offices, public buildings, schools, campuses, use sites).
    pub garage: u8,
}

pub const OFF: Ground = Ground { on: false, street: 0, wall: -1, bay: 0, garage: 0 };

pub const LOBBY: u8 = 3;

/// Bays from the entrance to the shutter by `Ground::garage`.
pub fn garage_step(g: u8) -> i32 {
    [0, 2, -2, 0][g as usize & 3]
}

/// The lobby podium of the office towers and the big blocks (world.ts podK, kit look()): the whole
/// ground floor is its glazing.
fn podium(b: &Building, z: u8, fen: u16) -> bool {
    (z == zone::OFFICE || b.kind == 6 || fen >= if z == zone::PUBLIC { 3 } else { 2 }) && b.height >= 20.25 && z < zone::SCHOOL
}

/// The bay width of the shader (world.ts colW; not for apartment blocks). `home`: storey::home.
pub fn bay_width(home: bool, z: u8, seed: u16) -> f32 {
    let r = khs(seed as u32, 21);
    if home {
        return 2.7 + r * 0.7;
    }
    let fen = (seed >> 8 & 31) / 8;
    if z == zone::CAMPUS {
        2.8 + r * 1.4
    } else if z == zone::SCHOOL {
        3.0 + r * 0.5
    } else if fen == 2 {
        1.25 + r * 0.75
    } else if fen == 1 {
        1.3 + r * 0.6
    } else if z == zone::PUBLIC && fen == 0 {
        2.8 + r * 0.9
    } else {
        2.2 + r * 1.8
    }
}

/// How far a lobby's glazing reaches to either side of the entrance's middle (m), with bays `w`
/// wide in a building `h` tall (render/groundfloor.ts lobbyEdge, world.ts `fBigL`).
pub fn lobby_edge(z: u8, h: f32, w: f32) -> f32 {
    if z == zone::PUBLIC && h > 7.0 {
        ((if h > 20.0 { 2.2 } else { 1.2 } * w).max(3.4) / w).floor() * w + 0.5 * w
    } else {
        2.2
    }
}
/// The steps up to a lobby over falling ground (World::door_steps, render/plinths.ts).
pub const STEP_RISE: f32 = 0.15;
pub const STEP_RUN: f32 = 0.32;
pub const STEP_LANDING: f32 = 1.6;

/// Half the width of a shutter with its guides, and what an entrance takes to either side (m).
const SHUTTER: f32 = 1.65;
const DOOR_ROOM: f32 = 1.05;

/// The ground floor of building `b` in zone `z` with vertex seed `seed`. `first`: the corner its
/// walls are meshed from (gabled houses start at the eaves). `dressed`: a use site puts its canopy
/// over the middle of the front (render/uses.ts), so a lobby front goes there.
pub fn plan(b: &Building, z: u8, seed: u16, first: usize, dressed: bool) -> Ground {
    let n = b.pts.len();
    let fen = (seed >> 8 & 31) / 8;
    if b.kind == kind::APARTMENT || n < 3 || fen == 3 || podium(b, z, fen) || crate::storey::piloti(b, z, seed) {
        return OFF;
    }
    let s = seed as u32;
    let mut g = Ground { on: true, ..OFF };
    let home = crate::storey::home(b, z, seed);
    let w = bay_width(home, z, seed);
    // walls: number, facade u at both ends
    let mut u = 0.0f32;
    let mut best: Option<(usize, f32, f32, f32)> = None;
    let lobby = dressed || (z == zone::OFFICE && !home) || z >= zone::PUBLIC || b.kind == 6 || b.kind == kind::PUBLIC || b.real == crate::realuse::class::HOTEL;
    let stair = !lobby && z <= zone::COMMERCIAL && b.height <= 24.0 && b.kind <= 4 && fen == 0 && khs(s, 217) <= 0.7;
    for i in 0..n {
        let j = (i + first) % n;
        let (p, q) = (b.pts[j], b.pts[(j + 1) % n]);
        let len = (q[0] - p[0]).hypot(q[1] - p[1]);
        let (u0, u1) = (u, u + len);
        u = u1;
        let street = b.street.get(j).copied().unwrap_or(false);
        if street && i < 24 {
            g.street |= 1 << i;
        }
        if (street && b.shop) || i >= 24 {
            continue;
        }
        // an entrance needs a bay whole in the wall; the first bay under the stair's windows is
        // where walk-ups have it
        let k0 = ((u0 + DOOR_ROOM) / w - 0.5).ceil().max(0.0);
        let k1 = ((u1 - DOOR_ROOM) / w - 0.5).floor();
        if k1 < k0 {
            continue;
        }
        let score = if street { 1000.0 } else { 0.0 } + if stair && k0 == 0.0 { 500.0 } else { 0.0 } + len.min(400.0);
        if best.is_none_or(|b| score > b.3) {
            best = Some((i, k0, k1, score));
            let spread = k1 - k0;
            let mut k = if stair && k0 == 0.0 {
                0.0
            } else if lobby {
                (k0 + k1 + 0.5).div_euclid(2.0).clamp(k0, k1)
            } else {
                k0 + (khs(s, 805) * (spread + 1.0)).floor().min(spread)
            };
            // the shader knows the bay modulo 32: on a wall that long another entrance stands every
            // 32 bays, and none may be cut by the wall's end
            if spread >= 28.0 {
                let cut = |k: f32| (1..9).any(|m| [k + 32.0 * m as f32, k - 32.0 * m as f32].iter().any(|&q| (q > k1 && q * w < u1 + w) || (q < k0 && (q + 2.0) * w > u0)));
                k = [0.0, 1.0, -1.0, 2.0, -2.0, 3.0, -3.0, 4.0, -4.0].iter().map(|d| k + d).find(|&q| q >= k0 && q <= k1 && !cut(q)).unwrap_or(k);
            }
            g.wall = i as i32;
            g.bay = k as u32;
            g.garage = if lobby { LOBBY } else { 0 };
            let house = b.kind == kind::RESIDENTIAL;
            let share = if b.kind == kind::INDUSTRIAL || z == zone::WORKSHOP { 0.75 } else if house { 0.4 } else if z <= zone::COMMERCIAL { 0.3 } else { 0.0 };
            if !lobby && spread < 28.0 && khs(s, 811) < share && b.height > 3.2 {
                for c in [1u8, 2] {
                    let kg = k + garage_step(c) as f32;
                    let ug = (kg + 0.5) * w;
                    if ug - SHUTTER > u0 && ug + SHUTTER < u1 && (kg - k).abs() * w > SHUTTER + 1.9 {
                        g.garage = c;
                        break;
                    }
                }
            }
        }
    }
    g
}

impl Ground {
    /// The class of meshed wall `i` (`shop`: it is a shop front).
    pub fn class(&self, i: usize, shop: bool) -> u8 {
        if !self.on || shop {
            NONE
        } else if self.wall == i as i32 {
            DOOR
        } else if i < 24 && self.street >> i & 1 == 1 {
            STREET
        } else {
            SIDE
        }
    }

    /// The two vertex values: the ground floor in centimetres (10 bits), the entrance's bay modulo
    /// 32 and the low class bit; the storeys over it in millimetres (13 bits), the high class bit
    /// and the garage. The shader takes them apart (world.ts, `vFacadeId.zw`).
    pub fn pack(&self, st: Storeys, class: u8) -> [u16; 2] {
        let (bay, garage) = if class == DOOR { (self.bay as u16 & 31, self.garage as u16) } else { (0, 0) };
        [(st[0] / 10).min(1023) | bay << 10 | (class as u16 & 1) << 15, st[1].min(8191) | (class as u16 >> 1) << 13 | garage << 14]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn house(w: f32, d: f32) -> Building {
        Building { pts: vec![[0.0, 0.0], [w, 0.0], [w, d], [0.0, d]], height: 9.0, levels: 3, kind: kind::RESIDENTIAL, seed: 1, street: vec![false, true, false, false], ..Default::default() }
    }

    #[test]
    fn the_entrance_is_on_the_street_and_whole() {
        for low in 0..256u16 {
            for d in [3.4f32, 9.0, 30.0] {
                let b = house(12.0, d);
                let g = plan(&b, zone::RESIDENTIAL, low, 0, false);
                let w = bay_width(true, zone::RESIDENTIAL, low);
                let k = (g.bay as f32 + 0.5) * w;
                let (u0, u1) = [(0.0, 12.0), (12.0, 12.0 + d), (12.0 + d, 24.0 + d), (24.0 + d, 24.0 + 2.0 * d)][g.wall as usize];
                assert!(k - 0.94 > u0 && k + 0.94 < u1);
                if d > 8.0 {
                    assert_eq!(g.wall, 1);
                }
                if g.garage > 0 && g.garage < LOBBY {
                    let kg = (g.bay as i32 + garage_step(g.garage)) as f32 * w + 0.5 * w;
                    assert!(kg - 1.6 > u0 && kg + 1.6 < u1);
                }
            }
        }
    }

    #[test]
    fn packed_values_come_apart() {
        let g = Ground { on: true, street: 2, wall: 1, bay: 37, garage: 3 };
        let p = g.pack([3300, 2612], g.class(1, false));
        assert_eq!((p[0] & 1023, p[0] >> 10 & 31, (p[0] >> 15) | (p[1] >> 13 & 1) << 1, p[1] & 8191, p[1] >> 14), (330, 5, 3, 2612, 3));
        assert_eq!(g.pack([3300, 2612], g.class(0, false))[1] >> 13, 0);
        assert_eq!(g.class(0, true), NONE);
        assert_eq!(OFF.pack([3300, 3300], OFF.class(0, false)), [330, 3300]);
    }
}
