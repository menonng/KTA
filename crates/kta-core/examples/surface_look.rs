//! What a ground-level station (crate::surface_station) makes of the map: the land's heights over
//! its ground, its building parts and tracks, and whether every street exit reaches every platform
//! floor and back on foot (a flood over the game's floors and walls, 0.4 m steps):
//! `cargo run --release -p kta-core --example surface_look -- web/public/data/tiles seoul`
//! `OUT=<file.json>` writes spaces, tracks and buildings for a drawing.
use kta_core::{data, overroad, subway, surface_station as ss, terrain};
use std::collections::{HashMap, VecDeque};

type Key = (i32, i32, i32);

/// Everywhere a walker gets to from p at height y (0.4 m cells, 0.5 m height bands).
fn flood(u: &subway::Underground, p: [f32; 2], y: f32) -> HashMap<Key, [f32; 3]> {
    const S: f32 = 0.4;
    let key = |p: [f32; 2], y: f32| ((p[0] / S).round() as i32, (p[1] / S).round() as i32, (y * 2.0).round() as i32);
    let mut seen: HashMap<Key, [f32; 3]> = HashMap::new();
    let mut q = VecDeque::new();
    seen.insert(key(p, y), [p[0], p[1], y]);
    q.push_back((p, y));
    while let Some((p, y)) = q.pop_front() {
        for d in 0..8 {
            let a = d as f32 * std::f32::consts::FRAC_PI_4;
            let (mut p2, mut y2, mut ok) = (p, y, true);
            for _ in 0..8 {
                let was = p2;
                p2 = [p2[0] + a.cos() * 0.07, p2[1] + a.sin() * 0.07];
                u.grid(y2).resolve(&mut p2, 0.27);
                match u.floor(p2, y2) {
                    Some(f) => y2 = f,
                    None => {
                        p2 = was;
                        ok = false;
                        break;
                    }
                }
            }
            let k = key(p2, y2);
            if ok && !seen.contains_key(&k) {
                seen.insert(k, [p2[0], p2[1], y2]);
                q.push_back((p2, y2));
            }
        }
    }
    seen
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    let mut files: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    files.sort();
    for p in files {
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    subway::strip_above_buildings(&mut m);
    subway::densify_above_tracks(&mut m);
    overroad::lift(&mut m);
    let nb = m.buildings.len();
    let lifted = ss::settle(&mut m);
    println!("buildings {nb} -> {}, lifted parts {:?}", m.buildings.len(), lifted.iter().map(|l| (l.pts.len(), l.base, l.height)).collect::<Vec<_>>());
    let all = m.clone();
    let land = terrain::Terrain::for_check(&a[1], &a[2]);
    let mut bad = 0;
    for s in ss::on_map(&all) {
        // (the stations near it only: a floor is looked for in every space there is)
        let mut m = all.clone();
        m.stations.retain(|t| (t.x - s.at[0]).hypot(t.z - s.at[1]) < 900.0);
        m.entrances.retain(|t| (t.x - s.at[0]).hypot(t.z - s.at[1]) < 900.0);
        subway::settle_entrances(&mut m.entrances);
        subway::Underground::settle_against_halls(&mut m);
        let u = subway::Underground::new(&m);
        println!("{} spaces", u.spaces.len());
        println!("== {} at ({}, {}), {} exits", s.name, s.at[0], s.at[1], s.exits.len());
        if let Some(l) = &land {
            for v in [-100.0, -50.0, 0.0, 30.0, 60.0, 90.0, 120.0] {
                println!("  land v {v:>5}: {}", (-5..=5).map(|k| { let p = s.world(k as f32 * 50.0, v); format!("{:6.2}", l.at(p[0], p[1])) }).collect::<String>());
            }
        }
        // signs hung over the exits' own stairs (what is left of the walls that went)
        for g in &m.signs {
            let l = s.local([g.x, g.z]);
            if s.exits.iter().any(|x| { let d = [l[0] - x.foot[0], l[1] - x.foot[1]]; let (a, b) = (d[0] * x.dir[0] + d[1] * x.dir[1], (d[0] * x.dir[1] - d[1] * x.dir[0]).abs()); a > -4.0 && a < 32.0 && b < x.hw + 8.0 }) {
                println!("  sign at u {:.1} v {:.1} y {:.1} w {:.1} h {:.1}", l[0], l[1], g.y, g.w, g.h);
            }
        }
        for t in &m.tracks {
            for w in t.pts.windows(2) {
                let (p, q) = (s.local(w[0]), s.local(w[1]));
                if (p[0] - 41.0) * (q[0] - 41.0) <= 0.0 && p[1].abs() < 90.0 {
                    println!("  track v {:7.2} slope {:.4} kind {}", p[1], (q[1] - p[1]) / (q[0] - p[0]), t.kind);
                }
            }
        }
        let plats = s.platforms();
        let on = |d: &ss::Deck, p: &[f32; 3]| {
            let l = s.local([p[0], p[1]]);
            (p[2] - d[4]).abs() < 0.1 && l[1] > d[0] && l[1] < d[1] && l[0] > d[2] && l[0] < d[3]
        };
        let starts: Vec<[f32; 2]> = s.exits.iter().map(|x| s.world(x.foot[0] + x.dir[0] * 0.4, x.foot[1] + x.dir[1] * 0.4)).collect();
        for (x, start) in s.exits.iter().zip(&starts) {
            let Some(y) = u.floor(*start, 0.0) else {
                println!("  exit {}: no floor at its foot", x.no);
                bad += 1;
                continue;
            };
            let out = flood(&u, *start, y);
            println!("  exit {}: {} places reached", x.no, out.len());
            for d in &plats {
                let hits: Vec<f32> = out.values().filter(|p| on(d, p)).map(|p| s.local([p[0], p[1]])[0]).collect();
                let (lo, hi) = hits.iter().fold((f32::MAX, f32::MIN), |a, u| (a.0.min(*u), a.1.max(*u)));
                // (what lies beneath a flight coming down on it cannot be stood on)
                let (mut a, mut b) = (d[2], d[3]);
                for w in s.flights.iter().filter(|w| (w.y - d[4]).abs() < 0.1 && w.v + 3.0 > d[1] - 0.6 && w.v - 3.0 < d[0] + 0.6) {
                    let e = w.u + w.side * subway::flight_run(s.yc - w.y);
                    let (p, q) = (w.u.min(e), w.u.max(e));
                    if p < a + 0.5 && q > a {
                        a = q;
                    }
                    if q > b - 0.5 && p < b {
                        b = p;
                    }
                }
                let ok = a >= b || (!hits.is_empty() && lo < a + 1.5 && hi > b - 1.5);
                bad += !ok as usize;
                if !ok || std::env::var_os("ALL").is_some() {
                    println!("    platform v {:.1}..{:.1} u {:.0}..{:.0} y {:.2}: {} places, u {lo:.0}..{hi:.0}{}", d[0], d[1], d[2], d[3], d[4], hits.len(), if ok { "" } else { "  <- NOT" });
                }
            }
        }
        // and back: from every platform not yet seen from another to every exit
        let mut seen = vec![false; plats.len()];
        for i in 0..plats.len() {
            if seen[i] {
                continue;
            }
            let d = &plats[i];
            let p = s.world(d[3] - 2.0, (d[0] + d[1]) * 0.5);
            let back = flood(&u, p, d[4]);
            for (k, e) in plats.iter().enumerate() {
                seen[k] |= k == i || back.values().any(|q| on(e, q));
            }
            for (x, st) in s.exits.iter().zip(&starts) {
                let ok = back.values().any(|q| (q[0] - st[0]).hypot(q[1] - st[1]) < 1.0 && q[2] < 0.6);
                bad += !ok as usize;
                println!("  back from platform v {:.1} to exit {}: {ok} ({} places)", d[0], x.no, back.len());
            }
        }
        if let Ok(f) = std::env::var("OUT") {
            let pt = |p: &[f32; 2]| { let l = s.local(*p); format!("[{:.2},{:.2}]", l[0], l[1]) };
            let near = |p: &[f32; 2]| { let l = s.local(*p); l[0].abs() < 330.0 && l[1].abs() < 260.0 };
            let poly = |ps: &[[f32; 2]]| format!("[{}]", ps.iter().map(pt).collect::<Vec<_>>().join(","));
            let sp: Vec<String> = u.spaces.iter().filter(|q| near(&q.c)).map(|q| format!("{{\"k\":{},\"y0\":{},\"y1\":{},\"p\":{}}}", q.kind, q.y0, q.y1, poly(&q.corners()))).collect();
            let tr: Vec<String> = m.tracks.iter().filter(|t| t.pts.iter().any(near)).map(|t| poly(&t.pts)).collect();
            let bl: Vec<String> = m.buildings.iter().filter(|b| b.pts.iter().any(near)).map(|b| poly(&b.pts)).collect();
            let li: Vec<String> = lifted.iter().map(|b| poly(&b.pts)).collect();
            std::fs::write(f, format!("{{\"spaces\":[{}],\"tracks\":[{}],\"buildings\":[{}],\"lifted\":[{}]}}", sp.join(","), tr.join(","), bl.join(","), li.join(","))).unwrap();
        }
    }
    println!("ways that fail: {bad}");
}
