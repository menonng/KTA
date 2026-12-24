//! Are as many storeys drawn as the building has floors? The map's floor counts against the rows
//! of storeys the façade shows, by kind of building, with the storey heights as they were
//! (3.3 m, 2.8 m for flats ...) and as they are (crate::storey).
//! Usage: storeys <tiles_dir> <region>     exit 1 when a counted building is drawn otherwise
//! NEAR=x,z,r: lists the buildings there as well.
use kta_core::storey;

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
    let kinds = ["other", "low-rise housing", "commercial", "public", "transport", "apartments", "offices", "industrial"];
    // per kind: buildings, before right, one off, more; after the same; not counted; storey heights
    let mut t = vec![([0u32; 8], Vec::new()); 9];
    let mut wrong = 0;
    let near: Option<Vec<f32>> = std::env::var("NEAR").ok().map(|v| v.split(',').map(|x| x.parse().unwrap()).collect());
    for (i, b) in m.buildings.iter().enumerate() {
        if b.pts.len() < 3 || b.levels == 0 {
            continue;
        }
        let z = zones[i];
        let seed = kta_core::facade::pack(b, z, styles[i]);
        let u = (storey::usual(b, z, seed) * 1000.0).round() as u16;
        let s = storey::storeys(b, z, seed);
        let off = |d: u32| (d as i32 - b.levels as i32).unsigned_abs().min(2) as usize;
        let known = storey::known(b, z, seed);
        let (was, is) = (off(storey::drawn(b, [u, u])), off(storey::drawn(b, s)));
        let c = kta_core::geom::centroid(&b.pts);
        if near.as_ref().is_some_and(|q| (c[0] - q[0]).hypot(c[1] - q[1]) < q[2]) {
            println!("{:.1},{:.1} kind {} zone {z} h {:.1} floors {} drawn before {} now {} {:?}{}{}", c[0], c[1], b.kind, b.height, b.levels, storey::drawn(b, [u, u]), storey::drawn(b, s), s, if b.shop { " shop" } else { "" }, if storey::piloti(b, z, seed) { " piloti" } else { "" });
        }
        if known && is != 0 {
            wrong += 1;
            if wrong < 9 {
                println!("wrong: kind {} at {:?} h {} floors {} storeys {:?} drawn {}", b.kind, b.pts[0], b.height, b.levels, s, storey::drawn(b, s));
            }
        }
        // (the villas of five floors and more on a line of their own)
        for k in [Some((b.kind & 7) as usize), (b.kind == 1 && b.levels >= 5).then_some(8)].into_iter().flatten() {
            let e = &mut t[k];
            e.0[0] += 1;
            e.0[1 + was] += 1;
            e.0[4 + is] += 1;
            e.0[7] += !known as u32;
            if known && b.levels > 1 {
                e.1.push(s[1]);
            }
        }
    }
    println!("{:<22}{:>9} | {:>22} | {:>22} | {:>11} | upper storey p5 / median / p95, m", "kind", "buildings", "before: right, 1, 2+ off", "now: right, 1, 2+ off", "not counted");
    for (k, (c, v)) in t.iter_mut().enumerate() {
        if c[0] == 0 {
            continue;
        }
        v.sort();
        let q = |f: f32| v.get((v.len() as f32 * f) as usize).map_or(0.0, |&x| x as f32 * 0.001);
        let p = |x: u32| 100.0 * x as f32 / c[0] as f32;
        println!("{:<22}{:>9} | {:>6.1} {:>6.1} {:>6.1} %   | {:>6.1} {:>6.1} {:>6.1} %   | {:>9.1} % | {:.2} / {:.2} / {:.2}", kinds.get(k).unwrap_or(&"housing, 5+ floors"), c[0], p(c[1]), p(c[2]), p(c[3]), p(c[4]), p(c[5]), p(c[6]), p(c[7]), q(0.05), q(0.5), q(0.95));
    }
    println!("counted buildings drawn with another number of storeys: {wrong}");
    std::process::exit((wrong > 0) as i32);
}
