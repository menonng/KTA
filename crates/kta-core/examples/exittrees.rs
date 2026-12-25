//! Street trees standing in the way out of a subway exit (props.rs `Mouths`).
//! Usage: exittrees <tiles_dir> <region> [x z r]   exit 1 when there is one.
//! With a point it also lists the trees and exits round it.
use kta_core::props::{MOUTH_CLEAR, M_SHELTER, M_TREE};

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
    let mut w = kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let q: Vec<f32> = a[3..].iter().filter_map(|v| v.parse().ok()).collect();
    let mut trees = Vec::new();
    for c in w.props.cell_list().chunks_exact(3) {
        for i in w.prop_cell_instances(c[0], c[1]).chunks_exact(8) {
            if i[0] >= M_TREE as f32 && i[0] < M_SHELTER as f32 {
                trees.push([i[1], i[3]]);
            }
        }
    }
    let (mut bad, mut n) = (0, 0);
    for (i, e) in w.map.entrances.iter().enumerate() {
        if w.map.up_exits.iter().any(|u| u.i == i) {
            continue;
        }
        n += 1;
        let (sn, cs) = e.yaw.sin_cos();
        let near = q.len() == 3 && (e.x - q[0]).hypot(e.z - q[1]) < q[2];
        if near {
            println!("exit at ({:.1}, {:.1}) yaw {:.2}", e.x, e.z, e.yaw);
        }
        for t in &trees {
            let d = [t[0] - e.x, t[1] - e.z];
            // across the opening, and out of its open end
            let (x, z) = (d[0] * cs - d[1] * sn, -(d[0] * sn + d[1] * cs) - kta_core::subway::ENT_OPEN_LEN * 0.5);
            if x.abs() < w.map.exit_half(i) + 0.4 && z > 0.05 && z < MOUTH_CLEAR - 0.05 {
                bad += 1;
                println!("  tree at ({:.1}, {:.1}): {:.1} m before the exit at ({:.1}, {:.1})", t[0], t[1], z, e.x, e.z);
            }
        }
    }
    if q.len() == 3 {
        for t in trees.iter().filter(|t| (t[0] - q[0]).hypot(t[1] - q[1]) < q[2]) {
            println!("tree ({:.1}, {:.1})", t[0], t[1]);
        }
    }
    println!("exits {n}, trees {}, in a way out {bad}", trees.len());
    if bad > 0 {
        std::process::exit(1);
    }
}
