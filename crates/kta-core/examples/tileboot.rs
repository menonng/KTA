// Lays the underground of every light map the game can be started with (?tiles=1&tc=ix,iz: one tile
// and those round it) and tells which of them fail; exits 1 when any does. Station plans as in planwalk:
// cargo run --release -p kta-core --example tileboot -- web/public/data/tiles seoul [plans/*.json]
use kta_core::{data, station_shape as shape, subway};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut tiles: Vec<(i32, i32, std::path::PathBuf)> = Vec::new();
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_stem().unwrap().to_string_lossy().to_string();
        let Some(r) = n.strip_prefix(&format!("{}_", a[2])) else { continue };
        let mut q = r.split('_').filter_map(|v| v.parse().ok());
        if let (Some(x), Some(z)) = (q.next(), q.next()) {
            tiles.push((x, z, p));
        }
    }
    tiles.sort_by_key(|t| (t.0, t.1));
    let texts: Vec<String> = a[3..].iter().filter(|f| !f.ends_with("index.json")).map(|f| std::fs::read_to_string(f).unwrap()).collect();
    if let Some(t) = std::env::var_os("TC") {
        // one map, in a process of its own (a failure ends it)
        let q: Vec<i32> = t.to_string_lossy().split(',').map(|v| v.parse().unwrap()).collect();
        let mut map: Option<data::MapData> = None;
        for t in tiles.iter().filter(|t| (t.0 - q[0]).abs() <= 1 && (t.1 - q[1]).abs() <= 1) {
            let m = data::parse(&std::fs::read(&t.2).unwrap()).unwrap();
            match &mut map {
                None => map = Some(m),
                Some(b) => b.merge(m),
            }
        }
        let mut m = map.unwrap();
        subway::settle_entrances(&mut m.entrances);
        subway::Underground::settle_against_halls(&mut m);
        if !texts.is_empty() {
            shape::set_plans(&mut m, texts.iter().flat_map(|t| shape::read(t).unwrap()).collect());
        }
        println!("{}", subway::Underground::new(&m).spaces.len());
        return;
    }
    let mut bad = 0;
    for t in &tiles {
        let o = std::process::Command::new(std::env::current_exe().unwrap()).args(&a[1..]).env("TC", format!("{},{}", t.0, t.1)).output().unwrap();
        if !o.status.success() {
            bad += 1;
            println!("tc={},{}: {}", t.0, t.1, String::from_utf8_lossy(&o.stderr).lines().find(|l| l.contains("panicked")).unwrap_or("failed"));
        }
    }
    println!("light maps {}, failing {bad}", tiles.len());
    std::process::exit((bad > 0) as i32);
}
