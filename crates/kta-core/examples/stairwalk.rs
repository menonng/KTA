// Walks every platform stair (each flight of a deep station's stack, from its top floor to its foot) down and back up, and every street stair
// down to its landing, with the game's floor and wall rules; reports where a walker sticks:
// cargo run -p kta-core --example stairwalk -- web/public/data/tiles seoul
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
    let mut u = subway::Underground::new(&m);
    u.add_bays(&[]);
    let (mut bad, mut all) = (0, 0);
    for st in u.spaces.clone().iter().filter(|s| s.kind == subway::PLAT_STAIR) {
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
    let flights: Vec<subway::Space> = u.spaces.iter().filter(|s| s.kind == subway::PLAT_STAIR).cloned().collect();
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
    let (mut sbad, mut sall) = (0, 0);
    for st in u.spaces.clone().iter().filter(|s| s.kind == subway::EXIT_STAIR) {
        sall += 1;
        let d = st.world([0.0, 1.0]);
        let o = st.world([0.0, 0.0]);
        let step = [(d[0] - o[0]) * 0.05, (d[1] - o[1]) * 0.05];
        let (p, y) = walk(&u, st.world([0.0, -st.hz + 0.05]), 0.0, step, ((2.0 * st.hz + 4.0) / 0.05) as usize);
        if (y - subway::Y_CONCOURSE).abs() > 0.05 {
            sbad += 1;
            println!("street stair stuck ({:.0}, {:.0}) yaw {:.2}: y {y:.2} at ({:.1}, {:.1})", st.c[0], st.c[1], st.yaw, p[0], p[1]);
            let q = [p[0] + step[0] * 20.0, p[1] + step[1] * 20.0];
            for o in u.spaces.iter().filter(|o| o.contains(q, 0.6) || o.contains(p, 0.6)) {
                println!("    space kind {} c ({:.0}, {:.0}) yaw {:.2} hx {:.1} hz {:.1} y {:.1}..{:.1}", o.kind, o.c[0], o.c[1], o.yaw, o.hx, o.hz, o.y0, o.y1);
            }
        }
    }
    println!("street stairs {sall}, stuck {sbad}");

    // Concourse-level flood: lattice points on flat level-0 floors, joined where a walker can step
    // from one to the next. Every open landing must reach a hall.
    let g = 0.5f32;
    let y = subway::Y_CONCOURSE;
    let key = |p: [f32; 2]| ((p[0] / g).round() as i64, (p[1] / g).round() as i64);
    let mut nodes: std::collections::HashMap<(i64, i64), usize> = std::collections::HashMap::new();
    let mut pts: Vec<[f32; 2]> = Vec::new();
    for s in u.spaces.iter().filter(|s| s.level == 0 && s.y0 == s.y1) {
        let r = s.hx.max(s.hz) * 1.5;
        let (x0, x1, z0, z1) = (((s.c[0] - r) / g) as i64, ((s.c[0] + r) / g) as i64, ((s.c[1] - r) / g) as i64, ((s.c[1] + r) / g) as i64);
        for i in x0..=x1 {
            for j in z0..=z1 {
                let p = [i as f32 * g, j as f32 * g];
                if !s.contains(p, 0.0) || nodes.contains_key(&(i, j)) || u.floor(p, y).map_or(true, |f| (f - y).abs() > 0.01) {
                    continue;
                }
                let mut q = p;
                u.grid(y).resolve(&mut q, 0.27);
                if (q[0] - p[0]).abs() + (q[1] - p[1]).abs() > 1e-3 {
                    continue;
                }
                nodes.insert((i, j), pts.len());
                pts.push(p);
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
    for (idx, p) in pts.iter().enumerate() {
        let k = key(*p);
        for (di, dj) in [(1i64, 0i64), (0, 1)] {
            if let Some(&o) = nodes.get(&(k.0 + di, k.1 + dj)) {
                // step across in 5 parts; a wall between pushes the walker off the line
                let q = pts[o];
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
    let mut hall_root = std::collections::HashSet::new();
    // (both ends of each hall: the gate lines between are not lattice-walkable)
    for s in u.spaces.iter().filter(|s| s.kind == subway::CONCOURSE) {
        for end in [-1.0f32, 0.0, 1.0] {
            let k = key(s.world([0.0, end * (s.hz - 4.0)]));
            for di in -4..=4 {
                for dj in -4..=4 {
                    if let Some(&o) = nodes.get(&(k.0 + di, k.1 + dj)) {
                        hall_root.insert(find(&mut parent, o));
                    }
                }
            }
        }
    }
    let shut: Vec<[f32; 2]> = u.features.chunks(7).filter(|f| f[0] == subway::F_SHUTTER).map(|f| [f[1], f[3]]).collect();
    let (mut lost, mut checked) = (0, 0);
    for st in u.spaces.iter().filter(|s| s.kind == subway::EXIT_STAIR) {
        let land = st.world([0.0, st.hz + 2.5]);
        if shut.iter().any(|q| (q[0] - land[0]).hypot(q[1] - land[1]) < 3.0) {
            continue;
        }
        checked += 1;
        let k = key(land);
        let near = (-3..=3).flat_map(|a| (-3..=3).map(move |b| (a, b))).filter_map(|(a, b)| nodes.get(&(k.0 + a, k.1 + b)).copied()).collect::<Vec<_>>();
        if !near.iter().any(|&o| hall_root.contains(&find(&mut parent, o))) {
            lost += 1;
            println!("landing cut off from every hall: stair ({:.0}, {:.0}) yaw {:.2} landing ({:.1}, {:.1}) lattice {}", st.c[0], st.c[1], st.yaw, land[0], land[1], near.len());
            // where its passage comes closest to a hall-joined point
            let root = find(&mut parent, near[0]);
            let mut best = (f32::MAX, [0.0f32; 2], [0.0f32; 2]);
            let comp: Vec<[f32; 2]> = (0..n).filter(|&i| find(&mut parent, i) == root).map(|i| pts[i]).collect();
            for q in &comp {
                let k = key(*q);
                for a in -6..=6 {
                    for b in -6..=6 {
                        if let Some(&o) = nodes.get(&(k.0 + a, k.1 + b)) {
                            if hall_root.contains(&find(&mut parent, o)) {
                                let d = (pts[o][0] - q[0]).hypot(pts[o][1] - q[1]);
                                if d < best.0 {
                                    best = (d, *q, pts[o]);
                                }
                            }
                        }
                    }
                }
            }
            println!("    nodes {} closest gap {:.1} m between ({:.1}, {:.1}) and ({:.1}, {:.1})", comp.len(), best.0, best.1[0], best.1[1], best.2[0], best.2[1]);
        }
    }
    println!("lattice {n}, landings checked {checked}, cut off {lost}");
    let (bins, grids, cells, segs) = u.grid_stats();
    println!("wall grids: {bins} height bins, {grids} grids, {cells} cells, {segs} segments");
    // DEBUG=x,z: the lattice round a point by component (H: joined to a hall, o: other, #: wall).
    if let Ok(d) = std::env::var("DEBUG") {
        let v: Vec<f32> = d.split(',').map(|t| t.parse().unwrap()).collect();
        let r = v.get(2).copied().unwrap_or(20.0);
        let c = key([v[0], v[1]]);
        let m = (r / g) as i64;
        let st = v.get(3).copied().unwrap_or(1.0) as usize;
        for j in (-m..=m).step_by(st) {
            let mut line = String::new();
            for i in (-m..=m).step_by(st) {
                let k = (c.0 + i, c.1 + j);
                let p = [k.0 as f32 * g, k.1 as f32 * g];
                line.push(match nodes.get(&k) {
                    Some(&o) => if hall_root.contains(&find(&mut parent, o)) { 'H' } else { 'o' },
                    None => if u.floor(p, y).is_some() { '#' } else if u.spaces.iter().any(|s| s.contains(p, 0.0)) { '^' } else { ' ' },
                });
            }
            println!("{line}");
        }
        for w in u.walls.chunks(8) {
            let d = |x: f32, z: f32| (x - v[0]).hypot(z - v[1]);
            if w[7] == 0.0 && (d(w[0], w[1]) < r || d(w[2], w[3]) < r) {
                println!("wall ({:.2}, {:.2}) - ({:.2}, {:.2}) floor {:.1}", w[0], w[1], w[2], w[3], w[4]);
            }
        }
        for s in u.spaces.iter().filter(|s| s.contains([v[0], v[1]], r)) {
            println!("space kind {} c ({:.2}, {:.2}) yaw {:.3} hx {:.2} hz {:.2} y {:.1}", s.kind, s.c[0], s.c[1], s.yaw, s.hx, s.hz, s.y0);
        }
    }
}
