//! Road height profiles (grade separation) on the whole map: solve time, counts, and the ways
//! off the ground around the Han river interchanges.
//! Usage: levelcheck <tiles_dir> <region> [x z r]
use kta_core::{data, roadlevel::Levels};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let dir = std::path::Path::new(&a[1]);
    let region = &a[2];
    let mut names: Vec<_> = std::fs::read_dir(dir)
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_")))
        .collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 {
            m = t;
        } else {
            m.merge(t);
        }
    }
    // LAND=<region>.terrain.bin: the decks laid over the land, as the game does
    if let Ok(p) = std::env::var("LAND") {
        m.land = kta_core::terrain::Terrain::from_bin(&std::fs::read(p).unwrap()).map(std::sync::Arc::new);
    }
    let t0 = std::time::Instant::now();
    let lv = Levels::new(&m);
    println!("solve {:.0} ms, raised {} sunk {} crossings {} short {}", t0.elapsed().as_secs_f64() * 1e3, lv.stats[0], lv.stats[1], lv.stats[2], lv.stats[3]);
    // the rest of boot stage 1 that the grade separation, roadside and railway add (World::new)
    let lap = std::time::Instant::now();
    let mut tick = |name: &str, t: &mut std::time::Instant| {
        print!("{name} {:.0} ms  ", t.elapsed().as_secs_f64() * 1e3);
        *t = std::time::Instant::now();
    };
    let mut t = lap;
    let walls = lv.walls(&m);
    tick("walls", &mut t);
    let piers = lv.piers(&m);
    tick("piers", &mut t);
    let boxes = lv.wall_boxes(&m, &walls);
    tick("wall boxes", &mut t);
    let _grids = Levels::band_grids(&walls);
    tick("band grids", &mut t);
    let mut m2 = m.clone();
    m2.levels = Some(std::sync::Arc::new(Levels::new(&m)));
    t = std::time::Instant::now();
    let bars = kta_core::roadside::barriers(&m2);
    tick("barriers", &mut t);
    let rail = kta_core::railway::Railway::new(&m2);
    tick("railway", &mut t);
    let _j = kta_core::lanes::joints(&m2);
    tick("joints", &mut t);
    if std::env::var("PROPS").is_ok() {
        let _p = kta_core::props::Props::new(&m);
        tick("props (flat)", &mut t);
        let _p = kta_core::props::Props::new(&m2);
        tick("props (levels)", &mut t);
    }
    println!("\n  obstacles added: barrier quads {}, wall boxes {}, piers {}, railway {}", kta_core::roadside::obstacle_quads(&bars).len(), boxes.len(), piers.len(), rail.obstacles().len());
    let sites: Vec<(&str, f32, f32, f32)> = if a.len() >= 6 {
        vec![("probe", a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap())]
    } else {
        vec![
            ("1 seongsan S", -3583.0, 1105.0, 500.0),
            ("2 yeouido W", -1279.0, 3228.0, 500.0),
            ("5 yanghwa N", -1402.0, 1182.0, 400.0),
            ("6 mapo N", 1475.0, 2211.0, 400.0),
            ("8 wonhyo N", 2401.0, 3029.0, 400.0),
            ("9 seogang N", 371.0, 1436.0, 300.0),
        ]
    };
    let mut lift = 0.0f32;
    let mut sink = 0.0f32;
    for p in lv.prof.iter().flatten() {
        for h in &p.1 {
            lift = lift.max(*h);
            sink = sink.min(*h);
        }
    }
    println!("highest {lift:.1} m, deepest {sink:.1} m");
    for (name, x, z, r) in sites {
        let mut n = 0;
        let mut out = String::new();
        for (wi, p) in lv.prof.iter().enumerate() {
            let Some((pts, hs)) = p else { continue };
            if !pts.iter().any(|q| (q[0] - x).hypot(q[1] - z) < r) {
                continue;
            }
            n += 1;
            let len: f32 = pts.windows(2).map(|s| (s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1])).sum();
            let (lo, hi) = hs.iter().fold((f32::MAX, f32::MIN), |a, &h| (a.0.min(h), a.1.max(h)));
            let (kind, nm) = if wi < lv.nr { (m.roads[wi].kind & 0x7f, m.name(m.roads[wi].name)) } else { (99, m.name(m.tunnels[wi - lv.nr].name)) };
            let e = if wi < lv.nr { m.ext(wi) } else { Default::default() };
            out += &format!("  way {wi} kind {kind} layer {} flags {:#04x} len {len:.0} h {lo:.1}..{hi:.1} {:?} from {:?}\n", e.layer, e.flags, nm, [pts[0][0].round(), pts[0][1].round()]);
        }
        println!("{name}: {n} ways off the ground\n{out}");
        if name == "probe" {
            let near = |q: &[f32; 2]| (q[0] - x).hypot(q[1] - z) < r.min(40.0);
            for w in lv.walls(&m) {
                if let Some(i) = w.pts.iter().position(near) {
                    println!("  wall way {} side {} at {:?} y {:.1} ({} pts)", w.way, w.side, [w.pts[i][0].round(), w.pts[i][1].round()], w.ys[i], w.pts.len());
                }
            }
            for b in lv.wall_boxes(&m, &lv.walls(&m)) {
                if b.0.iter().any(near) {
                    println!("  street box {:?} h {:.1}", [b.0[0][0].round(), b.0[0][1].round()], b.1);
                }
            }
            for p in lv.piers(&m) {
                if near(&p.p) {
                    println!("  pier {:?} h {:.1}", [p.p[0].round(), p.p[1].round()], p.h);
                }
            }
        }
    }
}
