//! Every footprint and road of the built tiles as one JSON line each, for looking at the map
//! outside the game (scripts in Python):
//! mapdump <tiles_dir> <region> > out.jsonl
use kta_core::data;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let pts = |p: &[[f32; 2]]| p.iter().map(|q| format!("[{:.2},{:.2}]", q[0], q[1])).collect::<Vec<_>>().join(",");
    use std::io::Write;
    let mut o = std::io::BufWriter::new(std::io::stdout().lock());
    for p in names {
        let f = p.file_name().unwrap().to_string_lossy().to_string();
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        for (i, b) in m.buildings.iter().enumerate() {
            writeln!(o, "{{\"t\":\"b\",\"f\":\"{f}\",\"i\":{i},\"h\":{:.1},\"lv\":{},\"k\":{},\"seed\":{},\"shop\":{},\"p\":[{}]}}", b.height, b.levels, b.kind, b.seed, b.shop, pts(&b.pts)).unwrap();
        }
        for (i, r) in m.roads.iter().enumerate() {
            let e = m.ext(i);
            writeln!(o, "{{\"t\":\"r\",\"f\":\"{f}\",\"i\":{i},\"k\":{},\"w\":{:.2},\"fl\":{},\"ly\":{},\"n\":{:?},\"p\":[{}]}}", r.kind, r.width, e.flags, e.layer, m.names.get(r.name as usize).map(String::as_str).unwrap_or(""), pts(&r.pts)).unwrap();
        }
        for p in &m.passages {
            writeln!(o, "{{\"t\":\"o\",\"f\":\"{f}\",\"h\":{:.1},\"clear\":{:.1},\"p\":[{}]}}", p.b.height, p.clear, pts(&p.b.pts)).unwrap();
        }
        for w in &m.tunnels {
            writeln!(o, "{{\"t\":\"tn\",\"f\":\"{f}\",\"k\":{},\"w\":{:.2},\"ly\":{},\"p\":[{}]}}", w.kind, w.width, w.layer, pts(&w.pts)).unwrap();
        }
    }
}
