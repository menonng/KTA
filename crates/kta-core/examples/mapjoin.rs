//! Tiles of a further part of the city, built by themselves by kta-datatool, made ready to stand behind the map's:
//! mapjoin <tiles_dir> <region> <new_dir (with <region>.tiles.json)> <out_dir> <prefix> [labels.txt (tools/world/signreuse.py)]
//! Writes <out_dir>/tiles/<region>_<prefix>_<ix>_<iz>.bin and <out_dir>/<region>.tiles.json (the new ones alone).
//! EXITS="x,z>x,z,yaw ...": a subway exit by hand where no rule finds it a place that can be walked down (examples/stairwalk).
//! What the map has already is left out: roads and rails are cut where the map's end, buildings that stand on one of
//! the map's go with their signs, as do trees, stops, signals, exits and stations it has. The map's own tiles are not
//! touched, and the new ones come after them, so nothing of the map changes its number (docs/notes/southeast.md).
use kta_core::data::{self, MapData, Road};
use kta_core::geom::{closest_on_segment, dist2, point_in_polygon, P2};
use std::collections::HashMap;

const C: f32 = 40.0;
fn cell(p: P2) -> (i32, i32) {
    ((p[0] / C).floor() as i32, (p[1] / C).floor() as i32)
}
fn is_foot(k: u8) -> bool {
    matches!(k & !data::ONEWAY, data::road::FOOTWAY | data::road::PEDESTRIAN)
}
/// Segments by cell.
#[derive(Default)]
struct Segs(HashMap<(i32, i32), Vec<[P2; 2]>>);
impl Segs {
    fn add(&mut self, pts: &[P2]) {
        for s in pts.windows(2) {
            let (a, b) = (cell([s[0][0].min(s[1][0]) - 2.0, s[0][1].min(s[1][1]) - 2.0]), cell([s[0][0].max(s[1][0]) + 2.0, s[0][1].max(s[1][1]) + 2.0]));
            for x in a.0..=b.0 {
                for z in a.1..=b.1 {
                    self.0.entry((x, z)).or_default().push([s[0], s[1]]);
                }
            }
        }
    }
    /// Is one of them within 1.5 m?
    fn on(&self, p: P2) -> bool {
        self.0.get(&cell(p)).is_some_and(|l| l.iter().any(|s| dist2(closest_on_segment(p, s[0], s[1]).0, p) < 2.25))
    }
}
/// The stretches of `pts` the map lacks, each carried on to the end of the map's own way.
fn cut(pts: &[P2], has: &Segs, ends: &HashMap<(i32, i32), Vec<P2>>) -> Vec<Vec<P2>> {
    let mine: Vec<bool> = pts.iter().map(|&p| !has.on(p)).collect();
    let free: Vec<bool> = pts.windows(2).enumerate().map(|(k, s)| mine[k] || mine[k + 1] || !has.on([(s[0][0] + s[1][0]) * 0.5, (s[0][1] + s[1][1]) * 0.5])).collect();
    let (mut runs, mut cur): (Vec<Vec<P2>>, Vec<P2>) = (Vec::new(), Vec::new());
    for (k, s) in pts.windows(2).enumerate() {
        if !free[k] {
            if cur.len() > 1 {
                runs.push(std::mem::take(&mut cur));
            }
            cur.clear();
            continue;
        }
        let end = |from: P2, to: P2| {
            let (a, b) = (cell([s[0][0].min(s[1][0]), s[0][1].min(s[1][1])]), cell([s[0][0].max(s[1][0]), s[0][1].max(s[1][1])]));
            (a.0..=b.0).flat_map(|x| (a.1..=b.1).map(move |z| (x, z))).filter_map(|c| ends.get(&c)).flatten().copied().filter(|e| dist2(closest_on_segment(*e, s[0], s[1]).0, *e) < 1.0 && dist2(*e, from) > 1.0).min_by(|p, q| dist2(*p, to).total_cmp(&dist2(*q, to)))
        };
        if cur.is_empty() {
            cur.push(if mine[k] || !mine[k + 1] { s[0] } else { end(s[0], s[1]).unwrap_or(s[0]) });
        }
        cur.push(if mine[k + 1] || !mine[k] { s[1] } else { end(s[1], s[0]).unwrap_or(s[1]) });
    }
    if cur.len() > 1 {
        runs.push(cur);
    }
    runs.retain(|p| p.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum::<f32>() > 2.0);
    runs
}
/// Points by cell.
fn near(pts: &[P2], p: P2, r: f32) -> bool {
    pts.iter().any(|q| dist2(*q, p) < r * r)
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (region, prefix) = (a[2].as_str(), a[5].as_str());
    let dir = std::path::Path::new(&a[1]);
    let man = |d: &std::path::Path| -> Vec<(i32, i32, String)> {
        // (one line of JSON our own tools wrote)
        let t = std::fs::read_to_string(d.join(format!("{region}.tiles.json"))).expect("tiles.json").replace(' ', "");
        let num = |s: &str, k: &str| s.split(k).nth(1).unwrap().split([',', '}']).next().unwrap().parse::<i32>().unwrap();
        t.split("{\"ix\":").skip(1).map(|s| (s.split(',').next().unwrap().parse().unwrap(), num(s, "\"iz\":"), s.split("\"file\":\"").nth(1).unwrap().split('"').next().unwrap().to_string())).collect()
    };
    let mark = format!("{region}_{prefix}_");
    let mut old = MapData::default();
    for (_, _, f) in man(dir.parent().unwrap()).iter().filter(|t| !t.2.contains(&mark)) {
        old.merge(data::parse(&std::fs::read(dir.parent().unwrap().join(f)).unwrap()).unwrap());
    }
    let nd = std::path::Path::new(&a[3]);
    let new: Vec<(i32, i32, MapData)> = man(nd).into_iter().map(|(x, z, f)| (x, z, data::parse(&std::fs::read(nd.join(f)).unwrap()).unwrap())).collect();
    // what the map has round there
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for p in new.iter().flat_map(|t| t.2.roads.iter().flat_map(|r| r.pts.iter())) {
        lo = [lo[0].min(p[0] - 300.0), lo[1].min(p[1] - 300.0)];
        hi = [hi[0].max(p[0] + 300.0), hi[1].max(p[1] + 300.0)];
    }
    let by = |p: &P2| p[0] > lo[0] && p[1] > lo[1] && p[0] < hi[0] && p[1] < hi[1];
    let mut ways = [Segs::default(), Segs::default()];
    let mut rails: HashMap<u8, Segs> = HashMap::new();
    let (mut ends, mut rail_ends): (HashMap<(i32, i32), Vec<P2>>, HashMap<(i32, i32), Vec<P2>>) = Default::default();
    for r in old.roads.iter().filter(|r| r.pts.iter().any(by)) {
        ways[is_foot(r.kind) as usize].add(&r.pts);
        for p in [r.pts[0], *r.pts.last().unwrap()] {
            ends.entry(cell(p)).or_default().push(p);
        }
    }
    let line = |m: &MapData, r: &Road| data::rail_line(r.kind, m.name(r.name));
    for r in old.rails.iter().filter(|r| r.pts.iter().any(by)) {
        rails.entry(line(&old, r)).or_default().add(&r.pts);
        for p in [r.pts[0], *r.pts.last().unwrap()] {
            rail_ends.entry(cell(p)).or_default().push(p);
        }
    }
    // (tunnels and tracks are in every tile the map has, whole)
    let mut under = [Segs::default(), Segs::default()];
    let mut under_ends: HashMap<(i32, i32), Vec<P2>> = HashMap::new();
    for (k, l) in [&old.tunnels, &old.tracks].into_iter().enumerate() {
        for w in l.iter().filter(|r| r.pts.iter().any(by)) {
            under[k].add(&w.pts);
            for p in [w.pts[0], *w.pts.last().unwrap()] {
                under_ends.entry(cell(p)).or_default().push(p);
            }
        }
    }
    let none = Segs::default();
    let moved: Vec<Vec<f32>> = std::env::var("EXITS").unwrap_or_default().split_whitespace().map(|e| e.split(['>', ',']).map(|v| v.parse().unwrap()).collect()).collect();
    let blds: Vec<&data::Building> = old.buildings.iter().filter(|b| b.pts.iter().any(by)).collect();
    let pts = |v: &mut dyn Iterator<Item = P2>| -> Vec<P2> { v.filter(by).collect() };
    let (trees, stops, nodes, exits) = (pts(&mut old.trees.iter().map(|t| [t.x, t.z])), pts(&mut old.stops.iter().map(|t| [t.x, t.z])), pts(&mut old.nodes.iter().map(|t| [t.x, t.z])), pts(&mut old.entrances.iter().map(|t| [t.x, t.z])));
    let out = std::path::Path::new(&a[4]);
    let labels: Option<Vec<i32>> = a.get(6).map(|f| std::fs::read_to_string(f).unwrap().lines().map(|l| l.parse().unwrap()).collect());
    std::fs::create_dir_all(out.join("tiles")).unwrap();
    let mut js = format!("{{\"name\":\"{region}\",\"tile\":1000,\"origin\":[{},{}],\"tiles\":[", 37.5572933, 126.9254895);
    let (mut n, mut bytes, mut first) = ([0usize; 12], 0usize, true);
    for (ix, iz, mut t) in new {
        let (roads, ext) = (std::mem::take(&mut t.roads), std::mem::take(&mut t.road_ext));
        for (i, r) in roads.into_iter().enumerate() {
            let runs = cut(&r.pts, &ways[is_foot(r.kind) as usize], &ends);
            n[if runs.is_empty() { 1 } else if runs.len() == 1 && runs[0].len() == r.pts.len() { 0 } else { 2 }] += 1;
            for pts in runs {
                t.roads.push(Road { pts, ..r.clone() });
                if !ext.is_empty() {
                    t.road_ext.push(ext.get(i).copied().unwrap_or_default());
                }
            }
        }
        for r in std::mem::take(&mut t.rails) {
            for pts in cut(&r.pts, rails.get(&line(&t, &r)).unwrap_or(&none), &rail_ends) {
                t.rails.push(Road { pts, ..r.clone() });
            }
        }
        for (k, l) in [&mut t.tunnels, &mut t.tracks].into_iter().enumerate() {
            *l = std::mem::take(l).into_iter().flat_map(|w| cut(&w.pts, &under[k], &under_ends).into_iter().map(move |pts| data::Way { pts, ..w.clone() }).collect::<Vec<_>>()).collect();
        }
        let mut gone: Vec<Vec<P2>> = Vec::new();
        t.buildings.retain(|b| {
            let c = kta_core::geom::centroid(&b.pts);
            let hit = blds.iter().any(|o| dist2(o.pts[0], c) < 400.0 * 400.0 && (point_in_polygon(c, &o.pts) || o.pts.iter().any(|p| point_in_polygon(*p, &b.pts)) || b.pts.iter().any(|p| point_in_polygon(*p, &o.pts))));
            if hit {
                gone.push(b.pts.clone());
            }
            !hit
        });
        let was = t.signs.len();
        t.signs.retain(|s| !gone.iter().any(|g| (0..g.len()).any(|i| dist2(closest_on_segment([s.x, s.z], g[i], g[(i + 1) % g.len()]).0, [s.x, s.z]) < 2.25)));
        t.trees.retain(|q| !near(&trees, [q.x, q.z], 1.5));
        t.stops.retain(|q| !near(&stops, [q.x, q.z], 15.0));
        t.nodes.retain(|q| !near(&nodes, [q.x, q.z], 8.0));
        for m in &moved {
            if let Some(e) = t.entrances.iter_mut().find(|e| dist2([e.x, e.z], [m[0], m[1]]) < 4.0) {
                (e.x, e.z, e.yaw) = (m[2], m[3], m[4]);
            }
        }
        t.entrances.retain(|q| !near(&exits, [q.x, q.z], 30.0));
        if let Some(l) = &labels {
            t.signs.retain_mut(|s| {
                let to = l[s.label as usize];
                s.label = to.max(0) as u16;
                to >= 0
            });
        }
        let names = t.names.clone();
        t.stations.retain(|s| !old.stations.iter().any(|o| o.line == s.line && old.name(o.name) == names[s.name as usize] && dist2([o.x, o.z], [s.x, s.z]) < 600.0 * 600.0));
        n[3] += gone.len();
        n[4] += was - t.signs.len();
        for (k, v) in [t.buildings.len(), t.signs.len(), t.trees.len(), t.stops.len(), t.entrances.len(), t.stations.len(), t.roads.len()].into_iter().enumerate() {
            n[5 + k] += v;
        }
        if t.roads.is_empty() && t.buildings.is_empty() && t.rails.is_empty() && t.tunnels.is_empty() && t.tracks.is_empty() {
            continue;
        }
        // (only the names still used)
        let mut keep = vec![String::new()];
        let mut re = |i: u16| -> u16 {
            let s = &names[i as usize];
            keep.iter().position(|k| k == s).unwrap_or_else(|| (keep.push(s.clone()), keep.len() - 1).1) as u16
        };
        t.roads.iter_mut().chain(t.rails.iter_mut()).for_each(|r| r.name = re(r.name));
        t.tunnels.iter_mut().chain(t.tracks.iter_mut()).for_each(|r| r.name = re(r.name));
        t.stops.iter_mut().for_each(|r| r.name = re(r.name));
        t.stations.iter_mut().for_each(|r| r.name = re(r.name));
        t.names = keep;
        let b = data::write_tile(&t, [(ix as f32 + 0.5) * 1000.0, (iz as f32 + 0.5) * 1000.0]);
        let f = format!("tiles/{region}_{prefix}_{ix}_{iz}.bin");
        std::fs::write(out.join(&f), &b).unwrap();
        js += &format!("{}{{\"ix\":{ix},\"iz\":{iz},\"file\":\"{f}\",\"bytes\":{}}}", if first { "" } else { "," }, b.len());
        first = false;
        bytes += b.len();
    }
    js += "]}\n";
    std::fs::write(out.join(format!("{region}.tiles.json")), js).unwrap();
    println!("roads {} whole, {} cut, {} the map has; buildings left out {} (signs {})", n[0], n[2], n[1], n[3], n[4]);
    println!("buildings {} signs {} trees {} stops {} exits {} stations {} roads {}; {:.2} MB", n[5], n[6], n[7], n[8], n[9], n[10], n[11], bytes as f64 / 1e6);
}
