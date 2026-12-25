//! The raw contents of the tiles (before the core lifts or strips anything), as JSON lines, for
//! tools/world/buildcheck.py and plains.py: one object a line, "t" tells what it is
//! (b building, r road, v tunnel, k railway track, s station, e exit, g sign).
//! cargo run --release -p kta-core --example geo_dump -- web/public/data/tiles seoul > out.jsonl
use kta_core::data;
use std::io::Write;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut o = std::io::BufWriter::new(std::io::stdout().lock());
    let js = |s: &str| serde_free(s);
    let pts = |v: &[[f32; 2]]| v.iter().map(|p| format!("[{:.2},{:.2}]", p[0], p[1])).collect::<Vec<_>>().join(",");
    for p in &names {
        let f = p.file_stem().unwrap().to_string_lossy()[a[2].len() + 1..].to_string();
        let m = data::parse(&std::fs::read(p).unwrap()).unwrap();
        for (i, b) in m.buildings.iter().enumerate() {
            writeln!(o, "{{\"t\":\"b\",\"f\":\"{f}\",\"i\":{i},\"h\":{:.1},\"lv\":{},\"k\":{},\"shop\":{},\"g\":{},\"p\":[{}]}}", b.height, b.levels, b.kind, b.shop, b.grounds, pts(&b.pts)).unwrap();
        }
        for (i, r) in m.roads.iter().enumerate() {
            let e = m.ext(i);
            writeln!(o, "{{\"t\":\"r\",\"k\":{},\"w\":{:.2},\"fl\":{},\"n\":\"{}\",\"p\":[{}]}}", r.kind & 0x7f, r.width, e.flags, js(m.name(r.name)), pts(&r.pts)).unwrap();
        }
        for w in &m.tunnels {
            writeln!(o, "{{\"t\":\"v\",\"k\":{},\"w\":{:.2},\"p\":[{}]}}", w.kind & 0x7f, w.width, pts(&w.pts)).unwrap();
        }
        for w in &m.tracks {
            writeln!(o, "{{\"t\":\"k\",\"k\":{},\"w\":{:.2},\"fl\":{},\"p\":[{}]}}", w.kind, w.width, w.flags, pts(&w.pts)).unwrap();
        }
        for s in &m.stations {
            writeln!(o, "{{\"t\":\"s\",\"l\":{},\"n\":\"{}\",\"p\":[[{:.1},{:.1}]]}}", s.line, js(m.name(s.name)), s.x, s.z).unwrap();
        }
        for e in &m.entrances {
            writeln!(o, "{{\"t\":\"e\",\"no\":{},\"p\":[[{:.1},{:.1}]]}}", e.exit_no, e.x, e.z).unwrap();
        }
    }
}

/// A JSON string body.
fn serde_free(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"").replace(char::is_control, " ")
}
