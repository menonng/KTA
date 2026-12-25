//! What stands wrong on the land and on the road heights, over the whole map:
//!  - buildings: how far the ground covers each building's walls (the ground T along the outline
//!    every 2 m, over the building's pad), and the walls that face a street on their own;
//!  - roads: places where ways that share a point have different heights (a step or a gap in the
//!    road), raised or sunk ways that just end, and edges off the ground with nothing under them.
//! cargo run --release -p kta-core --example seatcheck -- web/public/data/tiles seoul web/public/data/seoul.terrain.bin
use kta_core::{data::road, geom::closest_on_segment, terrain::Terrain};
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
    let mut w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let t = Terrain::from_bin(&std::fs::read(&a[3]).unwrap()).unwrap();
    let t0 = std::time::Instant::now();
    w.set_terrain(t.clone());
    println!("set_terrain {:.0} ms", t0.elapsed().as_secs_f64() * 1e3);
    {
        let pl = w.plinths();
        let hs: Vec<f32> = pl.chunks(7).map(|q| -q[5] - 0.4).collect();
        let c = |k: f32| hs.iter().filter(|&&h| h > k).count();
        println!("plinth walls {}, > 1 m {}, > 2 m {}, > 3 m {}, > 6 m {}, tallest {:.1} m", hs.len(), c(1.0), c(2.0), c(3.0), c(6.0), hs.iter().copied().fold(0.0, f32::max));
    }
    {
        // steps up to entrance halls (World::door_steps)
        let d = w.door_steps();
        println!("entrance steps: {} flights, tallest {:.1} m", d.len() / 8, d.chunks(8).map(|q| q[6] * kta_core::groundfloor::STEP_RISE).fold(0.0, f32::max));
    }
    let m = &w.map;

    // carriageways by 16 m cell, for the walls that face one
    let cell = 16.0f32;
    let key = |p: [f32; 2]| ((p[0] / cell).floor() as i32, (p[1] / cell).floor() as i32);
    let mut grid: HashMap<(i32, i32), Vec<(u32, u32)>> = HashMap::new();
    for (ri, r) in m.roads.iter().enumerate() {
        for (si, s) in r.pts.windows(2).enumerate() {
            let pad = r.width * 0.5 + 10.0;
            let (k0, k1) = (key([s[0][0].min(s[1][0]) - pad, s[0][1].min(s[1][1]) - pad]), key([s[0][0].max(s[1][0]) + pad, s[0][1].max(s[1][1]) + pad]));
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    grid.entry((x, z)).or_default().push((ri as u32, si as u32));
                }
            }
        }
    }
    let street = |p: [f32; 2]| grid.get(&key(p)).is_some_and(|l| l.iter().any(|&(ri, si)| {
        let r = &m.roads[ri as usize];
        let (c, _) = closest_on_segment(p, r.pts[si as usize], r.pts[si as usize + 1]);
        (c[0] - p[0]).hypot(c[1] - p[1]) < r.width * 0.5 + 8.0
    }));

    let (mut any, mut st, mut rise) = (Vec::new(), Vec::new(), Vec::new());
    let mut worst: Vec<(f32, [f32; 2], f32)> = Vec::new();
    for (bi, b) in m.buildings.iter().enumerate() {
        let n = b.pts.len();
        if n < 3 {
            continue;
        }
        let pad = w.pads[bi];
        let (mut e, mut s, mut lo, mut hi) = (0.0f32, 0.0f32, f32::MAX, f32::MIN);
        let mut at = b.pts[0];
        for i in 0..n {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let l = (q[0] - p[0]).hypot(q[1] - p[1]);
            let k = (l / 2.0).ceil().max(1.0) as usize;
            let area: f32 = 0.0;
            let _ = area;
            for j in 0..k {
                let u = j as f32 / k as f32;
                let c = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
                let g = t.at(c[0], c[1]);
                lo = lo.min(g);
                hi = hi.max(g);
                e = e.max(g - pad);
                if street(c) && g - pad > s {
                    s = g - pad;
                    at = c;
                }
            }
        }
        any.push(e);
        st.push(s);
        rise.push(hi - lo);
        if s > 1.0 {
            worst.push((s, at, b.height));
        }
    }
    let cnt = |v: &Vec<f32>, k: f32| v.iter().filter(|&&x| x > k).count();
    println!("buildings {}", any.len());
    for (n, v) in [("ground rises along the outline", &rise), ("covered by the ground, anywhere", &any), ("covered by the ground, street walls", &st)] {
        println!("  {n}: > 0.3 m {}, > 0.6 m {}, > 1 m {}, > 2 m {}, > 4 m {}, > 8 m {}", cnt(v, 0.3), cnt(v, 0.6), cnt(v, 1.0), cnt(v, 2.0), cnt(v, 4.0), cnt(v, 8.0));
    }
    worst.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    for q in worst.iter().take(12) {
        println!("    street wall {:.1} m under at ({:.0}, {:.0}), building {:.0} m tall", q.0, q.1[0], q.1[1], q.2);
    }

    // Roads
    let Some(lv) = m.levels.as_ref() else { return };
    let nk = |p: [f32; 2]| ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32);
    let mut at: HashMap<(i32, i32), Vec<(u32, bool, [f32; 2])>> = HashMap::new();
    let nr = m.roads.len();
    let mut add = |wi: usize, pts: &[[f32; 2]]| {
        for (i, p) in pts.iter().enumerate() {
            at.entry(nk(*p)).or_default().push((wi as u32, i == 0 || i + 1 == pts.len(), *p));
        }
    };
    for (i, r) in m.roads.iter().enumerate() {
        add(i, &r.pts);
    }
    for (i, r) in m.tunnels.iter().enumerate() {
        add(nr + i, &r.pts);
    }
    let kind = |wi: u32| if wi as usize >= nr { 99 } else { m.roads[wi as usize].kind & 0x7f };
    let kn = |k: u8| match k { road::FOOTWAY => "footway", road::PEDESTRIAN => "pedestrian", road::BUS => "bus", road::LINK => "link", road::SERVICE => "service", 99 => "tunnel", _ => "road" };
    let mut steps: HashMap<String, (usize, f32)> = HashMap::new();
    let mut list: Vec<(f32, [f32; 2], String)> = Vec::new();
    let mut ends: Vec<(f32, [f32; 2], &str)> = Vec::new();
    for l in at.values() {
        let hs: Vec<f32> = l.iter().map(|q| lv.height_on(q.0 as usize, q.2)).collect();
        let (mut i0, mut i1) = (0, 0);
        for i in 0..hs.len() {
            if hs[i] < hs[i0] { i0 = i; }
            if hs[i] > hs[i1] { i1 = i; }
        }
        let d = hs[i1] - hs[i0];
        if d > 0.25 {
            let mut n = [kn(kind(l[i0].0)), kn(kind(l[i1].0))];
            n.sort();
            let k = format!("{} / {}", n[0], n[1]);
            let e = steps.entry(k.clone()).or_default();
            e.0 += 1;
            e.1 = e.1.max(d);
            list.push((d, l[0].2, k));
        }
        if l.len() == 1 && l[0].1 && hs[0].abs() > 0.6 {
            ends.push((hs[0], l[0].2, kn(kind(l[0].0))));
        }
    }
    println!("points where ways that meet have different heights (> 0.25 m): {}", list.len());
    let mut s: Vec<_> = steps.into_iter().collect();
    s.sort_by_key(|q| std::cmp::Reverse(q.1 .0));
    for (k, (n, d)) in s {
        println!("    {k}: {n}, up to {d:.1} m");
    }
    list.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    for q in list.iter().take(14) {
        println!("    step {:.1} m at ({:.0}, {:.0}) {}", q.0, q.1[0], q.1[1], q.2);
    }
    println!("ways off the ground that just end: {}", ends.len());
    ends.sort_by(|a, b| b.0.abs().partial_cmp(&a.0.abs()).unwrap());
    // Raised ends and what faces them: another raised end ahead, looking back.
    let dir = |wi: usize, p: [f32; 2]| -> [f32; 2] {
        let pts = &m.roads[wi].pts;
        let n = pts.len();
        let (e, i) = if (pts[0][0] - p[0]).hypot(pts[0][1] - p[1]) < 0.2 { (pts[0], pts[1]) } else { (pts[n - 1], pts[n - 2]) };
        let l = (e[0] - i[0]).hypot(e[1] - i[1]).max(1e-3);
        [(e[0] - i[0]) / l, (e[1] - i[1]) / l]
    };
    let dead: Vec<(u32, [f32; 2], f32)> = at.values().filter(|l| l.len() == 1 && l[0].1 && (l[0].0 as usize) < nr).map(|l| (l[0].0, l[0].2, lv.height_on(l[0].0 as usize, l[0].2))).filter(|q| q.2 > 0.6).collect();
    println!("raised roads that just end: {}", dead.len());
    for &(wi, p, h) in &dead {
        let d = dir(wi as usize, p);
        let mut best = (f32::MAX, 0u32, [0.0f32; 2], 0.0f32, 0.0f32);
        for (vj, l) in at.values().enumerate() {
            let _ = vj;
            for q in l {
                if q.0 == wi || q.0 as usize >= nr || matches!(kind(q.0), road::FOOTWAY | road::PEDESTRIAN) {
                    continue;
                }
                let v = [q.2[0] - p[0], q.2[1] - p[1]];
                let r = v[0].hypot(v[1]);
                if r < 0.5 || r > 260.0 || (v[0] * d[0] + v[1] * d[1]) / r < 0.94 {
                    continue;
                }
                if r < best.0 {
                    best = (r, q.0, q.2, lv.height_on(q.0 as usize, q.2), l.len() as f32);
                }
            }
        }
        let e = m.ext(wi as usize);
        println!("  {} w {:.1} layer {} flags {} '{}' h {:.1} ({:.0}, {:.0}) dir ({:.2}, {:.2}) -> {}", kn(kind(wi)), m.roads[wi as usize].width, e.layer, e.flags, m.names.get(m.roads[wi as usize].name as usize).cloned().unwrap_or_default(), h, p[0], p[1], d[0], d[1],
            if best.0 < 1e6 { format!("{:.0} m: {} '{}' h {:.1} ({:.0}, {:.0}), {} way(s) there", best.0, kn(kind(best.1)), m.names.get(m.roads[best.1 as usize].name as usize).cloned().unwrap_or_default(), best.3, best.2[0], best.2[1], best.4) } else { "nothing ahead".into() });
    }
    for q in list.iter().filter(|q| !q.2.contains("foot") && !q.2.contains("pedes")).take(12) {
        println!("  step {:.1} m at ({:.1}, {:.1}) {}:", q.0, q.1[0], q.1[1], q.2);
        for w in &at[&nk(q.1)] {
            println!("      {} {} end {} h {:.2} layer {} flags {}", kn(kind(w.0)), w.0, w.1, lv.height_on(w.0 as usize, w.2), if (w.0 as usize) < nr { m.ext(w.0 as usize).layer } else { -1 }, if (w.0 as usize) < nr { m.ext(w.0 as usize).flags } else { 0 });
        }
    }
    // Edges
    let walls = lv.walls(m);
    let mut has: HashMap<(i32, i32), Vec<[f32; 2]>> = HashMap::new();
    for wl in &walls {
        for p in &wl.pts {
            has.entry(((p[0] / 4.0).floor() as i32, (p[1] / 4.0).floor() as i32)).or_default().push(*p);
        }
    }
    let walled = |q: [f32; 2]| {
        let k = ((q[0] / 4.0).floor() as i32, (q[1] / 4.0).floor() as i32);
        (-1..=1).any(|i| (-1..=1).any(|j| has.get(&(k.0 + i, k.1 + j)).is_some_and(|l| l.iter().any(|p| (p[0] - q[0]).hypot(p[1] - q[1]) < 1.8))))
    };
    let (mut low, mut mid, mut high, mut change, mut total) = (0.0f32, 0.0f32, 0.0f32, 0usize, 0.0f32);
    let mut spots: Vec<(f32, [f32; 2])> = Vec::new();
    for wi in 0..nr {
        let Some((pts, hs)) = lv.profile(wi) else { continue };
        let half = m.roads[wi].width * 0.5 + 0.45;
        for i in 0..pts.len() - 1 {
            let (p, q) = (pts[i], pts[i + 1]);
            let l = (q[0] - p[0]).hypot(q[1] - p[1]);
            if l < 1e-3 {
                continue;
            }
            let h = (hs[i] + hs[i + 1]) * 0.5;
            if (hs[i] >= 4.5) != (hs[i + 1] >= 4.5) {
                change += 1;
            }
            for sd in [1.0f32, -1.0] {
                let c = [(p[0] + q[0]) * 0.5 + (q[1] - p[1]) / l * half * sd, (p[1] + q[1]) * 0.5 - (q[0] - p[0]) / l * half * sd];
                if h < 0.12 {
                    continue;
                }
                total += l;
                if walled(c) {
                    continue;
                }
                // (on another carriageway at the same height: nothing to close)
                if lv.surface(c, h, 0.12).is_some_and(|s| s.1 != wi as u32) {
                    continue;
                }
                if h < 1.0 { low += l } else if h < 4.5 { mid += l } else { high += l }
                if h > 1.0 {
                    spots.push((h, c));
                }
            }
        }
    }
    println!("edges of raised roads {:.1} km; open underneath with no side: h < 1 m {:.1} km, 1-4.5 m {:.1} km, over 4.5 m {:.1} km; places a ramp turns into an open deck {}", total / 1e3, low / 1e3, mid / 1e3, high / 1e3, change);
    spots.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let mut shown: Vec<[f32; 2]> = Vec::new();
    for q in &spots {
        if shown.iter().all(|p| (p[0] - q.1[0]).hypot(p[1] - q.1[1]) > 250.0) {
            println!("    open side {:.1} m up at ({:.0}, {:.0})", q.0, q.1[0], q.1[1]);
            shown.push(q.1);
            if shown.len() > 12 {
                break;
            }
        }
    }
}
