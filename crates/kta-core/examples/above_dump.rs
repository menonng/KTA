// The station spaces (every kind, exits and passages included) and the street boxes of the up
// exits round a point, as JSON for looking at an elevated station from above:
// cargo run --release -p kta-core --example above_dump -- web/public/data/tiles seoul x z r > out.json
use kta_core::{data, subway};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_name().unwrap().to_string_lossy().to_string();
        if !n.starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    let (cx, cz, r): (f32, f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    subway::strip_above_buildings(&mut m);
    subway::densify_above_tracks(&mut m);
    subway::settle_entrances(&mut m.entrances);
    subway::Underground::settle_against_halls(&mut m);
    let u = subway::Underground::new(&m);
    let inr = |p: [f32; 2]| (p[0] - cx).abs() < r && (p[1] - cz).abs() < r;
    let sp: Vec<String> = u.spaces.iter().filter(|s| inr(s.c)).map(|s| format!("[{:.2},{:.2},{:.3},{:.2},{:.2},{:.2},{:.2},{:.2},{},{},{}]", s.c[0], s.c[1], s.yaw, s.hx, s.hz, s.y0, s.y1, s.clear, s.kind, s.level, s.open_start as u8)).collect();
    let st: Vec<String> = u.street.iter().filter(|q| inr(q.0[0])).map(|(q, h)| format!("[[{:.2},{:.2}],[{:.2},{:.2}],[{:.2},{:.2}],[{:.2},{:.2}],{:.2}]", q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1], h)).collect();
    let ups: Vec<String> = m.up_exits.iter().map(|x| format!("[{},{},{:.3},{:.2},{}]", x.i, m.entrances[x.i].exit_no, x.yaw, x.y, x.turn)).collect();
    println!("{{\"spaces\":[{}],\n\"street\":[{}],\n\"up\":[{}]}}", sp.join(",\n"), st.join(",\n"), ups.join(","));
}
