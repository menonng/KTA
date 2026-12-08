//! Walking-surface cells built while the game sets up (plan 3.4.4 ③): World::new, then a replay
//! of the height queries the client makes before `release_boot` (subway entrances, junction
//! signals, facilities with their fences), in the client's old order and in ground-cell order:
//!   cargo run --release -p kta-core --example bootground -- web/public/data/tiles seoul [MB,...]
//! (optional: boot cache budgets to compare, in MB; default stream::BOOT_BYTES)
use kta_core::*;
use std::time::Instant;

fn load(dir: &str, region: &str) -> Vec<u8> {
    let dir = std::path::Path::new(dir);
    let man = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let mut files: Vec<std::path::PathBuf> = Vec::new();
    if let Ok(s) = std::fs::read_to_string(&man) {
        for part in s.split("\"file\":\"").skip(1) {
            files.push(dir.parent().unwrap().join(part.split('"').next().unwrap()));
        }
    }
    let tiles: Vec<Vec<u8>> = files.iter().map(|p| std::fs::read(p).unwrap()).collect();
    data::write_multi(&tiles)
}

/// Numbers after `"key":` in a JSON fragment (a number or a flat list of numbers).
fn nums(s: &str, key: &str) -> Vec<f32> {
    let Some(i) = s.find(&format!("\"{key}\":")) else { return Vec::new() };
    let r = &s[i + key.len() + 3..];
    let end = if r.starts_with('[') { r.find(']').unwrap() + 1 } else { r.find([',', '}']).unwrap() };
    r[..end].trim_matches(|c| c == '[' || c == ']').split(',').filter_map(|t| t.trim().parse().ok()).collect()
}

/// The facilities' height queries per place (data/<region>.places.json): the place, then its
/// boundary every 3 m (the fence posts).
fn places(path: &std::path::Path) -> Vec<Vec<[f32; 2]>> {
    let Ok(s) = std::fs::read_to_string(path) else { return Vec::new() };
    let body = &s[..s.find("\"portals\"").unwrap_or(s.len())];
    let mut out = Vec::new();
    for part in body.split("{\"k\":").skip(1) {
        let (x, z, poly) = (nums(part, "x"), nums(part, "z"), nums(part, "poly"));
        let mut q = vec![[x[0], z[0]]];
        let n = poly.len() / 2;
        for i in 0..n {
            let (a, b) = ([poly[i * 2], poly[i * 2 + 1]], [poly[(i + 1) % n * 2], poly[(i + 1) % n * 2 + 1]]);
            let len = (b[0] - a[0]).hypot(b[1] - a[1]);
            let cnt = (len / 3.0).round().max(1.0) as usize;
            for k in 0..cnt {
                let t = (k as f32 + 0.5) / cnt as f32;
                q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            }
        }
        out.push(q);
    }
    out
}

fn run(bytes: &[u8], places: &[Vec<[f32; 2]>], sorted: bool, budget: usize) {
    let t = Instant::now();
    let w = World::new_with(bytes, 1, 0, budget).unwrap();
    let mut last = (w.ground.builds.get(), t.elapsed().as_secs_f64());
    println!("  World::new         {:4} cells built  {:.2} s", last.0, last.1);
    let mut phase = |name: &str, f: &dyn Fn()| {
        let t1 = Instant::now();
        f();
        let b = w.ground.builds.get();
        println!("  {name:<18} {:4} cells built  {:.2} s", b - last.0, t1.elapsed().as_secs_f64());
        last = (b, last.1 + t1.elapsed().as_secs_f64());
    };
    // Subway entrances (render/entrance.ts): the stair, its landing and the pavement around.
    phase("entrances", &|| {
        let mut order: Vec<u32> = (0..w.map.entrances.len() as u32).collect();
        if sorted {
            let xz: Vec<f32> = w.map.entrances.iter().flat_map(|e| [e.x, e.z]).collect();
            order = w.ground_order(&xz);
        }
        for i in order {
            let e = &w.map.entrances[i as usize];
            let (s, c) = e.yaw.sin_cos();
            for d in [-4.0f32, 0.0, 4.0] {
                w.ground_height([e.x + s * d, e.z + c * d]);
            }
        }
    });
    // Junction signals (render/signals.ts): one height per head (now found in World::new).
    let heads: Vec<f32> = w.props.signal_heads.chunks(7).flat_map(|h| [h[1], h[2]]).collect();
    phase("signals", &|| {
        if sorted {
            std::hint::black_box(&w.props.signal_y);
        } else {
            for p in heads.chunks(2) {
                w.ground_height([p[0], p[1]]);
            }
        }
    });
    // Facilities (render/facilities.ts), place by place.
    phase("facilities", &|| {
        let mut order: Vec<u32> = (0..places.len() as u32).collect();
        if sorted {
            let xz: Vec<f32> = places.iter().flat_map(|p| p[0]).collect();
            order = w.ground_order(&xz);
        }
        for i in order {
            for p in &places[i as usize] {
                w.ground_height(*p);
            }
        }
    });
    println!("  total              {:4} cells built  {:.2} s (map has {} ground cells)", last.0, last.1, w.cells.list().len());
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let bytes = load(&a[1], &a[2]);
    let pl = places(&std::path::Path::new(&a[1]).parent().unwrap().join(format!("{}.places.json", a[2])));
    let budgets: Vec<usize> = a.get(3).map_or(vec![stream::BOOT_BYTES], |s| s.split(',').map(|m| (m.parse::<f64>().unwrap() * 1048576.0) as usize).collect());
    for b in budgets {
        println!("boot cache {:.0} MB, client order:", b as f64 / 1048576.0);
        run(&bytes, &pl, false, b);
        println!("boot cache {:.0} MB, ground-cell order:", b as f64 / 1048576.0);
        run(&bytes, &pl, true, b);
    }
}
