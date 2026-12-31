// Pedestrian crossings the map marks on a main road against the ones drawn: how many have none
// within 13 m of them, by the kind of the road. LIST=1 names them.
// cargo run --release -p kta-core --example crossings -- web/public/data/tiles seoul
use kta_core::data::{node, road, ONEWAY};
use kta_core::geom::{closest_on_segment, dist2};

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
    let w = kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let cw = &w.props.crosswalks;
    let mut tally = [[0usize; 2]; 8];
    for n in w.map.nodes.iter().filter(|n| n.kind == node::CROSSING_SIGNALS || n.kind == node::CROSSING_MARKED) {
        let p = [n.x, n.z];
        // the main road it lies on
        let on = w.map.roads.iter().enumerate().filter(|(_, r)| matches!(r.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK)).find(|(_, r)| r.pts.windows(2).any(|s| dist2(closest_on_segment(p, s[0], s[1]).0, p) < 1.0));
        let Some((ri, r)) = on else { continue };
        let k = (r.kind & !ONEWAY) as usize;
        let near = cw.chunks(5).any(|c| dist2([c[0], c[1]], p) < 169.0);
        tally[k.min(7)][!near as usize] += 1;
        if !near && std::env::var_os("LIST").is_some() {
            println!("  ({:.0}, {:.0}) kind {k} width {} signals {} way {ri}", p[0], p[1], r.width, n.kind == node::CROSSING_SIGNALS);
        }
    }
    println!("crosswalks drawn: {}", cw.len() / 5);
    for (k, t) in tally.iter().enumerate().filter(|t| t.1[0] + t.1[1] > 0) {
        println!("kind {k}: marked on the map {}, of them with none drawn within 13 m {}", t[0] + t[1], t[1]);
    }
}
