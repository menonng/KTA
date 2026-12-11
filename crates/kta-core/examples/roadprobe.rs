//! Roads, their patch attributes and roadside barriers around a point (debugging the tile patch).
//! Usage: roadprobe <tiles_dir> <region> <x> <z> [r=40]
use kta_core::data;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let dir = std::path::Path::new(&a[1]);
    let region = &a[2];
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let r: f32 = a.get(5).map_or(40.0, |s| s.parse().unwrap());
    let mut names: Vec<_> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_"))).collect();
    names.sort();
    let mut m = data::MapData::default();
    let mut first = true;
    for p in names {
        let t = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        if first {
            m = t;
            first = false;
        } else {
            m.merge(t);
        }
    }
    let near = |p: &[f32; 2]| (p[0] - x).hypot(p[1] - z) < r;
    for (i, rd) in m.roads.iter().enumerate() {
        if rd.pts.iter().any(near) {
            let e = m.ext(i);
            println!(
                "road {i} kind {} oneway {} width {:.2} name {:?} flags {:#04x} layer {} lanes {} edge L{} R{} pts {:?}",
                rd.kind & 0x7f,
                rd.kind & 0x80 != 0,
                rd.width,
                m.name(rd.name),
                e.flags,
                e.layer,
                e.lanes,
                e.edge & 15,
                e.edge >> 4,
                rd.pts.iter().map(|p| [p[0].round(), p[1].round()]).collect::<Vec<_>>()
            );
        }
    }
    for b in kta_core::roadside::barriers(&m) {
        if b.pts.iter().any(near) {
            println!("barrier road {} kind {} side {} deck {} from {:?} to {:?}", b.road, b.kind, b.side, b.deck, b.pts[0], b.pts[b.pts.len() - 1]);
        }
    }
    for t in m.tunnels.iter().filter(|w| w.pts.iter().any(near)) {
        println!("tunnel kind {} width {} layer {} {:?}", t.kind, t.width, t.layer, m.name(t.name));
    }
    for t in m.tracks.iter().filter(|w| w.pts.iter().any(near)) {
        println!("track kind {} n {} flags {} layer {} {:?}", t.kind, t.n, t.flags, t.layer, m.name(t.name));
    }
}
