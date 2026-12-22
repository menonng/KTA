//! Surface and elevated railways on the whole map: tracks by kind and structure, level crossings,
//! the rail profile (kta_core::railway), fences, piers, and buildings standing on a track bed.
//! Usage: railcheck <tiles_dir> <region> [x z r] (LAND=<terrain.bin>: laid over the land)
use kta_core::{data, data::track, geom::closest_on_segment, railway};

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
    kta_core::subway::densify_above_tracks(&mut m);
    if let Ok(p) = std::env::var("LAND") {
        m.land = kta_core::terrain::Terrain::from_bin(&std::fs::read(p).unwrap()).map(std::sync::Arc::new);
    }
    let len = |pts: &[[f32; 2]]| pts.windows(2).map(|s| (s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1])).sum::<f32>();
    let mut by = std::collections::BTreeMap::new();
    for t in &m.tracks {
        let e = by.entry((t.kind, t.flags & (track::BRIDGE | track::EMBANKMENT | track::CUTTING))).or_insert((0, 0.0f32));
        e.0 += 1;
        e.1 += len(&t.pts);
    }
    println!("tracks {} xings {}", m.tracks.len(), m.xings.len());
    for ((k, f), (n, l)) in &by {
        println!("  kind {k} flags {f}: {n} ways, {:.1} km", l / 1000.0);
    }
    let mut xk = [0usize; 4];
    for x in &m.xings {
        xk[x.kind as usize & 3] += 1;
    }
    println!("  crossings full {} half {} lights {} foot {}", xk[0], xk[1], xk[2], xk[3]);
    m.levels = Some(std::sync::Arc::new(kta_core::roadlevel::Levels::new(&m)));
    let t0 = std::time::Instant::now();
    let rw = railway::Railway::new(&m);
    println!(
        "solve {:.1} ms: elevated {:.1} km, fence {:.1} km in {} runs, piers {}, decks over roads {}",
        t0.elapsed().as_secs_f64() * 1e3,
        rw.stats.elevated / 1000.0,
        rw.stats.fence / 1000.0,
        rw.fences.len(),
        rw.piers.len(),
        rw.stats.decks
    );
    println!("  parts (ms): profile {:.1}, grids {:.1}, housing {:.1}, walk {:.1}", rw.stats.ms[0], rw.stats.ms[1], rw.stats.ms[2], rw.stats.ms[3]);
    // buildings whose footprint reaches into a track bed at grade
    let mut hits = 0;
    let mut area_hits = Vec::new();
    for (bi, b) in m.buildings.iter().enumerate() {
        let mut hit = false;
        for (ti, t) in m.tracks.iter().enumerate() {
            let half = t.width * 0.5;
            for (si, s) in t.pts.windows(2).enumerate() {
                if rw.ys[ti][si] > 4.5 {
                    continue;
                }
                if b.pts.iter().any(|&p| {
                    let (c, _) = closest_on_segment(p, s[0], s[1]);
                    (c[0] - p[0]).hypot(c[1] - p[1]) < half
                }) {
                    hit = true;
                }
            }
        }
        if hit {
            hits += 1;
            area_hits.push((bi, b.pts[0], b.kind & 7, b.height));
        }
    }
    println!("buildings with a corner on a track bed at grade: {hits}");
    for (bi, p, k, h) in area_hits.iter().take(60) {
        println!("  building {bi} kind {k} height {h:.0} at ({:.0}, {:.0})", p[0], p[1]);
    }
    if a.len() >= 6 {
        let (x, z, r): (f32, f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
        for (ti, t) in m.tracks.iter().enumerate() {
            if !t.pts.iter().any(|p| (p[0] - x).hypot(p[1] - z) < r) {
                continue;
            }
            let ys = &rw.ys[ti];
            println!(
                "track {ti} kind {} flags {} n {} width {:.1} len {:.0} y {:.1}..{:.1} from ({:.0}, {:.0}) to ({:.0}, {:.0})",
                t.kind,
                t.flags,
                t.n,
                t.width,
                len(&t.pts),
                ys.iter().cloned().fold(f32::MAX, f32::min),
                ys.iter().cloned().fold(f32::MIN, f32::max),
                t.pts[0][0],
                t.pts[0][1],
                t.pts[t.pts.len() - 1][0],
                t.pts[t.pts.len() - 1][1]
            );
        }
        for xg in m.xings.iter().filter(|g| (g.x - x).hypot(g.z - z) < r) {
            println!("xing kind {} at ({:.1}, {:.1})", xg.kind, xg.x, xg.z);
        }
    }
}
