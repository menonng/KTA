// Can one walk from every subway exit to the pavement (`World::exit_opens`), and
// down it to its landing (`exit_lands`)? Lists the exits that are
// shut in and ends with 1 if there are any; `kta-datatool --patch-mouths` opens them. LIST=1 tells
// what stands round each, LIST=x,z round the exit nearest to a place.
//   cargo run --release -p kta-core --example exitwalk -- web/public/data/tiles seoul
use kta_core::geom::{point_in_polygon, signed_area};
use kta_core::World;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let list = std::env::var("LIST").ok();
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
    let w = World::new_on(&out, 20261127, 0, kta_core::terrain::Terrain::for_check(&a[1], &a[2])).unwrap();
    let want = list.as_ref().and_then(|s| s.split_once(',')).map(|(x, z)| [x.parse::<f32>().unwrap(), z.parse::<f32>().unwrap()]);
    let mut shut = 0;
    for (i, path) in w.under.exit_paths.iter().enumerate() {
        let o = path[0];
        let asked = want.is_some_and(|p| (p[0] - o[0]).hypot(p[1] - o[1]) < 15.0);
        let (mouth, foot) = (w.exit_opens(i), w.exit_lands(i));
        let opens = mouth && foot;
        shut += !opens as u32;
        if opens && !asked {
            continue;
        }
        let l = (path[1][0] - o[0]).hypot(path[1][1] - o[1]);
        let d = [(path[1][0] - o[0]) / l, (path[1][1] - o[1]) / l];
        println!("exit ({:.1}, {:.1}), in towards ({:.2}, {:.2}), to {:.1}: {}", o[0], o[1], d[0], d[1], w.under.exit_runs[i][4], if opens { "open" } else if mouth { "SHUT at its foot" } else { "SHUT" });
        if list.is_none() {
            continue;
        }
        for t in [-1.5f32, 0.0, 2.0, 5.0] {
            let p = [o[0] + d[0] * t, o[1] + d[1] * t];
            let c = w.contact_at(p[0], p[1], 0.27);
            print!("    {t:+.1} m: contact {}:{:.2}", c[0], c[1]);
            if let Some(b) = w.map.buildings.iter().find(|b| point_in_polygon(p, &b.pts)) {
                let wall = |d: [f32; 2]| (0..1200).map(|i| i as f32 * 0.1).find(|&s| !point_in_polygon([p[0] + d[0] * s, p[1] + d[1] * s], &b.pts)).unwrap_or(120.0);
                print!(", in a building of {:.0} m2, {:.1} m high: {:.1} m to its wall straight out, {:.1} and {:.1} aside, {:.1} on in", signed_area(&b.pts).abs(), b.height, wall([-d[0], -d[1]]), wall([d[1], -d[0]]), wall([-d[1], d[0]]), wall(d));
            }
            println!();
        }
    }
    println!("exits {}, no way to the pavement from {shut}", w.under.exit_paths.len());
    std::process::exit((shut > 0) as i32);
}
