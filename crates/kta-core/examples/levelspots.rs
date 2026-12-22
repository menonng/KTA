//! Places to look at the roads off the ground from: ramp feet, ramps turning into open decks,
//! loose ends (LOOSE), cutting mouths, and the nodes where the ways meeting there are at different heights
//! (STEP), carriageways laid twice (TWICE); exit code 1 when two carriageways differ by over 0.1 m.
//! cargo run --release -p kta-core --example levelspots -- <tiles> seoul [x z r]
//! The decks are laid over the land beside the tiles, as the game does (LAND=off: flat).
use kta_core::data;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    let f = |i: usize| a.get(i).and_then(|v| v.parse::<f32>().ok());
    let (cx, cz, r) = (f(3).unwrap_or(0.0), f(4).unwrap_or(0.0), f(5).unwrap_or(1e9));
    m.land = kta_core::terrain::Terrain::for_check(&a[1], &a[2]).map(std::sync::Arc::new);
    let lv = kta_core::roadlevel::Levels::new(&m);
    for wi in 0..lv.prof.len() {
        let Some((p, h)) = lv.profile(wi) else { continue };
        let what = if wi < lv.nr { format!("kind {} '{}' w {:.0}", m.roads[wi].kind & 0x7f, m.name(m.roads[wi].name), m.roads[wi].width) } else { "tunnel".into() };
        for i in 1..p.len() {
            if (p[i][0] - cx).hypot(p[i][1] - cz) > r { continue; }
            let d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]];
            let l = d[0].hypot(d[1]).max(1e-3);
            let say = |t: &str| println!("{t} ({:.0}, {:.0}) dir ({:.2}, {:.2}) h {:.1} {what}", p[i][0], p[i][1], d[0] / l, d[1] / l, h[i]);
            if (h[i - 1] < 4.5) != (h[i] < 4.5) { say("abutment") }
            if (h[i - 1] < 0.1) != (h[i] < 0.1) && h[i].max(h[i - 1]) > 0.0 { say("foot") }
            if (h[i - 1] > -0.1) != (h[i] > -0.1) { say("sink") }
        }
    }
    // Ends no other way carries on from, off the ground; nodes whose ways disagree by over 0.25 m.
    // way -> its height at vertex `v` (its profile keeps the vertices of the way)
    let at = |wi: usize, p: [f32; 2]| lv.profile(wi).map_or(0.0, |(q, h)| {
        let i = (0..q.len()).min_by(|&a, &b| (q[a][0] - p[0]).hypot(q[a][1] - p[1]).total_cmp(&(q[b][0] - p[0]).hypot(q[b][1] - p[1]))).unwrap();
        h[i]
    });
    let mut nodes: std::collections::BTreeMap<(i32, i32), Vec<(usize, bool)>> = Default::default();
    for wi in 0..lv.prof.len() {
        let pts = if wi < lv.nr { &m.roads[wi].pts } else { &m.tunnels[wi - lv.nr].pts };
        for (i, p) in pts.iter().enumerate() {
            nodes.entry(data::vkey(*p)).or_default().push((wi, i == 0 || i + 1 == pts.len()));
        }
    }
    let label = |wi: usize| if wi < lv.nr {
        let e = m.ext(wi);
        format!("[{wi} kind {} layer {} flags {:#x} '{}']", m.roads[wi].kind & 0x7f, e.layer, e.flags, m.name(m.roads[wi].name))
    } else { format!("[tunnel {}]", wi - lv.nr) };
    let (mut n_loose, mut n_step, mut broken) = ([0; 2], [0; 2], 0);
    for (k, l) in &nodes {
        let p = [k.0 as f32 * data::Q, k.1 as f32 * data::Q];
        if (p[0] - cx).hypot(p[1] - cz) > r { continue; }
        let foot = |wi: usize| wi < lv.nr && matches!(m.roads[wi].kind & 0x7f, 6 | 7);
        if l.len() == 1 && l[0].1 {
            let h = at(l[0].0, p);
            if h.abs() > 0.3 {
                n_loose[foot(l[0].0) as usize] += 1;
                println!("LOOSE ({:.1}, {:.1}) h {h:.2} {}", p[0], p[1], label(l[0].0));
            }
        } else if l.len() > 1 {
            let hs: Vec<f32> = l.iter().map(|w| at(w.0, p)).collect();
            let (lo, hi) = hs.iter().fold((f32::MAX, f32::MIN), |a, &h| (a.0.min(h), a.1.max(h)));
            let cars = l.iter().zip(&hs).filter(|w| !foot(w.0 .0)).fold((f32::MAX, f32::MIN), |a, (_, &h)| (a.0.min(h), a.1.max(h)));
            if cars.1 - cars.0 > 0.1 {
                broken += 1;
                println!("BROKEN ({:.1}, {:.1}) {:.2} m between carriageways", p[0], p[1], cars.1 - cars.0);
            }
            if hi - lo > 0.25 {
                n_step[l.iter().any(|w| foot(w.0)) as usize] += 1;
                println!("STEP ({:.1}, {:.1}) {}", p[0], p[1], l.iter().zip(&hs).map(|(w, h)| format!("{h:.2} {}", label(w.0))).collect::<Vec<_>>().join(" "));
            }
        }
    }
    println!("loose ends off the ground: roads {}, paths {}; nodes over 0.25 m apart: roads {}, with a path {}", n_loose[0], n_loose[1], n_step[0], n_step[1]);
    // Carriageways laid twice: over half of one within 1.5 m of the middle of others that run the
    // same way on the same layer.
    {
        use kta_core::geom::{closest_on_segment, dist2};
        let cell = |v: f32| (v / 40.0).floor() as i32;
        let car = |wi: usize| !matches!(m.roads[wi].kind & 0x7f, 6 | 7);
        let mut grid: std::collections::HashMap<(i32, i32), Vec<(usize, usize)>> = Default::default();
        for wi in (0..lv.nr).filter(|&w| car(w)) {
            for (si, s) in m.roads[wi].pts.windows(2).enumerate() {
                for x in cell(s[0][0].min(s[1][0]) - 2.0)..=cell(s[0][0].max(s[1][0]) + 2.0) {
                    for z in cell(s[0][1].min(s[1][1]) - 2.0)..=cell(s[0][1].max(s[1][1]) + 2.0) {
                        grid.entry((x, z)).or_default().push((wi, si));
                    }
                }
            }
        }
        let (mut n, mut km) = (0, 0.0);
        for wi in (0..lv.nr).filter(|&w| car(w)) {
            let (mut all, mut on, mut whose) = (0, 0, std::collections::BTreeMap::<usize, usize>::new());
            for s in m.roads[wi].pts.windows(2) {
                let l = dist2(s[0], s[1]).sqrt();
                let k = (l / 2.0).ceil().max(1.0) as usize;
                let d = [(s[1][0] - s[0][0]) / l.max(1e-3), (s[1][1] - s[0][1]) / l.max(1e-3)];
                for j in 0..k {
                    let t = (j as f32 + 0.5) / k as f32;
                    let p = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
                    all += 1;
                    let hit = grid.get(&(cell(p[0]), cell(p[1]))).into_iter().flatten().find(|&&(o, si)| {
                        let (a, b) = (m.roads[o].pts[si], m.roads[o].pts[si + 1]);
                        let e = [b[0] - a[0], b[1] - a[1]];
                        o != wi && m.ext(o).layer == m.ext(wi).layer && dist2(closest_on_segment(p, a, b).0, p) < 2.25 && (e[0] * d[0] + e[1] * d[1]).abs() > 0.95 * e[0].hypot(e[1])
                    });
                    if let Some(&(o, _)) = hit {
                        on += 1;
                        *whose.entry(o).or_default() += 1;
                    }
                }
            }
            if on * 2 > all && all >= 3 {
                n += 1;
                km += on as f32 * 0.002;
                let (o, _) = whose.iter().max_by_key(|w| *w.1).unwrap();
                let p = m.roads[wi].pts[0];
                println!("TWICE ({:.1}, {:.1}) {} m of {} {} w {:.1} on {} w {:.1}", p[0], p[1], on * 2, all * 2, label(wi), m.roads[wi].width, label(*o), m.roads[*o].width);
            }
        }
        println!("carriageways laid over another: {n}, {km:.1} km");
    }
    // vehicles stop at a step in the road
    if broken > 0 {
        println!("{broken} joints of carriageways over 0.1 m apart");
        std::process::exit(1);
    }
}
