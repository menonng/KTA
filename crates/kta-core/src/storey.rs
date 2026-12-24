//! How tall each building's storeys are drawn: one value, worked out here from the register's
//! height and floor count, which the façade shader (web/src/render/world.ts), the façade kit, the
//! breaking glass, the signs and the car parks under the villas all read. (Before, each of them
//! had 3.3 m for nearly everything: a five-storey villa of 14.6 m showed four large storeys.)
use crate::data::{kind, Building};
use crate::mesh::zone;

/// What of the height is no storey: the roof slab and the parapet's foot. The shader paints no
/// glass above 0.9 m under the roof, so the windows of the top storey end whole below it.
pub const HEAD: f32 = 1.0;
/// Least height of a ground floor with a shop front or a car park of its own.
const GROUND_MIN: f32 = 2.9;

/// (ground floor, each storey over it) in millimetres.
pub type Storeys = [u16; 2];

/// The shader's integer hash of the vertex seed and a salt (world.ts HASH kHs).
pub fn khs(seed: u32, salt: u32) -> f32 {
    let mut h = seed.wrapping_mul(0x9e37_79b1) ^ salt.wrapping_mul(0x85eb_ca77);
    h ^= h >> 15;
    h = h.wrapping_mul(0x2c1b_3c6d);
    h ^= h >> 12;
    h = h.wrapping_mul(0x297a_2d39);
    h ^= h >> 15;
    (h >> 8) as f32 / 16_777_216.0
}

/// The height the shader knows (`mesh::kindflags`: half metres).
fn seen(b: &Building) -> f32 {
    (b.height.max(3.0) * 2.0).round().min(2047.0) * 0.5
}

/// The ground floor of a villa on pilotis (the shader's own test).
pub fn piloti(b: &Building, z: u8, seed: u16) -> bool {
    let h = seen(b);
    z <= zone::MIXED && b.kind == kind::RESIDENTIAL && h > 9.0 && h < 21.0 && khs(seed as u32, 193) < 0.42
}

/// A house or villa whose upper floors have a home's windows (world.ts fHome, kit/facade.ts
/// homeWin): not every bay alike, as offices have them, but the windows of flats.
pub fn home(b: &Building, z: u8, seed: u16) -> bool {
    homely(b, z) && seed >> 11 & 3 == 0
}

/// `home`, but for the class `facade::style_of` has still to pick.
pub fn homely(b: &Building, z: u8) -> bool {
    seen(b) <= 20.0 && (b.kind == kind::RESIDENTIAL && z <= zone::WORKSHOP || b.kind == kind::OTHER && z <= zone::MIXED)
}

/// The storey height by the kind of building alone, where the floor count is not known or does
/// not go with the height.
pub fn usual(b: &Building, z: u8, seed: u16) -> f32 {
    if b.kind == kind::APARTMENT {
        2.8
    } else if z == zone::CAMPUS {
        4.0
    } else if z == zone::SCHOOL {
        3.6
    } else if (z == zone::OFFICE || b.kind == 6) && seen(b) > 24.0 {
        3.6 + 0.6 * khs(seed as u32, 29)
    } else {
        3.3
    }
}

/// The storey heights that make the building's height hold just its floors, if they are likely ones.
fn counted(b: &Building, z: u8, seed: u16) -> Option<(f32, f32)> {
    let n = b.levels as f32;
    if b.levels == 0 {
        return None;
    }
    let (lo, hi) = match b.kind {
        kind::APARTMENT => (2.3, 3.8),
        kind::RESIDENTIAL => (2.2, 4.2),
        _ => (2.4, 5.2),
    };
    let t = seen(b) - HEAD;
    let own = b.shop || piloti(b, z, seed);
    if b.levels == 1 {
        // (one floor: nothing over it, whatever stands between its ceiling and the roof)
        return (seen(b) <= 6.5).then(|| (3.3f32.max(t - 0.2), 3.3));
    }
    let even = t / n;
    if even < lo || even > hi {
        return None;
    }
    if !own || b.kind == kind::APARTMENT {
        return Some((even, even));
    }
    // a shop or a car park keeps the ground floor it had, the rest is shared by the floors over
    // it; where that would leave them too low it gives way a little
    let g = usual(b, z, seed).min(t - 2.5 * (n - 1.0)).max(GROUND_MIN);
    let up = (t - g) / (n - 1.0);
    Some(if up > hi || up < 2.0 { (even, even) } else { (g, up) })
}

/// Does the drawn storey count follow the register's?
pub fn known(b: &Building, z: u8, seed: u16) -> bool {
    counted(b, z, seed).is_some()
}

/// The storeys of building `b` of zone `z` with vertex seed `seed` (`facade::pack_low`).
pub fn storeys(b: &Building, z: u8, seed: u16) -> Storeys {
    let (g, up) = counted(b, z, seed).unwrap_or_else(|| {
        let f = usual(b, z, seed);
        (f, f)
    });
    // (whole centimetres: groundfloor::pack)
    [(g * 100.0).round() as u16 * 10, (up * 1000.0).round() as u16]
}

/// Rows of storeys the shader draws on a wall of a building this high: the ground floor and
/// every storey over it whose windows begin under the line where it stops painting glass.
pub fn drawn(b: &Building, s: Storeys) -> u32 {
    let (g, up) = (s[0] as f32 * 0.001, s[1] as f32 * 0.001);
    let top = seen(b) - 0.9;
    let mut n = 1;
    while g + (n as f32 - 1.0 + 0.3) * up < top {
        n += 1;
    }
    n
}

#[cfg(test)]
mod tests {
    use super::*;

    fn b(height: f32, levels: u8, k: u8, shop: bool) -> Building {
        Building { pts: vec![[0.0, 0.0], [12.0, 0.0], [12.0, 9.0], [0.0, 9.0]], height, levels, kind: k, shop, street: vec![true; 4], ..Default::default() }
    }

    #[test]
    fn a_five_storey_villa_shows_five_storeys() {
        for (h, n) in [(14.6, 5), (12.0, 4), (9.4, 3), (6.8, 2), (3.9, 1), (17.2, 6)] {
            for seed in 0..64u16 {
                for shop in [false, true] {
                    let v = b(h, n, kind::RESIDENTIAL, shop);
                    let s = storeys(&v, zone::RESIDENTIAL, seed);
                    assert_eq!(drawn(&v, s), n as u32, "{h} m, {n} floors, {s:?}");
                    // the car park and the shop keep room for their door
                    if n > 1 && (shop || piloti(&v, zone::RESIDENTIAL, seed)) {
                        assert!(s[0] >= 2900, "{h} m, {n} floors, {s:?}");
                    }
                }
            }
        }
    }

    #[test]
    fn a_height_that_does_not_go_with_the_floors_keeps_the_usual_storeys() {
        assert_eq!(storeys(&b(40.5, 4, kind::RESIDENTIAL, false), 0, 1), [3300, 3300]);
        assert_eq!(storeys(&b(12.0, 0, kind::OTHER, false), 0, 1), [3300, 3300]);
        assert_eq!(storeys(&b(29.0, 10, kind::APARTMENT, false), 0, 1), [2800, 2800]);
    }
}
