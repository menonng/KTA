//! Drives a car through every underpass, as play.ts moves it (vehicle_deck): in along the street,
//! down the ramp, through and out at the other end. Says where it is stopped by a wall, falls
//! through or jumps. Exit code 1 when any does.
//! cargo run --release -p kta-core --example drivethrough -- web/public/data/tiles seoul [way]
use kta_core::data::{self, road, vkey};
use kta_core::geom::P2;
use kta_core::World;
use std::collections::HashMap;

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
    let only = a.get(3).and_then(|v| v.parse::<usize>().ok());
    let w = World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let lv = w.map.levels.clone().unwrap();
    let foot = |k: u8| matches!(k & !data::ONEWAY, road::FOOTWAY | road::PEDESTRIAN);
    // Everything a car may go on by its ends: streets first, then tunnels, as the levels number them.
    let ways: Vec<(usize, &Vec<P2>)> = w.map.roads.iter().enumerate().filter(|(_, r)| !foot(r.kind)).map(|(i, r)| (i, &r.pts)).chain(w.map.tunnels.iter().enumerate().filter(|(_, t)| !foot(t.kind)).map(|(i, t)| (lv.nr + i, &t.pts))).collect();
    let mut ends: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    for (k, (_, p)) in ways.iter().enumerate() {
        ends.entry(vkey(p[0])).or_default().push(k);
        ends.entry(vkey(p[p.len() - 1])).or_default().push(k);
    }
    let len = |p: &[P2]| p.windows(2).map(|s| (s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1])).sum::<f32>();
    let (mut all, mut bad) = (0, 0);
    let walls = lv.walls(&w.map);
    let deep = w.map.land.as_ref().map(|t| t.deep());
    // the height in the world of a height over the ground, below it
    let real = |p: P2, y: f32| match (&w.map.land, &deep) {
        (Some(l), Some(d)) if y < 0.0 => l.warp(d, p[0], y, p[1]),
        _ => y,
    };
    for (k0, &(id, pts)) in ways.iter().enumerate() {
        if id < lv.nr || only.is_some_and(|o| o != id - lv.nr) || lv.profile(id).is_none_or(|(_, h)| h.iter().all(|&y| y > -1.0)) {
            continue;
        }
        // on from the end of `line`, the straightest way each time, for 200 m
        let extend = |line: &mut Vec<P2>| -> usize {
            let (mut last, mut gone) = (k0, 0.0);
            while gone < 200.0 {
                let (e, b) = (line[line.len() - 1], line[line.len() - 2]);
                let d = [e[0] - b[0], e[1] - b[1]];
                let mut best: Option<(f32, usize, bool)> = None;
                for &k in ends.get(&vkey(e)).into_iter().flatten().filter(|&&k| k != last) {
                    let p = ways[k].1;
                    let fwd = vkey(p[0]) == vkey(e);
                    let q = if fwd { p[1] } else { p[p.len() - 2] };
                    let v = [q[0] - e[0], q[1] - e[1]];
                    let c = (v[0] * d[0] + v[1] * d[1]) / (v[0].hypot(v[1]) * d[0].hypot(d[1])).max(1e-3);
                    if c > 0.8 && best.is_none_or(|b| c > b.0) {
                        best = Some((c, k, fwd));
                    }
                }
                let Some((_, k, fwd)) = best else { break };
                let mut p = ways[k].1.clone();
                if !fwd { p.reverse() }
                gone += len(&p);
                line.extend(&p[1..]);
                last = k;
            }
            last
        };
        let mut line = pts.clone();
        line.reverse();
        let first = ways[extend(&mut line)].0;
        line.reverse();
        extend(&mut line);
        all += 1;
        let start = lv.height_on(first, line[0]);
        let start = if start.abs() < 0.05 { 0.0 } else { start + 0.07 };
        let (mut c, mut y, mut s) = (line[0], start, 0.0f32);
        let mut why: Option<String> = None;
        'go: for g in line.windows(2) {
            let l = (g[1][0] - g[0][0]).hypot(g[1][1] - g[0][1]).max(1e-3);
            let n = (l / 0.25).ceil() as usize;
            for i in 1..=n {
                let t = i as f32 / n as f32;
                let to = [g[0][0] + (g[1][0] - g[0][0]) * t, g[0][1] + (g[1][1] - g[0][1]) * t];
                let o = w.vehicle_deck(c, to, y, 0.95);
                s += l / n as f32;
                let off = (o[0] - to[0]).hypot(o[1] - to[1]);
                if off > 1.2 {
                    let by: Vec<String> = walls.iter().filter_map(|q| {
                        let k = q.pts.windows(2).position(|e| {
                            let (dx, dz) = (e[1][0] - e[0][0], e[1][1] - e[0][1]);
                            let t = (((c[0] - e[0][0]) * dx + (c[1] - e[0][1]) * dz) / (dx * dx + dz * dz).max(1e-6)).clamp(0.0, 1.0);
                            (e[0][0] + dx * t - c[0]).hypot(e[0][1] + dz * t - c[1]) < 1.1
                        })?;
                        Some(format!("way {} side {} end {} y {:.1} ({:.1}, {:.1})-({:.1}, {:.1})", q.way as i64 - if (q.way as usize) < lv.nr { 0 } else { lv.nr as i64 - 1_000_000 }, q.side, q.end, q.ys[k], q.pts[k][0], q.pts[k][1], q.pts[k + 1][0], q.pts[k + 1][1]))
                    }).collect();
                    why = Some(format!("held {off:.1} m off the line by {by:?}"));
                } else if (o[2] - y).abs() > 0.4 && (real([o[0], o[1]], o[2]) - real(c, y)).abs() > 0.4 {
                    why = Some(format!("jumps {y:.2} -> {:.2}", o[2]));
                }
                (c, y) = ([o[0], o[1]], o[2]);
                if only.is_some() && (i == n || i % 40 == 0 || s < 12.0) {
                    println!("  {s:.0} m ({:.1}, {:.1}) y {y:.2}", c[0], c[1]);
                }
                if why.is_some() {
                    break 'go;
                }
            }
        }
        if let Some(why) = why {
            bad += 1;
            println!("tunnel {} {:?}: {why} at ({:.1}, {:.1}), y {y:.2}, {s:.0} m along", id - lv.nr, w.map.name(w.map.tunnels[id - lv.nr].name), c[0], c[1]);
        }
    }
    println!("{all} driven through, {bad} not");
    std::process::exit((bad > 0) as i32);
}
