//! How much the railways above the street go up and down on the screen (rail level and the land's
//! height together), as `deckwave` does for the roads; and the Han bridges: how far from straight
//! they are drawn, and the steps where a rail deck meets the viaducts on the banks.
//! railwave <tiles> <region> <terrain.bin> [x z r: print the profile of the lines there]
use kta_core::{data, data::ext, geom::dist2, railway::Railway, roadlevel, terrain::Terrain};
use std::collections::HashMap;

/// The tracks joined end to end where exactly two of them meet: (track, reversed) in order.
fn chains(m: &data::MapData) -> Vec<Vec<(usize, bool)>> {
    let key = |p: [f32; 2]| ((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32);
    let mut ends: HashMap<(i32, i32), Vec<(usize, bool)>> = HashMap::new();
    for (i, t) in m.tracks.iter().enumerate() {
        ends.entry(key(t.pts[0])).or_default().push((i, false));
        ends.entry(key(*t.pts.last().unwrap())).or_default().push((i, true));
    }
    let mut used = vec![false; m.tracks.len()];
    let mut out = Vec::new();
    for i in 0..m.tracks.len() {
        if used[i] {
            continue;
        }
        used[i] = true;
        let mut c = std::collections::VecDeque::from([(i, false)]);
        for front in [false, true] {
            loop {
                let (t, rev) = if front { c[0] } else { *c.back().unwrap() };
                let p = &m.tracks[t].pts;
                let at = if front != rev { p[0] } else { *p.last().unwrap() };
                let l = &ends[&key(at)];
                let Some(&(n, at_end)) = l.iter().find(|&&(n, _)| !used[n]).filter(|_| l.len() == 2) else { break };
                used[n] = true;
                if front {
                    c.push_front((n, !at_end));
                } else {
                    c.push_back((n, at_end));
                }
            }
        }
        out.push(c.into_iter().collect());
    }
    out
}

/// (x, z, level) every 2 m along the polyline.
fn dense(p: &[([f32; 2], f32)]) -> Vec<([f32; 2], f32, f32)> {
    let mut out = vec![(p[0].0, p[0].1, 0.0)];
    for w in p.windows(2) {
        let l = dist2(w[0].0, w[1].0).sqrt();
        let n = (l / 2.0).ceil().max(1.0) as usize;
        let s = out.last().unwrap().2;
        for k in 1..=n {
            let u = k as f32 / n as f32;
            out.push(([w[0].0[0] + (w[1].0[0] - w[0].0[0]) * u, w[0].0[1] + (w[1].0[1] - w[0].0[1]) * u], w[0].1 + (w[1].1 - w[0].1) * u, s + l * u));
        }
    }
    out
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 {
            m = t
        } else {
            m.merge(t)
        }
    }
    kta_core::subway::densify_above_tracks(&mut m);
    let land = std::sync::Arc::new(Terrain::from_bin(&std::fs::read(&a[3]).unwrap()).unwrap());
    m.levels = Some(std::sync::Arc::new(roadlevel::Levels::new(&m)));
    let before = Railway::new(&m);
    m.land = Some(land.clone());
    m.levels = Some(std::sync::Arc::new(roadlevel::Levels::new(&m)));
    let after = Railway::new(&m);
    let probe: Vec<f32> = a[4..].iter().map(|v| v.parse().unwrap()).collect();
    let ch = chains(&m);
    for (name, rw) in [("before", &before), ("after", &after)] {
        let (mut len, mut steep, mut kink, mut hi) = (0.0f32, [0.0f32; 4], [0.0f32; 4], 0.0f32);
        let mut worst = Vec::new();
        for c in &ch {
            let mut pl: Vec<([f32; 2], f32)> = Vec::new();
            for &(t, rev) in c {
                let mut q: Vec<_> = m.tracks[t].pts.iter().copied().zip(rw.ys[t].iter().copied()).collect();
                if rev {
                    q.reverse();
                }
                pl.extend(q.into_iter().skip(!pl.is_empty() as usize));
            }
            let d = dense(&pl);
            let y: Vec<f32> = d.iter().map(|q| land.at(q.0[0], q.0[1]) + q.1).collect();
            let at = |s: f32| {
                let i = d.partition_point(|q| q.2 <= s).clamp(1, d.len() - 1);
                y[i - 1] + (y[i] - y[i - 1]) * ((s - d[i - 1].2) / (d[i].2 - d[i - 1].2).max(1e-3))
            };
            let end = d.last().unwrap().2;
            for i in 1..d.len() {
                let (q, s) = (d[i], d[i].2);
                if probe.len() == 3 && dist2(q.0, [probe[0], probe[1]]) < probe[2] * probe[2] && (s / 20.0).floor() != (d[i - 1].2 / 20.0).floor() {
                    println!("  {name} track {} s {s:.0} ({:.0}, {:.0}) level {:.2} land {:.2} screen {:.2}", c[0].0, q.0[0], q.0[1], q.1, y[i] - q.1, y[i]);
                }
                if q.1 < 1.0 || s < 20.0 || s + 20.0 > end {
                    continue;
                }
                let step = s - d[i - 1].2;
                len += step;
                hi = hi.max(q.1);
                let (g0, g1) = ((at(s) - at(s - 20.0)) / 20.0, (at(s + 20.0) - at(s)) / 20.0);
                for (k, lim) in [0.036, 0.05, 0.07, 0.09].into_iter().enumerate() {
                    steep[k] += if g0.abs() > lim { step } else { 0.0 };
                }
                for (k, lim) in [0.01, 0.02, 0.04, 0.08].into_iter().enumerate() {
                    kink[k] += if (g1 - g0).abs() > lim { step } else { 0.0 };
                }
                worst.push(((g1 - g0).abs(), [q.0[0].round(), q.0[1].round()], q.1));
            }
        }
        worst.sort_by(|a, b| b.0.total_cmp(&a.0));
        let mut far: Vec<(f32, [f32; 2], f32)> = Vec::new();
        for w in worst {
            if far.len() < 5 && far.iter().all(|f| dist2(f.1, w.1) > 200.0 * 200.0) {
                far.push(w);
            }
        }
        println!(
            "{name}: rail over the street {:.1} km, highest {hi:.1} m; steeper than 3.6 / 5 / 7 / 9 %: {:.2} / {:.2} / {:.2} / {:.2} km; grade change in 40 m over 1 / 2 / 4 / 8 %: {:.2} / {:.2} / {:.2} / {:.2} km",
            len / 1e3, steep[0] / 1e3, steep[1] / 1e3, steep[2] / 1e3, steep[3] / 1e3, kink[0] / 1e3, kink[1] / 1e3, kink[2] / 1e3, kink[3] / 1e3
        );
        println!("  worst bends {far:?}");
        // over a road: headroom under the rails (their deck is 2 m deep), or over them
        let lv = m.levels.as_ref().unwrap();
        let (mut n, mut low) = (0, Vec::new());
        for (ti, t) in m.tracks.iter().enumerate() {
            for (k, s) in t.pts.windows(2).enumerate() {
                if rw.ys[ti][k].max(rw.ys[ti][k + 1]) < 4.5 {
                    continue;
                }
                for (ri, r) in m.roads.iter().enumerate() {
                    if !(1..=5).contains(&(r.kind & !data::ONEWAY)) {
                        continue;
                    }
                    for q in r.pts.windows(2) {
                        let (d1, d2) = ([s[1][0] - s[0][0], s[1][1] - s[0][1]], [q[1][0] - q[0][0], q[1][1] - q[0][1]]);
                        let den = d1[0] * d2[1] - d1[1] * d2[0];
                        if den.abs() < 1e-6 {
                            continue;
                        }
                        let e = [q[0][0] - s[0][0], q[0][1] - s[0][1]];
                        let (u, v) = ((e[0] * d2[1] - e[1] * d2[0]) / den, (e[0] * d1[1] - e[1] * d1[0]) / den);
                        if !(0.0..1.0).contains(&u) || !(0.0..1.0).contains(&v) {
                            continue;
                        }
                        let p = [s[0][0] + d1[0] * u, s[0][1] + d1[1] * u];
                        let h = rw.ys[ti][k] + (rw.ys[ti][k + 1] - rw.ys[ti][k]) * u;
                        let rh = { let _ = lv; m.road_lift(ri, p) };
                        n += 1;
                        let room = if rh > h { rh - h - 6.7 } else { h - 2.0 - rh - 4.5 };
                        if room < 0.0 {
                            low.push((room, [p[0].round(), p[1].round()], h, rh));
                        }
                    }
                }
            }
        }
        low.sort_by(|a, b| a.0.total_cmp(&b.0));
        println!("  roads across raised rail {n}, short of headroom {}: {:?}", low.len(), low.iter().take(6).collect::<Vec<_>>());
    }
    if std::env::var("ENDS").is_ok() {
        for (i, t) in m.tracks.iter().enumerate() {
            for (p, q, k) in [(t.pts[0], t.pts[1], 0), (*t.pts.last().unwrap(), t.pts[t.pts.len() - 2], t.pts.len() - 1)] {
                let n = m.tracks.iter().flat_map(|o| o.pts.iter()).filter(|o| dist2(**o, p) < 0.5).count();
                if n > 1 || (t.kind != data::track::SUBWAY && before.ys[i][k] < 0.5) {
                    continue;
                }
                let l = dist2(p, q).sqrt().max(1e-3);
                let on = |d: f32| {
                    let c = [p[0] + (p[0] - q[0]) / l * d, p[1] + (p[1] - q[1]) / l * d];
                    m.rails.iter().any(|r| r.pts.windows(2).any(|w| dist2(kta_core::geom::closest_on_segment(c, w[0], w[1]).0, c) < 9.0))
                };
                let lines: Vec<_> = m.rails.iter().filter(|r| r.pts.windows(2).any(|w| dist2(kta_core::geom::closest_on_segment(p, w[0], w[1]).0, p) < 4.0)).map(|r| data::rail_line(r.kind, m.name(r.name))).collect();
                println!("  end track {i} kind {} flags {} at ({:.0}, {:.0}) out ({:.2}, {:.2}) land {:.1} level {:.2} -> {:.2}; rails go on 20 m {} 100 m {}; lines {lines:?}", t.kind, t.flags, p[0], p[1], (p[0] - q[0]) / l, (p[1] - q[1]) / l, land.at(p[0], p[1]), before.ys[i][k], after.ys[i][k], on(20.0), on(100.0));
            }
        }
        let mut by = std::collections::BTreeMap::new();
        for t in m.tracks.iter().filter(|t| t.kind == data::track::SUBWAY) {
            let c = t.pts[t.pts.len() / 2];
            let e = by.entry((t.flags, (c[0] / 1000.0).round() as i32, (c[1] / 1000.0).round() as i32)).or_insert(0.0f32);
            *e += t.pts.windows(2).map(|w| dist2(w[0], w[1]).sqrt()).sum::<f32>();
        }
        println!("  subway tracks by (flags, km, km): {by:?}");
        for s in kta_core::subway::above_stations(&m) {
            println!("  elevated station {} {:?} yaw {:.2} {:?} land {:.1}", m.name(s.4), s.0, s.1, s.2, land.at(s.0[0], s.0[1]));
        }
    }
    // The Han's road decks (`ext::RIVER`, bridges): the land under them
    let (mut len, mut kink, mut hi) = (0.0f32, [0.0f32; 3], 0.0f32);
    for (ri, r) in m.roads.iter().enumerate() {
        if m.ext(ri).flags & ext::RIVER == 0 || m.ext(ri).flags & ext::BRIDGE == 0 || r.pts.len() < 2 {
            continue;
        }
        let d = dense(&r.pts.iter().map(|p| (*p, 0.0)).collect::<Vec<_>>());
        let y: Vec<f32> = d.iter().map(|q| land.at(q.0[0], q.0[1])).collect();
        for i in 10..d.len().saturating_sub(10) {
            let c = ((y[i + 10] - 2.0 * y[i] + y[i - 10]) / 20.0).abs();
            len += 2.0;
            hi = hi.max(y[i]);
            for (k, lim) in [0.01, 0.02, 0.04].into_iter().enumerate() {
                kink[k] += if c > lim { 2.0 } else { 0.0 };
            }
        }
    }
    println!("Han road decks {:.1} km: land under them up to {hi:.2} m, grade change in 40 m over 1 / 2 / 4 %: {:.2} / {:.2} / {:.2} km", len / 1e3, kink[0] / 1e3, kink[1] / 1e3, kink[2] / 1e3);
}
