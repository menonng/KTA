// Walks the player up every raised road with a pavement from where it leaves the street (as the
// game steps them, 60 Hz), and reports how many got onto the ramp, how high they climbed against
// the deck, and the roughest change of slope met (the jolts a walker and the camera feel):
// cargo run --release -p kta-core --example rampwalk -- web/public/data/tiles seoul [limit]
use kta_core::data::ext;
use kta_core::sim::input;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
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
    let limit: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(60);
    let mut w = kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let lv = w.map.levels.clone().unwrap();
    // raised ways with a pavement that leave the street at their first point
    let mut cases = vec![];
    for wi in 0..w.map.roads.len() {
        let e = w.map.ext(wi);
        if e.flags & ext::MOTORROAD != 0 || (e.flags & (ext::WALK_L | ext::WALK_R) == 0 && !lv.sky[wi]) {
            continue;
        }
        let Some((pts, hs)) = lv.profile(wi) else { continue };
        let top = hs.iter().cloned().fold(0.0f32, f32::max);
        // (a walk on a deck of its own is walked from whichever end stands on the street)
        if lv.sky[wi] && hs[0] > 0.3 && *hs.last().unwrap() < 0.3 {
            cases.push((wi, pts.iter().rev().cloned().collect(), hs.iter().rev().cloned().collect(), top));
            continue;
        }
        if top < 3.0 || hs[0].abs() > if lv.sky[wi] { 0.3 } else { 0.02 } {
            continue;
        }
        cases.push((wi, pts.to_vec(), hs.to_vec(), top));
    }
    println!("raised walkable ways leaving the street at their start: {}", cases.len());
    let (mut onto, mut tried) = (0, 0);
    let mut worst_kink = 0.0f32;
    let mut sum_reach = 0.0f32;
    for (wi, pts, hs, top) in cases.into_iter().take(limit) {
        tried += 1;
        // start 5 m back from the foot, on the way's own line, facing along it
        let d = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]];
        let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
        let f = [d[0] / l, d[1] / l];
        w.spawn(pts[0][0] - f[0] * 5.0, pts[0][1] - f[1] * 5.0);
        let mut ys = vec![];
        let mut s = vec![];
        let mut was = [w.player.state[0], w.player.state[2]];
        let mut walked = 0.0;
        let mut seg = 0usize;
        let mut got_on = false;
        for _ in 0..(60 * 120) {
            // steer along the way's points
            let p = [w.player.state[0], w.player.state[2]];
            while seg + 1 < pts.len() - 1 && ((pts[seg + 1][0] - p[0]).powi(2) + (pts[seg + 1][1] - p[1]).powi(2)) < 9.0 {
                seg += 1;
            }
            let t = pts[(seg + 1).min(pts.len() - 1)];
            let g = [t[0] - p[0], t[1] - p[1]];
            let gl = (g[0] * g[0] + g[1] * g[1]).sqrt().max(1e-3);
            w.step(1.0 / 60.0, input::FWD | input::RUN, [g[0] / gl, g[1] / gl]);
            got_on |= w.on_level;
            if std::env::var("DEBUG").ok().and_then(|v| v.parse::<usize>().ok()) == Some(wi) && ys.len() % 30 == 0 {
                let q = [w.player.state[0], w.player.state[2]];
                for o in lv.near(q) { let e = w.map.ext(o as usize); println!("     near way {o} h {:.2} kind {} flags {:#x} width {}", lv.height_on(o as usize, q), w.map.roads.get(o as usize).map_or(0, |r| r.kind), e.flags, w.map.roads.get(o as usize).map_or(0.0, |r| r.width)); }
                println!("  t {:.1}s at ({:.1}, {:.1}) y {:.2} on {} level_y(.,y,1)={:?} profile {:.2}", ys.len() as f32 / 60.0, q[0], q[1], w.player.state[1], w.on_level, w.level_y(q, w.player.state[1], 1.0), lv.height_on(wi, q));
            }
            let q = [w.player.state[0], w.player.state[2]];
            walked += ((q[0] - was[0]).powi(2) + (q[1] - was[1]).powi(2)).sqrt();
            was = q;
            ys.push(w.player.state[1]);
            s.push(walked);
            if seg + 2 >= pts.len() && gl < 2.0 {
                break;
            }
        }
        let reach = ys.iter().cloned().fold(0.0f32, f32::max);
        // slope over each 2.5 m walked, and its change from one to the next
        let mut grades = vec![];
        let (mut k0, mut i) = (0usize, 0usize);
        while i < s.len() {
            if s[i] - s[k0] >= 2.5 {
                grades.push((ys[i] - ys[k0]) / (s[i] - s[k0]));
                k0 = i;
            }
            i += 1;
        }
        let kink = grades.windows(2).map(|g| (g[1] - g[0]).abs()).fold(0.0f32, f32::max);
        worst_kink = worst_kink.max(kink);
        if got_on {
            onto += 1;
        }
        sum_reach += reach / top;
        if !got_on || reach < top * 0.8 || kink > 0.04 {
            println!("way {wi} from ({:.0}, {:.0}): on {got_on}, climbed {reach:.1} of {top:.1} m, walked {walked:.0} m, sharpest slope change {kink:.3}", pts[0][0], pts[0][1]);
        }
        let _ = hs;
    }
    println!("got onto the ramp: {onto} of {tried}; climbed {:.0}% of the deck height on average; sharpest slope change per 2.5 m: {worst_kink:.3}", 100.0 * sum_reach / tried.max(1) as f32);
}
