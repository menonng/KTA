//! How ordinary people behave around trouble, and where passengers stand in a train car.
//!
//! `resist_role`: someone attacks people (the player, or anyone). Not everyone runs: by who they
//! are and how many stand with them, a bystander flees, freezes, films, calls 112, steps in to fight
//! or (against a gun) waits for a chance to tackle from behind. Willingness to step in rises with the
//! number of able people around (people act when they are many and the attacker is one) and falls
//! with the attacker's weapon: fists draw a crowd, a knife or a stun gun fewer, a gun almost nobody
//! face on. Children and the elderly never fight. The numbers are tuned for plausibility, not
//! taken from a study: about a third of young men step in against an unarmed attacker in a full
//! subway car, almost nobody when alone at night.
//!
//! `car_slots` / `pick_slot`: standing places in a subway car (vestibules beside the doors, the
//! aisle in front of the benches, the middle of the aisle when it is full) and the choice of a free
//! one: never closer than `gap` to anyone already standing (or the player), never in front of a
//! seated passenger's knees.

/// What a bystander does.
pub const FLEE: u8 = 0;
pub const FREEZE: u8 = 1;
pub const FILM: u8 = 2;
pub const CALL: u8 = 3;
pub const FIGHT: u8 = 4;
/// Against a gun: stays back, and goes for the shooter from behind when he looks away or reloads.
pub const TACKLE: u8 = 5;

/// Weapon classes of the attacker.
pub const W_FIST: u8 = 0;
pub const W_STUN: u8 = 1;
pub const W_GAS: u8 = 2;
pub const W_GUN: u8 = 3;
pub const W_BLAST: u8 = 4;

/// Body types (render/humans.ts styles): adult, young, heavy, old, child.
pub const B_ADULT: u8 = 0;
pub const B_YOUNG: u8 = 1;
pub const B_HEAVY: u8 = 2;
pub const B_OLD: u8 = 3;
pub const B_CHILD: u8 = 4;

/// One bystander. `decade`: 0 child, 1 teens, 2 twenties … 7 seventy and over.
#[derive(Clone, Copy, Debug)]
pub struct Bystander {
    pub male: bool,
    pub decade: u8,
    pub build: u8,
    /// Metres from the attacker.
    pub dist: f32,
    /// Behind the attacker's back (he faces away).
    pub behind: bool,
}

/// The situation as the bystander sees it.
#[derive(Clone, Copy, Debug)]
pub struct Scene {
    /// Able adults (teens to sixties) near the attacker, the bystander included.
    pub allies: u32,
    /// Already stepping in.
    pub fighters: u32,
    pub weapon: u8,
    /// The attacker is reloading (a gun with an empty magazine).
    pub reloading: bool,
    /// The attacker is on the ground or held.
    pub down: bool,
    /// Nowhere to run (a train car between stations).
    pub confined: bool,
}

/// Willingness to step in at all (0..1), by sex, age and build.
pub fn courage(b: &Bystander) -> f32 {
    if b.build == B_CHILD || b.decade == 0 || b.build == B_OLD {
        return 0.0;
    }
    let m = match b.decade {
        1 => 0.42,
        2 => 0.62,
        3 => 0.6,
        4 => 0.48,
        5 => 0.3,
        6 => 0.1,
        _ => 0.0,
    };
    let f = match b.decade {
        1 => 0.12,
        2 | 3 => 0.2,
        4 => 0.16,
        5 => 0.09,
        6 => 0.03,
        _ => 0.0,
    };
    let c: f32 = if b.male { m } else { f };
    (c + if b.build == B_HEAVY { 0.05 } else { 0.0 }).min(1.0)
}

/// Strength in numbers: 0.12 alone, rising to 1 with nine others standing by.
pub fn numbers(s: &Scene) -> f32 {
    let n = s.allies as f32 + 1.5 * s.fighters as f32;
    0.12 + 0.88 * ((n - 1.0) / 9.0).clamp(0.0, 1.0)
}

/// Chance (0..1) that this bystander steps in face on.
pub fn fight_chance(b: &Bystander, s: &Scene) -> f32 {
    let w = match s.weapon {
        W_FIST => 1.0,
        W_STUN => 0.6,
        W_GAS => 0.45,
        _ => 0.0,
    };
    let mut p = courage(b) * numbers(s) * w;
    if s.confined {
        p *= 1.3;
    }
    if s.down {
        p *= 1.6;
    }
    // Close enough to see it and reach him.
    if b.dist > 14.0 {
        p *= 0.3;
    }
    p.min(0.85)
}

/// Chance of going for an armed attacker from behind (gun only, while he looks away or reloads).
pub fn tackle_chance(b: &Bystander, s: &Scene) -> f32 {
    if s.weapon != W_GUN || b.dist > 7.0 || !(b.behind || s.reloading) {
        return 0.0;
    }
    (courage(b) * 0.35 * (0.3 + 0.7 * numbers(s)) * if s.down { 2.0 } else { 1.0 }).min(0.5)
}

/// The role a bystander takes; `u`, `v` are independent uniform numbers in 0..1.
pub fn resist_role(b: &Bystander, s: &Scene, u: f32, v: f32) -> u8 {
    if s.weapon == W_GUN {
        if u < tackle_chance(b, s) {
            return TACKLE;
        }
    } else if s.weapon != W_BLAST && u < fight_chance(b, s) {
        return FIGHT;
    }
    // The others: some call, some film, some freeze, the rest get away. Against a gun or a blast
    // filming gives way to hiding and running; in a car there is less room to run.
    let gun = s.weapon >= W_GUN;
    let (call, film, freeze) = if gun { (0.22, 0.04, 0.3) } else { (0.2, 0.16, 0.18) };
    let freeze = if s.confined { freeze + 0.12 } else { freeze };
    let film = if b.build == B_OLD { film * 0.3 } else { film };
    if v < call {
        CALL
    } else if v < call + film {
        FILM
    } else if v < call + film + freeze {
        FREEZE
    } else {
        FLEE
    }
}

// ------------------------------------------------------------------ standing in a train car

/// Car geometry (render/traininterior.ts): half width, half length, bench front face, door
/// centres and half opening, and the bench spans along each side.
pub const CAR_HW: f32 = 1.45;
pub const CAR_HL: f32 = 9.6;
pub const SEAT_X: f32 = 1.02;
pub const DOOR_Z: [f32; 4] = [-7.5, -2.5, 2.5, 7.5];
pub const DOOR_HW: f32 = 0.65;
pub const BENCH_Z: [(f32, f32); 5] = [(-9.5, -8.17), (-6.83, -3.17), (-1.83, 1.83), (3.17, 6.83), (8.17, 9.5)];
/// Seated knees reach this far in from the bench face.
pub const KNEES: f32 = 0.3;
/// Body radius of a standing passenger.
pub const BODY: f32 = 0.22;

/// Is (x, z) (car frame) clear of the benches and of the seated passengers' knees?
pub fn clear_of_seats(x: f32, z: f32) -> bool {
    let in_bench = BENCH_Z.iter().any(|&(z0, z1)| z > z0 - BODY && z < z1 + BODY);
    !(in_bench && x.abs() > SEAT_X - KNEES - BODY)
}

/// Standing places in a car, in the order people take them: beside the doors first, then in
/// front of the benches (holding the straps), then down the middle of the aisle.
/// Each slot: x, z, facing (radians, 0 = +z).
pub fn car_slots() -> Vec<[f32; 3]> {
    let mut v = Vec::new();
    // Vestibules: against the bench-end panels either side of each door, facing across the car.
    for &d in DOOR_Z.iter() {
        for sz in [-1.0f32, 1.0] {
            for sx in [-1.0f32, 1.0] {
                let x = sx * 1.08;
                let z = d + sz * (DOOR_HW - 0.25);
                v.push([x, z, if sx > 0.0 { -std::f32::consts::FRAC_PI_2 } else { std::f32::consts::FRAC_PI_2 }]);
            }
        }
    }
    // In front of the benches, facing the seated row, one per 0.62 m.
    for &(z0, z1) in BENCH_Z.iter() {
        let len = z1 - z0;
        let n = ((len - 0.1) / 0.62).floor().max(1.0) as i32;
        for k in 0..n {
            let z = z0 + (k as f32 + 0.5) * len / n as f32;
            for sx in [-1.0f32, 1.0] {
                let x = sx * (SEAT_X - KNEES - BODY - 0.02);
                v.push([x, z, if sx > 0.0 { std::f32::consts::FRAC_PI_2 } else { -std::f32::consts::FRAC_PI_2 }]);
            }
        }
    }
    // The middle of the aisle in the door areas (a full car), facing along it.
    for &d in DOOR_Z.iter() {
        for sz in [-1.0f32, 1.0] {
            v.push([0.0, d + sz * 0.45, if sz > 0.0 { 0.0 } else { std::f32::consts::PI }]);
        }
    }
    v
}

/// A free slot for one more standing passenger: the first (or, with `u`, one of the first few)
/// whose middle is at least `gap` from every point in `taken` (x, z pairs: people standing, the
/// player, anyone walking). None when the car is full.
pub fn pick_slot(slots: &[[f32; 3]], taken: &[[f32; 2]], gap: f32, u: f32) -> Option<usize> {
    let free: Vec<usize> = (0..slots.len())
        .filter(|&i| {
            let s = slots[i];
            clear_of_seats(s[0], s[1]) && taken.iter().all(|t| (t[0] - s[0]).hypot(t[1] - s[1]) >= gap)
        })
        .collect();
    if free.is_empty() {
        return None;
    }
    // Mostly the most popular free place, sometimes one a little further down the list.
    let k = ((u * u) * free.len().min(6) as f32) as usize;
    Some(free[k.min(free.len() - 1)])
}

/// The free slot nearest to (x, z) (someone stepping back to stand after a scuffle), or None.
pub fn nearest_slot(slots: &[[f32; 3]], taken: &[[f32; 2]], gap: f32, x: f32, z: f32) -> Option<usize> {
    (0..slots.len())
        .filter(|&i| {
            let s = slots[i];
            clear_of_seats(s[0], s[1]) && taken.iter().all(|t| (t[0] - s[0]).hypot(t[1] - s[1]) >= gap)
        })
        .min_by(|&a, &b| {
            let da = (slots[a][0] - x).hypot(slots[a][1] - z);
            let db = (slots[b][0] - x).hypot(slots[b][1] - z);
            da.total_cmp(&db)
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rng(s: &mut u32) -> f32 {
        *s ^= *s << 13;
        *s ^= *s >> 17;
        *s ^= *s << 5;
        (*s as f32) / (u32::MAX as f32)
    }

    fn crowd(n: usize, seed: u32) -> Vec<Bystander> {
        // A Hongdae-like mix: mostly 20s-40s, some older, a few children.
        let mut s = seed;
        (0..n)
            .map(|_| {
                let r = rng(&mut s);
                let decade = if r < 0.05 { 0 } else if r < 0.12 { 1 } else if r < 0.45 { 2 } else if r < 0.68 { 3 } else if r < 0.82 { 4 } else if r < 0.9 { 5 } else if r < 0.96 { 6 } else { 7 };
                let build = if decade == 0 { B_CHILD } else if decade >= 7 { B_OLD } else if rng(&mut s) < 0.15 { B_HEAVY } else { B_ADULT };
                Bystander { male: rng(&mut s) < 0.5, decade, build, dist: 2.0 + rng(&mut s) * 8.0, behind: rng(&mut s) < 0.5 }
            })
            .collect()
    }

    fn count(people: &[Bystander], s: &Scene, seed: u32) -> [u32; 6] {
        let mut r = seed;
        let mut c = [0; 6];
        for b in people {
            let mut sc = *s;
            sc.allies = people.iter().filter(|o| courage(o) > 0.0).count() as u32;
            let role = resist_role(b, &sc, rng(&mut r), rng(&mut r));
            c[role as usize] += 1;
        }
        c
    }

    #[test]
    fn a_full_car_rushes_an_unarmed_attacker_but_not_a_gunman() {
        let car = crowd(14, 7);
        let fist = Scene { allies: 0, fighters: 0, weapon: W_FIST, reloading: false, down: false, confined: true };
        let gun = Scene { weapon: W_GUN, ..fist };
        // Averaged over many cars of fourteen passengers.
        let (mut ff, mut fg, mut tg, mut call) = (0u32, 0u32, 0u32, 0u32);
        for k in 0..400 {
            let car = crowd(14, 100 + k);
            let a = count(&car, &fist, 9000 + k);
            let b = count(&car, &gun, 7000 + k);
            ff += a[FIGHT as usize];
            fg += b[FIGHT as usize];
            tg += b[TACKLE as usize];
            call += a[CALL as usize];
        }
        let ff = ff as f32 / 400.0;
        assert!(ff >= 2.0 && ff <= 6.0, "fist: {ff} of 14 step in");
        assert_eq!(fg, 0, "nobody rushes a gun face on");
        assert!((tg as f32 / 400.0) < 1.0, "a few tackle from behind: {}", tg as f32 / 400.0);
        assert!(call > 0);
        let _ = car;
    }

    #[test]
    fn numbers_and_weapons_move_the_odds_the_right_way() {
        let young = Bystander { male: true, decade: 2, build: B_ADULT, dist: 3.0, behind: false };
        let base = Scene { allies: 1, fighters: 0, weapon: W_FIST, reloading: false, down: false, confined: false };
        let mut last = -1.0;
        for n in 1..14 {
            let p = fight_chance(&young, &Scene { allies: n, ..base });
            assert!(p >= last, "more people never lowers the odds");
            last = p;
        }
        let alone = fight_chance(&young, &base);
        let many = fight_chance(&young, &Scene { allies: 10, ..base });
        assert!(alone < 0.1 && many > 0.5, "alone {alone}, ten {many}");
        let stun = fight_chance(&young, &Scene { allies: 10, weapon: W_STUN, ..base });
        let gas = fight_chance(&young, &Scene { allies: 10, weapon: W_GAS, ..base });
        let gun = fight_chance(&young, &Scene { allies: 10, weapon: W_GUN, ..base });
        assert!(many > stun && stun > gas && gas > gun && gun == 0.0);
        // A held attacker draws more in.
        assert!(fight_chance(&young, &Scene { allies: 4, down: true, ..base }) > fight_chance(&young, &Scene { allies: 4, ..base }));
        // Tackling a gunman: only from behind or while he reloads, and only close.
        let g = Scene { allies: 8, weapon: W_GUN, ..base };
        assert_eq!(tackle_chance(&young, &g), 0.0);
        assert!(tackle_chance(&Bystander { behind: true, ..young }, &g) > 0.05);
        assert!(tackle_chance(&young, &Scene { reloading: true, ..g }) > 0.05);
        assert_eq!(tackle_chance(&Bystander { behind: true, dist: 12.0, ..young }, &g), 0.0);
    }

    #[test]
    fn children_and_the_elderly_never_fight_and_women_less_often() {
        let s = Scene { allies: 12, fighters: 3, weapon: W_FIST, reloading: false, down: true, confined: true };
        for (decade, build) in [(0, B_CHILD), (7, B_OLD), (6, B_OLD)] {
            for male in [true, false] {
                let b = Bystander { male, decade, build, dist: 2.0, behind: true };
                assert_eq!(fight_chance(&b, &s), 0.0);
                for k in 0..50 {
                    let r = resist_role(&b, &s, k as f32 / 50.0, 0.99);
                    assert!(r != FIGHT && r != TACKLE);
                }
            }
        }
        let m = Bystander { male: true, decade: 3, build: B_ADULT, dist: 2.0, behind: false };
        let f = Bystander { male: false, ..m };
        assert!(fight_chance(&m, &s) > fight_chance(&f, &s) && fight_chance(&f, &s) > 0.0);
    }

    #[test]
    fn alone_at_night_people_mostly_get_away_or_call() {
        let lone = Scene { allies: 1, fighters: 0, weapon: W_FIST, reloading: false, down: false, confined: false };
        let mut fights = 0;
        let mut s = 3u32;
        for k in 0..2000 {
            let b = crowd(1, 50 + k)[0];
            if resist_role(&b, &lone, rng(&mut s), rng(&mut s)) == FIGHT {
                fights += 1;
            }
        }
        assert!(fights < 120, "{fights} of 2000 lone passers-by fight");
    }

    #[test]
    fn standing_places_keep_clear_of_each_other_and_the_seats() {
        let slots = car_slots();
        for s in &slots {
            assert!(clear_of_seats(s[0], s[1]), "slot {s:?} is in front of a seat");
            assert!(s[0].abs() < CAR_HW - BODY && s[1].abs() < CAR_HL - BODY);
        }
        // Fill a car one by one with the player standing in the middle: nobody overlaps.
        for seed in 0..50u32 {
            let mut r = seed + 1;
            let mut taken: Vec<[f32; 2]> = vec![[0.1, 0.3]];
            loop {
                match pick_slot(&slots, &taken, 0.55, rng(&mut r)) {
                    Some(i) => taken.push([slots[i][0], slots[i][1]]),
                    None => break,
                }
            }
            assert!(taken.len() > 25, "a car holds more than {} standing", taken.len());
            for a in 0..taken.len() {
                for b in a + 1..taken.len() {
                    let d = (taken[a][0] - taken[b][0]).hypot(taken[a][1] - taken[b][1]);
                    assert!(d >= 0.55, "{:?} and {:?} {d:.2} m apart", taken[a], taken[b]);
                }
            }
        }
        // The nearest free place to a point, never a taken one.
        let taken = vec![[slots[0][0], slots[0][1]]];
        let k = nearest_slot(&slots, &taken, 0.55, slots[0][0], slots[0][1]).unwrap();
        assert!(k != 0 && (slots[k][0] - slots[0][0]).hypot(slots[k][1] - slots[0][1]) >= 0.55);
        // A seated passenger's knees: in front of a bench, near the bench face.
        assert!(!clear_of_seats(0.8, -5.0));
        assert!(clear_of_seats(0.45, -5.0));
        assert!(clear_of_seats(1.1, -2.5), "beside a door is free");
    }
}
