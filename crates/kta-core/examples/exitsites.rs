// Where the street stairs of planned stations stand: in a carriageway (how deep, which road), in a
// building, shut in, and the nearest place clear of all of them for the stair turned as it is.
// One JSON line an exit that has something wrong (ALL=1: every exit).
//   PLANS_ALL=1 cargo run --release -p kta-core --example exitsites -- web/public/data/tiles seoul
use kta_core::data::{road, Entrance, ONEWAY};
use kta_core::geom::{closest_on_segment, dist2, point_in_polygon, signed_area};
use kta_core::roadclear::band_through;
use kta_core::subway::{ENT_OPEN_LEN, ENT_WALL};
use kta_core::World;

type P2 = [f32; 2];
/// How far down from the street a run gets its new bend (m): past the opening.
const KINK: f32 = 7.2;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let all = std::env::var_os("ALL").is_some();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let w = World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let m = &w.map;
    let Some(plans) = &m.plans else { return println!("no plans") };
    let mut segs: Vec<(P2, P2, f32, u8, f32)> = Vec::new();
    for (ri, r) in m.roads.iter().enumerate() {
        let b = band_through(r);
        if b > 0.0 && m.ext(ri).layer == 0 {
            segs.extend(r.pts.windows(2).map(|s| (s[0], s[1], b, r.kind & !ONEWAY, r.width)));
        }
    }
    let (mut wet, mut shut) = (0, 0);
    for &(e, p, k) in &plans.exits {
        let x = &plans.list[p].exits[k];
        if x.path.first().is_some_and(|f| f[2] > 0.5) {
            continue;
        }
        let en: &Entrance = &m.entrances[e];
        let d = [en.yaw.sin(), en.yaw.cos()];
        let o = [en.x - d[0] * ENT_OPEN_LEN * 0.5, en.z - d[1] * ENT_OPEN_LEN * 0.5];
        let near = |q: P2, r: f32| dist2(q, o) < r * r;
        let roads: Vec<_> = segs.iter().filter(|s| near(closest_on_segment(o, s.0, s.1).0, 45.0)).collect();
        let walls: Vec<_> = m.buildings.iter().filter(|b| near(b.pts[0], 400.0) && b.pts.iter().enumerate().any(|(i, &q)| near(closest_on_segment(o, q, b.pts[(i + 1) % b.pts.len()]).0, 40.0) || point_in_polygon(o, &b.pts))).collect();
        let others: Vec<&Entrance> = m.entrances.iter().enumerate().filter(|(i, q)| *i != e && near([q.x, q.z], 45.0)).map(|q| q.1).collect();
        // the straight run up to the street, from the last bend (or the foot) on
        let q = &x.path;
        let n = q.len();
        let unit = |a: P2, b: P2| { let l = dist2(a, b).sqrt().max(1e-3); [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
        let xy = |i: usize| [q[i][0], q[i][1]];
        let mut bend = n - 2;
        while bend > 0 && { let (a, b) = (unit(xy(bend - 1), xy(bend)), unit(xy(bend), xy(n - 1))); a[0] * b[0] + a[1] * b[1] > 0.9986 } {
            bend -= 1;
        }
        // the run's way in plan from its lower end to the street, with the same landings
        let (l0, yb) = (dist2(xy(bend), xy(n - 1)).sqrt(), q[bend][2]);
        let flat: f32 = (bend..n - 1).filter(|&i| q[i + 1][2] - q[i][2] < 0.05).map(|i| dist2(xy(i), xy(i + 1)).sqrt()).sum();
        let steep = (-yb / (l0 - flat).max(0.1)).max(0.6) + 0.01;
        // Landings of a stair every 3.8 m of rise, none on escalators.
        let rests = x.form.has_stair();
        // From p (y0) straight to e (y1), landings between: every point after p.
        let climb = |p: P2, y0: f32, e: P2, y1: f32| -> Option<Vec<[f32; 3]>> {
            let l = dist2(p, e).sqrt();
            let k = if rests { ((y1 - y0) / 3.8).ceil().max(1.0) as usize } else { 1 };
            let run = l - (k - 1) as f32 * 1.3;
            if y1 - y0 > steep * run.max(0.01) {
                return None;
            }
            let g = unit(p, e);
            let at = |s: f32, y: f32| [p[0] + g[0] * s, p[1] + g[1] * s, y];
            let mut v = Vec::new();
            for i in 1..=k {
                let y = y0 + (y1 - y0) * i as f32 / k as f32;
                let s = run * i as f32 / k as f32 + (i - 1) as f32 * 1.3;
                v.push(at(s, y));
                if i < k {
                    v.push(at(s + 1.3, y));
                }
            }
            Some(v)
        };
        // t in from the open end, u across
        let at = |s: P2, t: f32, u: f32| [o[0] + s[0] + d[0] * t + d[1] * u, o[1] + s[1] + d[1] * t - d[0] * u];
        let half = x.w * 0.5 + ENT_WALL;
        let turned = |top: P2, d: P2, h: f32, t0: f32| {
            let mut v = Vec::new();
            for i in 0..=12 {
                for j in 0..=6 {
                    let (t, u) = (t0 + (ENT_OPEN_LEN + ENT_WALL - t0) * i as f32 / 12.0, h * (j as f32 / 3.0 - 1.0));
                    v.push([top[0] + d[0] * t + d[1] * u, top[1] + d[1] * t - d[0] * u]);
                }
            }
            v
        };
        let grid = |s: P2, h: f32, t0: f32| turned([o[0] + s[0], o[1] + s[1]], d, h, t0);
        let deep = |v: &[P2]| roads.iter().map(|s| (v.iter().map(|&q| s.2 - dist2(closest_on_segment(q, s.0, s.1).0, q).sqrt()).fold(f32::MIN, f32::max), s.3, s.4)).max_by(|a, b| a.0.total_cmp(&b.0)).unwrap_or((-9.0, 0, 0.0));
        let house = |v: &[P2]| walls.iter().find(|b| v.iter().any(|&q| point_in_polygon(q, &b.pts)));
        let r = deep(&grid([0.0; 2], half, 0.0));
        let i = w.under.exit_paths.iter().position(|q| dist2(q[0], o) < 0.25);
        // (the whole width of it, not one lane alone)
        let open = i.is_some_and(|i| w.exit_opens(i)) && house(&grid([0.0; 2], x.w * 0.5, -0.8)).is_none();
        let b = house(&grid([0.0; 2], half, -3.0));
        wet += (r.0 > 0.0) as u32;
        shut += !open as u32;
        if !(all || r.0 > 0.0 || !open) {
            continue;
        }
        let clear = |top: P2, d: P2, h: f32, margin: f32, cut: bool| {
            let v = turned(top, d, h, -2.0);
            deep(&turned(top, d, h, 0.0)).0 < -margin && !walls.iter().any(|b| !(cut && b.height <= 20.0 && signed_area(&b.pts).abs() < 5000.0) && v.iter().any(|&q| point_in_polygon(q, &b.pts))) && others.iter().all(|q| !v.iter().any(|&p| {
                let c = [p[0] - q.x, p[1] - q.z];
                let (sn, cs) = q.yaw.sin_cos();
                (c[0] * cs - c[1] * sn).abs() < 2.3 && (c[0] * sn + c[1] * cs).abs() < ENT_OPEN_LEN * 0.5 + 0.8
            }))
        };
        // Ways to stand elsewhere: the run turned about its lower end; a new bend past the
        // opening; the last flight round a corner, along the road as most real ones are.
        let tangent = roads.iter().min_by(|a, b| dist2(closest_on_segment(o, a.0, a.1).0, o).total_cmp(&dist2(closest_on_segment(o, b.0, b.1).0, o))).map(|r| unit(r.0, r.1)).unwrap_or(d);
        let find = |wide: f32, cut: bool| {
            let h = wide * 0.5 + ENT_WALL;
            let mut best: Option<(f32, f32, &str, Vec<[f32; 3]>)> = None;
            for i in -56i32..=56 {
                for j in -56i32..=56 {
                    let (t, u) = (i as f32 * 0.25, j as f32 * 0.25);
                    let l = t.hypot(u);
                    let top = at([0.0; 2], t, u);
                    let b = xy(bend);
                    let mut try_ = |extra: f32, how: &'static str, e: P2, way: &dyn Fn() -> Option<Vec<[f32; 3]>>| {
                        if l + extra > 14.0 || best.as_ref().is_some_and(|b| l + extra >= b.0) {
                            return;
                        }
                        if let Some(v) = way().filter(|_| clear(top, e, h, 0.15, cut)) {
                            let mut path = q[..=bend].to_vec();
                            path.extend(v);
                            best = Some((l + extra, l, how, path));
                        }
                    };
                    let e = unit(top, b);
                    if e[0] * d[0] + e[1] * d[1] > 0.94 {
                        try_(0.0, "turn", e, &|| climb(b, yb, top, 0.0));
                    }
                    for (sg, lu) in [(1.0f32, 7.0f32), (-1.0, 7.0), (1.0, 8.5), (-1.0, 8.5)] {
                        let g = [tangent[0] * sg, tangent[1] * sg];
                        // (the corner's middle, and the two edges of its landing)
                        let c = [top[0] + g[0] * (lu + wide * 0.5), top[1] + g[1] * (lu + wide * 0.5)];
                        let f = unit(c, b);
                        if f[0] * g[0] + f[1] * g[1] < -0.3 {
                            continue;
                        }
                        try_(1.5, "corner", g, &|| {
                            let q1 = [c[0] + f[0] * wide * 0.5, c[1] + f[1] * wide * 0.5];
                            let q2 = [c[0] - g[0] * wide * 0.5, c[1] - g[1] * wide * 0.5];
                            let low = dist2(b, q1).sqrt();
                            if low < 1.0 || dist2(b, c).sqrt() < wide {
                                return None;
                            }
                            // (a man's height and the slab over the landing)
                            let y = (yb * lu / (lu + low)).min(-3.3).max(yb).max(-3.8);
                            let mut v = climb(b, yb, q1, y)?;
                            v.push([c[0], c[1], y]);
                            v.push([q2[0], q2[1], y]);
                            v.extend(climb(q2, y, top, 0.0)?);
                            Some(v)
                        });
                    }
                    let k = [top[0] + d[0] * KINK, top[1] + d[1] * KINK];
                    let f = unit(k, b);
                    let low = dist2(k, b).sqrt();
                    if low > 1.5 && f[0] * d[0] + f[1] * d[1] > 0.76 {
                        try_(0.3, "bend", d, &|| {
                            let whole = climb([0.0; 2], yb, [KINK + low, 0.0], 0.0)?;
                            // (laid along the bent way, the bend itself a point of it)
                            let along = |s: f32| if s <= low { [b[0] - f[0] * s, b[1] - f[1] * s] } else { [k[0] - d[0] * (s - low), k[1] - d[1] * (s - low)] };
                            let mut v = Vec::new();
                            let (mut s0, mut y0) = (0.0f32, yb);
                            for p in whole {
                                if s0 < low - 0.01 && p[0] > low + 0.01 {
                                    v.push([k[0], k[1], y0 + (p[2] - y0) * (low - s0) / (p[0] - s0)]);
                                }
                                let q = along(p[0]);
                                v.push([q[0], q[1], p[2]]);
                                (s0, y0) = (p[0], p[2]);
                            }
                            Some(v)
                        });
                    }
                }
            }
            best
        };
        // as it is; a little narrower where that saves a good metre; last, in a low building,
        // which is cut for it (kta-datatool --patch-mouths --plans)
        let slim = if x.w > 3.05 && x.w < 5.0 { 3.0 } else { x.w };
        let mut got = find(x.w, false).map(|g| (g, x.w, false));
        if slim < x.w && got.as_ref().map_or(true, |g| g.0 .0 > 1.0) {
            if let Some(g) = find(slim, false).filter(|h| got.as_ref().map_or(true, |g| h.0 < g.0 .0 - 1.0)) {
                got = Some((g, slim, false));
            }
        }
        if got.as_ref().map_or(true, |g| g.0 .0 > 5.0) {
            if let Some(g) = find(slim, true).filter(|h| got.as_ref().map_or(true, |g| h.0 < g.0 .0 - 3.0)) {
                got = Some((g, slim, true));
            }
        }
        let to = got.map_or("null".into(), |((_, l, how, path), w, cut)| {
            let p: Vec<String> = path.iter().map(|p| format!("[{:.2},{:.2},{:.2}]", p[0], p[1], p[2])).collect();
            format!("{{\"d\":{l:.2},\"how\":\"{how}\",\"cut\":{cut},\"w\":{w:.1},\"path\":[{}]}}", p.join(","))
        });
        let was: Vec<String> = q.iter().map(|p| format!("[{:.2},{:.2},{:.2}]", p[0], p[1], p[2])).collect();
        println!(
            "{{\"name\":\"{}\",\"no\":\"{}{}\",\"was\":[{}],\"w\":{:.1},\"road\":[{:.2},{},{:.1}],\"open\":{open},\"house\":{},\"to\":{to}}}",
            plans.list[p].name, x.no.0, if x.no.1 > 0 { format!("-{}", x.no.1) } else { String::new() }, was.join(","), x.w, r.0, r.1, r.2,
            b.map_or("null".into(), |b| format!("[{:.0},{:.1}]", signed_area(&b.pts).abs(), b.height)),
        );
    }
    eprintln!("planned exits {}, in a carriageway {wet}, shut {shut}", plans.exits.len());
    let _ = road::PRIMARY;
}
