// Lists every place where two spaces of the underground stations (halls, passages, street stairs,
// platforms, flights, landings) are open to each other at different heights, i.e. where one is
// dug through the floor or ceiling of the other, and exits with 1 if there is any:
//   cargo run --release -p kta-core --example stationcuts -- web/public/data/tiles seoul
use kta_core::{data, subway};

const KIND: [&str; 9] = ["hall", "passage", "street stair", "platform", "flight", "shop", "landing", "room", "deck"];

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut files: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).collect();
    files.sort();
    let mut map: Option<data::MapData> = None;
    for p in files {
        if !p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    // (settled as the game does on loading a map)
    let mut m = map.unwrap();
    subway::settle_entrances(&mut m.entrances);
    subway::Underground::settle_against_halls(&mut m);
    kta_core::station_shape::lay_for_check(&mut m, &a[1]);
    let u = subway::Underground::new(&m);
    let boxes: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == subway::F_STATION).collect();
    let mut cuts = u.cuts();
    cuts.sort_by_key(|c| std::cmp::Reverse(c.cells));
    for c in &cuts {
        let d = |f: &[f32]| (f[1] - c.at[0]).hypot(f[3] - c.at[1]);
        let st = boxes.iter().min_by(|p, q| d(p).total_cmp(&d(q))).map_or("?", |f| m.names[f[6] as usize].as_str());
        let say = |i: usize| {
            let s = &u.spaces[i];
            let y = if s.y0 == s.y1 { format!("{:.2}", s.y0) } else { format!("{:.2}..{:.2}", s.y0, s.y1) };
            format!("{} {i} at {y}", KIND[s.kind as usize])
        };
        println!("{st}: {} / {}: {} cells, {:.2} m of shared height, at ({:.1}, {:.1})", say(c.a), say(c.b), c.cells, c.shared, c.at[0], c.at[1]);
    }
    println!("stations {}, spaces {}, cuts {}", boxes.len(), u.spaces.len(), cuts.len());
    if !cuts.is_empty() {
        std::process::exit(1);
    }
}
