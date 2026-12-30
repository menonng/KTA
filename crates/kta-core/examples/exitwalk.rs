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
    let mut w = World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    // (furniture the client adds: x z yaw hw hd h a line, as for lanecheck)
    if let Ok(p) = std::env::var("PARKOBS") {
        let b: Vec<f32> = std::fs::read_to_string(&p).unwrap().split_ascii_whitespace().map(|s| s.parse().unwrap()).collect();
        w.add_obstacles(&b);
        println!("obstacles added: {}", b.len() / 6);
    }
    let w = w;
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
        let of = w.map.plans.as_ref().and_then(|q| q.exits.iter().map(|&(_, p, k)| (&q.list[p], &q.list[p].exits[k])).find(|(_, x)| x.path.last().is_some_and(|t| (t[0] - o[0]).hypot(t[1] - o[1]) < 0.25)));
        if let Some((p, x)) = of {
            print!("{} {:?} exit {}{}: ", p.name, p.lines, x.no.0, if x.no.1 > 0 { format!("-{}", x.no.1) } else { String::new() });
        }
        println!("exit ({:.1}, {:.1}), in towards ({:.2}, {:.2}), to {:.1}: {}", o[0], o[1], d[0], d[1], w.under.exit_runs[i][4], if opens { "open" } else if mouth { "SHUT at its foot" } else if w.exit_built_over(i) { "SHUT, a building on it" } else { "SHUT" });
        if list.is_none() {
            continue;
        }
        // (what a body meets from 5 m out to 3 m in, a row for each 0.25 m across)
        for u in (-14..=14).map(|u| u as f32 * 0.25) {
            let row: String = (-20..=12).map(|t| t as f32 * 0.25).map(|t| w.contact_at(o[0] + d[0] * t + d[1] * u, o[1] + d[1] * t - d[0] * u, 0.27)[0] as u32).map(|c| if c == 0 { '.' } else { char::from_digit(c, 36).unwrap_or('?') }).collect();
            println!("    {u:+.2} {row}");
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
