//! Does a sign with its number hang over the street end of every exit, facing the street?
//! Usage: exitsigns <tiles_dir> <region>. Lists the exits without one and ends with 1 if a sign stands wrong.
use kta_core::World;

fn main() {
    let a: Vec<String> = std::env::args().collect();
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
    let raw = kta_core::data::parse(&out).unwrap();
    let w = World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let count = |m: &kta_core::data::MapData| {
        let signs: Vec<_> = m.signs.iter().filter(|s| w.map.exit_labels.iter().any(|q| q.1 == s.label)).collect();
        let mut wrong = 0;
        for s in &signs {
            // (an exit on to a road off the ground has its sign on the front of its doorway)
            let door = w.map.road_doors().iter().any(|d| (s.x - d.0[0]).hypot(s.z - d.0[1]) < 0.3 && (s.y - d.3 - 3.15).abs() < 0.01 && s.yaw.sin() * d.1[0] + s.yaw.cos() * d.1[1] > 0.99);
            let ok = door || w.map.entrances.iter().any(|e| w.map.exit_labels.contains(&(e.exit_no, s.label)) && (s.x - e.x).hypot(s.z - e.z) < 4.4 && ((s.yaw - e.yaw).cos() + 1.0).abs() < 0.01 && (s.x - e.x) * e.yaw.sin() + (s.z - e.z) * e.yaw.cos() < -4.0);
            wrong += !ok as u32;
        }
        (signs.len(), wrong)
    };
    let bare: Vec<_> = w.map.entrances.iter().filter(|e| e.exit_no > 0 && !w.map.exit_labels.iter().any(|q| q.0 == e.exit_no)).map(|e| (e.exit_no, e.x as i32, e.z as i32)).collect();
    println!("as the tiles have them: {:?} signs, wrong", count(&raw));
    let now = count(&w.map);
    println!("hung anew: {now:?} signs, wrong; exits without a sign {bare:?}");
    std::process::exit((now.1 > 0) as i32);
}
