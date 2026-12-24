//! Do people's homes have a home's windows? Every house and villa up to 20 m (and the flats under
//! six storeys, for the count), by zone: how many are drawn with an office's rhythm, and why: a
//! band of glass, fins or a glass wall (kta_core::facade), or panes that fill nearly the bay.
//! Usage: homewindows <tiles_dir> <region>     exit 1 when a home has an office's windows
use kta_core::data::kind;
use kta_core::storey::{self, khs};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        blob.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        blob.extend(p);
    }
    let mut m = kta_core::data::parse(&blob).unwrap();
    kta_core::realuse::apply(&mut m, &kta_core::realuse::for_check(&a[1], &a[2]));
    let zones = kta_core::mesh::zones(&m);
    kta_core::shopsense::tame(&mut m, &zones);
    let styles = kta_core::facade::styles(&m, &zones);
    let zn = ["housing alleys", "homes and shops", "shopping", "offices", "workshops", "public", "school", "campus"];
    // per zone: homes, band / fins / glass wall, panes over 62 % of the bay, on the homes' own plan
    let mut t = [[0u32; 4]; 8];
    let mut flats = 0;
    for (i, b) in m.buildings.iter().enumerate() {
        let z = zones[i];
        if b.kind == kind::APARTMENT && (1..6).contains(&b.levels) {
            flats += 1;
        }
        if b.pts.len() < 3 || !storey::homely(b, z) {
            continue;
        }
        let seed = kta_core::facade::pack(b, z, styles[i]);
        let fen = styles[i] >> 3;
        // (world.ts winW, before the homes had a plan of their own)
        let w = 0.4 + khs(seed as u32, 43) * 0.32 + if z == 2 || z == 3 { 0.26 } else { 0.0 };
        let e = &mut t[z as usize];
        e[0] += 1;
        if storey::home(b, z, seed) {
            e[3] += 1;
        } else if fen != 0 {
            e[1] += 1;
        } else if z > 1 && w > 0.62 {
            e[2] += 1;
        }
    }
    let p = |a: u32, b: u32| 100.0 * a as f32 / b.max(1) as f32;
    let mut all = [0u32; 4];
    println!("{:<18}{:>8} {:>14} {:>16} {:>16}", "zone", "homes", "band or fins", "wide panes", "a home's own");
    for (z, e) in t.iter().enumerate().filter(|(_, e)| e[0] > 0) {
        println!("{:<18}{:>8} {:>6} {:>5.1} % {:>8} {:>5.1} % {:>8} {:>5.1} %", zn[z], e[0], e[1], p(e[1], e[0]), e[2], p(e[2], e[0]), e[3], p(e[3], e[0]));
        for (q, v) in all.iter_mut().zip(e) {
            *q += v;
        }
    }
    println!("homes {}: with an office's windows {} ({:.1} %); flats under six storeys {flats} (glazed balconies by era, no band)", all[0], all[1] + all[2], p(all[1] + all[2], all[0]));
    std::process::exit((all[1] + all[2] > 0) as i32);
}
