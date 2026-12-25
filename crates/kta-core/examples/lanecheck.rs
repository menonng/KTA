//! Drives a car-sized circle down every lane of the map and reports where the core's collision
//! grid pushes it aside: buildings, props or parked cars standing in a carriageway.
//! Usage: lanecheck <tiles_dir> <region> [radius=0.9]
//! ORDER=back: the tiles read last to first, as in drivecheck. The numbers must be the same: nothing
//! that stands on a street may depend on the order of the roads.
//! LIST=1: every shut cross-section, with what stands on its centre line.
use kta_core::data::{road, ONEWAY};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    if std::env::var("ORDER").is_ok_and(|v| v == "back") {
        names.reverse();
    }
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let r: f32 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(0.9);
    let mut w = kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let n0 = w.props.obstacles.len();
    let mut shown = 0;
    if let Ok(p) = std::env::var("COMPLEXES") {
        let flat = kta_core::complex::flat_from_json(&std::fs::read_to_string(&p).unwrap());
        w.set_complexes(&flat);
        let fences = w.props.obstacles.len() - n0;
        for i in 0..w.complexes.len() {
            w.complex_layout(i);
        }
        eprintln!("complexes laid out: {} (obstacles: fences +{}, all sites laid out +{})", w.complexes.len(), fences, w.props.obstacles.len() - n0);
    }
    // the hillside pilot as the client lays it (HILL=<region>.hillside.json, TERRAIN=<region>.terrain.bin)
    if let Ok(p) = std::env::var("HILL") {
        let t = std::env::var("TERRAIN").unwrap_or_else(|_| p.replace(".hillside.json", ".terrain.bin"));
        eprintln!("hillside wall pieces: +{}", kta_core::hill::load_for_check(&mut w, &t, &p));
    }
    // park furniture, fences and trunks as render/parks.ts adds them (park_geo OBS= dump:
    // one box per line, x z yaw hw hd h)
    if let Ok(p) = std::env::var("PARKOBS") {
        let b: Vec<f32> = std::fs::read_to_string(&p).unwrap().split_ascii_whitespace().map(|s| s.parse().unwrap()).collect();
        w.add_obstacles(&b);
        eprintln!("park obstacles: +{}", b.len() / 6);
    }
    let w = w;
    println!("parked cars {} and {} under covers", w.props.parked.len() / 5, w.props.obstacles.iter().filter(|(q, h)| (*h - 1.4).abs() < 0.01 && (kta_core::geom::dist2(q[0], q[1]).sqrt() - 1.72).abs() < 0.01).count());
    // What stands there: parked cars, placed props (street furniture), kit props, else walls.
    let cell = |x: f32, z: f32| ((x / 8.0).floor() as i32, (z / 8.0).floor() as i32);
    let mut near: std::collections::HashMap<(i32, i32), Vec<(f32, f32, f32, u8)>> = Default::default();
    for c in w.props.parked.chunks(5) {
        near.entry(cell(c[0], c[1])).or_default().push((c[0], c[1], 3.4, 0));
    }
    let mut quad = |q: &[[f32; 2]; 4], tag: u8| {
        let (cx, cz) = (q.iter().map(|p| p[0]).sum::<f32>() / 4.0, q.iter().map(|p| p[1]).sum::<f32>() / 4.0);
        let rad = q.iter().map(|p| ((p[0] - cx).powi(2) + (p[1] - cz).powi(2)).sqrt()).fold(0.0, f32::max);
        near.entry(cell(cx, cz)).or_default().push((cx, cz, rad + 1.3, tag));
    };
    for (q, _) in &w.props.obstacles {
        quad(q, 1);
    }
    for (q, _, _) in &w.props.kit_obstacles {
        quad(q, 2);
    }
    let cause = |x: f32, z: f32| -> usize {
        let (cx, cz) = cell(x, z);
        let mut best = 3;
        for ix in cx - 1..=cx + 1 {
            for iz in cz - 1..=cz + 1 {
                for &(ox, oz, rad, tag) in near.get(&(ix, iz)).map(|v| v.as_slice()).unwrap_or(&[]) {
                    if (ox - x).powi(2) + (oz - z).powi(2) < rad * rad {
                        best = best.min(tag as usize);
                    }
                }
            }
        }
        best
    };
    let mut causes = [[0usize; 4]; 2];
    let mut centre = [[0usize; 2]; 2];
    let mut ccause = [0usize; 4];
    let mut wide = [0usize; 2];
    // residential cross-sections with no way through at any offset across the street: [old, new] x [all, of which a wall stands on the centre line]
    let mut shut = [[0usize; 2]; 2];
    let mut shut_at: Vec<(f32, f32)> = Vec::new();
    let list = std::env::var("LIST").is_ok();
    // kind -> (samples, blocked samples, blocked runs of 4 m or more)
    let mut by: std::collections::BTreeMap<u8, (usize, usize, usize)> = Default::default();
    let mut runs: Vec<(f32, f32, f32, u8, f32)> = Vec::new();
    for (ri, rd) in w.map.roads.iter().enumerate() {
        let k = rd.kind & 0x7f;
        if !matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::LINK) {
            continue;
        }
        let oneway = rd.kind & ONEWAY != 0;
        // lane centres: the middle of a one-way road, a quarter of the width either side otherwise
        let offs: &[f32] = if oneway || rd.width < 5.0 { &[0.0] } else { &[-0.25, 0.25] };
        for &o in offs {
            let off = o * rd.width;
            let (mut run, mut start) = (0.0f32, [0.0f32; 2]);
            let e = by.entry(k).or_default();
            for s in rd.pts.windows(2) {
                let (dx, dz) = (s[1][0] - s[0][0], s[1][1] - s[0][1]);
                let len = (dx * dx + dz * dz).sqrt();
                if len < 0.01 {
                    continue;
                }
                let (nx, nz) = (dz / len, -dx / len);
                let n = (len / 2.0).ceil() as usize;
                for i in 0..n {
                    let t = (i as f32 + 0.5) / n as f32;
                    let p = [s[0][0] + dx * t + nx * off, s[0][1] + dz * t + nz * off];
                    // a lane off the ground (ramp, deck, cutting) meets that level's walls only
                    let q = w.resolve_circle_at(p[0], p[1], w.map.road_lift(ri, p), r);
                    let moved = (q[0] - p[0]).abs() + (q[1] - p[1]).abs() > 0.05;
                    e.0 += 1;
                    let new = (p[0].abs() > 3000.0 || p[1].abs() > 3000.0) as usize;
                    if k == road::RESIDENTIAL {
                        // the same spot driven down the middle of the street
                        let c = [s[0][0] + dx * t, s[0][1] + dz * t];
                        let cq = w.resolve_circle(c[0], c[1], r);
                        centre[new][0] += 1;
                        if (cq[0] - c[0]).abs() + (cq[1] - c[1]).abs() > 0.05 {
                            centre[new][1] += 1;
                            ccause[cause(c[0], c[1])] += 1;
                            if shown < 40 && std::env::var("CXSHOW").is_ok() {
                                // what complex obstacle stands there (COMPLEXES runs): its size
                                for (q, _) in w.props.obstacles[n0..].iter() {
                                    let (qx, qz) = (q.iter().map(|p| p[0]).sum::<f32>() / 4.0, q.iter().map(|p| p[1]).sum::<f32>() / 4.0);
                                    let l = ((q[1][0] - q[0][0]).powi(2) + (q[1][1] - q[0][1]).powi(2)).sqrt();
                                    let wd = ((q[2][0] - q[1][0]).powi(2) + (q[2][1] - q[1][1]).powi(2)).sqrt();
                                    if ((qx - c[0]).powi(2) + (qz - c[1]).powi(2)).sqrt() < l.max(wd) / 2.0 + r + 0.3 {
                                        println!("cx block ({:.1}, {:.1}) road w {:.1} kind {} by box at ({:.1}, {:.1}) {:.2} x {:.2}", c[0], c[1], rd.width, rd.kind & 0x7f, qx, qz, l, wd);
                                        shown += 1;
                                        break;
                                    }
                                }
                            }
                            // would a narrow car (a 0.6 m circle) still get through?
                            let half = (rd.width * 0.5 - r).max(0.0);
                            let steps = (half / 0.3).floor() as i32;
                            let open = (-steps..=steps).any(|j| {
                                let o = j as f32 * 0.3;
                                let q = [c[0] + nx * o, c[1] + nz * o];
                                let m = w.resolve_circle(q[0], q[1], r);
                                (m[0] - q[0]).abs() + (m[1] - q[1]).abs() <= 0.05
                            });
                            if !open && o == offs[0] {
                                shut[new][0] += 1;
                                shut[new][1] += (cause(c[0], c[1]) == 3) as usize;
                                shut_at.push((c[0], c[1]));
                                if list {
                                    println!("shut street ({:.1}, {:.1}) width {:.1} by {}", c[0], c[1], rd.width, ["parked", "prop", "kit prop", "wall"][cause(c[0], c[1])]);
                                }
                            }
                            let nq = w.resolve_circle(c[0], c[1], 0.6);
                            wide[((nq[0] - c[0]).abs() + (nq[1] - c[1]).abs() > 0.05) as usize] += 1;
                        }
                    }
                    if moved && list && k != road::RESIDENTIAL {
                        println!("blocked kind {k} way {ri} ({:.1}, {:.1}) lift {:.1} by {}", p[0], p[1], w.map.road_lift(ri, p), ["parked", "prop", "kit prop", "wall"][cause(p[0], p[1])]);
                    }
                    if moved {
                        causes[new][cause(p[0], p[1])] += 1;
                        e.1 += 1;
                        if run == 0.0 {
                            start = p;
                        }
                        run += len / n as f32;
                    } else {
                        if run >= 4.0 {
                            e.2 += 1;
                            runs.push((start[0], start[1], run, k, rd.width));
                        }
                        run = 0.0;
                    }
                }
            }
            if run >= 4.0 {
                e.2 += 1;
                runs.push((start[0], start[1], run, k, rd.width));
            }
        }
    }
    for (k, (n, b, c)) in &by {
        println!("road kind {k}: {n} samples, {b} blocked ({:.2}%), {c} blocked runs >= 4 m", *b as f64 * 100.0 / (*n).max(1) as f64);
    }
    for (i, n) in ["within 3 km of the origin", "beyond"].iter().enumerate() {
        println!("{n}: blocked by parked {} / props {} / kit props {} / walls or other {}; residential centre line {} of {} blocked ({:.2}%)", causes[i][0], causes[i][1], causes[i][2], causes[i][3], centre[i][1], centre[i][0], centre[i][1] as f64 * 100.0 / centre[i][0].max(1) as f64);
    }
    println!("residential centre line blocked by: parked {} / props {} / kit props {} / walls or other {}; a 0.6 m circle passes {} and is blocked {}", ccause[0], ccause[1], ccause[2], ccause[3], wide[0], wide[1]);
    println!("residential cross-sections shut right across (2 m apart): old {} (wall on centre {}), new {} (wall on centre {})", shut[0][0], shut[0][1], shut[1][0], shut[1][1]);
    for (x, z) in shut_at.iter().step_by((shut_at.len() / 14).max(1)) {
        println!("  shut at ({x:.0}, {z:.0})");
    }
    runs.sort_by(|a, b| b.2.partial_cmp(&a.2).unwrap());
    // old map (the first districts) lies within about 3 km of the origin
    let old = runs.iter().filter(|r| r.0.abs() < 3000.0 && r.1.abs() < 3000.0).count();
    println!("{} runs, {} within 3 km of the origin", runs.len(), old);
    for (x, z, len, k, wd) in runs.iter().take(12) {
        println!("  ({x:.0}, {z:.0}) {len:.0} m kind {k} width {wd:.1}");
    }
    // Service ways (alleys behind blocks, car parks, driveways), driven down their middle: what
    // stops a car there, and the cross-sections with no way through beside it either.
    let (mut n, mut by_wall, mut by_other, mut shut, mut at) = (0usize, 0usize, 0usize, 0usize, Vec::new());
    // (of by_other: a way on a deck or in a cutting, which what stands on the street does not stop)
    let mut off_level = 0usize;
    for (ri, rd) in w.map.roads.iter().enumerate().filter(|(_, r)| r.kind & 0x7f == road::SERVICE) {
        for s in rd.pts.windows(2) {
            let (dx, dz) = (s[1][0] - s[0][0], s[1][1] - s[0][1]);
            let len = (dx * dx + dz * dz).sqrt();
            let k = (len / 2.0).ceil() as usize;
            for i in 0..k {
                let t = (i as f32 + 0.5) / k as f32;
                let p = [s[0][0] + dx * t, s[0][1] + dz * t];
                n += 1;
                if wall_blocks(&w, p, r) {
                    by_wall += 1;
                    if (-4..=4).all(|j| wall_blocks(&w, [p[0] + dz / len * j as f32 * 0.3, p[1] - dx / len * j as f32 * 0.3], r)) {
                        shut += 1;
                        at.push(p);
                        if list {
                            println!("shut service way ({:.1}, {:.1}) width {:.1}, {} points", p[0], p[1], rd.width, rd.pts.len());
                        }
                    }
                } else {
                    let q = w.resolve_circle(p[0], p[1], r);
                    let stopped = (q[0] - p[0]).abs() + (q[1] - p[1]).abs() > 0.05;
                    by_other += stopped as usize;
                    if stopped {
                        let m = w.resolve_circle_at(p[0], p[1], w.map.road_lift(ri, p), r);
                        off_level += ((m[0] - p[0]).abs() + (m[1] - p[1]).abs() <= 0.05) as usize;
                    }
                    if stopped && list {
                        println!("stopped service way ({:.1}, {:.1}) width {:.1} by {} pushed {:?}", p[0], p[1], rd.width, ["parked", "props", "kit props", "walls or other"][cause(p[0], p[1])], [q[0] - p[0], q[1] - p[1]]);
                    }
                }
            }
        }
    }
    println!("service ways: {n} samples on the centre line, {by_wall} against a building, {by_other} by something else at street level ({} on the way's own level); shut by a building right across: {shut}", by_other - off_level);
    for p in at.iter().step_by((at.len() / 10).max(1)) {
        println!("  shut at ({:.0}, {:.0})", p[0], p[1]);
    }
    println!("passages under buildings: {}", w.map.passages.len());
}

/// Is a car's circle at p in a building or against its wall?
fn wall_blocks(w: &kta_core::World, p: [f32; 2], r: f32) -> bool {
    use kta_core::geom::{closest_on_segment, dist2, point_in_polygon};
    let (cx, cz) = kta_core::stream::cell_of(p);
    (cx - 1..=cx + 1).any(|x| {
        (cz - 1..=cz + 1).any(|z| {
            w.cells.buildings.get(&(x, z)).into_iter().flatten().any(|&b| {
                let f = &w.map.buildings[b as usize].pts;
                f.len() >= 3 && (point_in_polygon(p, f) || (0..f.len()).any(|k| dist2(p, closest_on_segment(p, f[k], f[(k + 1) % f.len()]).0) < (r - 0.03) * (r - 0.03)))
            })
        })
    })
}
