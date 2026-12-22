//! Places to look at the roads off the ground from: ramp feet, ramps turning into open decks,
//! loose ends, cutting mouths. cargo run --release -p kta-core --example levelspots -- <tiles> seoul [x z r]
use kta_core::data;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    let f = |i: usize| a.get(i).and_then(|v| v.parse::<f32>().ok());
    let (cx, cz, r) = (f(3).unwrap_or(0.0), f(4).unwrap_or(0.0), f(5).unwrap_or(1e9));
    let lv = kta_core::roadlevel::Levels::new(&m);
    for wi in 0..lv.prof.len() {
        let Some((p, h)) = lv.profile(wi) else { continue };
        let what = if wi < lv.nr { format!("kind {} '{}' w {:.0}", m.roads[wi].kind & 0x7f, m.name(m.roads[wi].name), m.roads[wi].width) } else { "tunnel".into() };
        for i in 1..p.len() {
            if (p[i][0] - cx).hypot(p[i][1] - cz) > r { continue; }
            let d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]];
            let l = d[0].hypot(d[1]).max(1e-3);
            let say = |t: &str| println!("{t} ({:.0}, {:.0}) dir ({:.2}, {:.2}) h {:.1} {what}", p[i][0], p[i][1], d[0] / l, d[1] / l, h[i]);
            if (h[i - 1] < 4.5) != (h[i] < 4.5) { say("abutment") }
            if (h[i - 1] < 0.1) != (h[i] < 0.1) && h[i].max(h[i - 1]) > 0.0 { say("foot") }
            if (h[i - 1] > -0.1) != (h[i] > -0.1) { say("sink") }
        }
    }
}
