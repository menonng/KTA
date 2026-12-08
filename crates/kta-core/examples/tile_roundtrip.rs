// Checks that every tile of a region reads and writes back byte for byte (what a patch that
// changes one table relies on): cargo run -p kta-core --example tile_roundtrip -- web/public/data/tiles seoul 1000
use kta_core::data;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let t: f32 = a[3].parse().unwrap();
    let (mut same, mut diff) = (0, 0);
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_stem().unwrap().to_string_lossy().to_string();
        let Some(rest) = n.strip_prefix(&format!("{}_", a[2])) else { continue };
        let ij: Vec<i32> = rest.split('_').map(|v| v.parse().unwrap()).collect();
        let bytes = std::fs::read(&p).unwrap();
        let m = data::parse(&bytes).unwrap();
        let off = [(ij[0] as f32 + 0.5) * t, (ij[1] as f32 + 0.5) * t];
        if data::write_tile(&m, off) == bytes {
            same += 1;
        } else {
            diff += 1;
            println!("differs: {n}");
        }
    }
    println!("{same} identical, {diff} different");
}
