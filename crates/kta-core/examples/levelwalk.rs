// Which level the player is on, step by step, with the game's own World::step: walks street exits
// down to their landing and back up (steady frames, frame spikes, sprinting jumps), drops into the
// open holes (over the parapet, stations opened late), stands on the street over covered flights and
// under raised ones, and drives up on to decks. Exits 1 when any of them is judged wrong:
// cargo run --release -p kta-core --example levelwalk -- web/public/data/tiles seoul [every nth exit]
// PART=k/n does only every nth of those exits, from the k-th (the other tests with part 0); SAY=all
// names every fault, not the first six of a kind.
// AT=x,z does the exit there alone, and says the way taken and where it stopped.
use kta_core::sim::input;
use kta_core::{subway, World};

/// One leg of a walk: the longest a frame may be off from the floor it stands on.
const TOL: f32 = 0.45;

struct Tally {
    name: &'static str,
    all: usize,
    bad: usize,
}

impl Tally {
    fn new(name: &'static str) -> Self {
        Tally { name, all: 0, bad: 0 }
    }
    fn add(&mut self, ok: bool, what: impl FnOnce() -> String) {
        self.all += 1;
        if !ok {
            self.bad += 1;
            if self.bad <= 6 || std::env::var_os("SAY").is_some() {
                println!("  {}: {}", self.name, what());
            }
        }
    }
}

/// Walk along `path` (sprinting) until its end; `each` sees the world after every frame.
fn walk(w: &mut World, path: &[[f32; 2]], dt: f32, lift: f32, mut each: impl FnMut(&World)) -> bool {
    let mut i = 1;
    let mut best = (f32::MAX, 0);
    for n in 0..6000 {
        let p = [w.player.state[0], w.player.state[2]];
        let d = [path[i][0] - p[0], path[i][1] - p[1]];
        let l = d[0].hypot(d[1]);
        // (a long frame carries a walker past the point: a wider catch, but no wider than a step,
        // or he turns before the corner he is to go round)
        if l < (0.35 + dt * 1.4).max(0.4) {
            i += 1;
            best = (f32::MAX, n);
            if i == path.len() {
                return true;
            }
            continue;
        }
        if l < best.0 - 0.02 {
            best = (l, n);
        } else if n - best.1 > 240 {
            return false;
        }
        w.player.lift = lift;
        w.player.air = lift > 0.0;
        w.step(dt, input::FWD | if dt < 0.05 { input::RUN } else { 0 }, [d[0] / l, d[1] / l]);
        each(w);
    }
    false
}

/// Come to rest: a spawn leaves the player the velocity he had, and one still sprinting from the
/// stair before slid half a metre aside, on to the wrong lane. (What a walk finds must not hang on
/// which was walked before it: PART.)
fn rest(w: &mut World) {
    let at = (w.player.state[0], w.player.state[2], w.player.state[1]);
    w.player.lift = 0.0;
    w.player.air = false;
    for _ in 0..90 {
        w.step(1.0 / 60.0, 0, [0.0, 1.0]);
        w.spawn_at(at.0, at.1, at.2);
    }
    w.player.boost = 0.0;
    w.player.state[4] = 0.0;
}

/// At rest at `p` in the street, the station (`open`) there or yet to come.
fn rest_at(w: &mut World, open: bool, p: [f32; 2]) {
    w.under_enabled = false;
    for _ in 0..90 {
        w.spawn(p[0], p[1]);
        w.step(1.0 / 60.0, 0, [0.0, 1.0]);
    }
    w.under_enabled = open;
    w.spawn(p[0], p[1]);
    w.player.state[4] = 0.0;
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let nth: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(6);
    let part: (usize, usize) = std::env::var("PART").ok().and_then(|s| s.split_once('/').map(|(k, n)| (k.parse().unwrap(), n.parse().unwrap()))).unwrap_or((0, 1));
    let at_: Option<[f32; 2]> = std::env::var("AT").ok().and_then(|s| s.split_once(',').map(|(x, z)| [x.parse().unwrap(), z.parse().unwrap()]));
    let mut w = World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    w.under_enabled = true;

    let runs: Vec<([f32; 6], Vec<[f32; 2]>)> = w.under.exit_runs.iter().map(|r| [r[0], r[1], r[2], r[3], r[4], r[5]]).zip(w.under.exit_paths.iter().cloned()).collect();
    let mut shut: Vec<String> = Vec::new();
    let mut steady =Tally::new("walk down and up, 60 Hz");
    let mut spike = Tally::new("walk down and up, 4 Hz");
    let mut jump = Tally::new("in at a jump");
    let mut drop = Tally::new("over the parapet into the hole");
    let mut late = Tally::new("station opened with the player in its hole");
    let mut over = Tally::new("on the street over a covered flight");
    let mut below = Tally::new("on the street under a raised flight");
    for (i, (r, path)) in runs.iter().enumerate() {
        // (an exit may open on a deck or in an underpass: the height of its open end)
        let lvl = w.under.exit_level(i);
        let up = r[4] > 0.0 || lvl != 0.0;
        if !up && i % nth != 0 || i % part.1 != part.0 || at_.is_some_and(|p| (p[0] - r[0]).hypot(p[1] - r[1]) > 1.5) {
            continue;
        }
        let d = [path[1][0] - path[0][0], path[1][1] - path[0][1]];
        let l = d[0].hypot(d[1]);
        let d = [d[0] / l, d[1] / l];
        let at = |t: f32| [path[0][0] + d[0] * t, path[0][1] + d[1] * t];
        // from 1.5 m out on the street
        let mut down = vec![at(-1.5)];
        down.extend(path.iter().skip(1));
        // (stops 0.4 m short of the landing's end, as examples/stairwalk does: its wall is there)
        let (e, b) = (down[down.len() - 1], down[down.len() - 2]);
        let l = (e[0] - b[0]).hypot(e[1] - b[1]).max(1e-3);
        *down.last_mut().unwrap() = [e[0] + (b[0] - e[0]) / l * 0.4, e[1] + (b[1] - e[1]) / l * 0.4];
        // (a planned station's: the way the game's own search takes between its rails, on to the
        // floor it joins)
        let own = w.under.exit_planned(i);
        let mut foot_of = None;
        if own {
            let l = (e[0] - b[0]).hypot(e[1] - b[1]).max(1e-3);
            // (as far beyond its end as one can stand, up to 1.2 m: a passage may turn there)
            let stands = |w: &World, p: [f32; 2]| {
                let mut q = p;
                w.under.grid(r[4]).resolve(&mut q, kta_core::sim::BODY_R);
                (q[0] - p[0]).hypot(q[1] - p[1]) < 0.02 && w.under.floor(p, r[4]).is_some_and(|f| (f - r[4]).abs() < 0.05)
            };
            let on = (0..=12).rev().map(|k| k as f32 * 0.1).find(|k| stands(&w, [e[0] + (e[0] - b[0]) / l * k, e[1] + (e[1] - b[1]) / l * k])).unwrap_or(0.0);
            let foot = [e[0] + (e[0] - b[0]) / l * on, r[4], e[1] + (e[1] - b[1]) / l * on];
            foot_of = Some(foot);
            let head = at(0.4);
            let y = w.under.stair_entry(head, lvl).unwrap_or(lvl);
            // (rides up alone: the way back is what there is)
            let mut way = w.under.route_near([head[0], y, head[1]], foot, w.map.exit_half_at(r));
            if way.is_empty() {
                way = w.under.route_near(foot, [head[0], y, head[1]], w.map.exit_half_at(r));
                way.reverse();
            }
            if way.is_empty() {
                shut.push(format!("({:.0}, {:.0}): no way between its street end and the floor it joins", r[0], r[1]));
                continue;
            }
            // (straight out of the lane it starts in)
            let into = (way[0][0] - path[0][0]) * d[0] + (way[0][2] - path[0][1]) * d[1];
            down = vec![[way[0][0] - d[0] * (into + 1.5), way[0][2] - d[1] * (into + 1.5)]];
            down.extend(way.iter().map(|p| [p[0], p[2]]));
            // (the search ends within reach of it, maybe still on the flight: on to the floor in the
            // lane it came by, since the middle may lie behind the rail between two lanes)
            let f = [(e[0] - b[0]) / l, (e[1] - b[1]) / l];
            let q = down[down.len() - 1];
            let mut left = ((foot[0] - q[0]) * f[0] + (foot[2] - q[1]) * f[1]).max(0.0);
            while left > 0.0 && !stands(&w, [q[0] + f[0] * left, q[1] + f[1] * left]) {
                left = (left - 0.1).max(0.0);
            }
            down.push([q[0] + f[0] * left, q[1] + f[1] * left]);
        }
        let mut back = down.clone();
        back.reverse();
        for (dt, lift, t) in [(1.0 / 60.0, 0.0, &mut steady), (0.25, 0.0, &mut spike), (1.0 / 60.0, 0.6, &mut jump)] {
            if lvl == 0.0 {
                w.spawn(down[0][0], down[0][1]);
            } else {
                w.spawn_at(down[0][0], down[0][1], lvl);
            }
            rest(&mut w);
            let (mut flips, mut was, mut off) = (0, false, 0.0f32);
            // (where he was each frame: said of a fault; there are no people or cars in this world)
            let mut track: Vec<([f32; 3], bool)> = Vec::new();
            let mut see = |w: &World| {
                if w.underground != was {
                    flips += 1;
                    was = w.underground;
                }
                let s = &w.player.state;
                let p = [s[0], s[2]];
                track.push(([p[0], s[1], p[1]], w.underground));
                let want = if w.underground { w.under.floor(p, s[1]).unwrap_or(f32::NAN) } else if lvl != 0.0 { w.level_y(p, s[1], 1.0).unwrap_or(f32::NAN) } else { w.ground_height(p) };
                let e = (want - s[1]).abs();
                off = off.max(if e.is_nan() { 9.0 } else { e });
            };
            let mut got = walk(&mut w, &down, dt, lift, &mut see);
            // (a jump may take him over a rail into the next lane: he lands and finds his way from there)
            if let Some(foot) = foot_of.filter(|_| !got && lift > 0.0 && w.underground) {
                w.player.lift = 0.0;
                w.player.air = false;
                w.step(dt, 0, d);
                let p = [w.player.state[0], w.player.state[1], w.player.state[2]];
                let way: Vec<[f32; 2]> = std::iter::once([p[0], p[2]]).chain(w.under.route_near(p, foot, 0.35).iter().map(|p| [p[0], p[2]])).collect();
                // (on to an escalator that runs up alone: it takes him back to the street, no trap)
                if way.len() < 2 && w.under.route_near(p, [path[0][0] + d[0] * 0.4, lvl, path[0][1] + d[1] * 0.4], w.map.exit_half_at(r)).len() > 1 {
                    continue;
                }
                got = way.len() > 1 && walk(&mut w, &way, dt, 0.0, &mut see);
            }
            let y0 = w.player.state[1];
            let under = w.underground;
            if at_.is_some() {
                let p = [w.player.state[0], w.player.state[2]];
                println!("{} way {down:.1?}\n  from the street at {:.2}, got {got}, stopped at {p:.2?} y {y0:.2}", t.name, w.ground_height(down[0]));
                for g in w.under.grid(y0).segs.iter().filter(|g| { let q = kta_core::geom::closest_on_segment(p, g[0], g[1]).0; (q[0] - p[0]).hypot(q[1] - p[1]) < 0.5 }) {
                    println!("    wall {:.2?} to {:.2?}", g[0], g[1]);
                }
                let l = (down[1][0] - down[0][0]).hypot(down[1][1] - down[0][1]);
                let f = [(down[1][0] - down[0][0]) / l, (down[1][1] - down[0][1]) / l];
                let row: Vec<String> = (0..16).map(|k| [down[0][0] + f[0] * k as f32 * 0.3, down[0][1] + f[1] * k as f32 * 0.3]).map(|q| format!("{:.2} st {:.1?} bed {:.1?}{}", w.ground_height(q), w.under.floor(q, 0.0), w.map.streams.as_ref().and_then(|c| c.bed(q, w.map.land.as_deref())), if w.map.streams.as_ref().is_some_and(|c| c.void(q)) { " void" } else { "" })).collect();
                println!("    ground, stair and stream bed each 0.3 m of it: {}", row.join(" | "));
                println!("    of the street: {:?}", w.contact_at(p[0], p[1], 0.35));
            }
            let home = got && walk(&mut w, &back, dt, 0.0, &mut see);
            let y1 = w.player.state[1];
            if !got && flips == 0 {
                // never reached the stair: something of the street stands before its open end
                let way: Vec<String> = (0..8).map(|k| at(-1.5 + k as f32 * 0.3)).map(|p| { let c = w.contact_at(p[0], p[1], 0.27); format!("{}:{:.2}", c[0], c[1]) }).collect();
                // (a fault of the map or the station's layout, not of the level: counted apart)
                shut.push(format!("({:.0}, {:.0}) {}: kind:depth from 1.5 m out to 0.6 m in {}", r[0], r[1], t.name, way.join(" ")));
                continue;
            }
            let ok = got && under && (y0 - r[4]).abs() < 0.1 && home && !w.underground && (y1 - lvl).abs() < 0.4 && flips == 2 && off < TOL;
            if !ok && std::env::var_os("SAY").is_some() {
                let side = |p: &[f32; 3]| (p[0] - down[0][0]) * d[1] - (p[2] - down[0][1]) * d[0];
                let row: Vec<String> = track.iter().step_by(12).take(26).map(|(p, u)| format!("{:.2},{:.2} y{:.2} side {:.2}{}", p[0], p[2], p[1], side(p), if *u { " in" } else { "" })).collect();
                println!("  track of ({:.0}, {:.0}), {} frames: {}", r[0], r[1], track.len(), row.join(" | "));
                let p = track.last().map_or([0.0; 3], |t| t.0);
                for g in w.under.grid(p[1]).segs.iter().filter(|g| { let q = kta_core::geom::closest_on_segment([p[0], p[2]], g[0], g[1]).0; (q[0] - p[0]).hypot(q[1] - p[2]) < 0.5 }) {
                    println!("    wall {:.2?} to {:.2?}", g[0], g[1]);
                }
                println!("    carried {:?}, way {:.2?}", w.under.carry([p[0], p[2]], p[1]), &down[..down.len().min(6)]);
            }
            t.add(ok, || format!("exit ({:.0}, {:.0}) to {:.1}: down {got} y {y0:.2} under {under}, back {home} y {y1:.2} under {}, level changes {flips}, furthest off the floor {off:.2}", r[0], r[1], r[4], w.underground));
        }
        if !up {
            for t in [1.4, 2.5, 4.0, 5.6f32] {
                let p = at(t);
                for (open, tally) in [(true, &mut drop), (false, &mut late)] {
                    w.spawn(p[0], p[1]);
                    rest_at(&mut w, open, p);
                    for _ in 0..30 {
                        w.step(1.0 / 60.0, 0, d);
                    }
                    w.under_enabled = true;
                    for _ in 0..60 {
                        w.step(1.0 / 60.0, 0, d);
                    }
                    let s = &w.player.state;
                    // (a wall may have moved him along the flight: the floor where he is now)
                    let f = w.under.floor([s[0], s[2]], s[1]);
                    tally.add(w.underground && (s[1] < -0.4 || own && s[1] < -0.02) && f.is_some_and(|f| (f - s[1]).abs() < 0.1),|| format!("exit ({:.0}, {:.0}) {t} m in: under {} y {:.2}, stair {f:?}", r[0], r[1], w.underground, s[1]));
                }
            }
            for t in [subway::ENT_OPEN_LEN + 1.0, subway::ENT_OPEN_LEN + 3.0] {
                let p = at(t);
                w.spawn(p[0], p[1]);
                for _ in 0..30 {
                    w.step(1.0 / 60.0, 0, d);
                }
                over.add(!w.underground && w.player.state[1].abs() < 0.4, || format!("({:.1}, {:.1}): under {} y {:.2}", p[0], p[1], w.underground, w.player.state[1]));
            }
        }
    }
    let raised: Vec<subway::Space> = w.under.spaces.iter().filter(|s| s.kind == subway::EXIT_STAIR && s.y0.max(s.y1) > 2.8).cloned().collect();
    for s in raised.iter().filter(|_| part.0 == 0) {
        for k in [-0.8f32, -0.4, 0.0, 0.4, 0.8] {
            let p = s.world([0.0, s.hz * k]);
            // (a switchback's upper flight over the foot of its first one: that foot is stepped on)
            let foot = |o: &&subway::Space| o.kind == subway::EXIT_STAIR && o.contains(p, 0.3) && o.floor(p) < 2.7;
            if s.floor(p) < 2.7 || w.under.spaces.iter().find(foot).is_some() {
                continue;
            }
            w.spawn(p[0], p[1]);
            let mut wrong = 0;
            for _ in 0..30 {
                w.step(1.0 / 60.0, 0, [0.0, 1.0]);
                wrong += w.underground as u32;
            }
            // (and with nobody else to flip it back within the frame)
            w.step(0.25, 0, [0.0, 1.0]);
            below.add(wrong == 0 && !w.underground, || format!("({:.1}, {:.1}) flight {:.1} m up: judged in the station {wrong} frames of 30", p[0], p[1], s.floor(p)));
        }
    }

    // Transfers: every escalator and walkway one rides, the two shafts down through the street from
    // an elevated station among them, along each of its lanes both ways (one of them against it).
    let mut belts = Tally::new("escalators, walkways and shafts of transfers");
    let mut asked = Tally::new("what stands there is on the station's level");
    let feats: Vec<[f32; 7]> = w.under.features.chunks(7).map(|f| [f[0], f[1], f[2], f[3], f[4], f[5], f[6]]).filter(|f| f[0] == subway::F_RIDE || f[0] == subway::F_WALKWAY).collect();
    for f in feats.iter().filter(|_| part.0 == 0) {
        let (rise, hw) = if f[0] == subway::F_RIDE { (f[6], subway::RIDE_HW) } else { (0.0, f[6] * 0.5) };
        let (s, c) = f[4].sin_cos();
        let at = |u: f32, v: f32| [f[1] + u * c + v * s, f[3] - u * s + v * c];
        for lane in [-0.5f32, 0.5] {
            let ends = [(at(lane * hw, -f[5] * 0.5 - 0.6), f[2]), (at(lane * hw, f[5] * 0.5 + 0.6), f[2] + rise)];
            for (a, b) in [(ends[0], ends[1]), (ends[1], ends[0])] {
                // (at rest: the speed left from the leg before swung him round past the balustrade)
                w.spawn_at(a.0[0], a.0[1], a.1);
                (0..60).for_each(|_| w.step(1.0 / 60.0, 0, [0.0, 1.0]));
                let k = w.spawn_at(a.0[0], a.0[1], a.1);
                w.player.state[4] = 0.0;
                let (mut street, mut off) = (0, 0.0f32);
                let got = walk(&mut w, &[a.0, b.0], 1.0 / 60.0, 0.0, |w| {
                    let s = &w.player.state;
                    street += !w.underground as u32;
                    off = off.max(w.under.floor([s[0], s[2]], s[1]).map_or(9.0, |f| (f - s[1]).abs()));
                });
                let y = w.player.state[1];
                let (dx, dz) = (w.player.state[0] - f[1], w.player.state[2] - f[3]);
                let (u, v) = (dx * c - dz * s, dx * s + dz * c);
                // (what stands within 0.4 m of where he stopped, across and along the belt)
                if !got && std::env::var("WALLS").is_ok() {
                    let me = [w.player.state[0], w.player.state[2]];
                    for g in w.under.grid(y).segs.iter() {
                        let (q, _) = kta_core::geom::closest_on_segment(me, g[0], g[1]);
                        if (q[0] - me[0]).hypot(q[1] - me[1]) < 0.4 {
                            let l = |p: [f32; 2]| ((p[0] - f[1]) * c - (p[1] - f[3]) * s, (p[0] - f[1]) * s + (p[1] - f[3]) * c);
                            println!("    wall {:.2?} to {:.2?}", l(g[0]), l(g[1]));
                        }
                    }
                }
                belts.add(k == kta_core::level::STATION && got && street == 0 && off < TOL && (y - b.1).abs() < 0.4, || format!("({:.0}, {:.0}) {:.1} -> {:.1}, lane {lane}: level {k}, got {got}, y {y:.2}, {street} frames on the street, off {off:.2}, stopped at {u:.2} across, {v:.2} along of {:.2}", f[1], f[3], a.1, b.1, f[5] * 0.5));
            }
            // (a centimetre inside the ends: on the very edge of two floors rounding finds neither)
            for n in 0..=20 {
                let t = (n as f32 / 20.0).clamp(0.01 / f[5], 1.0 - 0.01 / f[5]);
                let (p, y) = (at(lane * hw, f[5] * (t - 0.5)), f[2] + rise * t);
                let (g, k) = w.floor_under(p, y);
                asked.add(k == kta_core::level::STATION && (g - y).abs() < 0.1, || format!("({:.0}, {:.0}) at {y:.2}: floor {g:.2}, level {k}", p[0], p[1]));
            }
        }
    }

    // Decks: a car driven up on to them, as play.ts moves it (vehicle_deck, place_player): the
    // height the core tells everything else, then the driver getting out up there.
    let mut drive = Tally::new("driving on a deck: the height the core holds");
    let mut out_of = Tally::new("getting out of the car on a deck");
    let lv = w.map.levels.clone().unwrap();
    let decks: Vec<(usize, [f32; 2], [f32; 2], f32)> = (0..w.map.roads.len())
        .filter_map(|wi| {
            let (pts, hs) = lv.profile(wi)?;
            let k = (0..pts.len() - 1).max_by(|&a, &b| hs[a].partial_cmp(&hs[b]).unwrap())?;
            (hs[k] > 3.0).then(|| (wi, pts[k], pts[k + 1], hs[k]))
        })
        .step_by(12)
        .collect();
    for (wi, p, q, h) in decks.into_iter().filter(|_| part.0 == 0) {
        let l = (q[0] - p[0]).hypot(q[1] - p[1]).max(1e-3);
        let d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        w.driving = true;
        w.spawn(p[0], p[1]);
        let (mut c, mut y) = (p, h + 0.07);
        for i in 0..40 {
            let to = [p[0] + d[0] * i as f32 * 0.05, p[1] + d[1] * i as f32 * 0.05];
            let o = w.vehicle_deck(c, to, y, 0.9);
            (c, y) = ([o[0], o[1]], o[2]);
            w.carry_player(c[0], c[1], y, 0.0, 3.0);
            w.step(1.0 / 60.0, 0, d);
        }
        let got = w.player.state[1];
        drive.add((got - y).abs() < 0.5, || format!("way {wi} at ({:.0}, {:.0}): car at {y:.2}, player at {got:.2}", c[0], c[1]));
        w.driving = false;
        w.spawn_at(c[0], c[1], y);
        for _ in 0..20 {
            w.step(1.0 / 60.0, 0, d);
        }
        let s = &w.player.state;
        out_of.add((s[1] - y).abs() < 0.8, || format!("way {wi}: car at {y:.2}, on foot at {:.2} on_level {}", s[1], w.on_level));
    }

    println!("stairs never reached, shut off by something in the street (1 wall, 2 light box, 4 street furniture): {}", shut.len());
    for s in &shut {
        println!("  {s}");
    }
    let mut bad = 0;
    for t in [steady, spike, jump, drop, late, over, below, belts, asked, drive, out_of] {
        println!("{:<48} {:>5}, wrong {}", t.name, t.all, t.bad);
        bad += t.bad;
    }
    std::process::exit((bad > 0) as i32);
}
