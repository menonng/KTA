//! The streams (crate::channel) on the whole map: what was taken out of them, what still stands
//! in the openings at street level, whether every stair can be walked down and up again, whether
//! the crowd's walks are clear of columns, and whether the underground reaches up into a bed.
//! streamcheck <tiles_dir> <region> <streams.json>
use kta_core::{channel::Channels, sim::input, terrain::Terrain, WorldBoot};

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
    let mut b = WorldBoot::new(&out, 20261127, 0).unwrap();
    if let Some(t) = Terrain::for_check(&a[1], &a[2]) {
        b.set_land(t);
    }
    let t0 = std::time::Instant::now();
    let n = b.set_streams(&Channels::flat_from_json(&std::fs::read_to_string(&a[3]).unwrap()));
    println!("set_streams {:.0} ms: footways cut {}, trees {}, buildings {}", t0.elapsed().as_secs_f64() * 1e3, n[0], n[1], n[2]);
    while !b.step() {}
    let mut w = b.finish();
    let c = w.map.streams.clone().unwrap();
    println!("parapets {} ({:.0} m), columns {}, viaduct feet {}", c.parapets.len(), c.parapets.iter().map(|(_, p)| p.len() as f32 * 1.5).sum::<f32>(), c.columns.len(), c.feet.len());
    // buildings and roads left in the openings
    let mut bad = Vec::new();
    for b in w.map.buildings.iter().chain(w.map.passages.iter().map(|p| &p.b)) {
        let k = b.pts.iter().filter(|p| c.in_opening(**p, 0.5)).count();
        if k > 0 {
            bad.push((k, b.pts[0]));
        }
    }
    println!("buildings with a corner in an opening: {} {:?}", bad.len(), &bad[..bad.len().min(8)]);
    let (mut m, mut worst) = (0.0f32, Vec::new());
    for (i, r) in w.map.roads.iter().enumerate() {
        let mut l = 0.0;
        for s in r.pts.windows(2) {
            let n = ((s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1])).ceil().max(1.0);
            for j in 0..n as i32 {
                let t = (j as f32 + 0.5) / n;
                let p = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
                if c.void(p) && w.map.road_lift(i, p) < 2.0 {
                    l += 1.0;
                }
            }
        }
        if l > 0.0 {
            m += l;
            worst.push((l, r.kind, r.pts[0]));
        }
    }
    worst.sort_by(|a, b| b.0.total_cmp(&a.0));
    println!("roads at street level over an opening: {m:.0} m in {} {:?}", worst.len(), &worst[..worst.len().min(10)]);
    // the stations' rooms against the beds
    let mut hit = std::collections::BTreeMap::new();
    for (k, st) in c.streams.iter().enumerate() {
        let len = *st.s.last().unwrap();
        let mut s = 2.0;
        while s < len {
            for d in [-24.0f32, -16.0, -8.0, 0.0, 8.0, 16.0, 24.0] {
                let p = c.point(k, s, d);
                if let Some(b) = c.bed(p, None) {
                    // (a floor within a room's height under the bed, or over it)
                    for y in [b - 3.0, b - 1.5, b + 1.0, b + 3.0] {
                        let q = w.under_point(p[0], p[1], y, 0.1);
                        if !q[2].is_nan() && q[2] > b - 3.2 && q[2] < 0.0 {
                            *hit.entry((k, (s / 40.0) as i32)).or_insert(0.0f32) = q[2];
                        }
                    }
                }
            }
            s += 4.0;
        }
    }
    println!("underground rooms reaching into a bed: {:?}", hit.iter().map(|((k, s), y)| format!("{} s {} floor {y:.1} at {:.0?}", k, s * 40, c.point(*k, *s as f32 * 40.0, 0.0))).collect::<Vec<_>>());
    // the stations' stairs and shafts against the openings
    for (r, path) in w.under.exit_runs.iter().zip(&w.under.exit_paths) {
        let (a, b) = (path[0], path[1]);
        let l = (b[0] - a[0]).hypot(b[1] - a[1]).max(1e-3);
        let out = |t: f32| [a[0] - (b[0] - a[0]) / l * t, a[1] - (b[1] - a[1]) / l * t];
        let v: Vec<u8> = (-4..=6).map(|i| c.void(out(i as f32 * 0.75)) as u8).collect();
        if v.iter().any(|v| *v > 0) {
            println!("exit in an opening: at {a:.1?} to {b:.1?} floor {:.1}: over the void from 3 m in to 4.5 m out {v:?}, across {:?}", r[4], c.at(a).map(|h| (h.stream, h.i, h.d)));
        }
    }
    for q in w.under.spaces.iter().filter(|q| q.y0.max(q.y1) + q.clear > -5.0 && q.y0.min(q.y1) < -1.0) {
        for p in [[0.0, 0.0], [q.hx, q.hz], [-q.hx, q.hz], [q.hx, -q.hz], [-q.hx, -q.hz]] {
            let p = q.world(p);
            if c.bed(p, None).is_some_and(|b| b < -1.5 && c.in_opening(p, 0.0) && b < q.y0.max(q.y1) + q.clear) {
                println!("space kind {} at ({:.1}, {:.1}) half {:.1} x {:.1} floors {:.1} {:.1} clear {:.1}: stands in an opening", q.kind, q.c[0], q.c[1], q.hx, q.hz, q.y0, q.y1, q.clear);
                break;
            }
        }
    }
    // the level under an opening is the bed (kta_core::level), never the street
    let (mut n, mut wrong) = (0, 0);
    for (k, st) in c.streams.iter().enumerate() {
        let mut s = 3.0;
        while s < *st.s.last().unwrap() {
            let p = c.point(k, s, 1.0);
            if c.void(p) {
                n += 1;
                let (f, l) = w.floor_under(p, 0.0);
                // (the shallow brooks lie less than 1.5 m down)
                let bed = c.bed(p, w.map.land.as_deref()).unwrap_or(-9.0);
                if f > (bed + 0.4).max(-1.5) || l == kta_core::level::STREET {
                    wrong += 1;
                    println!("  level {l} floor {f:.1} bed {bed:.1} at {p:.1?} stream {k} s {s:.0}");
                }
            }
            s += 7.0;
        }
    }
    println!("levels asked over the openings {n}, wrong {wrong}");
    // down every stair and up again
    let (mut ok, mut stuck) = (0, Vec::new());
    for (i, q) in c.stairs.iter().enumerate() {
        let sg = if q.side == 0 { -1.0 } else { 1.0 };
        let st = &c.streams[q.stream];
        let at = |s: f32, d: f32| c.point(q.stream, s, d * sg);
        let k = st.s.partition_point(|&v| v <= q.s).clamp(1, st.s.len() - 1) - 1;
        let o = st.secs[k].o[q.side].min(st.secs[k + 1].o[q.side]);
        let way: Vec<[f32; 2]> = if st.form == 0 || st.form == 3 {
            let l = c.stair_len(q);
            // (along the wall, which need not run straight: every 3 m of the flight)
            let wall = |s: f32| {
                let k = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
                let t = ((s - st.s[k]) / (st.s[k + 1] - st.s[k])).clamp(0.0, 1.0);
                st.secs[k].o[q.side] * (1.0 - t) + st.secs[k + 1].o[q.side] * t
            };
            let mut way = vec![at(q.s, wall(q.s) + 1.2), at(q.s, wall(q.s) - 1.3)];
            let mut e = 3.0;
            while e < l + 2.2 {
                way.push(at(q.s + q.dir * e, wall(q.s + q.dir * e) - 1.3));
                e += 3.0;
            }
            way.push(at(q.s + q.dir * (l + 2.2), wall(q.s + q.dir * (l + 2.2)) - 1.3));
            way
        } else {
            let p = st.secs[k].profile(1, q.side);
            vec![at(q.s, o + 1.2), at(q.s, o - 1.0), at(q.s, p[5][0] - 1.5)]
        };
        let mut fail = false;
        w.place_player(way[0][0], way[0][1], 0.0, 0.0);
        w.on_level = false;
        w.player.state[1] = 0.1;
        let mut low = 0.0f32;
        for p in way.iter().skip(1).chain(way.iter().rev().skip(1)) {
            let mut t = 0;
            loop {
                let d = [p[0] - w.player.state[0], p[1] - w.player.state[2]];
                let l = d[0].hypot(d[1]);
                if l < 0.4 {
                    break;
                }
                t += 1;
                if t > 1500 {
                    fail = true;
                    break;
                }
                w.step(1.0 / 60.0, input::FWD, [d[0] / l, d[1] / l]);
                low = low.min(w.player.state[1]);
                if std::env::var("STAIR").is_ok_and(|v| v == i.to_string()) && t % 20 == 1 && t < 900 {
                    let q = [w.player.state[0], w.player.state[2]];
                    let h = c.at(q);
                    println!("  {t} to {p:.1?} at {q:.1?} y {:.2} bed {:.2?} s {:.1?} d {:.2?} o {o:.2} deck {:?} level {}", w.player.state[1], c.bed(q, w.map.land.as_deref()), h.map(|h| h.s), h.map(|h| h.d), c.deck_at(q, 0.0), w.on_level);
                }
            }
            if fail {
                break;
            }
        }
        if fail || low > -1.5 || w.player.state[1] < -0.5 || w.take_fall() > 2.5 {
            if low > -0.1 {
                let q = [w.player.state[0], w.player.state[2]];
                for (o, h) in w.props.obstacles.iter().filter(|(o, _)| (o[0][0] - q[0]).hypot(o[0][1] - q[1]) < 2.5) {
                    println!("  blocked at {q:.1?} by a box {o:.1?} h {h}");
                }
            }
            stuck.push(format!("{i} (stream {} s {:.0} side {}) at [{:.1}, {:.1}, {:.1}] low {low:.1}", q.stream, q.s, q.side, w.player.state[0], w.player.state[1], w.player.state[2]));
        } else {
            ok += 1;
        }
    }
    println!("stairs walked down and up {ok}, stuck {} {:?}", stuck.len(), stuck);
    // the shallow brooks: in on one side, through the water and out on the other
    let (mut ok, mut bad) = (0, Vec::new());
    for (k, s) in c.wade_ins() {
        let o = [c.open_at(k, s, 0).0, c.open_at(k, s, 1).0];
        if o[0] < 1.0 || o[1] < 1.0 {
            continue;
        }
        let (a, b) = (c.point(k, s, -o[0] - 1.6), c.point(k, s, o[1] + 1.6));
        w.place_player(a[0], a[1], 0.0, 0.0);
        w.on_level = false;
        let mut low = 0.0f32;
        for _ in 0..1500 {
            let d = [b[0] - w.player.state[0], b[1] - w.player.state[2]];
            let l = d[0].hypot(d[1]);
            if l < 0.4 {
                break;
            }
            w.step(1.0 / 60.0, input::FWD, [d[0] / l, d[1] / l]);
            low = low.min(w.player.state[1]);
        }
        let q = [w.player.state[0], w.player.state[1], w.player.state[2]];
        if (q[0] - b[0]).hypot(q[2] - b[1]) < 0.5 && q[1] > -0.2 && low < -0.7 {
            ok += 1;
        } else {
            bad.push(format!("stream {k} s {s:.0} from {a:.1?} to {b:.1?}: at {q:.1?}, low {low:.1}, by {:.1?}", w.props.obstacles.iter().filter(|(o, _)| (o[0][0] - q[0]).hypot(o[0][1] - q[2]) < 2.5).collect::<Vec<_>>()));
        }
    }
    println!("shallow brooks waded across {ok}, stuck {} {bad:?}", bad.len());
    // over the parapet: a fall ends on the bed
    let p = c.point(0, c.streams[0].s.last().unwrap() * 0.45, 0.0);
    w.place_player(p[0], p[1], 0.0, 0.0);
    w.on_level = false;
    w.player.state[1] = 0.3;
    for _ in 0..180 {
        w.step(1.0 / 60.0, 0, [0.0, 1.0]);
    }
    let fell = w.take_fall();
    println!("dropped from the street at {p:.0?}: at y {:.2}, fell {fell:.2} m", w.player.state[1]);
    // the crowd's walks
    let (mut n, mut b) = (0, 0);
    for (p, _) in c.walks() {
        for s in p.windows(2) {
            for j in 0..12 {
                let t = j as f32 / 12.0;
                let q = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
                let mut r = q;
                c.low.as_ref().unwrap().resolve(&mut r, 0.35);
                n += 1;
                b += ((r[0] - q[0]).abs() + (r[1] - q[1]).abs() > 1e-3) as i32;
            }
        }
    }
    println!("walks: {n} m, blocked {b}");
}
