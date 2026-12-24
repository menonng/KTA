//! Do buildings of a known use look like it, and has none of them a shop it should not have
//! (kta_core::realuse, docs (114))? Boots the map as the game does, settles the signs with the
//! overlays, and holds every building with a real use against what the game shows on it.
//! Usage: realuse <data_dir> <region> [known.tsv]   exit 1 when a building of a non-trade use has
//! a made-up shop, the windows of another use, an upper-floor sign or a shop front the map has no shop for.
//! BEFORE=1: the uses are not applied (what the game showed without them), never fails.
//! DUMP=<file>: also writes every building (outline, kind, storeys, shop) for tools/world/realuse.py.
//! LIST=<class number>: prints the faulty buildings of a class.
use kta_core::data::kind;
use kta_core::geom::{centroid, point_in_polygon, FastMap};
use kta_core::mesh::zone;
use kta_core::realuse::{class, shut, trade};
use kta_core::{shopsense, terrain::Terrain, World, WorldBoot};
use std::fmt::Write;

/// The numbers of `"key":[...]` in a JSON file ([] when there is none).
fn flat(path: &str, key: &str) -> Vec<f32> {
    let Ok(s) = std::fs::read_to_string(path) else { return Vec::new() };
    let Some(i) = s.find(&format!("\"{key}\"")) else { return Vec::new() };
    let (Some(a), Some(b)) = (s[i..].find('['), s[i..].find(']')) else { return Vec::new() };
    s[i + a + 1..i + b].split(',').filter_map(|v| v.trim().parse().ok()).collect()
}

/// The row of the buildings the tiles call public, transport or industrial, and no more is known.
const REST: u8 = 21;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (dir, region) = (&a[1], &a[2]);
    let before = std::env::var("BEFORE").is_ok();
    let mut names: Vec<_> = std::fs::read_dir(format!("{dir}/tiles")).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_"))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| blob.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| blob.extend(p));
    let mut boot = WorldBoot::new(&blob, 20261127, 0).unwrap();
    if let Some(t) = Terrain::for_check(&format!("{dir}/tiles"), region) {
        boot.set_land(t);
    }
    boot.set_streams(&flat(&format!("{dir}/{region}.streams.json"), "flat"));
    let uses = flat(&format!("{dir}/{region}.realuse.json"), "flat");
    if !before {
        let n = boot.set_real_uses(&uses);
        println!("{n} buildings found by {} rows", uses.len() / 3);
    }
    while !boot.step() {}
    let mut w: World = boot.finish();
    let cx = flat(&format!("{dir}/{region}.complexes.json"), "flat");
    let us = flat(&format!("{dir}/{region}.uses.json"), "restyle");
    let ca = flat(&format!("{dir}/{region}.campus.json"), "flat");
    w.settle_signs(&cx, &us, &ca);
    w.set_complexes(&cx);
    w.set_uses(&us);
    w.set_campus(&ca);
    let m = &w.map;
    if let Ok(p) = std::env::var("DUMP") {
        let mut o = String::new();
        for (i, b) in m.buildings.iter().enumerate() {
            let pts: Vec<String> = b.pts.iter().map(|p| format!("[{:.2},{:.2}]", p[0], p[1])).collect();
            writeln!(o, "{{\"i\":{i},\"h\":{:.1},\"lv\":{},\"k\":{},\"shop\":{},\"g\":{},\"z\":{},\"p\":[{}]}}", b.height, b.levels, b.kind, b.shop, b.grounds, w.zones[i], pts.join(",")).unwrap();
        }
        std::fs::write(p, o).unwrap();
    }
    // whose each sign is: ground floor, above
    const C: f32 = 32.0;
    let key = |x: f32, z: f32| ((x / C).floor() as i32, (z / C).floor() as i32);
    let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    for (i, b) in m.buildings.iter().enumerate().filter(|(_, b)| b.pts.len() >= 3) {
        let f = |k: usize, s: f32| b.pts.iter().map(|p| p[k] * s).fold(f32::MAX, f32::min) * s;
        let (lo, hi) = (key(f(0, 1.0) - 4.0, f(1, 1.0) - 4.0), key(f(0, -1.0) + 4.0, f(1, -1.0) + 4.0));
        for x in lo.0..=hi.0 {
            for z in lo.1..=hi.1 {
                cells.entry((x, z)).or_default().push(i as u32);
            }
        }
    }
    let mut signs = vec![[0u16; 2]; m.buildings.len()];
    for s in &m.signs {
        for &i in cells.get(&key(s.x, s.z)).map_or(&[][..], |v| v) {
            if shopsense::wall_of(s, &m.buildings[i as usize]).is_some() {
                signs[i as usize][(s.y >= 4.6 || s.mount == 5) as usize] += 1;
                break;
            }
        }
    }
    let mut cls = vec![class::NONE; m.buildings.len()];
    for r in uses.chunks_exact(3) {
        for &i in cells.get(&key(r[0], r[1])).map_or(&[][..], |v| v) {
            if point_in_polygon([r[0], r[1]], &m.buildings[i as usize].pts) {
                cls[i as usize] = r[2] as u8;
                break;
            }
        }
    }
    let named: Vec<(f32, f32, u8, String)> = a.get(3).map_or(Vec::new(), |f| {
        std::fs::read_to_string(f).unwrap().lines().filter(|l| !l.starts_with('#')).filter_map(|l| {
            let v: Vec<&str> = l.split('\t').collect();
            (v.len() == 4).then(|| (v[0].parse().unwrap(), v[1].parse().unwrap(), v[2].parse().unwrap(), v[3].to_string()))
        }).collect()
    });
    // per class: buildings, shop front, ground-floor signs, signs above, signs may be added, wrong
    // façade, ground floor of a house or shop block, any of them
    let mut t = [[0u32; 8]; 40];
    let list: Option<u8> = std::env::var("LIST").ok().and_then(|v| v.parse().ok());
    let mut bad = 0;
    let zn = ["housing", "mixed", "shopping", "offices", "workshop", "public", "school", "campus"];
    let judge = |i: usize, c: u8| {
        let b = &m.buildings[i];
        let z = w.zones[i];
        let street = b.street.iter().any(|&s| s);
        let front = b.shop && street;
        let site = w.sign_site.get(i).copied().unwrap_or(0);
        // (render/signfill.ts: who gets signs added on the upper floors)
        let fill = site == 0 && z <= 4 && !matches!(b.kind, 3 | 4 | 5 | 7) && b.levels >= 2 && (front || (b.kind == kind::COMMERCIAL && street));
        let house = b.kind == kind::RESIDENTIAL || b.kind == kind::APARTMENT;
        let plain = z < zone::WORKSHOP;
        match c {
            c if c == class::HOMES => [front, signs[i][0] > 0, signs[i][1] > 0, fill, !house, false],
            c if !trade(c) => [front, signs[i][0] > 0, signs[i][1] > 0, fill, plain, plain && z != zone::OFFICE],
            class::OFFICE => [false, false, false, false, house || b.kind == kind::INDUSTRIAL || z == zone::RESIDENTIAL, false],
            class::HOTEL => [false, false, false, false, house || b.kind == kind::INDUSTRIAL, false],
            // (trade: the fault is having no front on the street)
            _ => [street && !b.shop, false, false, false, house || b.kind == kind::INDUSTRIAL, false],
        }
    };
    for (i, &c) in cls.iter().enumerate() {
        // (public buildings, stations and works by the tiles' own kind, their use not known closer)
        let c = if c == class::NONE && matches!(m.buildings[i].kind, kind::PUBLIC | kind::TRANSPORT | kind::INDUSTRIAL) { REST } else { c };
        if c == class::NONE {
            continue;
        }
        let f = judge(i, c);
        let e = &mut t[c as usize];
        e[0] += 1;
        (0..6).for_each(|k| e[k + 1] += f[k] as u32);
        let any = f.iter().any(|&v| v);
        e[7] += any as u32;
        if !trade(c) {
            // (a hospital's or a museum's own mapped shops may stay on the ground floor)
            bad += (f[2] || f[3] || (shut(c) && (f[0] || f[1])) || (f[0] && signs[i][0] == 0)) as u32;
        }
        if any && list == Some(c) {
            let b = &m.buildings[i];
            let q = centroid(&b.pts);
            println!("({:.0}, {:.0}) kind {} {} storeys {}: front {} signs {}+{} added {} facade {} ground {}", q[0], q[1], b.kind, b.levels, zn[w.zones[i] as usize], f[0], signs[i][0], signs[i][1], f[3], f[4], f[5]);
        }
    }
    println!("{:<26}{:>7}{:>8}{:>9}{:>9}{:>9}{:>9}{:>9}{:>9}", "use", "blds", "front", "sign gf", "sign up", "sign add", "facade", "ground", "wrong");
    let mut all = [[0u32; 8]; 2];
    for (c, n) in class::NAMES.into_iter().chain([(REST, "public, works (by kind)")]) {
        let e = t[c as usize];
        println!("{n:<26}{:>7}{:>8}{:>9}{:>9}{:>9}{:>9}{:>9}{:>9}", e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7]);
        (0..8).for_each(|k| all[trade(c) as usize][k] += e[k]);
    }
    for (e, n) in all.iter().zip(["not trade", "trade (front: none)"]) {
        println!("{n:<26}{:>7}{:>8}{:>9}{:>9}{:>9}{:>9}{:>9}{:>9}", e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7]);
    }
    for (x, z, c, n) in &named {
        let Some(&i) = cells.get(&key(*x, *z)).and_then(|v| v.iter().find(|&&i| point_in_polygon([*x, *z], &m.buildings[i as usize].pts))) else {
            println!("{n}\tnot on the map");
            continue;
        };
        let i = i as usize;
        let f = judge(i, *c);
        let use_ = class::NAMES.iter().find(|v| v.0 == *c).map_or("", |v| v.1);
        let mut say = Vec::new();
        for (k, s) in [if trade(*c) { "no shop front" } else { "shop front" }, "shop signs", "signs upstairs", "added signs", "facade", "ground floor"].iter().enumerate() {
            if f[k] {
                say.push(*s);
            }
        }
        println!("{n}\t{use_}\t{}\t{}", zn[w.zones[i] as usize], if say.is_empty() { "ok".to_string() } else { say.join(", ") });
    }
    // public buildings: the windows of their use, and a front hall to walk in by
    let (mut public, mut plain, mut doors, mut shut_in) = (0, 0, 0, 0);
    for (i, b) in m.buildings.iter().enumerate().filter(|(i, b)| w.zones[*i] == zone::PUBLIC && b.pts.len() >= 3) {
        let seed = kta_core::facade::pack_low(w.lows[i], w.zones[i], w.styles[i]);
        let first = if kta_core::mesh::roof_style(b) == kta_core::mesh::roof::GABLE { kta_core::mesh::eave(&b.pts) } else { 0 };
        public += 1;
        plain += (w.styles[i] >> 3 == 0 && !kta_core::realuse::fits(b, seed)) as u32;
        let g = kta_core::groundfloor::plan(b, w.zones[i], seed, first, false);
        if g.on && b.height > 7.0 {
            doors += 1;
            shut_in += (g.wall < 0) as u32;
        }
    }
    println!("public buildings {public}: windows of another use {plain}; over one storey {doors}, no wall for an entrance {shut_in}");
    println!("{bad} buildings of a non-trade use with a shop or a sign they should not have");
    std::process::exit((bad + plain > 0 && !before) as i32);
}
