//! Every prop cell placed alone against the whole-map placement, on a real map (plan 3.4.4 ⑤-1):
//!   cargo run --release -p kta-core --example propcells -- web/public/data/tiles seoul
//! Reports cells that differ (primitives or instances), cells with props that are not listed, and
//! the time a cell build takes.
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
    if files.is_empty() {
        for e in std::fs::read_dir(dir).unwrap() {
            let p = e.unwrap().path();
            if p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_")) {
                files.push(p);
            }
        }
        files.sort();
    }
    let tiles: Vec<Vec<u8>> = files.iter().map(|p| std::fs::read(p).unwrap()).collect();
    data::write_multi(&tiles)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let bytes = load(&a[1], &a[2]);
    let w = World::new(&bytes, 1, 0).unwrap();
    let g = |p: geom::P2| w.ground_height(p);
    let mut whole = props::Props::whole(&w.map);
    whole.finish(&w.map, &g);
    let mut ok = w.props.obstacles == whole.obstacles && w.props.kit_obstacles == whole.kit_obstacles && w.props.parked == whole.parked;
    ok &= w.props.tactile == whole.tactile && w.props.lamps == whole.lamps && w.props.wire_spans == whole.wire_spans;
    println!("map-wide lists {}", if ok { "match" } else { "DIFFER" });
    let listed: std::collections::HashSet<(i32, i32)> = w.props.cell_list().chunks(3).map(|c| (c[0], c[1])).collect();
    let whole_list = whole.cell_list();
    let (mut bad, mut unlisted, mut n, mut prims, mut worst) = (0, 0, 0, 0, 0.0f64);
    let t = Instant::now();
    for c in whole_list.chunks(3) {
        let k = (c[0], c[1]);
        let t1 = Instant::now();
        let mine = w.props.cell(&w.map, k, &g, &|_, _| None);
        worst = worst.max(t1.elapsed().as_secs_f64());
        let want = whole.whole_cell(k, &g);
        if mine.prims != want.prims || mine.insts != want.insts {
            bad += 1;
            if bad <= 10 {
                println!("cell {k:?}: prims {} / {}, instances {} / {}", mine.prims.len(), want.prims.len(), mine.insts.len(), want.insts.len());
            }
        }
        if !listed.contains(&k) && !(want.prims.is_empty() && want.insts.is_empty()) {
            unlisted += 1;
        }
        prims += mine.prims.len();
        n += 1;
    }
    let secs = t.elapsed().as_secs_f64();
    println!("cells {n} (listed {}), differ {bad}, with props but not listed {unlisted}", listed.len());
    println!("cell build {:.2} ms each, worst {:.1} ms; {prims} primitives", secs * 1e3 / n as f64, worst * 1e3);
}
