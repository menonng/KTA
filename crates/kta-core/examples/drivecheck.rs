//! Drives a sedan down every carriageway of the map the way a person at a keyboard does (a little
//! off the lane centre and weaving 0.3-0.6 m, about the speed limit) and counts the knocks the
//! game would register: the same three collision circles as `play.ts` (`wallsAt`: radius 0.95 of
//! the half width, along the car), the impact speed into whatever pushed them out, and what that
//! was (`World::contact_at`). Traffic (moving cars) is not here: see the browser tests.
//! Usage: drivecheck <tiles_dir> <region> [clutter=0.55] [csv_out]
//! ORDER=back: the tiles read last to first. The parked cars stand in the same places then (their
//! lot comes from the spot itself) and the driver's weaving comes from the road: a check of that.
//! REF=<tiles dir of another commit>: the roads that one has not are also counted apart, so that
//! crashes on roads added to the map are told from the ones on the roads both have.
use kta_core::contact;
use kta_core::data::{road, ONEWAY};

const KINDS: [&str; 8] = ["none", "wall", "light box", "parked car", "furniture", "alley clutter", "added box or level wall", "roadside barrier"];

struct Rng(u32);
impl Rng {
    fn f(&mut self) -> f32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 17;
        self.0 ^= self.0 << 5;
        (self.0 >> 8) as f32 / (1u32 << 24) as f32
    }
}

/// Mitred offset of a polyline (right-hand normal (-dz, dx), as traffic.ts `offsetLine`).
fn offset(p: &[[f32; 2]], off: f32) -> Vec<[f32; 2]> {
    let n = p.len();
    let mut out = Vec::with_capacity(n);
    for i in 0..n {
        let a = if i > 0 { [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]] } else { [p[1][0] - p[0][0], p[1][1] - p[0][1]] };
        let b = if i + 1 < n { [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]] } else { a };
        let (la, lb) = (a[0].hypot(a[1]).max(1e-4), b[0].hypot(b[1]).max(1e-4));
        let (na, nb) = ([-a[1] / la, a[0] / la], [-b[1] / lb, b[0] / lb]);
        let m = [na[0] + nb[0], na[1] + nb[1]];
        let ml = m[0].hypot(m[1]).max(1e-4);
        let m = [m[0] / ml, m[1] / ml];
        let k = 1.0 / (m[0] * na[0] + m[1] * na[1]).max(0.5);
        out.push([p[i][0] + m[0] * off * k, p[i][1] + m[1] * off * k]);
    }
    out
}

/// Points every `step` metres along a polyline, `trim` metres short of each end.
fn walk(p: &[[f32; 2]], step: f32, trim: f32) -> Vec<[f32; 2]> {
    let mut cum = vec![0.0f32];
    for w in p.windows(2) {
        cum.push(cum.last().unwrap() + (w[1][0] - w[0][0]).hypot(w[1][1] - w[0][1]));
    }
    let len = *cum.last().unwrap();
    let mut out = Vec::new();
    let mut s = trim;
    let mut i = 0;
    while s < len - trim {
        while i + 2 < cum.len() && cum[i + 1] < s {
            i += 1;
        }
        let l = (cum[i + 1] - cum[i]).max(1e-4);
        let t = ((s - cum[i]) / l).clamp(0.0, 1.0);
        out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]);
        s += step;
    }
    out
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    if std::env::var("ORDER").is_ok_and(|v| v == "back") {
        names.reverse();
    }
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let clutter: f32 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(0.55);
    let mut w = kta_core::World::new_on(&out, 20261127, 0, kta_core::terrain::Terrain::for_check(&a[1], &a[2])).unwrap();
    if let Ok(p) = std::env::var("COMPLEXES") {
        eprintln!("complexes laid out: {}", kta_core::complex::load_all(&mut w, &p));
    }
    // the hillside pilot as the client lays it (HILL=<region>.hillside.json, TERRAIN=<region>.terrain.bin)
    if let Ok(p) = std::env::var("HILL") {
        let t = std::env::var("TERRAIN").unwrap_or_else(|_| p.replace(".hillside.json", ".terrain.bin"));
        eprintln!("hillside wall pieces: +{}", kta_core::hill::load_for_check(&mut w, &t, &p));
    }
    // park furniture, fences and trunks as render/parks.ts adds them (park_geo OBS= dump)
    if let Ok(p) = std::env::var("PARKOBS") {
        let b: Vec<f32> = std::fs::read_to_string(&p).unwrap().split_ascii_whitespace().map(|s| s.parse().unwrap()).collect();
        w.add_obstacles(&b);
        eprintln!("park obstacles: +{}", b.len() / 6);
    }
    w.set_kit_density(clutter);
    // furniture touched: (road kind, footprint 0.1 m x 0.1 m, height 0.1 m) -> (steps, an example)
    let mut furn: std::collections::BTreeMap<(u8, u32, u32, u32), (usize, [f32; 2])> = Default::default();
    // sedan (CAR_HALF[0]) and the circles of play.ts wallsAt
    let (hw, hl) = (0.93f32, 2.42f32);
    let r = hw * 0.95;
    let lz = hl - hw * 0.9;
    const STEP: f32 = 0.4;
    // kind -> metres driven, contact episodes, damaging ones, 'crash' ones, crash by cause
    #[derive(Default, Clone)]
    struct K {
        m: f64,
        touch: usize,
        dmg: usize,
        crash: usize,
        /// crashes the game still calls crashes under the glance rule (play.ts / crashlog.ts)
        knock: usize,
        by: [usize; 8],
        touch_by: [usize; 8],
    }
    let mut by: std::collections::BTreeMap<u8, K> = Default::default();
    let mut crashes: Vec<(f32, f32, u8, u8, f32, f32)> = Vec::new();
    let mut rng;
    // the roads of REF by their ends and kind; km and crashes by cause on the roads both have and
    // on the ones only this map has
    let ends = |r: &kta_core::data::Road| (kta_core::data::vkey(r.pts[0]), kta_core::data::vkey(r.pts[r.pts.len() - 1]), r.kind);
    let ref_roads = std::env::var("REF").ok().map(|d| {
        let mut s = std::collections::HashSet::new();
        for f in std::fs::read_dir(&d).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))) {
            s.extend(kta_core::data::parse(&std::fs::read(f).unwrap()).unwrap().roads.iter().filter(|r| !r.pts.is_empty()).map(ends));
        }
        s
    });
    let mut split = [(0.0f64, [0usize; 8]); 2];
    // alley stations (0.4 m apart) and those with less than PASS metres of room to drive through
    const PASS: f32 = 3.0;
    let (mut narrow, mut passed) = (0usize, 0usize);
    for (ri, rd) in w.map.roads.iter().enumerate() {
        let k = rd.kind & 0x7f;
        if !matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::LINK) || rd.pts.len() < 2 {
            continue;
        }
        let oneway = rd.kind & ONEWAY != 0;
        let wd = rd.width;
        // lanes as traffic.ts buildLanes; an alley is driven down the middle
        let mut lanes: Vec<f32> = Vec::new();
        if k == road::RESIDENTIAL {
            lanes.push(0.0);
        } else if oneway {
            let nl = (wd / 3.3).round().max(1.0) as usize;
            for i in 0..nl {
                lanes.push(-wd / 2.0 + (i as f32 + 0.5) * wd / nl as f32);
            }
        } else {
            let nl = (wd / 2.0 / 3.3).round().max(1.0) as usize;
            for i in 0..nl {
                let o = (i as f32 + 0.5) * wd / 2.0 / nl as f32;
                lanes.push(o);
                lanes.push(-o);
            }
        }
        let trim = if k == road::RESIDENTIAL { 3.0 } else { (3.0 + wd * 0.45).min(9.0) };
        let speed = match k {
            road::PRIMARY | road::SECONDARY => 13.9,
            road::RESIDENTIAL => 8.3,
            _ => 11.1,
        };
        let added = ref_roads.as_ref().is_some_and(|s| !s.contains(&ends(rd))) as usize;
        let e = by.entry(k).or_default();
        for &base in &lanes {
            let line = offset(&rd.pts, base);
            let pts = walk(&line, STEP, trim);
            if pts.len() < 12 {
                continue;
            }
            // Each lane its own driver, from where the lane is: a road added to the map does not
            // change how all the others are driven.
            let key = |p: [f32; 2]| ((p[0] * 10.0).round() as i32 as u32).wrapping_mul(0x9E37_79B1) ^ ((p[1] * 10.0).round() as i32 as u32).wrapping_mul(0x85EB_CA77);
            rng = Rng((key(pts[0]).rotate_left(13) ^ key(pts[pts.len() - 1])).max(1));
            for _ in 0..4 {
                rng.f();
            }
            // the person's weave: two sines, 0.3-0.6 m all told, and a slow drift off centre
            let amp = 0.3 + rng.f() * 0.3;
            let (l1, l2) = (35.0 + rng.f() * 35.0, 9.0 + rng.f() * 8.0);
            let (f1, f2) = (rng.f() * 6.283, rng.f() * 6.283);
            let wob = |s: f32| amp * (0.75 * (s / l1 * 6.283 + f1).sin() + 0.25 * (s / l2 * 6.283 + f2).sin());
            let n = pts.len();
            let nrm = |i: usize| {
                let (p, q) = (pts[i.saturating_sub(1)], pts[(i + 1).min(n - 1)]);
                let d = [q[0] - p[0], q[1] - p[1]];
                let l = d[0].hypot(d[1]).max(1e-4);
                [-d[1] / l, d[0] / l]
            };
            // In an alley the driver keeps to the middle of the room the parked cars and walls
            // leave, seen a few metres ahead, and weaves less where it is tight.
            let mut aim = vec![(0.0f32, amp); n];
            if k == road::RESIDENTIAL {
                let half = (wd * 0.5).max(1.5);
                let m = ((half * 2.0) / 0.2).round() as usize + 1;
                let free: Vec<Vec<bool>> = (0..n)
                    .map(|i| {
                        let nn = nrm(i);
                        (0..m)
                            .map(|j| {
                                let o = -half + j as f32 * 0.2;
                                let p = [pts[i][0] + nn[0] * o, pts[i][1] + nn[1] * o];
                                let q = w.resolve_circle_at(p[0], p[1], w.map.road_lift(ri, p), 0.2);
                                (q[0] - p[0]).abs() + (q[1] - p[1]).abs() <= 1e-4
                            })
                            .collect()
                    })
                    .collect();
                let mut last = 0.0f32;
                for i in 0..n {
                    let (i0, i1) = (i.saturating_sub(6), (i + 15).min(n - 1));
                    let (mut best, mut run, mut open) = ((0usize, 0usize), (0usize, 0usize), false);
                    for j in 0..m {
                        if (i0..=i1).all(|t| free[t][j]) {
                            run = if open { (run.0, j + 1) } else { (j, j + 1) };
                            open = true;
                            if run.1 - run.0 > best.1 - best.0 {
                                best = run;
                            }
                        } else {
                            open = false;
                        }
                    }
                    // room (m) across the free run, the probe radius given back at both ends
                    let room = if best.1 > best.0 { (best.1 - best.0 - 1) as f32 * 0.2 + 0.4 } else { 0.0 };
                    if room < PASS {
                        narrow += 1;
                    }
                    if room >= 2.0 * hw + 0.1 {
                        last = -half + (best.0 + best.1 - 1) as f32 * 0.1;
                    }
                    aim[i] = (last, amp.min(((room * 0.5 - hw - 0.12).max(0.0)).max(0.0)));
                    passed += 1;
                }
                // eased: the car does not jump sideways
                for i in 1..n {
                    aim[i].0 = aim[i - 1].0 + (aim[i].0 - aim[i - 1].0) * 0.12;
                }
            }
            let pos: Vec<[f32; 2]> = (0..n)
                .map(|i| {
                    let nn = nrm(i);
                    let o = aim[i].0 + wob(i as f32 * STEP) * aim[i].1 / amp;
                    [pts[i][0] + nn[0] * o, pts[i][1] + nn[1] * o]
                })
                .collect();
            // contact episode: (max impact, its cause, where)
            let first = crashes.len();
            let mut ep: Option<(f32, u8, [f32; 2], f32)> = None;
            let mut gap = 0;
            let close = |ep: &mut Option<(f32, u8, [f32; 2], f32)>, e: &mut K, crashes: &mut Vec<(f32, f32, u8, u8, f32, f32)>| {
                if let Some((imp, c, p, d)) = ep.take() {
                    e.touch += 1;
                    e.touch_by[c as usize] += 1;
                    if imp > 2.58 {
                        e.dmg += 1;
                    }
                    // web/src/play/crashlog.ts: SCRAPE_V 3, GLANCE_V 7, GLANCE_RATIO 0.42
                    if imp > 4.0 && (imp >= 7.0 || imp >= speed * 0.42) {
                        e.knock += 1;
                    }
                    if imp > 4.0 {
                        e.crash += 1;
                        e.by[c as usize] += 1;
                        crashes.push((p[0], p[1], k, c, imp, d));
                    }
                }
            };
            for i in 0..n {
                // heading from 2 m behind to 2 m ahead (the car does not turn on the spot)
                let (p, q) = (pos[i.saturating_sub(5)], pos[(i + 5).min(n - 1)]);
                let d = [q[0] - p[0], q[1] - p[1]];
                let l = d[0].hypot(d[1]).max(1e-4);
                let h = [d[0] / l, d[1] / l];
                let (mut ox, mut oz, mut hits) = (0.0f32, 0.0f32, 0);
                let mut cause = (0.0f32, contact::NONE);
                for kk in [-1.0f32, 0.0, 1.0] {
                    let c = [pos[i][0] + h[0] * lz * kk, pos[i][1] + h[1] * lz * kk];
                    // off the ground (ramp, deck, cutting) only that level's walls count
                    let lift = w.map.road_lift(ri, c);
                    let m = w.resolve_circle_at(c[0], c[1], lift, r);
                    if (m[0] - c[0]).abs() + (m[1] - c[1]).abs() > 1e-4 {
                        ox += m[0] - c[0];
                        oz += m[1] - c[1];
                        hits += 1;
                        // off the ground the walls of that level (counted with the added boxes)
                        let ct = if lift.abs() > kta_core::roadlevel::EDGE { [contact::ADDED as f32, 1.0, c[0], c[1]] } else { w.contact_at(c[0], c[1], r) };
                        if ct[1] > cause.0 {
                            cause = (ct[1], ct[0] as u8);
                            if ct[0] as u8 == contact::PROP {
                                // furniture by its footprint size and height (which generator)
                                let (si, _, _) = w.grid.deepest(c, r).unwrap();
                                let oi = ((si - w.grid.walls - w.grid.signs) / 4) as usize;
                                let (q, h) = w.props.obstacles[oi];
                                let cc = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
                                let sz = |a: [f32; 2], b: [f32; 2]| ((a[0] - b[0]).hypot(a[1] - b[1]) * 10.0).round() as u32;
                                let e = furn.entry((k, sz(q[0], q[1]), sz(q[1], q[2]), (h * 10.0).round() as u32)).or_insert((0, cc));
                                e.0 += 1;
                            }
                        }
                    }
                }
                if hits == 0 {
                    gap += 1;
                    if gap > 2 {
                        close(&mut ep, e, &mut crashes);
                    }
                    continue;
                }
                gap = 0;
                let ol = ox.hypot(oz).max(1e-6);
                let imp = (-(h[0] * ox + h[1] * oz) / ol * speed).max(0.0);
                let cur = ep.get_or_insert((0.0, cause.1, pos[i], 0.0));
                if imp > cur.0 {
                    *cur = (imp, cause.1, pos[i], cause.0.max(cur.3));
                }
            }
            close(&mut ep, e, &mut crashes);
            e.m += STEP as f64 * n as f64;
            split[added].0 += STEP as f64 * n as f64;
            for c in &crashes[first..] {
                split[added].1[c.3 as usize] += 1;
            }
        }
    }
    let mut tot = K::default();
    println!("kind  km   touches/km  damaging/km  crash/km | crash/km by cause: {}", KINDS[1..].join(" / "));
    for (k, e) in &by {
        let km = e.m / 1000.0;
        let per = |x: usize| x as f64 / km.max(1e-6);
        println!(
            "{k:>4} {km:7.1} {:9.2} {:11.2} {:9.3} | {}",
            per(e.touch),
            per(e.dmg),
            per(e.crash),
            e.by[1..].iter().map(|&x| format!("{:.3}", per(x))).collect::<Vec<_>>().join(" / ")
        );
        tot.m += e.m;
        tot.touch += e.touch;
        tot.dmg += e.dmg;
        tot.crash += e.crash;
        tot.knock += e.knock;
        for i in 0..7 {
            tot.by[i] += e.by[i];
            tot.touch_by[i] += e.touch_by[i];
        }
    }
    let km = tot.m / 1000.0;
    for (k, e) in &by {
        println!("kind {k}: {:.3} crash/km left once grazes only scrape (glance rule)", e.knock as f64 / (e.m / 1000.0).max(1e-6));
    }
    println!("all: {:.3} crash/km left once grazes only scrape (glance rule)", tot.knock as f64 / km);
    println!("all  {km:7.1} {:9.2} {:11.2} {:9.3} | {}", tot.touch as f64 / km, tot.dmg as f64 / km, tot.crash as f64 / km, tot.by[1..].iter().map(|&x| format!("{:.3}", x as f64 / km)).collect::<Vec<_>>().join(" / "));
    if ref_roads.is_some() {
        for (name, (m, by)) in ["roads REF has too", "roads REF has not"].iter().zip(&split) {
            println!("{name}: {:.1} km, {:.3} crash/km | {}", m / 1000.0, by.iter().sum::<usize>() as f64 * 1000.0 / m.max(1.0), (1..8).map(|i| format!("{} {}", KINDS[i], by[i])).collect::<Vec<_>>().join(", "));
        }
    }
    println!("alleys: {:.1} km of {:.1} km ({:.2}%) leave less than {PASS} m to drive through (walls, parked cars, furniture; seen 2.4 m back to 6 m ahead)", narrow as f64 * STEP as f64 / 1000.0, passed as f64 * STEP as f64 / 1000.0, narrow as f64 * 100.0 / passed.max(1) as f64);
    println!("touches by cause: {}", (1..8).map(|i| format!("{} {}", KINDS[i], tot.touch_by[i])).collect::<Vec<_>>().join(", "));
    crashes.sort_by(|x, y| y.4.partial_cmp(&x.4).unwrap());
    for k in [1u8, 2, 3, 8, 4] {
        let list: Vec<_> = crashes.iter().filter(|c| c.2 == k).collect();
        println!("kind {k}: {} crashes; hardest:", list.len());
        for c in list.iter().take(6) {
            println!("  ({:.0}, {:.0}) {} {:.1} m/s, {:.2} m deep", c.0, c.1, KINDS[c.3 as usize], c.4, c.5);
        }
    }
    let mut fl: Vec<_> = furn.iter().collect();
    fl.sort_by(|a, b| b.1 .0.cmp(&a.1 .0));
    println!("furniture touched most (road kind, footprint, height: contact steps, e.g.):");
    for ((k, a, b, h), (n, cc)) in fl.iter().take(14) {
        println!("  kind {k}, {:.1} x {:.1} m, h {:.1}: {n} e.g. ({:.1}, {:.1})", *a as f32 / 10.0, *b as f32 / 10.0, *h as f32 / 10.0, cc[0], cc[1]);
    }
    if let Some(path) = a.get(4) {
        let mut s = String::from("x,z,kind,cause,impact,depth\n");
        for c in &crashes {
            s += &format!("{:.1},{:.1},{},{},{:.2},{:.2}\n", c.0, c.1, c.2, KINDS[c.3 as usize], c.4, c.5);
        }
        std::fs::write(path, s).unwrap();
    }
}
