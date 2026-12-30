//! How long each step of the core's boot takes, with everything the game hands it (the land, the
//! stations' plans, the streams, the real uses, a crowd). Ends 1 when a step takes longer than
//! LIMIT seconds (default 5) or all of them longer than TOTAL (default 12):
//!   cargo run --release -p kta-core --example boottime -- web/public/data/tiles seoul
//!   PLANS=<folder>|off, PLANS_ALL=1 as the other checks (station_shape::plans_for_check)
//! The processor's time for this program, so a busy machine does not fail it (elsewhere than on
//! Linux: the clock's). The game's own wasm takes about twice as long.
use kta_core::{channel::Channels, realuse, station_shape, terrain::Terrain, WorldBoot};

/// Seconds this program has computed so far (user time, from the kernel's 100 ticks a second).
fn used(t0: std::time::Instant) -> f64 {
    let ticks = std::fs::read_to_string("/proc/self/stat").ok().and_then(|s| s.rsplit_once(')')?.1.split_whitespace().nth(11)?.parse::<f64>().ok());
    ticks.map_or_else(|| t0.elapsed().as_secs_f64(), |t| t / 100.0)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (dir, region) = (&a[1], &a[2]);
    let mut names: Vec<_> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_"))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut bin = b"KTAM".to_vec();
    bin.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| bin.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| bin.extend(p));
    let streams = std::path::Path::new(dir.trim_end_matches('/')).parent().unwrap().join(format!("{region}.streams.json"));
    let (land, uses, grounds, flat) = (Terrain::for_check(dir, region), realuse::for_check(dir, region), realuse::grounds_for_check(dir, region), std::fs::read_to_string(streams).ok().map(|s| Channels::flat_from_json(&s)));

    let t0 = std::time::Instant::now();
    let (first, mut last) = (used(t0), used(t0));
    let mut rows: Vec<(String, f64)> = Vec::new();
    let mut lap = |what: String| {
        let t = used(t0);
        rows.push((what, t - last));
        last = t;
    };
    let mut b = WorldBoot::new(&bin, 20261127, 320).unwrap();
    lap("read the tiles".into());
    if let Some(t) = land {
        b.set_land(t);
    }
    // (as World::for_check, and as the game with GameBoot.set_stations)
    b.plans_for_check(dir);
    lap(format!("station plans ({})", station_shape::plans_for_check(dir).len()));
    b.set_real_uses(&uses);
    b.set_grounds(&grounds);
    lap("real uses".into());
    if let Some(f) = flat {
        b.set_streams(&f);
        lap("streams".into());
    }
    loop {
        let (n, done) = (b.stage(), b.step());
        lap(format!("stage {n}"));
        if done {
            break;
        }
    }
    let w = b.finish();
    lap("finish".into());
    let all = last - first;
    let env = |k: &str, d: f64| std::env::var(k).ok().and_then(|v| v.parse().ok()).unwrap_or(d);
    let (limit, total) = (env("LIMIT", 5.0), env("TOTAL", 12.0));
    let mut slow = 0;
    for (n, t) in &rows {
        slow += (*t > limit) as i32;
        println!("{n:<22} {t:>6.2} s{}", if *t > limit { "  TOO LONG" } else { "" });
    }
    slow += (all > total) as i32;
    println!("boot {all:.2} s for {} buildings{}, steps over the limit {slow}", w.map.buildings.len(), if all > total { " TOO LONG" } else { "" });
    std::process::exit((slow > 0) as i32);
}
