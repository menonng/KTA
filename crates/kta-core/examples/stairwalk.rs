// Walks every platform flight (hall-to-hall flights and each flight of a stack, from its top floor
// to its foot) down and back up, every landing turn, every street stair (all its flights) down to
// its landing and back, and every sloped transfer passage, with the game's floor and wall rules; then floods
// the flat floors and reports landings and flight ends cut off from their hall:
// cargo run --release -p kta-core --example stairwalk -- web/public/data/tiles seoul
use kta_core::{data, subway};

fn walk(u: &subway::Underground, mut p: [f32; 2], mut y: f32, step: [f32; 2], n: usize) -> ([f32; 2], f32) {
    for _ in 0..n {
        let prev = p;
        p = [p[0] + step[0], p[1] + step[1]];
        u.grid(y).resolve(&mut p, 0.27);
        match u.floor(p, y) {
            Some(f) => y = f,
            None => p = prev,
        }
    }
    (p, y)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_name().unwrap().to_string_lossy().to_string();
        if !n.starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    subway::settle_entrances(&mut m.entrances);
    println!("turned off the gates: {}", subway::Underground::settle_against_halls(&mut m));
    kta_core::station_shape::lay_for_check(&mut m, &a[1]);
    let mut u = subway::Underground::new(&m);
    // (elevated stations: their exits climb to the concourse over the road)
    let above: Vec<(f32, f32, f32, f32)> = u.features.chunks(7).filter(|f| f[0] == subway::F_ABOVE).map(|f| (f[1], f[3], f[2], f[5])).collect();
    println!("elevated stations {}: {:?}, exits climbing to them {}", above.len(), above, m.up_exits.len());
    u.add_bays(&[]);
    let (mut bad, mut all) = (0, 0);
    // (a planned station's flights, street ones too: from end to end down any lane between their
    // rails; the ways on from them are examples/planwalk's)
    let (mut pbad, mut pall) = (0, 0);
    for (i, st) in u.spaces.clone().iter().enumerate().filter(|(i, s)| u.planned(*i) && s.y0 != s.y1 && s.outline.is_none() && s.hz > 0.4) {
        for dir in [-1.0f32, 1.0] {
            pall += 1;
            let n = ((2.0 * st.hz - 0.2) / 0.05).floor() as usize;
            let (d, o) = (st.world([0.0, 1.0]), st.world([0.0, 0.0]));
            let step = [(d[0] - o[0]) * 0.05 * dir, (d[1] - o[1]) * 0.05 * dir];
            let lanes = ((st.hx - 0.3).max(0.0) / 0.15) as i32;
            let ok = (-lanes..=lanes).any(|k| {
                let a = st.world([k as f32 * 0.15, -dir * (st.hz - 0.1)]);
                let (p, y) = walk(&u, a, st.floor(a), step, n);
                let e = st.world([k as f32 * 0.15, dir * (st.hz - 0.1)]);
                // (a long walk in f32 steps drifts: a tolerance by length, as for the ramps below)
                (p[0] - e[0]).hypot(p[1] - e[1]) < 0.12 + st.hz * 0.02 && (y - st.floor(e)).abs() < 0.12 + st.hz * 0.01
            });
            if !ok {
                pbad += 1;
                println!("planned flight {i} ({:.1}, {:.1}) y {:.1}..{:.1} hx {:.1} hz {:.1} dir {dir}: no lane through", st.c[0], st.c[1], st.y0, st.y1, st.hx, st.hz);
            }
        }
    }
    println!("planned stations' flights {pall}, stuck {pbad}");
    for (_, st) in u.spaces.clone().iter().enumerate().filter(|(i, s)| s.kind == subway::PLAT_STAIR && !u.planned(*i)) {
        let d = st.world([0.0, 1.0]);
        let o = st.world([0.0, 0.0]);
        for dir in [-1.0f32, 1.0] {
            all += 1;
            let p = st.world([0.0, -dir * (st.hz + 1.0)]);
            let y = if dir < 0.0 { st.y1 } else { st.y0 };
            let goal = if dir < 0.0 { st.y0 } else { st.y1 };
            if u.floor(p, y).is_none() {
                println!("no floor at start ({:.1}, {:.1}) y {y} (stair ({:.0}, {:.0}) y0 {} dir {dir})", p[0], p[1], st.c[0], st.c[1], st.y0);
            }
            let step = [(d[0] - o[0]) * 0.05 * dir, (d[1] - o[1]) * 0.05 * dir];
            let (p, y) = walk(&u, p, y, step, ((2.0 * st.hz + 2.5) / 0.05) as usize);
            if (y - goal).abs() > 0.05 {
                bad += 1;
                println!("stuck: stair ({:.0}, {:.0}) y0 {:.1} hx {} hz {:.1} dir {dir}: y {y:.2} want {goal:.2} at ({:.1}, {:.1})", st.c[0], st.c[1], st.y0, st.hx, st.hz, p[0], p[1]);
            }
        }
    }
    println!("platform stair walks {all}, stuck {bad}");
    // Deep stations' stacks: from the foot of each flight that lands on an intermediate floor,
    // across its landing to the top of the next flight down, and down that one.
    let (mut tbad, mut tall) = (0, 0);
    let flights: Vec<subway::Space> = u.spaces.iter().enumerate().filter(|(i, s)| s.kind == subway::PLAT_STAIR && !u.planned(*i)).map(|(_, s)| s.clone()).collect();
    for s in &flights {
        let on_landing = u.spaces.iter().any(|l| l.kind == subway::LANDING && (l.y0 - s.y0).abs() < 0.01 && l.contains(s.c, 0.0));
        if !on_landing {
            continue;
        }
        let Some(t) = flights.iter().filter(|t| (t.y1 - s.y0).abs() < 0.01 && t.hx == s.hx).min_by(|a, b| {
            let d = |q: &subway::Space| (q.c[0] - s.c[0]).hypot(q.c[1] - s.c[1]);
            d(a).partial_cmp(&d(b)).unwrap()
        }) else {
            tbad += 1;
            println!("no flight down from the landing at ({:.0}, {:.0}) y {:.1}", s.c[0], s.c[1], s.y0);
            continue;
        };
        tall += 1;
        let from = s.world([0.0, -s.hz - 1.2]);
        let to = t.world([0.0, t.hz + 1.2]);
        let n = ((to[0] - from[0]).hypot(to[1] - from[1]) / 0.05).ceil().max(1.0) as usize;
        let step = [(to[0] - from[0]) / n as f32, (to[1] - from[1]) / n as f32];
        let (p, y) = walk(&u, from, s.y0, step, n);
        let ok = (p[0] - to[0]).hypot(p[1] - to[1]) < 0.3 && (y - t.y1).abs() < 0.05;
        // and on down the next flight to its foot
        let d = t.world([0.0, -1.0]);
        let o = t.world([0.0, 0.0]);
        let (q, y2) = walk(&u, p, y, [(d[0] - o[0]) * 0.05, (d[1] - o[1]) * 0.05], ((2.0 * t.hz + 2.5) / 0.05) as usize);
        if !ok || (y2 - t.y0).abs() > 0.05 {
            tbad += 1;
            println!("stuck turning on the landing ({:.0}, {:.0}) y {:.1}: at ({:.1}, {:.1}) y {y:.2}, then ({:.1}, {:.1}) y {y2:.2} want {:.2}", s.c[0], s.c[1], s.y0, p[0], p[1], q[0], q[1], t.y0);
        }
    }
    println!("landing turns {tall}, stuck {tbad}");
    // Street stairs: from the open end down every flight and landing to the end of the landing at
    // the foot of the last flight, on the floor of the hall it serves.
    let (mut sbad, mut sall) = (0, 0);
    let own: Vec<bool> = (0..u.exit_runs.len()).map(|i| u.exit_planned(i)).collect();
    println!("street stairs of planned stations {} (their ways are examples/planwalk's)", own.iter().filter(|o| **o).count());
    for (r, path) in u.exit_runs.clone().iter().zip(u.exit_paths.clone()).zip(&own).filter(|x| !x.1).map(|x| x.0) {
        sall += 1;
        let a = [r[0], r[1]];
        // along each leg of the walking line (the last one stops 0.4 short of the landing's end)
        let (mut p, mut y) = (a, 0.0f32);
        for (i, w) in path.windows(2).enumerate() {
            let (s, b) = (w[0], w[1]);
            let len = (b[0] - s[0]).hypot(b[1] - s[1]);
            if len < 1e-3 {
                continue;
            }
            let d = [(b[0] - s[0]) / len, (b[1] - s[1]) / len];
            let last = i + 2 == path.len();
            let n = (((if last { len - 0.4 } else { len }) - if i == 0 { 0.05 } else { 0.0 }) / 0.05).round() as usize;
            if i == 0 {
                p = [s[0] + d[0] * 0.05, s[1] + d[1] * 0.05];
            }
            (p, y) = walk(&u, p, y, [d[0] * 0.05, d[1] * 0.05], n);
        }
        if (y - r[4]).abs() > 0.05 {
            sbad += 1;
            println!("street stair stuck ({:.0}, {:.0}): y {y:.2} want {:.2} at ({:.1}, {:.1})", a[0], a[1], r[4], p[0], p[1]);
            for o in u.spaces.iter().filter(|o| o.contains(p, 0.6)) {
                println!("    space kind {} c ({:.0}, {:.0}) yaw {:.2} hx {:.1} hz {:.1} y {:.1}..{:.1}", o.kind, o.c[0], o.c[1], o.yaw, o.hx, o.hz, o.y0, o.y1);
            }
        }
    }
    println!("street stairs {sall}, stuck {sbad}");
    // The same stairs from the far end of the landing back to the other end (an underground exit's
    // street end): on a flight that stands on a floor the walker has to be taken up it, not on
    // along the floor through it.
    let mut ubad = 0;
    for (r, path) in u.exit_runs.iter().zip(&u.exit_paths).zip(&own).filter(|x| !x.1).map(|x| x.0) {
        let n = path.len();
        let (e, f) = (path[n - 1], path[n - 2]);
        let l = (e[0] - f[0]).hypot(e[1] - f[1]);
        let (mut p, mut y) = ([e[0] + (f[0] - e[0]) / l * 0.4, e[1] + (f[1] - e[1]) / l * 0.4], r[4]);
        for w in path.windows(2).rev() {
            let d = [w[0][0] - p[0], w[0][1] - p[1]];
            let len = d[0].hypot(d[1]);
            (p, y) = walk(&u, p, y, [d[0] / len * 0.05, d[1] / len * 0.05], ((len - 0.05) / 0.05).max(0.0) as usize);
        }
        if y.abs() > 0.3 {
            ubad += 1;
            println!("street stair stuck going back ({:.0}, {:.0}): y {y:.2} at ({:.1}, {:.1})", r[0], r[1], p[0], p[1]);
        }
    }
    println!("street stairs back {sall}, stuck {ubad}");

    // Transfer ramps: walked end to end both ways.
    let (mut rbad, mut rall) = (0, 0);
    for (_, s) in u.spaces.clone().iter().enumerate().filter(|(i, s)| s.kind == subway::CORRIDOR && s.y0 != s.y1 && !u.planned(*i)) {
        for dir in [-1.0f32, 1.0] {
            rall += 1;
            let (from, to) = (s.world([0.0, -dir * (s.hz - 0.3)]), s.world([0.0, dir * (s.hz - 0.3)]));
            let yf = s.floor(from);
            let n = ((s.hz * 2.0 - 0.6) / 0.05).ceil() as usize;
            let (p, y) = walk(&u, from, yf, [(to[0] - from[0]) / n as f32, (to[1] - from[1]) / n as f32], n);
            // (a long walk in f32 steps drifts a little: the end floor and a tolerance by length)
            if (p[0] - to[0]).hypot(p[1] - to[1]) > 0.1 + s.hz * 0.01 || (y - s.floor(to)).abs() > 0.05 {
                rbad += 1;
                println!("transfer ramp stuck ({:.0}, {:.0}) at ({:.1}, {:.1}) y {y:.2}", s.c[0], s.c[1], p[0], p[1]);
            }
        }
    }
    println!("transfer ramp walks {rall}, stuck {rbad}");

    // Flood over the flat floors of the halls, passages and landings (level 0), each at its own
    // height: lattice points joined where a walker can step from one to the next. Every street
    // landing must reach a hall, and the head and foot of every platform flight that meets a hall
    // must lie in a part of that hall joined to its ends or middle.
    let g = 0.5f32;
    let yk = |y: f32| (y * 10.0).round() as i64;
    let key = |p: [f32; 2], y: f32| ((p[0] / g).round() as i64, (p[1] / g).round() as i64, yk(y));
    let mut nodes: std::collections::HashMap<(i64, i64, i64), usize> = std::collections::HashMap::new();
    let mut pts: Vec<([f32; 2], f32)> = Vec::new();
    for (_, s) in u.spaces.iter().enumerate().filter(|(i, s)| s.level == 0 && s.y0 == s.y1 && !u.planned(*i)) {
        let y = s.y0;
        let r = s.hx.max(s.hz) * 1.5;
        let (x0, x1, z0, z1) = (((s.c[0] - r) / g) as i64, ((s.c[0] + r) / g) as i64, ((s.c[1] - r) / g) as i64, ((s.c[1] + r) / g) as i64);
        for i in x0..=x1 {
            for j in z0..=z1 {
                let p = [i as f32 * g, j as f32 * g];
                if !s.contains(p, 0.0) || nodes.contains_key(&(i, j, yk(y))) || u.floor(p, y).map_or(true, |f| (f - y).abs() > 0.01) {
                    continue;
                }
                let mut q = p;
                u.grid(y).resolve(&mut q, 0.27);
                if (q[0] - p[0]).abs() + (q[1] - p[1]).abs() > 1e-3 {
                    continue;
                }
                nodes.insert((i, j, yk(y)), pts.len());
                pts.push((p, y));
            }
        }
    }
    let n = pts.len();
    let mut parent: Vec<usize> = (0..n).collect();
    fn find(p: &mut Vec<usize>, mut i: usize) -> usize {
        while p[i] != i {
            p[i] = p[p[i]];
            i = p[i];
        }
        i
    }
    for (idx, &(p, y)) in pts.iter().enumerate() {
        let k = key(p, y);
        for (di, dj) in [(1i64, 0i64), (0, 1)] {
            if let Some(&o) = nodes.get(&(k.0 + di, k.1 + dj, k.2)) {
                // step across in 5 parts; a wall between pushes the walker off the line
                let q = pts[o].0;
                let mut ok = true;
                for t in 1..=5 {
                    let w = [p[0] + (q[0] - p[0]) * t as f32 / 5.0, p[1] + (q[1] - p[1]) * t as f32 / 5.0];
                    let mut c = w;
                    u.grid(y).resolve(&mut c, 0.27);
                    if (c[0] - w[0]).abs() + (c[1] - w[1]).abs() > 0.02 {
                        ok = false;
                        break;
                    }
                }
                if ok {
                    let (a, b) = (find(&mut parent, idx), find(&mut parent, o));
                    parent[a] = b;
                }
            }
        }
    }
    let near = |nodes: &std::collections::HashMap<(i64, i64, i64), usize>, p: [f32; 2], y: f32, r: i64| {
        let k = key(p, y);
        (-r..=r).flat_map(|a| (-r..=r).map(move |b| (a, b))).filter_map(|(a, b)| nodes.get(&(k.0 + a, k.1 + b, k.2)).copied()).collect::<Vec<_>>()
    };
    let mut hall_root = std::collections::HashSet::new();
    // (both ends and the middle of each hall: the gate lines between are not lattice-walkable)
    for (_, s) in u.spaces.iter().enumerate().filter(|(i, s)| s.kind == subway::CONCOURSE && !u.planned(*i)) {
        for end in [-1.0f32, 0.0, 1.0] {
            for o in near(&nodes, s.world([0.0, end * (s.hz - 4.0)]), s.y0, 4) {
                hall_root.insert(find(&mut parent, o));
            }
        }
    }
    let (mut lost, mut checked) = (0, 0);
    for (r, _) in u.exit_runs.iter().zip(&own).filter(|(r, o)| r[5] == 0.0 && !**o) {
        checked += 1;
        let land = [r[2], r[3]];
        let nb = near(&nodes, land, r[4], 3);
        if !nb.iter().any(|&o| hall_root.contains(&find(&mut parent, o))) {
            lost += 1;
            println!("landing cut off from every hall: stair ({:.0}, {:.0}) landing ({:.1}, {:.1}) y {:.2} lattice {}", r[0], r[1], land[0], land[1], r[4], nb.len());
            if nb.is_empty() {
                continue;
            }
            // where its passage comes closest to a hall-joined point
            let root = find(&mut parent, nb[0]);
            let mut best = (f32::MAX, [0.0f32; 2], [0.0f32; 2]);
            let comp: Vec<([f32; 2], f32)> = (0..n).filter(|&i| find(&mut parent, i) == root).map(|i| pts[i]).collect();
            for &(q, y) in &comp {
                for o in near(&nodes, q, y, 6) {
                    if hall_root.contains(&find(&mut parent, o)) {
                        let d = (pts[o].0[0] - q[0]).hypot(pts[o].0[1] - q[1]);
                        if d < best.0 {
                            best = (d, q, pts[o].0);
                        }
                    }
                }
            }
            println!("    nodes {} closest gap {:.1} m between ({:.1}, {:.1}) and ({:.1}, {:.1})", comp.len(), best.0, best.1[0], best.1[1], best.2[0], best.2[1]);
        }
    }
    println!("lattice {n}, landings checked {checked}, cut off {lost}");
    // the halls' ends of the platform flights (a hall-to-hall flight or the first of a stack)
    let (mut fbad, mut fall) = (0, 0);
    for (_, st) in u.spaces.iter().enumerate().filter(|(i, s)| s.kind == subway::PLAT_STAIR && !u.planned(*i)) {
        for (end, y) in [(1.0f32, st.y1), (-1.0, st.y0)] {
            let p = st.world([0.0, end * (st.hz + 1.0)]);
            let on_hall = u.spaces.iter().any(|h| h.kind == subway::CONCOURSE && (h.y0 - y).abs() < 0.01 && h.contains(p, 0.0));
            if !on_hall {
                continue;
            }
            fall += 1;
            let nb = near(&nodes, p, y, 2);
            if !nb.iter().any(|&o| hall_root.contains(&find(&mut parent, o))) {
                fbad += 1;
                println!("flight end cut off from its hall: stair ({:.0}, {:.0}) end ({:.1}, {:.1}) y {:.2} lattice {}", st.c[0], st.c[1], p[0], p[1], y, nb.len());
            }
        }
    }
    println!("flight ends on halls {fall}, cut off {fbad}");
    let (bins, grids, cells, segs) = u.grid_stats();
    println!("wall grids: {bins} height bins, {grids} grids, {cells} cells, {segs} segments");
    // DEBUG=x,z[,r[,step[,y]]]: the lattice round a point at floor y (default: the top hall's) by
    // component (H: joined to a hall, o: other, #: wall).
    if let Ok(d) = std::env::var("DEBUG") {
        let v: Vec<f32> = d.split(',').map(|t| t.parse().unwrap()).collect();
        let r = v.get(2).copied().unwrap_or(20.0);
        let st = v.get(3).copied().unwrap_or(1.0) as usize;
        let y = v.get(4).copied().unwrap_or_else(|| u.spaces.iter().filter(|s| s.kind == subway::CONCOURSE).min_by(|a, b| ((a.c[0] - v[0]).hypot(a.c[1] - v[1])).partial_cmp(&(b.c[0] - v[0]).hypot(b.c[1] - v[1])).unwrap()).map_or(-5.6, |s| s.y0));
        let c = key([v[0], v[1]], y);
        let m = (r / g) as i64;
        for j in (-m..=m).step_by(st) {
            let mut line = String::new();
            for i in (-m..=m).step_by(st) {
                let k = (c.0 + i, c.1 + j, c.2);
                let p = [k.0 as f32 * g, k.1 as f32 * g];
                line.push(match nodes.get(&k) {
                    Some(&o) => if hall_root.contains(&find(&mut parent, o)) { 'H' } else { 'o' },
                    None => if u.floor(p, y).is_some() { '#' } else if u.spaces.iter().any(|s| s.contains(p, 0.0)) { '^' } else { ' ' },
                });
            }
            println!("{line}");
        }
        for w in u.walls.chunks(8) {
            let dd = |x: f32, z: f32| (x - v[0]).hypot(z - v[1]);
            if w[7] == 0.0 && (dd(w[0], w[1]) < r || dd(w[2], w[3]) < r) && (w[4] - y).abs() < 3.0 {
                println!("wall ({:.2}, {:.2}) - ({:.2}, {:.2}) floor {:.1}", w[0], w[1], w[2], w[3], w[4]);
            }
        }
        for s in u.spaces.iter().filter(|s| s.contains([v[0], v[1]], r)) {
            println!("space kind {} c ({:.2}, {:.2}) yaw {:.3} hx {:.2} hz {:.2} y {:.1}..{:.1}", s.kind, s.c[0], s.c[1], s.yaw, s.hx, s.hz, s.y0, s.y1);
        }
    }
}
